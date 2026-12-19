# Iteration 2: payments config/verify (Razorpay disabled), pay_later orders, activity feed, live tracking, confirm ordering
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"
# No seeded admin any more (see test_ancient_origin.py); set these to the claimed account or skip.
ADMIN = {"email": os.environ.get("ADMIN_EMAIL", ""), "password": os.environ.get("ADMIN_PASSWORD", ""), "role": "admin"}


def H(tok):
    return {"Authorization": f"Bearer {tok}"}


@pytest.fixture(scope="module")
def admin_token():
    r = requests.post(f"{API}/auth/login", json=ADMIN)
    if r.status_code != 200:
        pytest.skip(f"admin login failed {r.status_code}")
    return r.json()["token"]


@pytest.fixture(scope="module")
def mfr(admin_token):
    email = f"test_mfr2_{uuid.uuid4().hex[:6]}@example.com"
    r = requests.post(f"{API}/admin/manufacturers", headers=H(admin_token),
                      json={"name": "TEST_Live Weaver", "email": email, "password": "weave123", "region": "Mysore"})
    assert r.status_code == 200, r.text
    m = r.json()
    m["token"] = requests.post(f"{API}/auth/login", json={"email": email, "password": "weave123", "role": "manufacturer"}).json()["token"]
    yield m
    requests.delete(f"{API}/admin/manufacturers/{m['id']}", headers=H(admin_token))


@pytest.fixture(scope="module")
def product():
    ps = [p for p in requests.get(f"{API}/products").json() if p.get("in_stock")]
    if not ps:
        pytest.skip("no in-stock sarees in the store yet")
    return ps[0]


def place(product, name="TEST_Buyer"):
    return requests.post(f"{API}/orders", json={"name": name, "phone": "9876543210", "email": "t@example.com",
                                                "address": "12 Test Street, Mysore", "items": [{"product_id": product["id"], "qty": 2}]})


class TestPayments:
    def test_config_disabled(self):
        r = requests.get(f"{API}/payments/config")
        assert r.status_code == 200
        assert r.json() == {"enabled": False, "key_id": None}

    def test_verify_400_when_disabled(self):
        r = requests.post(f"{API}/payments/verify", json={"order_id": "x", "razorpay_order_id": "y", "razorpay_payment_id": "z", "razorpay_signature": "s"})
        assert r.status_code == 400
        assert "not enabled" in r.json()["detail"]

    def test_order_pay_later(self, product):
        r = place(product)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["payment"] == "pay_later"
        assert d["order_number"].startswith("AO-")
        price = product.get("sale_price") or product["price"]
        assert d["total"] == price * 2
        t = requests.get(f"{API}/track/{d['order_number']}").json()
        assert t["public_status"] == "Placed"
        assert t["payment_status"] == "pay_later"
        assert [s["status"] for s in t["steps"]] == ["Placed"]

    def test_order_validation(self, product):
        r = requests.post(f"{API}/orders", json={"name": "T", "phone": "1", "address": "x", "items": [{"product_id": product["id"], "qty": 1}]})
        assert r.status_code == 422
        r = requests.post(f"{API}/orders", json={"name": "TEST_x", "phone": "9876543210", "address": "Some address", "items": []})
        assert r.status_code == 400


class TestActivity:
    def test_requires_auth(self):
        assert requests.get(f"{API}/activity").status_code in (401, 403)

    def test_full_live_flow(self, admin_token, mfr, product):
        d = place(product, "TEST_Live Buyer").json()
        on, num = d["order_id"], d["order_number"]
        # admin activity shows Placed
        act = requests.get(f"{API}/activity", headers=H(admin_token)).json()
        assert len(act) <= 15
        assert any(a["order_number"] == num and a["entry"]["status"] == "Placed" for a in act)
        assert "_id" not in act[0]
        # unread count
        assert requests.get(f"{API}/orders/unread", headers=H(admin_token)).json()["count"] >= 1
        # manufacturer activity empty for this order before assign
        ma = requests.get(f"{API}/activity", headers=H(mfr["token"])).json()
        assert not any(a["order_number"] == num for a in ma)
        # assign
        r = requests.post(f"{API}/orders/{on}/assign", headers=H(admin_token), json={"manufacturer_id": mfr["id"]})
        assert r.status_code == 200
        ma = requests.get(f"{API}/activity", headers=H(mfr["token"])).json()
        assert any(a["order_number"] == num and a["entry"]["status"] == "Assigned" for a in ma)
        assert requests.get(f"{API}/orders/unread", headers=H(mfr["token"])).json()["count"] >= 1
        # manufacturer can't post Weaving before accepting
        r = requests.post(f"{API}/orders/{on}/updates", headers=H(mfr["token"]), json={"status": "Weaving"})
        assert r.status_code == 400
        assert requests.post(f"{API}/orders/{on}/updates", headers=H(mfr["token"]), json={"status": "Accepted"}).status_code == 200
        o = requests.post(f"{API}/orders/{on}/updates", headers=H(mfr["token"]), json={"status": "Weaving", "note": "Loom started"}).json()
        # manufacturer can't post Delivered
        assert requests.post(f"{API}/orders/{on}/updates", headers=H(mfr["token"]), json={"status": "Delivered"}).status_code == 400
        act = requests.get(f"{API}/activity", headers=H(admin_token)).json()
        assert any(a["order_number"] == num and a["entry"]["status"] == "Weaving" and a["entry"]["by_role"] == "manufacturer" for a in act)
        # customer still sees Placed (unconfirmed)
        assert requests.get(f"{API}/track/{num}").json()["public_status"] == "Placed"
        weave = [e for e in o["timeline"] if e["status"] == "Weaving"][0]
        acc = [e for e in o["timeline"] if e["status"] == "Accepted"][0]
        r = requests.post(f"{API}/orders/{on}/confirm/{weave['id']}", headers=H(admin_token))
        assert r.status_code == 200
        t = requests.get(f"{API}/track/{num}").json()
        assert t["public_status"] == "Weaving"
        assert [s["status"] for s in t["steps"]] == ["Placed", "Accepted", "Weaving"]
        # confirming older entry must not regress
        requests.post(f"{API}/orders/{on}/confirm/{acc['id']}", headers=H(admin_token))
        assert requests.get(f"{API}/track/{num}").json()["public_status"] == "Weaving"

    def test_track_404_and_case(self, product):
        assert requests.get(f"{API}/track/AO-000000X").status_code == 404
        d = place(product).json()
        assert requests.get(f"{API}/track/{d['order_number'].lower()}").status_code == 200
