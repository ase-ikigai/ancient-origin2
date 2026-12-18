# Ancient Origin backend regression tests: catalogue, crafts, admin-only auth, products, orders, uploads
import os
import io
import json
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"
# The admin is the account named by ADMIN_EMAIL/ADMIN_PASSWORD on the server; set the same values here.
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


# --- Crafts
class TestCrafts:
    def test_list(self):
        d = requests.get(f"{API}/categories").json()
        assert [c["slug"] for c in d] == ["saree", "handloom", "leather", "jacket", "blue-pottery"]
        assert all(c["intro"] and c["steps"] and c["care"] for c in d)

    def test_detail_and_404(self):
        assert requests.get(f"{API}/categories/leather").json()["name"] == "Leather goods"
        assert requests.get(f"{API}/categories/nope").status_code == 404

    def test_edit_admin_only(self, admin_token):
        assert requests.patch(f"{API}/admin/categories/jacket", json={"tagline": "x"}).status_code == 401
        old = requests.get(f"{API}/categories/jacket").json()["tagline"]
        r = requests.patch(f"{API}/admin/categories/jacket", headers=H(admin_token), json={"tagline": "TEST tagline"})
        assert r.status_code == 200 and r.json()["tagline"] == "TEST tagline"
        requests.patch(f"{API}/admin/categories/jacket", headers=H(admin_token), json={"tagline": old})

    def test_category_filter(self, admin_token):
        r = requests.post(f"{API}/portal/products", headers=H(admin_token),
                          json={"name": "TEST_Mojari", "category": "leather", "origin": "jaipur", "materials": "Camel leather", "size": "UK 6-10", "price": 2450})
        assert r.status_code == 200 and r.json()["materials"] == "Camel leather" and r.json()["origin"] == "Jaipur"
        pid = r.json()["id"]
        leather = requests.get(f"{API}/products", params={"category": "leather"}).json()
        assert any(p["id"] == pid for p in leather) and all(p["category"] == "leather" for p in leather)
        assert "Jaipur" in requests.get(f"{API}/origins", params={"category": "leather"}).json()
        requests.delete(f"{API}/portal/products/{pid}", headers=H(admin_token))

    def test_bad_category_rejected(self, admin_token):
        r = requests.post(f"{API}/portal/products", headers=H(admin_token), json={"name": "TEST_bad", "category": "spices", "origin": "Goa", "price": 10})
        assert r.status_code == 422


# --- Auth
class TestAuth:
    def test_login_ok(self, admin_token):
        r = requests.get(f"{API}/auth/me", headers=H(admin_token))
        assert r.status_code == 200 and r.json()["role"] == "admin" and "password_hash" not in r.json()

    def test_wrong_password_rejected(self):
        r = requests.post(f"{API}/auth/login", json={**ADMIN, "password": ADMIN["password"] + "x"})
        assert r.status_code == 401

    def test_customer_cannot_use_portal(self):
        email = f"test_cust_{uuid.uuid4().hex[:6]}@example.com"
        reg = requests.post(f"{API}/auth/register", json={"name": "TEST Shopper", "email": email, "password": "Shopper123"})
        assert reg.status_code == 200
        assert requests.post(f"{API}/auth/login", json={"email": email, "password": "Shopper123", "role": "admin"}).status_code == 401
        assert requests.post(f"{API}/auth/login", json={"email": email, "password": "Shopper123"}).status_code == 200
        assert requests.get(f"{API}/portal/products", headers=H(reg.json()["token"])).status_code == 403

    def test_setup_and_manufacturer_routes_gone(self, admin_token):
        assert requests.get(f"{API}/portal/setup").status_code in (404, 405)
        assert requests.get(f"{API}/admin/manufacturers", headers=H(admin_token)).status_code in (404, 405)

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
        assert requests.get(f"{API}/track/{on.lower()}").json()["public_status"] == "Placed"
        orders = requests.get(f"{API}/orders", headers=H(admin_token)).json()
        o = next(x for x in orders if x["order_number"] == on)
        oid = o["id"]
        assert o["unread_admin"] is True
        for status in ("Confirmed", "Making", "Dispatched"):
            r = requests.post(f"{API}/orders/{oid}/updates", headers=H(admin_token), json={"status": status, "note": "TEST"})
            assert r.status_code == 200 and r.json()["public_status"] == status
        assert requests.get(f"{API}/track/{on}").json()["public_status"] == "Dispatched"
        bad = requests.post(f"{API}/orders/{oid}/updates", headers=H(admin_token), json={"status": "Bogus"})
        assert bad.status_code == 400

    def test_order_validation(self):
        out = requests.get(f"{API}/products", params={"section": "out"}).json()[0]
        r = requests.post(f"{API}/orders", json={"name": "TEST_x", "phone": "9876543210", "address": "Some address", "items": [{"product_id": out["id"], "qty": 1}]})
        assert r.status_code == 400
        r = requests.post(f"{API}/orders", json={"name": "TEST_x", "phone": "9876543210", "address": "Some address", "items": []})
        assert r.status_code == 400
        assert requests.get(f"{API}/track/AO-000000").status_code == 404
