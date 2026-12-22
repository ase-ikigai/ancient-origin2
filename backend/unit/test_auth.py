"""Sign-up, log-in, Google, password reset, store claiming and the role guards."""
from datetime import datetime, timedelta, timezone

import jwt
import pytest

import server
from conftest import add_user, auth, run


def test_register_logs_the_new_customer_in(client, db):
    r = client.post("/api/auth/register", json={"name": " Asha ", "email": " Asha@Example.com ", "password": "secret123"})
    assert r.status_code == 200
    body = r.json()
    assert body["user"] == {**body["user"], "email": "asha@example.com", "name": "Asha", "role": "customer"}
    assert "password_hash" not in body["user"]
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {body['token']}"}).json()
    assert me["email"] == "asha@example.com"


@pytest.mark.parametrize("email,password,status", [
    ("not-an-email", "secret123", 422),
    ("a@b.co", "short1", 422),
    ("a@b.co", "1234567890", 422),
    ("a@b.co", "1234 5678", 422),
    ("a@b.co", "1234567!", 200),
    ("a@b.co", "longbutnodigit", 422),
])
def test_register_rejects_bad_input(client, email, password, status):
    assert client.post("/api/auth/register", json={"name": "Asha", "email": email, "password": password}).status_code == status


def test_register_refuses_a_taken_email(client, db):
    add_user(db, "u1", "customer", email="asha@example.com")
    r = client.post("/api/auth/register", json={"name": "Asha", "email": "asha@example.com", "password": "secret123"})
    assert r.status_code == 409


def test_login_succeeds_and_clears_failed_attempts(client, db):
    add_user(db, "u1", "customer", email="asha@example.com", password="secret123")
    assert client.post("/api/auth/login", json={"email": "asha@example.com", "password": "wrong999"}).status_code == 401
    r = client.post("/api/auth/login", json={"email": "ASHA@example.com", "password": "secret123"})
    assert r.status_code == 200 and r.json()["user"]["id"] == "u1"
    assert run(db.login_attempts.count_documents({})) == 0


def test_login_checks_the_portal_role(client, db):
    add_user(db, "u1", "customer", email="asha@example.com", password="secret123")
    assert client.post("/api/auth/login", json={"email": "asha@example.com", "password": "secret123", "role": "admin"}).status_code == 401
    assert client.post("/api/auth/login", json={"email": "asha@example.com", "password": "secret123", "role": "customer"}).status_code == 200


def test_login_locks_after_five_failures(client, db):
    add_user(db, "u1", "customer", email="asha@example.com", password="secret123")
    for _ in range(5):
        assert client.post("/api/auth/login", json={"email": "asha@example.com", "password": "nope1234"}).status_code == 401
    assert client.post("/api/auth/login", json={"email": "asha@example.com", "password": "secret123"}).status_code == 429


def test_login_unknown_and_passwordless_accounts(client, db):
    add_user(db, "g1", "customer", email="google@example.com")  # Google account: no password
    assert client.post("/api/auth/login", json={"email": "google@example.com", "password": "anything1"}).status_code == 401
    assert client.post("/api/auth/login", json={"email": "ghost@example.com", "password": "anything1"}).status_code == 401


def test_login_uses_forwarded_ip(client, db):
    add_user(db, "u1", "customer", email="asha@example.com", password="secret123")
    client.post("/api/auth/login", json={"email": "asha@example.com", "password": "bad12345"}, headers={"x-forwarded-for": "9.9.9.9, 10.0.0.1"})
    assert run(db.login_attempts.find_one({}))["identifier"] == "9.9.9.9:asha@example.com"


# ---------- tokens and guards ----------
def test_me_requires_a_valid_token(client, db):
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/auth/me", headers={"Authorization": "Bearer junk"}).status_code == 401
    expired = jwt.encode({"sub": "x", "role": "admin", "exp": datetime.now(timezone.utc) - timedelta(minutes=1)}, server.os.environ["JWT_SECRET"], algorithm="HS256")
    r = client.get("/api/auth/me", headers={"Authorization": f"Bearer {expired}"})
    assert r.status_code == 401 and r.json()["detail"] == "Session expired"
    assert client.get("/api/auth/me", headers=auth("ghost", "admin")).json()["detail"] == "User not found"


def test_admin_can_act_as_a_maker_and_is_audited(client, db, admin, maker):
    r = client.get("/api/auth/me", headers={**admin, "X-Act-As-Manufacturer": "studio"})
    assert r.json()["id"] == "studio" and r.json()["acting_admin"] == "Owner"
    assert run(db.audit.count_documents({"admin_id": "owner"})) == 1
    assert client.get("/api/auth/me", headers={**admin, "X-Act-As-Manufacturer": "nobody"}).status_code == 404


def test_sessions_last_six_months(client, db):
    add_user(db, "u1", "customer", email="asha@example.com", password="secret123")
    token = client.post("/api/auth/login", json={"email": "asha@example.com", "password": "secret123"}).json()["token"]
    exp = jwt.decode(token, server.os.environ["JWT_SECRET"], algorithms=["HS256"])["exp"]
    days = (datetime.fromtimestamp(exp, timezone.utc) - datetime.now(timezone.utc)).days
    assert 178 <= days <= 180


def test_refresh_renews_the_session_for_the_same_account(client, db, admin):
    r = client.post("/api/auth/refresh", headers=admin)
    assert r.status_code == 200
    fresh = jwt.decode(r.json()["token"], server.os.environ["JWT_SECRET"], algorithms=["HS256"])
    assert fresh["sub"] == "owner" and fresh["role"] == "admin"
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {r.json()['token']}"}).json()["id"] == "owner"


def test_refresh_ignores_acting_as_a_maker(client, db, admin, maker):
    r = client.post("/api/auth/refresh", headers={**admin, "X-Act-As-Manufacturer": "studio"})
    assert jwt.decode(r.json()["token"], server.os.environ["JWT_SECRET"], algorithms=["HS256"])["sub"] == "owner"
    assert run(db.audit.count_documents({})) == 0


def test_refresh_needs_a_valid_session(client):
    assert client.post("/api/auth/refresh").status_code == 401
    assert client.post("/api/auth/refresh", headers={"Authorization": "Bearer junk"}).status_code == 401


def test_role_guards(client, shopper, maker):
    assert client.get("/api/admin/manufacturers", headers=maker).status_code == 403
    assert client.get("/api/portal/products", headers=shopper).status_code == 403


# ---------- Google ----------
class FakeResp:
    def __init__(self, status, data):
        self.status_code, self._data = status, data

    def json(self):
        return self._data


def fake_google(monkeypatch, tokeninfo, profile=(200, {"name": "Asha Rao"})):
    class FakeClient:
        def __init__(self, *a, **k):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *a):
            return False

        async def get(self, url, **kw):
            return FakeResp(*tokeninfo) if "tokeninfo" in url else FakeResp(*profile)

    monkeypatch.setattr(server.httpx, "AsyncClient", FakeClient)


def test_google_needs_configuring(client):
    assert client.post("/api/auth/google", json={"access_token": "t" * 20}).status_code == 503


def test_google_creates_then_reuses_an_account(client, db, monkeypatch):
    monkeypatch.setenv("GOOGLE_CLIENT_ID", "cid")
    fake_google(monkeypatch, (200, {"aud": "cid", "email_verified": "true", "email": "Asha@Gmail.com"}))
    first = client.post("/api/auth/google", json={"access_token": "t" * 20}).json()
    assert first["created"] is True and first["user"]["name"] == "Asha Rao"
    second = client.post("/api/auth/google", json={"access_token": "t" * 20}).json()
    assert second["created"] is False and second["user"]["id"] == first["user"]["id"]


def test_google_falls_back_to_the_email_name(client, monkeypatch):
    monkeypatch.setenv("GOOGLE_CLIENT_ID", "cid")
    fake_google(monkeypatch, (200, {"aud": "cid", "email_verified": True, "email": "ravi@gmail.com"}), profile=(500, {}))
    assert client.post("/api/auth/google", json={"access_token": "t" * 20}).json()["user"]["name"] == "ravi"


@pytest.mark.parametrize("info", [(200, {"aud": "someone-else", "email_verified": "true", "email": "a@b.co"}),
                                  (200, {"aud": "cid", "email_verified": "false", "email": "a@b.co"}),
                                  (400, {})])
def test_google_rejects_foreign_or_unverified_tokens(client, monkeypatch, info):
    monkeypatch.setenv("GOOGLE_CLIENT_ID", "cid")
    fake_google(monkeypatch, info)
    assert client.post("/api/auth/google", json={"access_token": "t" * 20}).status_code == 401


# ---------- password reset ----------
def test_forgot_is_silent_about_unknown_accounts(client):
    assert client.post("/api/auth/forgot", json={"email": "ghost@example.com"}).json() == {"ok": True}


def test_forgot_and_reset_round_trip(client, db, monkeypatch):
    add_user(db, "u1", "customer", "Asha", email="asha@example.com", password="oldpass1")
    monkeypatch.setenv("FRONTEND_URL", "https://shop.example/")
    sent = {}
    monkeypatch.setattr(server, "send_reset_email", lambda to, name, link, company: sent.update(to=to, link=link, company=company))
    assert client.post("/api/auth/forgot", json={"email": "asha@example.com"}).status_code == 200
    assert sent["link"].startswith("https://shop.example/reset-password?token=")
    assert sent["company"] == "The Ancient Origins"
    token = sent["link"].split("token=")[1]
    r = client.post("/api/auth/reset", json={"token": token, "password": "newpass1"})
    assert r.status_code == 200 and r.json()["user"]["id"] == "u1"
    # The link works once
    assert client.post("/api/auth/reset", json={"token": token, "password": "newpass2"}).status_code == 400
    assert client.post("/api/auth/login", json={"email": "asha@example.com", "password": "newpass1"}).status_code == 200


def test_forgot_is_rate_limited_and_survives_mail_errors(client, db, monkeypatch):
    add_user(db, "u1", "customer", email="asha@example.com")
    monkeypatch.setenv("FRONTEND_URL", "https://shop.example")

    def boom(*a):
        raise RuntimeError("smtp down")
    monkeypatch.setattr(server, "send_reset_email", boom)
    for _ in range(5):
        assert client.post("/api/auth/forgot", json={"email": "asha@example.com"}).status_code == 200
    assert run(db.password_resets.count_documents({})) == 3


def test_forgot_without_a_frontend_url_sends_nothing(client, db, monkeypatch):
    add_user(db, "u1", "customer", email="asha@example.com")
    called = []
    monkeypatch.setattr(server, "send_reset_email", lambda *a: called.append(a))
    client.post("/api/auth/forgot", json={"email": "asha@example.com"})
    assert called == [] and run(db.password_resets.count_documents({})) == 1


def test_frontend_url_falls_back_to_cors_origin(monkeypatch):
    monkeypatch.delenv("FRONTEND_URL", raising=False)
    monkeypatch.setenv("CORS_ORIGINS", "*, https://a.example/ ,https://b.example")
    assert server.frontend_url() == "https://a.example"
    monkeypatch.setenv("CORS_ORIGINS", "*")
    assert server.frontend_url() == ""


def test_reset_rejects_expired_weak_and_orphaned_links(client, db):
    assert client.post("/api/auth/reset", json={"token": "t" * 20, "password": "weak"}).status_code == 422
    past = (datetime.now(timezone.utc) - timedelta(minutes=1)).isoformat()
    run(db.password_resets.insert_one({"token_hash": server.token_hash("expired-token"), "user_id": "u1", "expires_at": past, "used": False}))
    assert client.post("/api/auth/reset", json={"token": "expired-token", "password": "newpass1"}).status_code == 400
    future = (datetime.now(timezone.utc) + timedelta(minutes=5)).isoformat()
    run(db.password_resets.insert_one({"token_hash": server.token_hash("orphan-token"), "user_id": "gone", "expires_at": future, "used": False}))
    assert client.post("/api/auth/reset", json={"token": "orphan-token", "password": "newpass1"}).status_code == 400


class FakeSMTP:
    instances = []

    def __init__(self, host, port, timeout):
        self.host, self.port, self.calls = host, port, []
        FakeSMTP.instances.append(self)

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False

    def starttls(self):
        self.calls.append("starttls")

    def login(self, u, p):
        self.calls.append(("login", u, p))

    def send_message(self, msg):
        self.calls.append(("send", msg["To"], msg["From"]))


def test_send_reset_email_skips_without_smtp(monkeypatch):
    monkeypatch.delenv("SMTP_HOST", raising=False)
    FakeSMTP.instances.clear()
    monkeypatch.setattr(server.smtplib, "SMTP", FakeSMTP)
    server.send_reset_email("a@b.co", "Asha", "https://x", "Rang")
    assert FakeSMTP.instances == []


def test_send_reset_email_uses_starttls_and_login(monkeypatch):
    FakeSMTP.instances.clear()
    monkeypatch.setattr(server.smtplib, "SMTP", FakeSMTP)
    monkeypatch.setenv("SMTP_HOST", "smtp.example")
    monkeypatch.setenv("SMTP_PORT", "587")
    monkeypatch.setenv("SMTP_USER", "shop@example.com")
    monkeypatch.setenv("SMTP_PASSWORD", "pw")
    monkeypatch.delenv("MAIL_FROM", raising=False)
    server.send_reset_email("a@b.co", "Asha", "https://x", "Rang")
    calls = FakeSMTP.instances[0].calls
    assert calls[0] == "starttls" and calls[1] == ("login", "shop@example.com", "pw") and calls[2] == ("send", "a@b.co", "shop@example.com")


def test_send_reset_email_over_ssl_without_login(monkeypatch):
    FakeSMTP.instances.clear()
    monkeypatch.setattr(server.smtplib, "SMTP_SSL", FakeSMTP)
    monkeypatch.setenv("SMTP_HOST", "smtp.example")
    monkeypatch.setenv("SMTP_PORT", "465")
    monkeypatch.delenv("SMTP_USER", raising=False)
    monkeypatch.setenv("MAIL_FROM", "hello@shop.example")
    server.send_reset_email("a@b.co", "Asha", "https://x", "Rang")
    assert FakeSMTP.instances[0].calls == [("send", "a@b.co", "hello@shop.example")]


# ---------- claiming the store ----------
def test_first_admin_claims_the_store_once(client, db):
    assert client.get("/api/portal/setup").json() == {"needed": True}
    add_user(db, "shopper", "customer", email="owner@example.com")
    r = client.post("/api/portal/setup", json={"name": "Owner", "email": "Owner@Example.com", "password": "secret123"})
    assert r.status_code == 200 and r.json()["user"]["role"] == "admin" and r.json()["user"]["id"] == "shopper"
    assert client.get("/api/portal/setup").json() == {"needed": False}
    assert client.post("/api/portal/setup", json={"name": "Two", "email": "two@example.com", "password": "secret123"}).status_code == 409


def test_claiming_validates_email_and_password(client):
    assert client.post("/api/portal/setup", json={"name": "Owner", "email": "bad", "password": "secret123"}).status_code == 422
    assert client.post("/api/portal/setup", json={"name": "Owner", "email": "o@x.co", "password": "short"}).status_code == 422
