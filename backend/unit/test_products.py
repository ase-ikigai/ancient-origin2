"""Catalogue: browsing, categories, private fields, staff editing, approvals, uploads, demo items."""
import pytest

import server
from conftest import make_product, run


def names(r):
    return [p["name"] for p in r.json()]


def test_public_listing_hides_owner_only_fields(client, db):
    make_product(db)
    p = client.get("/api/products").json()[0]
    assert "cost_price" not in p and "_id" not in p
    assert "cost_price" not in client.get("/api/products/p1").json()


def test_sections_filters_and_sorting(client, db):
    make_product(db, id="a", name="Old silk", category="saree", origin="Mysore", price=5000, created_at="2020-01-01T00:00:00+00:00")
    make_product(db, id="b", name="New vase", is_new=True, price=900)
    make_product(db, id="c", name="Sale cuff", category="jewellery", price=2000, sale_price=1500)
    make_product(db, id="d", name="Gone bag", category="leather", origin="Jodhpur", in_stock=False)
    make_product(db, id="e", name="Tee", category="apparel", origin="")
    make_product(db, id="f", name="Hidden", status="pending")
    assert set(names(client.get("/api/products"))) == {"Old silk", "New vase", "Sale cuff", "Gone bag"}
    assert "Old silk" not in names(client.get("/api/products", params={"section": "fresh"}))
    assert names(client.get("/api/products", params={"section": "clearance"})) == ["Sale cuff"]
    assert names(client.get("/api/products", params={"section": "out"})) == ["Gone bag"]
    assert names(client.get("/api/products", params={"section": "other"})) == ["Tee"]
    assert names(client.get("/api/products", params={"origin": " mysore "})) == ["Old silk"]
    assert names(client.get("/api/products", params={"category": "jewellery"})) == ["Sale cuff"]
    assert len(names(client.get("/api/products", params={"category": "shoes"}))) == 4  # unknown category is ignored
    assert names(client.get("/api/products", params={"sort": "price_asc"}))[0] == "New vase"
    assert names(client.get("/api/products", params={"sort": "price_desc"}))[0] == "Old silk"
    assert names(client.get("/api/products", params={"sort": "newest"}))[-1] == "Old silk"


def test_origins_and_categories_list_only_live_items(client, db):
    make_product(db, id="a", origin="Jaipur", category="pottery")
    make_product(db, id="b", origin="Mysore", category="saree", status="pending")
    make_product(db, id="c", origin="", category="apparel")
    assert client.get("/api/origins").json() == ["Jaipur"]
    assert client.get("/api/categories").json() == ["pottery"]


def test_unknown_or_pending_product_is_404(client, db):
    make_product(db, id="p", status="pending")
    assert client.get("/api/products/p").status_code == 404
    assert client.get("/api/products/nope").status_code == 404


def test_portal_origins_include_the_defaults(client, db, maker):
    make_product(db, origin="Jodhpur")
    got = client.get("/api/portal/origins", headers=maker).json()
    assert "Jodhpur" in got and "Kanchipuram" in got and got == sorted(got)


# ---------- staff editing ----------
def test_admin_adds_a_live_item_and_sees_its_cost(client, admin):
    r = client.post("/api/portal/products", headers=admin, json={"name": "Brass diya", "category": "decor", "origin": " moradabad ", "price": 1490, "cost_price": 894, "sku": " 00123 "})
    assert r.status_code == 200
    p = r.json()
    assert (p["status"], p["origin"], p["sku"], p["cost_price"]) == ("approved", "Moradabad", "00123", 894)
    assert client.get("/api/portal/products", headers=admin).json()[0]["cost_price"] == 894


def test_maker_items_wait_for_approval_and_never_carry_cost(client, db, maker):
    r = client.post("/api/portal/products", headers=maker, json={"name": "Jamdani", "origin": "Bishnupur", "price": 3950, "cost_price": 1})
    assert r.json()["status"] == "pending" and "cost_price" not in r.json()
    assert run(db.products.find_one({"name": "Jamdani"}))["cost_price"] is None
    assert all("cost_price" not in p for p in client.get("/api/portal/products", headers=maker).json())


def test_create_validates_region_and_category(client, admin):
    assert client.post("/api/portal/products", headers=admin, json={"name": "Silk", "category": "saree", "origin": "", "price": 10}).status_code == 422
    assert client.post("/api/portal/products", headers=admin, json={"name": "Silk", "category": "shoes", "origin": "A", "price": 10}).status_code == 422
    r = client.post("/api/portal/products", headers=admin, json={"name": "Tee", "category": "apparel", "origin": "Jaipur", "price": 10})
    assert r.json()["origin"] == ""


def test_admin_patch_covers_every_field_rule(client, db, admin):
    make_product(db)
    url = "/api/portal/products/p1"
    assert client.patch(url, headers=admin, json={"price": 0}).status_code == 400
    assert client.patch(url, headers=admin, json={"cost_price": -1}).status_code == 400
    assert client.patch(url, headers=admin, json={"category": "shoes"}).status_code == 422
    assert client.patch(url, headers=admin, json={"origin": ""}).status_code == 422
    p = client.patch(url, headers=admin, json={"sale_price": 800, "cost_price": 500, "sku": "  AO-9  ", "origin": " jaipur "}).json()
    assert (p["sale_price"], p["cost_price"], p["sku"], p["origin"]) == (800, 500, "AO-9", "Jaipur")
    p = client.patch(url, headers=admin, json={"clear_sale": True, "clear_cost": True}).json()
    assert p["sale_price"] is None and p["cost_price"] is None
    p = client.patch(url, headers=admin, json={"category": "apparel"}).json()
    assert p["origin"] == ""
    assert client.patch(url, headers=admin, json={}).status_code == 200
    assert client.patch("/api/portal/products/nope", headers=admin, json={}).status_code == 404


def test_makers_may_only_toggle_stock_on_their_own_items(client, db, maker):
    make_product(db, id="mine", created_by="studio")
    make_product(db, id="theirs", created_by="owner")
    p = client.patch("/api/portal/products/mine", headers=maker, json={"in_stock": False, "price": 1, "cost_price": 1}).json()
    assert p["in_stock"] is False and p["price"] == 1000 and "cost_price" not in p
    assert client.patch("/api/portal/products/theirs", headers=maker, json={"in_stock": False}).status_code == 403


def test_delete_rules(client, db, admin, maker):
    make_product(db, id="mine", created_by="studio")
    make_product(db, id="theirs", created_by="owner")
    assert client.delete("/api/portal/products/mine", headers=maker).json() == {"deleted": False, "in_stock": False}
    assert client.delete("/api/portal/products/theirs", headers=maker).status_code == 403
    assert client.delete("/api/portal/products/theirs", headers=admin).json() == {"deleted": True}
    assert client.delete("/api/portal/products/theirs", headers=admin).status_code == 404


def test_approve_and_reject(client, db, admin):
    make_product(db, id="p", status="pending")
    assert client.post("/api/admin/products/p/approve", headers=admin, json={"approve": True}).status_code == 200
    assert client.get("/api/products/p").status_code == 200
    client.post("/api/admin/products/p/approve", headers=admin, json={"approve": False})
    assert client.get("/api/products/p").status_code == 404
    assert client.post("/api/admin/products/none/approve", headers=admin, json={"approve": True}).status_code == 404


# ---------- uploads ----------
def test_upload_and_serve_an_image(client, maker):
    r = client.post("/api/upload", headers=maker, files={"file": ("vase.JPG", b"\xff\xd8jpeg", "image/jpeg")})
    url = r.json()["url"]
    got = client.get(url)
    assert got.status_code == 200 and got.content == b"\xff\xd8jpeg" and got.headers["content-type"] == "image/jpeg"


@pytest.mark.parametrize("name,data,msg", [("x.exe", b"1", "not allowed"), ("x.png", b"", "empty"), ("x.png", b"0" * (5 * 1024 * 1024 + 1), "too large")])
def test_upload_rejects_bad_files(client, maker, name, data, msg):
    r = client.post("/api/upload", headers=maker, files={"file": (name, data, "application/octet-stream")})
    assert r.status_code == 400 and msg in r.json()["detail"]


def test_old_uploads_on_disk_are_still_served(client, tmp_path):
    (tmp_path / "old.png").write_bytes(b"png")
    assert client.get("/api/uploads/old.png").content == b"png"
    assert client.get("/api/uploads/missing.png").status_code == 404


# ---------- demo catalogue ----------
def test_demo_seeds_once_and_can_be_cleared_and_restored(client, db, admin):
    run(server.seed_demo_once())
    run(server.seed_demo_once())
    assert run(db.products.count_documents({"demo": True})) == len(server.DEMO)
    assert client.get("/api/products").json()[0]["name"] == "Banarasi Silk Saree"
    assert client.delete("/api/admin/demo", headers=admin).json() == {"removed": len(server.DEMO)}
    assert client.post("/api/admin/demo", headers=admin).json() == {"added": len(server.DEMO)}
    assert client.post("/api/admin/demo", headers=admin).json() == {"added": 0}


def test_helpers():
    assert server.clean_origin("  kanchi   puram ") == "Kanchi Puram"
    assert server.clean_origin(None) == ""
