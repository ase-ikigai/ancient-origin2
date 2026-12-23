"""The "Hot right now" shelf (hot_items.py): what is on it, its pictures, and how it reaches the shop."""
import csv
import re
from collections import Counter
from pathlib import Path

import hot_items
import server
import shop_items
from conftest import make_product, run

ROOT = Path(__file__).resolve().parents[2]
PICTURES = ROOT / "frontend" / "public" / "hot"
RESEARCH = {r["product_id"]: r for r in csv.DictReader((ROOT / ".claude/skills/shop_items/products.csv").open())}


def hot(client, **more):
    return client.get("/api/products", params={"section": "hot", **more}).json()


def shop():
    """The shop as it is live before the Hot shelf: the researched items in the owner's menu"""
    for step in (server.seed_categories_once, server.shop_items_once, server.owners_menu_once):
        run(step())


TOP = {code: path.split(" > ")[0] for code, path in [*((c, shop_items.MENU[c]) for c in hot_items.IN_SHOP), *((m[0], m[2]) for m in hot_items.MORE)]}


def headings():
    """How many hot pieces each heading of the menu has"""
    return Counter(TOP[c] for c in hot_items.RANK)


def test_only_what_is_on_the_owners_list_is_hot_five_a_heading_at_most():
    tops = {e if isinstance(e, str) else e[0] for e in server.CATEGORY_TREE}
    assert set(TOP.values()) == tops  # the shop has something under every heading
    assert set(hot_items.RANK) <= set(RESEARCH)
    # As many as the list has there, up to five
    there = Counter(TOP[c] for c in hot_items.ORDER if c in RESEARCH)
    assert headings() == {heading: min(n, 5) for heading, n in there.items()}
    names = [name for _, name, _, _ in hot_items.MORE]
    assert len(set(names)) == len(names) and not [n for n in names if re.search(r"\d$", n)]
    # Every category is one of the owner's: nothing new is added to the menu
    assert {tuple(path.split(" > ")) for _, _, path, _ in hot_items.MORE} <= {tuple(p) for p in server.default_paths()}


def test_the_research_leads_and_every_heading_takes_its_turn():
    codes = list(hot_items.RANK)
    researched = [c for c in codes if c in RESEARCH]
    assert codes == researched and len(codes) == 35
    top = TOP
    # The two rows on the home page are eight different crafts, and within each the most popular leads
    assert codes[0] == "S02" and len({top[c] for c in codes[:8]}) == 8
    for heading in set(top.values()):
        points = [int(RESEARCH[c]["points"]) for c in researched if top[c] == heading]
        assert points == sorted(points, reverse=True)
        # Nothing left off a heading's five scored higher than what is on it
        off = [int(RESEARCH[c]["points"]) for c in hot_items.ORDER if top[c] == heading and c in RESEARCH and c not in codes]
        assert not off or max(off) <= min(points)
    for code, name, _, _ in hot_items.MORE:
        if code in RESEARCH:
            assert name.replace("’", "'") == RESEARCH[code]["product"].replace("’", "'")
    # The KSIC saree waits for its supply to be verified
    assert "S01" not in codes and not (set(hot_items.PICTURE_ONLY) & set(codes))
    assert {*hot_items.IN_SHOP, *hot_items.PICTURE_ONLY} <= {i[0] for i in shop_items.ITEMS}


def test_every_piece_has_its_own_picture():
    for code in [*hot_items.ORDER, *hot_items.PICTURE_ONLY]:
        data = (PICTURES / f"{code}.webp").read_bytes()
        assert data[:4] == b"RIFF" and data[8:12] == b"WEBP" and len(data) > 10_000, f"{code} is blank"
    pictures = [f.read_bytes() for f in PICTURES.glob("*.webp")]
    assert len(set(pictures)) == len(pictures) == len(hot_items.ORDER) + len(hot_items.PICTURE_ONLY)


def test_nothing_is_claimed_that_no_maker_has_confirmed():
    said = " ".join(f"{name} {about}" for code, name, _, about in hot_items.MORE)
    assert not re.search(r"hand-?(made|woven|crafted)|pure|real zari|genuine|authentic|antique|best-?sell|₹|limited|rare", said, re.I)


def test_the_shelf_reaches_the_shop(client, db, admin):
    shop()
    run(server.hot_items_once())
    shelf = hot(client)
    assert len(shelf) == len(hot_items.RANK) == 35
    assert [p["sku"] for p in shelf] == list(hot_items.RANK)  # the most popular of the research first
    assert all(p["image_url"] == f"/hot/{p['sku']}.webp" and p["images"] == [p["image_url"]] and p["category_id"] and p["price"] is None for p in shelf)
    assert hot(client, sort="price_asc")[0]["price"] is None
    # The rest are in the shop too, each with its picture, and aren't hot
    drawn = {p["sku"]: p for p in client.get("/api/products").json()}
    assert len(drawn) == 99 and all(p["image_url"] == f"/hot/{sku}.webp" for sku, p in drawn.items())
    assert not drawn["N38"]["is_hot"] and "hot_rank" not in drawn["N38"]
    # Even the one saree that is hidden has its picture ready
    assert run(db.products.find_one({"sku": "S01"}))["image_url"] == "/hot/S01.webp" and "S01" not in drawn
    assert drawn["S12"]["image_url"] == "/hot/S12.webp" and not drawn["S12"].get("is_hot")
    # A piece that only fills the shelf is no new arrival, until the owner ticks it as one
    fresh = lambda: {p["sku"] for p in client.get("/api/products", params={"section": "fresh"}).json()}
    assert "S02" in fresh() and "N07" not in fresh()
    client.patch(f"/api/portal/products/{drawn['N07']['id']}", headers=admin, json={"is_new": True})
    assert "N07" in fresh() and not drawn["N07"]["is_hot"]
    # Again changes nothing
    run(server.hot_items_once())
    assert run(server.add_hot_items()) == 0 and len(hot(client)) == 35


def test_the_unnamed_pieces_give_way_but_not_what_the_owner_worked_on(client, db):
    shop()
    old = {"placeholder": True, "price": None, "image_url": "/hot-placeholder.svg", "is_hot": True, "created_by": "placeholder"}
    was = "A {} piece, hot this season. Our own photographs are on the way."
    make_product(db, id="u", **{**old, "name": "Bidriware 1", "description": was.format("bidriware 1")})
    make_product(db, id="named", **{**old, "name": "Bidri hookah", "description": was.format("bidriware 2")})
    make_product(db, id="priced", **{**old, "name": "Bidriware 3", "description": was.format("bidriware 3"), "price": 900.0})
    make_product(db, id="shot", **{**old, "name": "Bidriware 4", "description": was.format("bidriware 4"), "image_url": "/api/uploads/a.jpg"})
    run(server.hot_items_once())
    left = {p["id"] for p in run(db.products.find({"id": {"$in": ["u", "named", "priced", "shot"]}}).to_list(9))}
    assert left == {"named", "priced", "shot"}
    # What the owner ticked themselves comes before the shelf
    assert {p["id"] for p in hot(client)[:3]} == left


def test_the_owners_photographs_and_prices_are_never_lost(client, db, admin):
    shop()
    mine = server.fixed_id("S02")
    client.patch(f"/api/portal/products/{mine}", headers=admin, json={"images": ["/api/uploads/mine.jpg"]})
    run(db.products.delete_one({"id": server.fixed_id("S03")}))  # one the owner deleted stays away
    run(server.hot_items_once())
    by = {p["sku"]: p for p in hot(client)}
    assert by["S02"]["image_url"] == "/api/uploads/mine.jpg" and "S03" not in by
    client.patch(f"/api/portal/products/{by['H26']['id']}", headers=admin, json={"price": 750})
    client.patch(f"/api/portal/products/{by['H15']['id']}", headers=admin, json={"images": ["/hot/H15.webp", "/api/uploads/lamp.jpg"]})
    # Clearing the samples leaves whatever is the owner's, without the sample pictures
    assert client.delete("/api/admin/hot-placeholders", headers=admin).json() == {"removed": len(hot_items.MORE) - 2}
    now = {p["sku"]: p for p in client.get("/api/products").json()}
    assert now["H15"]["images"] == ["/api/uploads/lamp.jpg"] and now["H15"]["is_hot"]
    assert now["H26"]["price"] == 750 and now["H26"]["images"] == [] and not now["H26"]["is_hot"]
    assert now["S02"]["image_url"] == "/api/uploads/mine.jpg" and now["S02"]["is_hot"]
    assert now["S04"]["image_url"] == "" and not now["S04"]["is_hot"]
    assert client.post("/api/admin/hot-placeholders", headers=admin).json() == {"added": len(hot_items.MORE) - 2}


def test_the_shelf_of_97_becomes_the_top_five_of_each(client, db, admin):
    """The live shop had up to ten a heading, one saree without a picture and a stool under no category"""
    shop()
    run(server.hot_items_once())
    run(db.products.update_many({"sku": {"$in": hot_items.ORDER}}, {"$set": {"is_hot": True, "hot_rank": 50}}))
    run(db.products.update_one({"sku": "S01"}, {"$set": {"image_url": "", "images": []}}))
    run(db.products.update_one({"sku": "H08"}, {"$set": {"category_id": None}}))
    run(db.products.update_one({"sku": "H13"}, {"$set": {"is_hot": False}}))  # one the owner has unticked
    make_product(db, id="mine", sku="N38", name="My own cuff links", is_hot=True, created_by="owner")  # the same code by chance
    run(server.hot_top_five_once())
    shelf = hot(client)
    assert [p["sku"] for p in shelf] == ["N38", *(c for c in hot_items.RANK if c != "H13")] and shelf[0]["id"] == "mine"
    assert run(db.products.find_one({"sku": "S01"}))["images"] == ["/hot/S01.webp"]
    # Every piece on it is under a category of the menu
    kinds = {c["id"]: c["name"] for c in client.get("/api/categories").json()}
    by = {p["sku"]: p for p in shelf[1:]}
    assert kinds[by["H08"]["category_id"]] == "Wooden handicrafts" and all(p["category_id"] in kinds for p in by.values())
    # Those taken off are still in the shop, and one the owner ticks again leads
    everything = {p["id"]: p for p in client.get("/api/products").json()}
    belt = next(p for p in everything.values() if p["sku"] == "N44")
    client.patch(f"/api/portal/products/{belt['id']}", headers=admin, json={"is_hot": True})
    assert "N44" in [p["sku"] for p in hot(client)[:2]]
    # It happens once: the owner's changes after it stay
    run(server.hot_top_five_once())
    assert "N44" in [p["sku"] for p in hot(client)]


def test_what_is_not_on_the_owners_list_comes_off_the_shelf_once(client, db, admin):
    """The live shop had the top five of every heading, 45 of them typical pieces with no research behind them"""
    shop()
    run(server.hot_items_once())
    run(db.products.update_many({"sku": {"$regex": "^N"}}, {"$set": {"is_hot": True, "hot_rank": 60}}))
    run(db.products.update_one({"sku": "H13"}, {"$set": {"is_hot": False}}))  # one the owner has unticked
    make_product(db, id="mine", sku="S02", name="Not on the list", is_hot=True, created_by="owner")  # the same code by chance
    run(server.hot_from_the_list_once())
    assert [p["sku"] for p in hot(client)] == [c for c in hot_items.RANK if c != "H13"] and "mine" not in {p["id"] for p in hot(client)}
    everything = {p["sku"]: p for p in client.get("/api/products").json() if p["id"] != "mine"}
    assert len(everything) == 99 and "hot_rank" not in everything["N07"]  # still in the shop
    # It happens once: what the owner ticks afterwards stays
    client.patch(f"/api/portal/products/{everything['N07']['id']}", headers=admin, json={"is_hot": True})
    run(server.hot_from_the_list_once())
    assert hot(client)[0]["sku"] == "N07"
