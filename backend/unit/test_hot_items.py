"""The "Hot right now" shelf (hot_items.py): what is on it, its sample pictures, and how it reaches the shop."""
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


def headings():
    """How many hot pieces each heading of the menu has"""
    paths = [shop_items.MENU[c] for c in hot_items.IN_SHOP] + [path for _, _, path, _ in hot_items.MORE]
    return Counter(p.split(" > ")[0] for p in paths)


def test_every_heading_has_five_to_ten_and_the_names_are_real():
    tops = {e if isinstance(e, str) else e[0] for e in server.CATEGORY_TREE}
    assert set(headings()) == tops
    assert all(5 <= n <= 10 for n in headings().values()), headings()
    names = [name for _, name, _, _ in hot_items.MORE]
    assert len(set(names)) == len(names) and not [n for n in names if re.search(r"\d$", n)]
    # Every category is one of the owner's: nothing new is added to the menu
    assert {tuple(path.split(" > ")) for _, _, path, _ in hot_items.MORE} <= {tuple(p) for p in server.default_paths()}


def test_the_research_leads_and_every_heading_takes_its_turn():
    codes = list(hot_items.RANK)
    researched = [c for c in codes if c in RESEARCH]
    assert codes[:len(researched)] == researched and len(researched) == 50
    top = {**{c: shop_items.MENU[c] for c in hot_items.IN_SHOP}, **{m[0]: m[2] for m in hot_items.MORE}}
    top = {c: path.split(" > ")[0] for c, path in top.items()}
    # The two rows on the home page are eight different crafts, and within each the most popular leads
    assert codes[0] == "S02" and len({top[c] for c in codes[:8]}) == 8
    for heading in set(top.values()):
        points = [int(RESEARCH[c]["points"]) for c in researched if top[c] == heading]
        assert points == sorted(points, reverse=True)
    for code, name, _, _ in hot_items.MORE:
        if code in RESEARCH:
            assert name.replace("’", "'") == RESEARCH[code]["product"].replace("’", "'")
    # The KSIC saree waits for its supply to be verified
    assert "S01" not in codes and not (set(hot_items.PICTURE_ONLY) & set(codes))
    assert {*hot_items.IN_SHOP, *hot_items.PICTURE_ONLY} <= {i[0] for i in shop_items.ITEMS}


def test_every_piece_has_its_own_picture():
    for code in [*hot_items.RANK, *hot_items.PICTURE_ONLY]:
        data = (PICTURES / f"{code}.webp").read_bytes()
        assert data[:4] == b"RIFF" and data[8:12] == b"WEBP" and len(data) > 10_000, f"{code} is blank"
    pictures = [f.read_bytes() for f in PICTURES.glob("*.webp")]
    assert len(set(pictures)) == len(pictures) == len(hot_items.RANK) + len(hot_items.PICTURE_ONLY)


def test_nothing_is_claimed_that_no_maker_has_confirmed():
    said = " ".join(f"{name} {about}" for code, name, _, about in hot_items.MORE)
    assert not re.search(r"hand-?(made|woven|crafted)|pure|real zari|genuine|authentic|antique|best-?sell|₹|limited|rare", said, re.I)


def test_the_shelf_reaches_the_shop(client, db, admin):
    shop()
    run(server.hot_items_once())
    shelf = hot(client)
    assert len(shelf) == len(hot_items.RANK) == 97
    assert [p["sku"] for p in shelf] == list(hot_items.RANK)  # the most popular of the research first
    assert all(p["image_url"] == f"/hot/{p['sku']}.webp" and p["images"] == [p["image_url"]] and p["category_id"] and p["price"] is None for p in shelf)
    assert hot(client, sort="price_asc")[0]["price"] is None
    # The two sarees over ten have a picture too, and aren't hot
    drawn = {p["sku"]: p for p in client.get("/api/products").json()}
    assert drawn["S12"]["image_url"] == "/hot/S12.webp" and not drawn["S12"].get("is_hot")
    # A piece that only fills the shelf is no new arrival, until the owner ticks it as one
    fresh = lambda: {p["sku"] for p in client.get("/api/products", params={"section": "fresh"}).json()}
    assert "S02" in fresh() and "N07" not in fresh()
    client.patch(f"/api/portal/products/{drawn['N07']['id']}", headers=admin, json={"is_new": True})
    assert "N07" in fresh()
    # Again changes nothing
    run(server.hot_items_once())
    assert run(server.add_hot_items()) == 0 and len(hot(client)) == 97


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
    client.patch(f"/api/portal/products/{by['N01']['id']}", headers=admin, json={"price": 750})
    client.patch(f"/api/portal/products/{by['N02']['id']}", headers=admin, json={"images": ["/hot/N02.webp", "/api/uploads/lamp.jpg"]})
    # Clearing the samples leaves whatever is the owner's, without the sample pictures
    assert client.delete("/api/admin/hot-placeholders", headers=admin).json() == {"removed": len(hot_items.MORE) - 2}
    now = {p["sku"]: p for p in client.get("/api/products").json()}
    assert now["N02"]["images"] == ["/api/uploads/lamp.jpg"] and now["N02"]["is_hot"]
    assert now["N01"]["price"] == 750 and now["N01"]["images"] == [] and not now["N01"]["is_hot"]
    assert now["S02"]["image_url"] == "/api/uploads/mine.jpg" and now["S02"]["is_hot"]
    assert now["S04"]["image_url"] == "" and not now["S04"]["is_hot"]
    assert client.post("/api/admin/hot-placeholders", headers=admin).json() == {"added": len(hot_items.MORE) - 2}
