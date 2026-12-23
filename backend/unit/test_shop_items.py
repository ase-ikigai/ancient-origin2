"""The researched catalogue: what it holds, what it replaced, and putting any of that back."""
import csv
from collections import Counter
from pathlib import Path

import pytest

import server
from conftest import make_category, make_product, run

items = server.shop_items
RESEARCH = Path(__file__).resolve().parents[2] / ".claude/skills/shop_items/products.csv"


def test_the_shop_holds_what_the_research_chose():
    rows = list(csv.DictReader(RESEARCH.open(encoding="utf-8")))
    chosen = [r for r in rows if r["decision"] in ("Start", "Trial", items.HOLD)]
    assert len(rows) == 90 and len(chosen) == 26
    top = {"sarees": "Sarees", "handicrafts": "Handicrafts", "jackets": "Jackets"}
    # The same pieces, in the same order, each in its own collection
    assert [(i[0], i[1], i[2], i[3], i[4]) for i in items.ITEMS] == [
        (r["product_id"], r["product"], f"{top[r['category_key']]} > {r['collection']}", r["decision"], int(r["points"])) for r in chosen]
    # Every collection is in the menu, in the order the research first reaches it
    in_order = lambda key: list(dict.fromkeys(r["collection"] for r in rows if r["category_key"] == key))
    assert Counter(k for _, kinds in items.TREE for k in kinds) == Counter(c for key in top for c in in_order(key))
    assert [name for name, _ in items.TREE] == list(top.values())


@pytest.fixture
def before(db):
    """The shop as it was: an item in a deep category, one held back, one in none."""
    make_category(db, "tex", "Handloom/Textiles", position=0)
    make_category(db, "saree", "Sarees", parent="tex", position=0)
    make_category(db, "banaras", "Banaras", parent="saree", position=0)
    make_category(db, "ikat", "Ikat", parent="saree", position=1)
    make_category(db, "wood", "Wood", position=1)
    make_product(db, id="silk", name="Banarasi", category_id="banaras")
    make_product(db, id="held", status="pending", category_id="wood")
    make_product(db, id="loose", category_id=None)
    run(server.shop_items_once())


def test_everything_else_leaves_the_shop_but_is_saved(client, db, admin, shopper, before, monkeypatch):
    shown = client.get("/api/products").json()
    # In the order of the research, without KSIC, which waits for its supply to be verified
    assert [p["sku"] for p in shown] == [i[0] for i in items.ITEMS if i[0] != "S01"]
    assert all(p["price"] is None and "research" not in p and p["image_url"] == "" for p in shown)
    tree = client.get("/api/categories").json()
    names = {c["id"]: c["name"] for c in tree}
    tops = sorted((c for c in tree if not c["parent_id"]), key=lambda c: c["position"])
    assert [(t["name"], [c["name"] for c in sorted(tree, key=lambda c: c["position"]) if c["parent_id"] == t["id"]]) for t in tops] == items.TREE
    assert names[shown[0]["category_id"]] == "Printed cotton"
    # All of it is still there for the owner
    kept = {p["id"]: p for p in client.get("/api/portal/products", headers=admin).json()}
    assert (kept["silk"]["status"], kept["silk"]["category_id"], kept["held"]["status"], kept["loose"]["status"]) == ("rejected", "banaras", "pending", "rejected")
    [ksic] = [p for p in kept.values() if p["sku"] == "S01"]
    assert ksic["status"] == "pending" and ksic["research"]["points"] == 80
    saved = {c["id"]: c for c in client.get("/api/admin/categories/saved", headers=admin).json()}
    assert set(saved) == {"tex", "saree", "banaras", "ikat", "wood"}
    assert saved["banaras"]["path"] == ["Handloom/Textiles", "Sarees", "Banaras"] and saved["banaras"]["items"] == 1 and saved["ikat"]["items"] == 0
    assert client.get("/api/admin/categories/saved", headers=shopper).status_code == 403
    # Another start changes nothing, and one that had stopped halfway is finished without doubling anything
    client.delete(f"/api/portal/products/{shown[0]['id']}", headers=admin)
    run(server.shop_items_once())
    assert len(client.get("/api/products").json()) == len(shown) - 1
    run(db.meta.delete_one({"_id": server.SHOP_ITEMS_MARK}))
    run(server.shop_items_once())
    assert len(client.get("/api/products").json()) == len(shown) and run(db.categories.count_documents({})) == len(items.paths())
    assert run(db.saved_categories.count_documents({})) == 5


def test_putting_an_item_back_brings_its_category(client, db, admin, before):
    url = "/api/portal/products/silk"
    # Edited while hidden, it stays where it was and so does its category
    assert client.patch(url, headers=admin, json={"name": "Banarasi silk", "category_id": "banaras", "in_store": False}).status_code == 200
    assert run(db.saved_categories.count_documents({})) == 5
    back = client.patch(url, headers=admin, json={"in_store": True}).json()
    assert (back["status"], back["category_id"]) == ("approved", "banaras")
    assert "Handloom/Textiles > Sarees > Banaras" in run(server.category_paths()) and set(run(db.saved_categories.distinct("id"))) == {"ikat", "wood"}
    # A category deleted for good leaves the item in none, rather than keeping it out of the shop
    run(db.products.update_one({"id": "loose"}, {"$set": {"category_id": "gone"}}))
    assert client.patch("/api/portal/products/loose", headers=admin, json={"in_store": True}).json()["category_id"] is None
    # A new item can be filed straight under a saved category
    assert client.post("/api/portal/products", headers=admin, json={"name": "Carved box", "price": 900, "category_id": "wood"}).status_code == 200
    assert "Wood" in run(server.category_paths())


def test_the_owner_puts_saved_categories_back(client, db, admin, before):
    url = "/api/admin/categories/saved/{}/restore"
    assert client.post(url.format("saree"), headers=admin).json()["id"] == "saree"
    paths = run(server.category_paths())
    # With what it sits in and all that is in it, after what is in the shop now; its items stay hidden
    assert paths["Handloom/Textiles > Sarees > Banaras"] == "banaras" and paths["Handloom/Textiles > Sarees > Ikat"] == "ikat"
    assert run(db.categories.find_one({"id": "tex"}))["position"] > 0 and run(db.products.find_one({"id": "silk"}))["status"] == "rejected"
    assert client.post(url.format("saree"), headers=admin).status_code == 404
    # Typing the name of a saved one brings that one back instead of making another
    assert client.post("/api/admin/categories", headers=admin, json={"name": "wood"}).json()["id"] == "wood"
    assert run(db.saved_categories.count_documents({})) == 0


def test_a_saved_category_joins_one_of_the_same_name(client, db, admin, before):
    make_category(db, "new", "handloom/textiles")
    make_product(db, id="shawl", category_id="tex", status="rejected")
    top = client.post("/api/admin/categories/saved/tex/restore", headers=admin).json()
    assert top["id"] == "new" and run(db.products.find_one({"id": "shawl"}))["category_id"] == "new"
    assert run(server.category_paths())["handloom/textiles > Sarees > Banaras"] == "banaras"
    # The shelf one sat on was deleted for good: it comes back at the top
    run(db.saved_categories.insert_one({"id": "rumal", "name": "Rumals", "parent_id": "gone", "position": 0}))
    assert client.post("/api/admin/categories/saved/rumal/restore", headers=admin).json()["parent_id"] is None
    # A ready-made path takes back whatever part of it was saved
    run(db.saved_categories.insert_one({"id": "bidri", "name": "Bidriware", "parent_id": None, "position": 0}))
    assert run(server.ensure_category(["Bidriware"]))["id"] == "bidri"


def test_everything_in_the_shop_has_a_price(client, db, admin):
    add = lambda **more: client.post("/api/portal/products", headers=admin, json={"name": "Lamp", **more})
    assert [add(**bad).status_code for bad in ({}, {"price": 0}, {"sale_price": 10})] == [422] * 3
    add(name="Bowl", price=500)
    add(name="Urli", price=900, sale_price=400)
    names = lambda sort: [p["name"] for p in client.get(f"/api/products?sort={sort}").json()]
    assert names("price_asc") == ["Urli", "Bowl"] and names("price_desc") == ["Bowl", "Urli"]
    # One saved without a price needs one before it goes on sale, or back in the store
    make_product(db, id="old", price=None, status="rejected")
    url = "/api/portal/products/old"
    for body in ({"sale_price": 10}, {"in_store": True}):
        assert client.patch(url, headers=admin, json=body).status_code == 422
    now = client.patch(url, headers=admin, json={"price": 700, "sale_price": 600, "in_store": True}).json()
    assert (now["price"], now["sale_price"], now["status"]) == (700, 600, "approved")


def test_the_owners_menu_comes_back_in_order_with_the_items_filed_in_it(client, db, admin, before):
    run(db.saved_categories.update_one({"id": "wood"}, {"$set": {"name": "Wooden handicrafts", "image_url": "/api/uploads/w.jpg"}}))
    paths = run(server.category_paths())
    # While the research's menu was up, the owner moved an item, added one, and added a category of their own
    s02, s06 = server.fixed_id("S02"), server.fixed_id("S06")
    run(db.products.update_one({"id": s02}, {"$set": {"category_id": None}}))
    make_product(db, id="urli", category_id=paths["Handicrafts > Pottery"], sku="X")
    make_category(db, "mine", "Terracotta", position=0)
    make_category(db, "inner", "Ikat blouses", parent=paths["Sarees"])
    run(server.owners_menu_once())
    tree = client.get("/api/categories").json()
    below = lambda pid: [c["name"] for c in sorted(tree, key=lambda c: c["position"]) if c["parent_id"] == pid]
    now = run(server.category_paths())
    tops = [n if isinstance(n, str) else n[0] for n in server.CATEGORY_TREE]
    assert len(tops) == 16 and below(None) == [*tops, "Terracotta"]
    assert below(now["Handloom/Textiles > Sarees"])[:5] == ["Timeless crafts", "Shaped by time", "Kanjeevaram", "Banaras", "Tussar"]
    assert below(now["Handloom/Textiles > Sarees"])[-1] == "Ikat blouses"
    assert set(now) == {" > ".join(p) for p in server.default_paths()} | {"Terracotta", "Handloom/Textiles > Sarees > Ikat blouses"}
    # The very same categories, so their pictures and what was filed in them are as they were
    assert now["Handloom/Textiles > Sarees > Banaras"] == "banaras" and run(db.categories.find_one({"id": "wood"}))["image_url"] == "/api/uploads/w.jpg"
    where = {p["id"]: p["category_id"] for p in run(db.products.find({}).to_list(99))}
    assert where[s06] == now["Handloom/Textiles > Sarees > Jamdani"] and where["urli"] == now["Blue Art Pottery"] and where[s02] is None
    assert all(where[server.fixed_id(code)] == now[path] for code, path in items.MENU.items() if code != "S02")
    assert len(client.get("/api/products").json()) == 26  # the 25 shown before, and the new one
    assert run(db.saved_categories.count_documents({})) == len(items.paths())
    # What the owner takes away after that stays away
    client.delete(f"/api/admin/categories/{now['Bidriware']}", headers=admin)
    run(server.owners_menu_once())
    assert "Bidriware" not in run(server.category_paths())


def test_every_item_and_collection_has_a_place_in_the_owners_menu():
    menu = {" > ".join(p) for p in server.default_paths()}
    assert set(items.MENU) == {i[0] for i in items.ITEMS} and set(items.MENU.values()) <= menu
    assert {items.nearest(" > ".join(p)) for p in items.paths()} <= menu
