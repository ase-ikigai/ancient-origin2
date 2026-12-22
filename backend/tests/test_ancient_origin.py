# Ancient Origin backend regression tests: catalogue, auth, products, orders, uploads, AI
import os
import io
import json
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"
# The store has no seeded admin any more: the owner claims it through /portal/setup. Point these
# at that account with ADMIN_EMAIL/ADMIN_PASSWORD; without them the admin tests skip rather than
# claim the store themselves, which would lock the owner out.
ADMIN = {"email": os.environ.get("ADMIN_EMAIL", ""), "password": os.environ.get("ADMIN_PASSWORD", ""), "role": "admin"}
STATE = {}


def H(tok):
    return {"Authorization": f"Bearer {tok}"}


@pytest.fixture(scope="module")
def admin_token():
    r = requests.post(f"{API}/auth/login", json=ADMIN)
    if r.status_code != 200:
        pytest.skip(f"admin login failed {r.status_code} {r.text}")
    return r.json()["token"]


# --- Catalogue
# The store ships empty now, so these check each section's filter against whatever the owner
# has actually added rather than against demo sarees. A section with nothing in it is not a
# failure; the assertions below only have to hold for the rows that come back.
class TestCatalogue:
    def test_all_products(self):
        r = requests.get(f"{API}/products")
        assert r.status_code == 200
        d = r.json()
        assert all("_id" not in p for p in d)
        assert all(p["category"] != "apparel" for p in d)

    def test_clearance_only_sale(self):
        d = requests.get(f"{API}/products", params={"section": "clearance"}).json()
        assert all(p["sale_price"] and p["in_stock"] for p in d)

    def test_out_only_out(self):
        d = requests.get(f"{API}/products", params={"section": "out"}).json()
        assert all(p["in_stock"] is False for p in d)

    def test_fresh(self):
        d = requests.get(f"{API}/products", params={"section": "fresh"}).json()
        assert all(p["in_stock"] for p in d)

    def test_other_apparel(self):
        d = requests.get(f"{API}/products", params={"section": "other"}).json()
        assert all(p["category"] == "apparel" for p in d)

    def test_sort(self):
        eff = lambda p: p.get("sale_price") or p["price"]
        desc = [eff(p) for p in requests.get(f"{API}/products", params={"sort": "price_desc"}).json()]
        asc = [eff(p) for p in requests.get(f"{API}/products", params={"sort": "price_asc"}).json()]
        assert desc == sorted(desc, reverse=True) and asc == sorted(asc)

    def test_origin_filter(self):
        origins = requests.get(f"{API}/origins").json()
        assert isinstance(origins, list)
        if not origins:
            pytest.skip("no sarees in the store yet")
        o = origins[0]
        d = requests.get(f"{API}/products", params={"origin": o}).json()
        assert d and all(p["origin"].strip().title() == o for p in d)

    def test_origin_filter_is_case_insensitive(self):
        origins = requests.get(f"{API}/origins").json()
        if not origins:
            pytest.skip("no sarees in the store yet")
        o = origins[0]
        assert requests.get(f"{API}/products", params={"origin": o.upper()}).json() \
            == requests.get(f"{API}/products", params={"origin": o}).json()

    def test_product_detail_404(self):
        assert requests.get(f"{API}/products/nonexistent").status_code == 404


# --- First-run setup
class TestSetup:
    def test_setup_state(self):
        r = requests.get(f"{API}/portal/setup")
        assert r.status_code == 200 and isinstance(r.json()["needed"], bool)

    def test_setup_closed_once_an_admin_exists(self):
        if requests.get(f"{API}/portal/setup").json()["needed"]:
            pytest.skip("store not claimed yet")
        r = requests.post(f"{API}/portal/setup", json={"name": "Interloper", "email": "nope@example.com", "password": "Passw0rd!"})
        assert r.status_code == 409


# --- Auth
class TestAuth:
    def test_login_ok(self, admin_token):
        r = requests.get(f"{API}/auth/me", headers=H(admin_token))
        assert r.status_code == 200 and r.json()["role"] == "admin" and "password_hash" not in r.json()

    def test_wrong_role_rejected(self):
        r = requests.post(f"{API}/auth/login", json={**ADMIN, "role": "customer"})
        assert r.status_code == 401

    def test_no_token(self):
        assert requests.get(f"{API}/auth/me").status_code == 401
        assert requests.get(f"{API}/orders").status_code == 401

    def test_lockout(self):
        email = f"test_lock_{uuid.uuid4().hex[:6]}@example.com"
        codes = [requests.post(f"{API}/auth/login", json={"email": email, "password": "x", "role": "admin"}).status_code for _ in range(6)]
        # NOTE: behind k8s ingress request.client.host varies per proxy pod, so lockout may never trigger
        assert codes[:5] == [401] * 5 and codes[5] == 429, codes


# --- Products
class TestProducts:
    def test_admin_crud(self, admin_token):
        r = requests.post(f"{API}/portal/products", headers=H(admin_token),
                          json={"name": "TEST_Admin Saree", "origin": "Kanchipuram", "price": 12345, "is_new": True})
        assert r.status_code == 200 and r.json()["status"] == "approved"
        pid = r.json()["id"]
        assert requests.get(f"{API}/products/{pid}").status_code == 200
        r = requests.patch(f"{API}/portal/products/{pid}", headers=H(admin_token), json={"sale_price": 9999})
        assert r.json()["sale_price"] == 9999
        cl = requests.get(f"{API}/products", params={"section": "clearance"}).json()
        assert any(p["id"] == pid for p in cl)
        r = requests.patch(f"{API}/portal/products/{pid}", headers=H(admin_token), json={"clear_sale": True})
        assert r.json()["sale_price"] is None
        r = requests.patch(f"{API}/portal/products/{pid}", headers=H(admin_token), json={"in_stock": False})
        assert r.json()["in_stock"] is False
        out = requests.get(f"{API}/products", params={"section": "out"}).json()
        assert any(p["id"] == pid for p in out)
        assert requests.delete(f"{API}/portal/products/{pid}", headers=H(admin_token)).json()["deleted"] is True
        assert requests.get(f"{API}/products/{pid}").status_code == 404

    def test_photos_home_ticks_and_hiding(self, admin_token):
        r = requests.post(f"{API}/portal/products", headers=H(admin_token),
                          json={"name": "TEST_Photos", "price": 100, "images": ["/a.jpg", "/b.jpg"], "is_best": True})
        assert r.status_code == 200, r.text
        pid = r.json()["id"]
        try:
            assert r.json()["image_url"] == "/a.jpg"
            assert any(p["id"] == pid for p in requests.get(f"{API}/products", params={"section": "best"}).json())
            requests.patch(f"{API}/portal/products/{pid}", headers=H(admin_token), json={"in_store": False})
            assert requests.get(f"{API}/products/{pid}").status_code == 404
        finally:
            requests.delete(f"{API}/portal/products/{pid}", headers=H(admin_token))

    def test_upload(self, admin_token):
        png = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c63f8cfc0f01f0005000201a5f6a1a90000000049454e44ae426082")
        r = requests.post(f"{API}/upload", headers=H(admin_token), files={"file": ("t.png", io.BytesIO(png), "image/png")})
        assert r.status_code == 200, r.text
        url = r.json()["url"]
        g = requests.get(f"{BASE_URL}{url}")
        assert g.status_code == 200 and g.content == png
        bad = requests.post(f"{API}/upload", headers=H(admin_token), files={"file": ("t.txt", io.BytesIO(b"hi"), "text/plain")})
        assert bad.status_code == 400


# --- Orders
class TestOrders:
    def test_order_flow(self, admin_token):
        prods = requests.get(f"{API}/products", params={"section": "clearance"}).json()
        p = prods[0]
        r = requests.post(f"{API}/orders", json={"name": "TEST_Buyer", "phone": "9999999999", "address": "1 Test St",
                                                 "items": [{"product_id": p["id"], "qty": 2}]})
        assert r.status_code == 200, r.text
        on = r.json()["order_number"]
        assert r.json()["total"] == p["sale_price"] * 2
        assert requests.get(f"{API}/track/{on.lower()}").json()["public_status"] == "Order placed"
        orders = requests.get(f"{API}/orders", headers=H(admin_token)).json()
        o = next(x for x in orders if x["order_number"] == on)
        oid = o["id"]
        assert o["unread_admin"] is True
        r = requests.post(f"{API}/orders/{oid}/updates", headers=H(admin_token), json={"status": "Order approved by manufacturing", "note": "ok"})
        assert r.status_code == 200 and r.json()["public_status"] == "Order approved by manufacturing"
        assert requests.get(f"{API}/track/{on}").json()["public_status"] == "Order approved by manufacturing"
        bad = requests.post(f"{API}/orders/{oid}/updates", headers=H(admin_token), json={"status": "Bogus"})
        assert bad.status_code == 400

    def test_order_validation(self):
        out = requests.get(f"{API}/products", params={"section": "out"}).json()[0]
        r = requests.post(f"{API}/orders", json={"name": "TEST_x", "phone": "9876543210", "address": "Some address", "items": [{"product_id": out["id"], "qty": 1}]})
        assert r.status_code == 400
        r = requests.post(f"{API}/orders", json={"name": "TEST_x", "phone": "9876543210", "address": "Some address", "items": []})
        assert r.status_code == 400
        assert requests.get(f"{API}/track/AO-000000").status_code == 404


# --- AI (one call each, cost-limited)
class TestAI:
    def _collect(self, r):
        text, err = "", None
        for line in r.iter_lines(decode_unicode=True):
            if not line or not line.startswith("data: "):
                continue
            body = line[6:]
            if body == "[DONE]":
                break
            j = json.loads(body)
            err = j.get("error") or err
            text += j.get("t", "")
        return text, err

    def test_describe(self, admin_token):
        r = requests.post(f"{API}/ai/describe", headers=H(admin_token), stream=True, timeout=90,
                          json={"name": "TEST_Indigo Banarasi", "origin": "Banaras"})
        assert r.status_code == 200
        text, err = self._collect(r)
        print("DESCRIBE:", text[:200])
        assert not err and len(text) > 40

    def test_stylist(self):
        sid = f"TEST_{uuid.uuid4().hex[:10]}"
        r = requests.post(f"{API}/ai/stylist", stream=True, timeout=90, json={"session_id": sid, "message": "Suggest a saree on sale for a wedding"})
        assert r.status_code == 200
        text, err = self._collect(r)
        print("STYLIST:", text[:300])
        assert not err and "/saree/" in text
        hist = requests.get(f"{API}/ai/stylist/{sid}").json()
        assert [m["role"] for m in hist] == ["user", "assistant"]
