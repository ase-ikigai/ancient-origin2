"""Catalogue: browsing, categories, private fields, staff editing, approvals, uploads, demo items."""
import pytest

import server
from conftest import make_category, make_product, run


def names(r):
    return [p["name"] for p in r.json()]


def test_public_listing_hides_owner_only_fields(client, db):
    make_product(db)
    p = client.get("/api/products").json()[0]
    assert "cost_price" not in p and "_id" not in p
    assert "cost_price" not in client.get("/api/products/p1").json()


def test_sections_filters_and_sorting(client, db):
    make_category(db, "textiles")
    make_category(db, "saree", parent="textiles")
    make_category(db, "jewellery")
    make_product(db, id="a", name="Old silk", category_id="saree", origin="Mysore", price=5000, created_at="2020-01-01T00:00:00+00:00")
    make_product(db, id="b", name="New vase", is_new=True, price=900)
    make_product(db, id="c", name="Sale cuff", category_id="jewellery", price=2000, sale_price=1500)
    make_product(db, id="d", name="Gone bag", category_id=None, origin="Jodhpur", in_stock=False)
    make_product(db, id="f", name="Hidden", status="pending")
    assert set(names(client.get("/api/products"))) == {"Old silk", "New vase", "Sale cuff", "Gone bag"}
    assert "Old silk" not in names(client.get("/api/products", params={"section": "fresh"}))
    assert names(client.get("/api/products", params={"section": "clearance"})) == ["Sale cuff"]
    assert names(client.get("/api/products", params={"section": "out"})) == ["Gone bag"]
    assert names(client.get("/api/products", params={"origin": " mysore "})) == ["Old silk"]
    # A shelf includes everything filed in its subcategories
    assert names(client.get("/api/products", params={"category": "textiles"})) == ["Old silk"]
    assert names(client.get("/api/products", params={"category": "jewellery"})) == ["Sale cuff"]
    assert names(client.get("/api/products", params={"category": "nothing"})) == []
    assert names(client.get("/api/products", params={"sort": "price_asc"}))[0] == "New vase"
    assert names(client.get("/api/products", params={"sort": "price_desc"}))[0] == "Old silk"
    assert names(client.get("/api/products", params={"sort": "newest"}))[-1] == "Old silk"


def test_origins_list_only_live_items(client, db):
    make_product(db, id="a", origin="Jaipur")
    make_product(db, id="b", origin="Mysore", status="pending")
    make_product(db, id="c", origin="")
    assert client.get("/api/origins").json() == ["Jaipur"]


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


def test_create_checks_the_category_and_allows_no_region(client, db, admin):
    make_category(db, "saree")
    assert client.post("/api/portal/products", headers=admin, json={"name": "Silk", "category_id": "gone", "price": 10}).status_code == 422
    r = client.post("/api/portal/products", headers=admin, json={"name": "Silk", "category_id": "saree", "origin": "", "price": 10})
    assert r.status_code == 200 and r.json()["category_id"] == "saree" and r.json()["origin"] == ""
    assert client.post("/api/portal/products", headers=admin, json={"name": "Loose", "price": 10}).json()["category_id"] is None


def test_admin_patch_covers_every_field_rule(client, db, admin):
    make_category(db, "jewellery")
    make_product(db)
    url = "/api/portal/products/p1"
    assert client.patch(url, headers=admin, json={"price": 0}).status_code == 400
    assert client.patch(url, headers=admin, json={"cost_price": -1}).status_code == 400
    assert client.patch(url, headers=admin, json={"category_id": "gone"}).status_code == 422
    p = client.patch(url, headers=admin, json={"sale_price": 800, "cost_price": 500, "sku": "  AO-9  ", "origin": " jaipur ", "category_id": "jewellery"}).json()
    assert (p["sale_price"], p["cost_price"], p["sku"], p["origin"], p["category_id"]) == (800, 500, "AO-9", "Jaipur", "jewellery")
    p = client.patch(url, headers=admin, json={"clear_sale": True, "clear_cost": True, "clear_category": True}).json()
    assert p["sale_price"] is None and p["cost_price"] is None and p["category_id"] is None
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
    run(server.seed_categories_once())
    run(server.seed_demo_once())
    run(server.seed_demo_once())
    assert run(db.products.count_documents({"demo": True})) == len(server.DEMO)
    first = client.get("/api/products").json()[0]
    assert first["name"] == "Banarasi Silk Saree"
    paths = {v: k for k, v in run(server.category_paths()).items()}
    assert paths[first["category_id"]] == "Handloom/Textiles > Sarees > Banaras > Banaras silk"
    assert all(p["category_id"] for p in client.get("/api/products").json())
    assert client.delete("/api/admin/demo", headers=admin).json() == {"removed": len(server.DEMO)}
    assert client.post("/api/admin/demo", headers=admin).json() == {"added": len(server.DEMO)}
    assert client.post("/api/admin/demo", headers=admin).json() == {"added": 0}


def test_helpers():
    assert server.clean_origin("  kanchi   puram ") == "Kanchi Puram"
    assert server.clean_origin(None) == ""


# ---------- the category tree ----------
def tree(client):
    return {c["name"]: c for c in client.get("/api/categories").json()}


def test_seeded_tree_follows_the_owners_list(client, db):
    run(server.seed_categories_once())
    run(server.seed_categories_once())
    t = tree(client)
    paths = run(server.category_paths())
    for p in ["Wooden handicrafts", "Handloom/Textiles > Sarees > Kanjeevaram > Pure Zari", "Handloom/Textiles > Blouse Material > Tussar Silk",
              "Jewellery > Bangles", "Leather Works > Potli bags", "Home Décor/Linen > Jaipuri Razai", "Meenakari Arts & Crafts"]:
        assert p in paths
    tops = [c["name"] for c in client.get("/api/categories").json() if c["parent_id"] is None]
    assert tops[:4] == ["Wooden handicrafts", "Perfumery and Agarbathi", "Bidriware", "Handloom/Textiles"]


def test_seeding_files_existing_products(client, db):
    make_product(db, id="old", category="saree")
    run(db.products.update_one({"id": "old"}, {"$unset": {"category_id": ""}}))
    make_product(db, id="tee", category="apparel")
    run(db.products.update_one({"id": "tee"}, {"$unset": {"category_id": ""}}))
    run(server.seed_categories_once())
    paths = {v: k for k, v in run(server.category_paths()).items()}
    old = run(db.products.find_one({"id": "old"}))
    assert paths[old["category_id"]] == "Handloom/Textiles > Sarees" and "category" not in old
    assert run(db.products.find_one({"id": "tee"}))["category_id"] is None


def test_counts_cover_live_pieces_only(client, db):
    make_category(db, "jewellery")
    make_product(db, id="a", category_id="jewellery")
    make_product(db, id="b", category_id="jewellery", status="pending")
    make_product(db, id="c", category_id=None)
    assert tree(client)["Jewellery"]["count"] == 1


def test_owner_builds_renames_moves_and_reorders(client, db, admin):
    r = client.post("/api/admin/categories", headers=admin, json={"name": "  Wooden   handicrafts "})
    wood = r.json()
    assert wood["name"] == "Wooden handicrafts" and wood["position"] == 0
    assert client.post("/api/admin/categories", headers=admin, json={"name": "wooden HANDICRAFTS"}).status_code == 409
    toys = client.post("/api/admin/categories", headers=admin, json={"name": "Toys"}).json()
    assert toys["position"] == 1
    board = client.post("/api/admin/categories", headers=admin, json={"name": "Board games", "parent_id": toys["id"]}).json()
    assert board["parent_id"] == toys["id"]
    assert client.post("/api/admin/categories", headers=admin, json={"name": "X", "parent_id": "gone"}).status_code == 422

    assert client.patch(f"/api/admin/categories/{board['id']}", headers=admin, json={"name": "Board Games"}).json()["name"] == "Board Games"
    moved = client.patch(f"/api/admin/categories/{board['id']}", headers=admin, json={"parent_id": wood["id"]}).json()
    assert moved["parent_id"] == wood["id"]
    assert client.patch(f"/api/admin/categories/{wood['id']}", headers=admin, json={"parent_id": board["id"]}).status_code == 400
    assert client.patch(f"/api/admin/categories/{wood['id']}", headers=admin, json={"parent_id": "gone"}).status_code == 422
    top = client.patch(f"/api/admin/categories/{board['id']}", headers=admin, json={"to_top": True}).json()
    assert top["parent_id"] is None and top["position"] == 2
    assert client.patch(f"/api/admin/categories/{board['id']}", headers=admin, json={"parent_id": None}).json()["parent_id"] is None
    assert client.patch("/api/admin/categories/gone", headers=admin, json={"name": "x"}).status_code == 404

    assert client.post(f"/api/admin/categories/{toys['id']}/move", headers=admin, json={"direction": "up"}).json() == {"ok": True}
    assert [c["name"] for c in client.get("/api/categories").json() if c["parent_id"] is None] == ["Toys", "Wooden handicrafts", "Board Games"]
    client.post(f"/api/admin/categories/{toys['id']}/move", headers=admin, json={"direction": "up"})  # already first: no change
    client.post(f"/api/admin/categories/{board['id']}/move", headers=admin, json={"direction": "down"})  # already last
    assert [c["name"] for c in client.get("/api/categories").json() if c["parent_id"] is None] == ["Toys", "Wooden handicrafts", "Board Games"]
    assert client.post("/api/admin/categories/gone/move", headers=admin, json={"direction": "up"}).status_code == 404
    assert client.post(f"/api/admin/categories/{toys['id']}/move", headers=admin, json={"direction": "sideways"}).status_code == 422


def test_deleting_moves_pieces_up_and_protects_subcategories(client, db, admin):
    make_category(db, "home", "Home")
    make_category(db, "rugs", "Rugs", parent="home")
    make_product(db, id="r", category_id="rugs")
    assert client.delete("/api/admin/categories/home", headers=admin).status_code == 409
    assert client.delete("/api/admin/categories/rugs", headers=admin).json() == {"moved": 1}
    assert run(db.products.find_one({"id": "r"}))["category_id"] == "home"
    assert client.delete("/api/admin/categories/rugs", headers=admin).status_code == 404


def test_owner_picks_from_the_suggestions(client, db, admin, maker):
    got = client.get("/api/admin/suggestions", headers=admin).json()
    assert got["states"] == server.STATES
    assert ["Handloom/Textiles", "Sarees", "Banaras"] in got["categories"] and ["Bidriware"] in got["categories"]
    make_category(db, "tex", "handloom/textiles")
    r = client.post("/api/admin/categories/suggested", headers=admin, json={"path": ["Handloom/Textiles", "Sarees", "Banaras"]})
    assert r.status_code == 200 and r.json()["name"] == "Banaras"
    # The level already there is used, the missing one is added, and choosing it again adds nothing
    assert set(run(server.category_paths())) == {"handloom/textiles", "handloom/textiles > Sarees", "handloom/textiles > Sarees > Banaras"}
    again = client.post("/api/admin/categories/suggested", headers=admin, json={"path": ["Handloom/Textiles", "Sarees", "Banaras"]})
    assert again.json()["id"] == r.json()["id"] and run(db.categories.count_documents({})) == 3
    for bad in (["Made up"], []):
        assert client.post("/api/admin/categories/suggested", headers=admin, json={"path": bad}).status_code == 422
    assert client.get("/api/admin/suggestions", headers=maker).status_code == 403
    assert client.post("/api/admin/categories/suggested", headers=maker, json={"path": ["Bidriware"]}).status_code == 403


def test_only_the_owner_edits_categories(client, maker):
    assert client.post("/api/admin/categories", headers=maker, json={"name": "X"}).status_code == 403


# ---------- states ----------
@pytest.fixture
def states(db):
    run(server.seed_states_once())


def test_states_list_every_state_with_its_live_count(client, db, states):
    make_product(db, id="a", state="Rajasthan")
    make_product(db, id="b", state="Rajasthan")
    make_product(db, id="c", state="Kerala", status="pending")
    make_product(db, id="d", state="")
    got = client.get("/api/states").json()
    assert len(got) == len(server.STATES) and [s["name"] for s in got] == sorted(server.STATES, key=str.lower)
    counts = {s["name"]: s["count"] for s in got}
    assert (counts["Rajasthan"], counts["Kerala"], counts["Goa"]) == (2, 0, 0)
    # Seeding happens once: a second run doesn't double the list
    run(server.seed_states_once())
    assert len(client.get("/api/states").json()) == len(server.STATES)


def test_products_filter_by_state(client, db, states):
    make_product(db, id="a", name="Cuff", state="Rajasthan")
    make_product(db, id="b", name="Saree", state="Tamil Nadu")
    assert names(client.get("/api/products", params={"state": " rajasthan "})) == ["Cuff"]
    assert names(client.get("/api/products", params={"state": "Atlantis"})) == []


def test_admin_labels_a_state_and_only_listed_states_are_accepted(client, db, admin, states):
    r = client.post("/api/portal/products", headers=admin, json={"name": "Cuff", "state": "  tamil   NADU ", "price": 10})
    assert r.json()["state"] == "Tamil Nadu"
    pid = r.json()["id"]
    assert client.post("/api/portal/products", headers=admin, json={"name": "Cuff", "state": "Atlantis", "price": 10}).status_code == 422
    assert client.post("/api/portal/products", headers=admin, json={"name": "Cuff", "price": 10}).json()["state"] == ""
    assert client.patch(f"/api/portal/products/{pid}", headers=admin, json={"state": "goa"}).json()["state"] == "Goa"
    assert client.patch(f"/api/portal/products/{pid}", headers=admin, json={"state": "Narnia"}).status_code == 422
    assert client.patch(f"/api/portal/products/{pid}", headers=admin, json={"state": ""}).json()["state"] == ""


def test_owner_adds_renames_and_removes_states(client, db, admin, maker, states):
    # Only the owner edits the list
    assert client.post("/api/admin/states", headers=maker, json={"name": "Kutch"}).status_code == 403
    r = client.post("/api/admin/states", headers=admin, json={"name": "  Kutch   Region "})
    assert r.status_code == 200 and r.json()["name"] == "Kutch Region"
    sid = r.json()["id"]
    assert client.post("/api/admin/states", headers=admin, json={"name": "kutch region"}).status_code == 409
    assert client.post("/api/admin/states", headers=admin, json={"name": "   "}).status_code == 422
    # A new state can be used straight away
    make_product(db, id="a", name="Rogan cloth", state="Kutch Region")
    assert names(client.get("/api/products", params={"state": "kutch region"})) == ["Rogan cloth"]
    # Renaming carries its pieces along; renaming onto another state is refused, a case change is fine
    assert client.patch(f"/api/admin/states/{sid}", headers=admin, json={"name": "Goa"}).status_code == 409
    assert client.patch(f"/api/admin/states/{sid}", headers=admin, json={"name": "KUTCH REGION"}).json()["name"] == "KUTCH REGION"
    assert client.patch(f"/api/admin/states/{sid}", headers=admin, json={"name": "Kachchh"}).json()["name"] == "Kachchh"
    assert run(db.products.find_one({"id": "a"}))["state"] == "Kachchh"
    assert client.patch("/api/admin/states/nope", headers=admin, json={"name": "X"}).status_code == 404
    # Removing it keeps the piece in the store, without a state
    assert client.delete(f"/api/admin/states/{sid}", headers=admin).json() == {"ok": True, "unfiled": 1}
    assert run(db.products.find_one({"id": "a"}))["state"] == ""
    assert "Kachchh" not in [s["name"] for s in client.get("/api/states").json()]
    assert client.delete(f"/api/admin/states/{sid}", headers=admin).status_code == 404


# ---------- company details ----------
def test_owner_sets_the_company_details(client, db, admin, maker):
    assert client.get("/api/brand").json() == server.BRAND
    logo = client.post("/api/upload", headers=admin, files={"file": ("logo.png", b"png", "image/png")}).json()["url"]
    r = client.patch("/api/admin/brand", headers=admin, json={"name": "  Rang   Crafts ", "logo_url": logo, "email": "hello@example.com", "address": " Sample Road\nJaipur "})
    assert r.status_code == 200
    assert client.get("/api/brand").json() == {**server.BRAND, "name": "Rang Crafts", "logo_url": logo, "email": "hello@example.com", "address": "Sample Road\nJaipur"}
    # Only what's sent changes, and the logo and line can be cleared
    assert client.patch("/api/admin/brand", headers=admin, json={"logo_url": "", "tagline": ""}).json()["logo_url"] == ""
    assert client.patch("/api/admin/brand", headers=admin, json={}).json()["name"] == "Rang Crafts"
    # The theme is the shop's, for everyone who visits
    client.patch("/api/admin/brand", headers=admin, json={"theme": "festive"})
    assert client.get("/api/brand").json()["theme"] == "festive"
    for bad in ({"name": "  "}, {"name": "x" * 41}, {"email": "nope"}, {"logo_url": "https://elsewhere.example/x.png"}, {"theme": "spooky"}):
        assert client.patch("/api/admin/brand", headers=admin, json=bad).status_code == 422
    assert client.patch("/api/admin/brand", headers=maker, json={"name": "X"}).status_code == 403
