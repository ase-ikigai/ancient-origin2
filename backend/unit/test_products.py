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


def test_portal_origins_include_the_defaults(client, db, admin):
    make_product(db, origin="Jodhpur")
    got = client.get("/api/portal/origins", headers=admin).json()
    assert "Jodhpur" in got and "Kanchipuram" in got and got == sorted(got)


# ---------- staff editing ----------
def test_admin_adds_a_live_item_and_sees_its_cost(client, admin):
    r = client.post("/api/portal/products", headers=admin, json={"name": "Brass diya", "category": "decor", "origin": " moradabad ", "price": 1490, "cost_price": 894, "sku": " 00123 "})
    assert r.status_code == 200
    p = r.json()
    assert (p["status"], p["origin"], p["sku"], p["cost_price"]) == ("approved", "Moradabad", "00123", 894)
    assert client.get("/api/portal/products", headers=admin).json()[0]["cost_price"] == 894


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


def test_only_admins_reach_the_workspace(client, db, shopper):
    make_product(db)
    for method, url in [("get", "portal/products"), ("get", "portal/origins"), ("get", "orders"), ("get", "activity"), ("get", "orders/unread"), ("delete", "portal/products/p1")]:
        assert getattr(client, method)(f"/api/{url}", headers=shopper).status_code == 403
    assert client.post("/api/portal/products", headers=shopper, json={"name": "Silk", "price": 10}).status_code == 403
    assert client.get("/api/products/p1").status_code == 200


def test_deleting_an_item(client, db, admin):
    make_product(db)
    assert client.delete("/api/portal/products/p1", headers=admin).json() == {"deleted": True}
    assert client.delete("/api/portal/products/p1", headers=admin).status_code == 404


def test_an_item_can_be_hidden_and_put_back(client, db, admin):
    # Including one a maker had sent in before their accounts went
    make_product(db, status="pending")
    url = "/api/portal/products/p1"
    assert client.get("/api/products").json() == []
    assert client.patch(url, headers=admin, json={"in_store": True}).json()["status"] == "approved"
    assert names(client.get("/api/products")) == ["Neel Vase"]
    p = client.patch(url, headers=admin, json={"in_store": False}).json()
    assert p["status"] == "rejected" and "in_store" not in p and client.get("/api/products/p1").status_code == 404


def test_up_to_five_photographs_with_the_first_as_the_main_one(client, db, admin):
    new = {"name": "Silk", "price": 10}
    add = lambda **kw: client.post("/api/portal/products", headers=admin, json={**new, **kw})
    five = [f"/api/uploads/{n}.jpg" for n in range(5)]
    p = add(images=five).json()
    assert p["images"] == five and p["image_url"] == five[0]
    assert client.get(f"/api/products/{p['id']}").json()["images"] == five
    assert add(images=[*five, "/api/uploads/6.jpg"]).status_code == 422
    assert add(images=[""]).status_code == 422
    one = add(image_url="/demo/a.jpg").json()
    assert one["images"] == ["/demo/a.jpg"]
    url = f"/api/portal/products/{p['id']}"
    # Reordering changes the main one; other changes leave the photographs alone
    assert client.patch(url, headers=admin, json={"images": five[::-1]}).json()["image_url"] == five[4]
    assert client.patch(url, headers=admin, json={"price": 20}).json()["images"] == five[::-1]
    assert client.patch(url, headers=admin, json={"image_url": "/demo/b.jpg"}).json()["images"] == ["/demo/b.jpg"]
    gone = client.patch(url, headers=admin, json={"images": []}).json()
    assert gone["images"] == [] and gone["image_url"] == ""


def test_the_home_page_shows_what_the_owner_ticks(client, db, admin):
    make_product(db, id="a", name="Vase")
    make_product(db, id="b", name="Cuff")
    make_product(db, id="c", name="Hidden", is_best=True, status="rejected")
    client.patch("/api/portal/products/a", headers=admin, json={"is_best": True})
    client.patch("/api/portal/products/b", headers=admin, json={"is_deal": True})
    client.patch("/api/portal/products/b", headers=admin, json={"is_hot": True})
    assert names(client.get("/api/products", params={"section": "best"})) == ["Vase"]
    assert names(client.get("/api/products", params={"section": "deals"})) == ["Cuff"]
    assert names(client.get("/api/products", params={"section": "hot"})) == ["Cuff"]
    client.patch("/api/portal/products/a", headers=admin, json={"is_best": False})
    assert names(client.get("/api/products", params={"section": "best"})) == []


def test_hot_placeholders_fill_every_category(client, db, admin):
    added = run(server.add_hot_placeholders())
    assert added >= 80  # five to eight per top-level category
    hot = client.get("/api/products", params={"section": "hot"}).json()
    assert len(hot) == added
    # Every placeholder waits for a photoshoot: no price, the placeholder image, a real category to name
    assert all(p["price"] is None and p["image_url"] == "/hot-placeholder.svg" and p["category_id"] for p in hot)
    assert all(p["highlights"] == ["Photoshoot coming soon"] for p in hot)
    # They are spread across the shop, in many different categories and sub-categories
    assert len({p["category_id"] for p in hot}) >= 40
    # Adding again changes nothing, and the one-time seed is guarded both ways
    assert run(server.add_hot_placeholders()) == 0
    run(server.seed_hot_placeholders_once())
    run(server.seed_hot_placeholders_once())
    # The owner clears them all in one go once the real, photographed pieces are up, and can re-add
    assert client.delete("/api/admin/hot-placeholders", headers=admin).json()["removed"] == added
    assert client.post("/api/admin/hot-placeholders", headers=admin).json()["added"] == added


def test_demo_items_lead_the_hot_shelf(client, db, admin):
    run(server.add_demo_items())
    assert "Banarasi Silk Saree" in names(client.get("/api/products", params={"section": "hot"}))
    # Items seeded before the Hot shelf existed are flagged once, by the one-time migration
    run(db.products.update_many({"demo": True}, {"$set": {"is_hot": False}}))
    run(server.mark_demo_hot_once())
    assert "Banarasi Silk Saree" in names(client.get("/api/products", params={"section": "hot"}))
    # A second run changes nothing, so a manually un-flagged item stays off the shelf
    run(db.products.update_many({"demo": True}, {"$set": {"is_hot": False}}))
    run(server.mark_demo_hot_once())
    assert names(client.get("/api/products", params={"section": "hot"})) == []


# ---------- uploads ----------
def test_upload_and_serve_an_image(client, admin):
    r = client.post("/api/upload", headers=admin, files={"file": ("vase.JPG", b"\xff\xd8jpeg", "image/jpeg")})
    url = r.json()["url"]
    got = client.get(url)
    assert got.status_code == 200 and got.content == b"\xff\xd8jpeg" and got.headers["content-type"] == "image/jpeg"


@pytest.mark.parametrize("name,data,msg", [("x.exe", b"1", "not allowed"), ("x.png", b"", "empty"), ("x.png", b"0" * (5 * 1024 * 1024 + 1), "too large")])
def test_upload_rejects_bad_files(client, admin, name, data, msg):
    r = client.post("/api/upload", headers=admin, files={"file": (name, data, "application/octet-stream")})
    assert r.status_code == 400 and msg in r.json()["detail"]


def test_a_video_is_kept_and_sent_a_part_at_a_time(client, admin, monkeypatch):
    film = bytes(range(100))
    monkeypatch.setattr(server, "MAX_SIZE", 50)  # photographs have a limit of their own
    url = client.post("/api/upload", headers=admin, files={"file": ("loom.MP4", film, "video/mp4")}).json()["url"]
    whole = client.get(url)
    assert whole.content == film and whole.headers["content-type"] == "video/mp4" and whole.headers["accept-ranges"] == "bytes"
    for wanted, first, last in (("bytes=0-1", 0, 1), ("bytes=90-", 90, 99), ("bytes=95-400", 95, 99), ("bytes=-10", 90, 99)):
        r = client.get(url, headers={"Range": wanted})
        assert (r.status_code, r.content, r.headers["content-range"]) == (206, film[first:last + 1], f"bytes {first}-{last}/100")
    for wrong in ("bytes=100-", "bytes=-0", "bytes=-", "bytes=9-3", "lines=1-2"):
        r = client.get(url, headers={"Range": wrong})
        assert r.status_code == 416 and r.headers["content-range"] == "bytes */100"
    monkeypatch.setattr(server, "MAX_VIDEO", 99)
    r = client.post("/api/upload", headers=admin, files={"file": ("loom.webm", film, "video/webm")})
    assert r.status_code == 400 and "15 MB" in r.json()["detail"]


def test_an_item_has_a_video_and_short_messages(client, db, admin):
    make_product(db, id="a", name="Neel Vase")
    url = "/api/portal/products/a"
    r = client.patch(url, headers=admin, json={"video_url": "/api/uploads/v.mp4", "highlights": ["  Plastic   free ", "Handmade", "Plastic free", " "]})
    assert r.json()["highlights"] == ["Plastic free", "Handmade"]
    seen = client.get("/api/products/a").json()
    assert seen["video_url"] == "/api/uploads/v.mp4" and seen["highlights"] == ["Plastic free", "Handmade"]
    assert client.patch(url, headers=admin, json={"highlights": ["x" * 41]}).status_code == 422
    assert client.patch(url, headers=admin, json={"highlights": [str(n) for n in range(7)]}).status_code == 422
    assert client.patch(url, headers=admin, json={"video_url": "", "highlights": []}).json()["video_url"] == ""


def test_the_owners_delivery_line(client, admin):
    assert client.get("/api/brand").json()["shipping_note"] == ""
    assert client.patch("/api/admin/brand", headers=admin, json={"shipping_note": " Free shipping  over ₹899 "}).json()["shipping_note"] == "Free shipping over ₹899"


def test_old_uploads_on_disk_are_still_served(client, tmp_path):
    (tmp_path / "old.png").write_bytes(b"png")
    assert client.get("/api/uploads/old.png").content == b"png"
    assert client.get("/api/uploads/missing.png").status_code == 404


# ---------- demo catalogue ----------
def test_samples_carry_messages_and_the_owner_has_the_last_word(client, db, admin):
    run(server.add_demo_items())
    assert all(len(p["highlights"]) == 3 for p in client.get("/api/products").json())
    # From before there were messages; emptied by the owner; and not a sample at all
    run(db.products.update_one({"sku": "AO-1003"}, {"$unset": {"highlights": ""}}))
    run(db.products.update_one({"sku": "AO-1004"}, {"$set": {"highlights": []}}))
    make_product(db, id="own", sku="AO-1005")
    run(server.describe_demo_items())
    says = {p["id"] if p["id"] == "own" else p["sku"]: p.get("highlights") for p in client.get("/api/products").json()}
    assert says["AO-1003"] == server.DEMO_HIGHLIGHTS["AO-1003"] and says["AO-1004"] == [] and not says["own"]
    assert set(server.DEMO_HIGHLIGHTS) == {r[0] for r in server.DEMO}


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


def test_owner_picks_from_the_suggestions(client, db, admin, shopper):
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
    assert client.get("/api/admin/suggestions", headers=shopper).status_code == 403
    assert client.post("/api/admin/categories/suggested", headers=shopper, json={"path": ["Bidriware"]}).status_code == 403


def test_only_the_owner_edits_categories(client, shopper):
    assert client.post("/api/admin/categories", headers=shopper, json={"name": "X"}).status_code == 403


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


def test_owner_adds_renames_and_removes_states(client, db, admin, shopper, states):
    # Only the owner edits the list
    assert client.post("/api/admin/states", headers=shopper, json={"name": "Kutch"}).status_code == 403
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
def test_owner_sets_the_company_details(client, db, admin, shopper):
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
    assert client.patch("/api/admin/brand", headers=shopper, json={"name": "X"}).status_code == 403
