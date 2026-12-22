"""Checkout, payments, the order workflow, tracking and reports."""
import pytest

import server
from conftest import add_user, make_product, run

ORDER = {"name": "Asha", "phone": "9845000000", "email": "asha@example.com", "address": "Sample Road, Bengaluru"}


def place(client, items=None, **kw):
    return client.post("/api/orders", json={**ORDER, **kw, "items": items if items is not None else [{"product_id": "p1", "qty": 2}]})


@pytest.fixture
def product(db):
    return make_product(db)


# ---------- placing orders ----------
def test_pay_later_order(client, db, product):
    r = place(client)
    assert r.json()["payment"] == "pay_later" and r.json()["total"] == 2000
    o = run(db.orders.find_one({}))
    assert o["status"] == "Placed" and o["unread_admin"] is True and o["timeline"][0]["status"] == "Placed"


def test_sale_price_is_charged(client, db):
    make_product(db, sale_price=700)
    assert place(client).json()["total"] == 1400


def test_bad_carts_are_refused(client, db, product):
    assert place(client, items=[]).status_code == 400
    assert place(client, items=[{"product_id": "nope", "qty": 1}]).status_code == 400
    make_product(db, id="gone", in_stock=False)
    r = place(client, items=[{"product_id": "gone", "qty": 1}])
    assert r.status_code == 400 and "Neel Vase" in r.json()["detail"]


class FakeOrderApi:
    def __init__(self, error=None):
        self.error = error

    def create(self, data):
        if self.error:
            raise self.error
        return {"id": "order_rzp_1", "amount": data["amount"]}


class FakeUtility:
    def __init__(self, error=None):
        self.error = error

    def verify_payment_signature(self, params):
        if self.error:
            raise self.error


class FakeRzp:
    def __init__(self, create_error=None, verify_error=None):
        self.order = FakeOrderApi(create_error)
        self.utility = FakeUtility(verify_error)


def online(monkeypatch, **kw):
    monkeypatch.setattr(server, "get_rzp", lambda: (FakeRzp(**kw), "rzp_key"))


def test_online_payment_round_trip(client, db, product, monkeypatch):
    online(monkeypatch)
    assert client.post("/api/payments/preview", json={"items": [{"product_id": "p1", "qty": 2}]}).json() == [{"method": "razorpay", "total": 2000, "items": ["Neel Vase"]}]
    r = place(client).json()
    assert r["payment"] == "razorpay" and r["amount"] == 200000 and r["razorpay_order_id"] == "order_rzp_1"
    # Unpaid orders stay out of the owner's queue
    assert run(db.orders.find_one({}))["status"] == "Awaiting payment"
    body = {"order_id": r["order_id"], "razorpay_order_id": "order_rzp_1", "razorpay_payment_id": "pay_1", "razorpay_signature": "sig"}
    assert client.post("/api/payments/verify", json=body).json()["order_number"] == r["order_number"]
    o = run(db.orders.find_one({}))
    assert o["payment_status"] == "paid" and o["status"] == "Placed"
    # Verifying twice is harmless
    assert client.post("/api/payments/verify", json=body).status_code == 200
    assert client.post("/api/payments/verify", json={**body, "order_id": "nope"}).status_code == 404


@pytest.mark.parametrize("error,status", [
    (server.razorpay.errors.BadRequestError("Authentication failed"), "misconfigured"),
    (RuntimeError("timeout"), "unavailable"),
])
def test_payment_provider_failures_are_explained(client, product, monkeypatch, error, status):
    online(monkeypatch, create_error=error)
    r = place(client)
    assert r.status_code == 502 and status in r.json()["detail"]


@pytest.mark.parametrize("error,code", [(server.razorpay.errors.SignatureVerificationError("bad"), 400), (RuntimeError("down"), 502)])
def test_payment_verification_failures(client, product, monkeypatch, error, code):
    online(monkeypatch, verify_error=error)
    r = place(client).json()
    body = {"order_id": r["order_id"], "razorpay_order_id": "order_rzp_1", "razorpay_payment_id": "p", "razorpay_signature": "s"}
    assert client.post("/api/payments/verify", json=body).status_code == code


def test_verify_without_payments_enabled(client, db, product, monkeypatch):
    online(monkeypatch)
    r = place(client).json()
    monkeypatch.setattr(server, "get_rzp", lambda: (None, None))  # the store's keys were taken away meanwhile
    body = {"order_id": r["order_id"], "razorpay_order_id": "order_rzp_1", "razorpay_payment_id": "p", "razorpay_signature": "s"}
    assert client.post("/api/payments/verify", json=body).status_code == 400
    assert client.post("/api/payments/preview", json={"items": [{"product_id": "p1", "qty": 1}]}).json()[0]["method"] == "later"


def test_razorpay_keys_come_from_env_or_secrets_file(monkeypatch, tmp_path):
    monkeypatch.setattr(server, "SECRETS_FILE", tmp_path / "s.env")
    (tmp_path / "s.env").write_text("RAZORPAY_KEY_ID=file_id\nRAZORPAY_KEY_SECRET=file_secret\n")
    assert server.rzp_keys() == ("file_id", "file_secret")
    monkeypatch.setenv("RAZORPAY_KEY_ID", " env_id ")
    assert server.rzp_keys()[0] == "env_id"
    client, kid = server.get_rzp()
    assert client is not None and kid == "env_id"


# ---------- the workflow ----------
@pytest.fixture
def order(client, db, product):
    place(client)
    return run(db.orders.find_one({}, {"_id": 0}))


def test_an_admin_moves_an_order_along(client, db, admin, order):
    oid = order["id"]
    assert client.get("/api/orders/unread", headers=admin).json() == {"count": 1}
    assert client.post(f"/api/orders/{oid}/read", headers=admin).json() == {"ok": True}
    assert client.get("/api/orders/unread", headers=admin).json() == {"count": 0}
    assert client.post("/api/orders/nope/read", headers=admin).status_code == 404
    for status in ("Accepted", "Delivered"):
        o = client.post(f"/api/orders/{oid}/updates", headers=admin, json={"status": status, "note": "ok"}).json()
        assert o["status"] == o["public_status"] == status and o["timeline"][-1]["note"] == "ok"
    for bad in ("Teleported", "Assigned"):
        assert client.post(f"/api/orders/{oid}/updates", headers=admin, json={"status": bad}).status_code == 400
    assert [x["id"] for x in client.get("/api/orders", headers=admin).json()] == [oid]
    track = client.get(f"/api/track/{order['order_number'].lower()}").json()
    assert track["public_status"] == "Delivered" and [x["status"] for x in track["steps"]] == ["Placed", "Accepted", "Delivered"]
    assert client.get("/api/track/AO-0").status_code == 404
    assert client.get("/api/activity", headers=admin).json()[0]["entry"]["status"] == "Delivered"


def test_maker_accounts_and_their_orders_are_retired(client, db, admin, order):
    add_user(db, "studio", "manufacturer", "Sample Studio", password="secret123")
    internal = {**server.tl("admin", "Owner", "Assigned"), "confirmed": True}
    unseen = {**server.tl("manufacturer", "Sample Studio", "Ready"), "confirmed": False}
    run(db.orders.update_one({}, {"$set": {"status": "Assigned"}, "$push": {"timeline": {"$each": [internal, unseen]}}}))
    run(server.retire_makers())
    # They can still sign in, as a customer, but not into the workspace
    login = {"email": "studio@example.com", "password": "secret123"}
    assert client.post("/api/auth/login", json=login).json()["user"]["role"] == "customer"
    assert client.post("/api/auth/login", json={**login, "role": "admin"}).status_code == 401
    assert run(db.orders.find_one({}))["status"] == "Placed"
    # What only the store saw before stays out of the customer's view
    assert [x["status"] for x in client.get(f"/api/track/{order['order_number']}").json()["steps"]] == ["Placed"]


def test_stats(client, db, admin, order):
    make_product(db, id="pend", status="pending")
    make_product(db, id="out", in_stock=False)
    s = client.get("/api/admin/stats", headers=admin).json()
    assert s == {"new_orders": 1, "out_of_stock": 1, "live_products": 2, "unread": 1}


# ---------- reports ----------
def add_order(db, oid, created, items, status="Weaving", payment="paid", payee=None, customer=None):
    run(db.orders.insert_one({"id": oid, "order_number": oid, "created_at": created, "payment_status": payment, "status": status,
                              "payee_name": payee, "customer": customer or {"name": "Asha", "email": "asha@example.com", "phone": "1"},
                              "items": items, "total": sum(i["price"] * i["qty"] for i in items), "timeline": []}))


def test_reports_totals_breakdowns_and_period(client, db, admin):
    make_product(db, id="costed", cost_price=600)
    make_product(db, id="uncosted", cost_price=None)
    line = lambda pid, price, qty: {"product_id": pid, "price": price, "qty": qty}
    add_order(db, "o1", "2026-12-10T00:00:00+00:00", [line("costed", 1000, 2), line("uncosted", 500, 1)], payee="Meera")
    add_order(db, "o2", "2026-12-12T00:00:00+00:00", [line("costed", 1000, 1)], customer={"name": "Ravi", "phone": "2"})
    add_order(db, "o3", "2026-11-01T00:00:00+00:00", [line("costed", 1000, 1)])
    add_order(db, "x1", "2026-12-11T00:00:00+00:00", [line("costed", 1000, 9)], status="Cancelled")
    add_order(db, "x2", "2026-12-11T00:00:00+00:00", [line("costed", 1000, 9)], payment="pending", status="Awaiting payment")

    everything = client.get("/api/admin/reports", headers=admin).json()
    assert everything["total"] == {"orders": 3, "units": 5, "sales": 4500, "profit": 1600, "uncosted": 1}

    dec = client.get("/api/admin/reports", headers=admin, params={"start": "2026-12-01", "end": "2027-01-01"}).json()
    assert dec["total"] == {"orders": 2, "units": 4, "sales": 3500, "profit": 1200, "uncosted": 1}
    assert [(r["name"], r["sales"]) for r in dec["by_admin"]] == [("Meera", 2500), ("Owner", 1000)]
    assert [(r["name"], r["key"]) for r in dec["by_customer"]] == [("Asha", "asha@example.com"), ("Ravi", "2")]
    assert client.get("/api/admin/reports", headers=admin, params={"start": "2026-11-01"}).json()["total"]["orders"] == 3


def test_reports_are_owner_only(client, shopper):
    assert client.get("/api/admin/reports", headers=shopper).status_code == 403


def test_orders_belong_to_the_signed_in_customer(client, db, shopper, product):
    assert place(client).status_code == 200  # a guest's order has no owner
    r = client.post("/api/orders", headers=shopper, json={**ORDER, "items": [{"product_id": "p1", "qty": 1}]})
    mine = client.get("/api/my/orders", headers=shopper).json()
    assert [o["order_number"] for o in mine] == [r.json()["order_number"]]
    assert set(mine[0]) == {"order_number", "public_status", "payment_status", "total", "items", "created_at", "steps", "pay_to"}
    assert client.get("/api/my/orders").status_code == 401


def test_a_bad_session_still_lets_a_guest_order(client, product):
    r = client.post("/api/orders", headers={"Authorization": "Bearer junk"}, json={**ORDER, "items": [{"product_id": "p1", "qty": 1}]})
    assert r.status_code == 200
