"""The pieces that fill the menu (added_items.py): their scores, their pictures, and how they reach the shop."""
import csv
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path

import added_items
import gap_items
import server
import shop_items
import textile_items
from conftest import make_product, run

ROOT = Path(__file__).resolve().parents[2]
PICTURES = ROOT / "frontend" / "public" / "hot"
SCORES = ROOT / ".claude/skills/shop_items"
RESEARCH = {r["product_id"]: r for r in csv.DictReader((SCORES / "products.csv").open(encoding="utf-8"))}
ADDED = {r["product_id"]: r for r in csv.DictReader((SCORES / "added.csv").open(encoding="utf-8"))}
SCORED = {**RESEARCH, **ADDED}
ALL = [*added_items.MORE, *added_items.ASKED, *textile_items.PIECES, *gap_items.PIECES]  # what is taken away and put back together


def shop():
    """The shop as it was before these: the researched items in the owner's menu"""
    for step in (server.seed_categories_once, server.shop_items_once, server.owners_menu_once):
        run(step())


TOP = {code: path.split(" > ")[0] for code, path in [*shop_items.MENU.items(), *((m[0], m[2]) for m in added_items.MORE)] if code != "S01"}


def test_everything_in_the_shop_is_scored_by_the_same_weights():
    assert set(TOP) <= set(SCORED) and set(ADDED) == {m[0] for m in added_items.MORE if m[0][0] == "N"} and len(ADDED) == 47
    for code, r in SCORED.items():
        assert int(r["points"]) == sum(int(r[g]) * w for g, w in (("buy_grade", 10), ("trend_grade", 4), ("fit_grade", 3), ("ease_grade", 3))), code
        assert all(1 <= int(r[g]) <= 5 for g in ("buy_grade", "trend_grade", "fit_grade", "ease_grade"))
    names = {code: name for code, name, _, _ in added_items.MORE}
    for code, r in ADDED.items():
        n, buy = int(r["count"]), int(r["buy_grade"])
        assert r["product"] == names[code] and r["heading"] == TOP[code] and r["source_url"].startswith("https://")
        # The grade follows from the count. One of a related style, or not confirmed, can only be marked down
        earned = 4 if n >= 500 else 3 if n >= 100 else 2 if n else 1
        assert buy == earned or (buy < earned and (r["match"] != "Close match")), code


def test_every_heading_has_pieces_and_the_best_score_comes_first():
    tops = {e if isinstance(e, str) else e[0] for e in server.CATEGORY_TREE}
    assert set(TOP.values()) == tops and len(TOP) == 99
    best = lambda code: tuple(-int(SCORED[code][k]) for k in ("points", "buy_grade", "count"))
    assert added_items.POINTS == {code: int(SCORED[code]["points"]) for code in TOP}
    assert sorted(added_items.BY_SCORE) == sorted(TOP) and added_items.BY_SCORE == sorted(added_items.BY_SCORE, key=best)


def test_the_pieces_have_real_names_and_the_owners_categories():
    names = [name for _, name, _, _ in added_items.MORE]
    assert len(set(names)) == len(names) and not [n for n in names if re.search(r"\d$", n)]
    # Every category is one of the owner's: nothing new is added to the menu
    assert {tuple(path.split(" > ")) for _, _, path, _ in added_items.MORE} <= {tuple(p) for p in server.default_paths()}
    for code, name, _, _ in added_items.MORE:
        assert name.replace("’", "'") == SCORED[code]["product"].replace("’", "'")
    assert len(added_items.PICTURED) == 189 and set(added_items.PICTURED) == {*TOP, "S01", added_items.PLATE, *textile_items.PIECES, *gap_items.PIECES}


def test_every_piece_has_its_own_picture():
    for code in added_items.PICTURED:
        data = (PICTURES / f"{code}.webp").read_bytes()
        assert data[:4] == b"RIFF" and data[8:12] == b"WEBP" and len(data) > 10_000, f"{code} is blank"
    pictures = [f.read_bytes() for f in PICTURES.glob("*.webp")]
    assert len(set(pictures)) == len(pictures) == len(added_items.PICTURED)


def test_nothing_is_claimed_that_no_maker_has_confirmed():
    said = " ".join(f"{name} {about}" for code, name, _, about in [*added_items.MORE, *added_items.ASKED])
    # Nor that a sale helps the birds, until the owner has arranged it
    assert not re.search(r"donat|proceeds|conserv|supports?\b|hand-?(made|woven|crafted)|pure|real zari|genuine|authentic|antique|best-?sell|₹|limited|rare", said, re.I)


def test_they_reach_the_shop_each_in_its_category(client, db, admin):
    shop()
    run(server.add_items_once())
    drawn = {p["sku"]: p for p in client.get("/api/products").json() if p["sku"][0] not in "TF"}  # test_textile_items.py and test_gap_items.py have those
    assert len(drawn) == 100 and all(p["image_url"] == f"/hot/{sku}.webp" and p["images"] == [p["image_url"]] and p["price"] is None for sku, p in drawn.items())
    names = {c["id"]: c for c in client.get("/api/categories").json()}
    for code, _, path, _ in added_items.MORE:
        c, kinds = names[drawn[code]["category_id"]], path.split(" > ")
        assert c["name"] == kinds[-1] and (names[c["parent_id"]]["name"] if c["parent_id"] else None) == (kinds[-2] if kinds[1:] else None)
    # Even the one saree that is hidden has its picture ready
    assert run(db.products.find_one({"sku": "S01"}))["image_url"] == "/hot/S01.webp" and "S01" not in drawn
    # A piece that only fills the menu is no new arrival, until the owner ticks it as one
    fresh = lambda: {p["sku"] for p in client.get("/api/products", params={"section": "fresh"}).json()}
    assert "S02" in fresh() and "N17" not in fresh()
    client.patch(f"/api/portal/products/{drawn['N17']['id']}", headers=admin, json={"is_new": True})
    assert "N17" in fresh() and "N14" not in fresh()
    # Again changes nothing
    run(server.add_items_once())
    assert run(server.add_items()) == 0


def test_nothing_is_hot_any_more_and_nothing_is_lost(client, db, admin):
    """The live shop had 39 hot pieces, some of the owner's own among them perhaps"""
    shop()
    run(server.add_items_once())
    run(db.products.update_many({"sku": {"$regex": "^N"}}, {"$set": {"is_hot": True, "hot_rank": 3, "created_by_name": "Hot picks"}}))
    make_product(db, id="mine", sku="MINE", name="My own", is_hot=False, created_by_name="Owner")
    before = client.get("/api/products").json()
    for _ in range(2):  # at every start
        run(server.forget_hot())
    after = client.get("/api/products").json()
    gone = ("is_hot", "hot_rank", "created_by_name")
    assert [{k: v for k, v in p.items() if k not in gone} for p in before] == [{k: v for k, v in p.items() if k not in gone} for p in after]
    assert not [p for p in after if "is_hot" in p or "hot_rank" in p] and {p["created_by_name"] for p in after} == {"Research", "Owner"}
    # An older admin page that still sends the tick changes nothing
    client.patch("/api/portal/products/mine", headers=admin, json={"is_hot": True, "name": "Mine"})
    mine = next(p for p in client.get("/api/products").json() if p["id"] == "mine")
    assert mine["name"] == "Mine" and "is_hot" not in mine


def test_the_owners_photographs_and_prices_are_never_lost(client, db, admin):
    shop()
    mine = server.fixed_id("S02")
    client.patch(f"/api/portal/products/{mine}", headers=admin, json={"images": ["/api/uploads/mine.jpg"]})
    run(db.products.delete_one({"id": server.fixed_id("S03")}))  # one the owner deleted stays away
    run(server.add_items_once())
    by = {p["sku"]: p for p in client.get("/api/products").json()}
    assert by["S02"]["image_url"] == "/api/uploads/mine.jpg" and "S03" not in by
    client.patch(f"/api/portal/products/{by['H16']['id']}", headers=admin, json={"price": 750})
    client.patch(f"/api/portal/products/{by['H12']['id']}", headers=admin, json={"images": ["/hot/H12.webp", "/api/uploads/lamp.jpg"]})
    client.patch(f"/api/portal/products/{by['H17']['id']}", headers=admin, json={"real": True})
    # Clearing the samples leaves whatever is the owner's, without the sample pictures
    assert client.delete("/api/admin/added-items", headers=admin).json() == {"removed": len(ALL) - 3}
    now = {p["sku"]: p for p in client.get("/api/products").json()}
    assert now["H12"]["images"] == ["/api/uploads/lamp.jpg"]
    assert now["H16"]["price"] == 750 and now["H16"]["images"] == []
    assert now["S02"]["image_url"] == "/api/uploads/mine.jpg"
    assert now["S04"]["image_url"] == ""
    assert client.post("/api/admin/added-items", headers=admin).json() == {"added": len(ALL) - 3}


def test_the_godawan_plate_joins_the_live_shop_once(client, db, admin, monkeypatch):
    """The live shop had been through every other step before the plate was drawn"""
    shop()
    run(server.add_items_once())
    run(db.products.delete_many({"sku": {"$in": ["GODAWAN", "N05"]}}))  # N05: one the owner has deleted since
    monkeypatch.setattr(server, "SALE_ENDS", datetime.now(timezone.utc) + timedelta(days=1))
    run(server.godawan_plate_once())
    pottery = next(c for c in client.get("/api/categories").json() if c["name"] == "Blue Art Pottery")
    here = client.get("/api/products", params={"category": pottery["id"]}).json()
    plate = here[0]  # first on its shelf, which the button on the home page opens
    assert (plate["sku"], plate["price"], plate["sale_price"], plate["image_url"]) == ("GODAWAN", 1299, 779, "/hot/GODAWAN.webp")
    assert plate["for_sale"] is False  # on trial, like every piece, until the owner marks it real
    everything = {p["sku"]: p for p in client.get("/api/products").json()}
    assert "N05" not in everything and everything["H12"]["price"] is None
    # Taken out by the owner, it stays out
    client.delete(f"/api/portal/products/{plate['id']}", headers=admin)
    run(server.godawan_plate_once())
    assert "GODAWAN" not in {p["sku"] for p in client.get("/api/products").json()}


def test_after_the_sale_the_plate_comes_at_its_full_price(client, db, monkeypatch):
    shop()
    monkeypatch.setattr(server, "SALE_ENDS", datetime.now(timezone.utc) - timedelta(days=1))
    run(server.godawan_plate_once())
    plate = next(p for p in client.get("/api/products").json() if p["sku"] == "GODAWAN")
    assert plate["price"] == 1299 and plate["sale_price"] is None


def test_the_owners_prices_for_the_plate_outlast_the_holiday_sale(client, db, admin, monkeypatch):
    shop()
    now = datetime.now(timezone.utc)
    monkeypatch.setattr(server, "SALE_ENDS", now + timedelta(days=1))
    run(server.godawan_plate_once())  # as it went live, reduced for the sale
    run(server.price_godawan_plate_once())
    plate = lambda: next(p for p in client.get("/api/products").json() if p["sku"] == "GODAWAN")
    assert (plate()["price"], plate()["sale_price"]) == (2300, 2000)
    monkeypatch.setattr(server, "SALE_ENDS", now - timedelta(days=1))
    run(server.end_holiday_sale())
    assert (plate()["price"], plate()["sale_price"]) == (2300, 2000)
    # Once: what the owner sets in Inventory afterwards stays
    client.patch(f"/api/portal/products/{plate()['id']}", headers=admin, json={"price": 2500})
    run(server.price_godawan_plate_once())
    assert plate()["price"] == 2500
    # A piece they have priced is theirs, and isn't cleared away with the samples
    client.delete("/api/admin/added-items", headers=admin)
    assert plate()["price"] == 2500


def test_the_top_menu_goes_by_what_sells_and_then_by_score(client, db, admin):
    shop()
    run(server.add_items_once())
    def ranked():
        cats = client.get("/api/categories").json()
        assert all(("rank" in c) == (c["parent_id"] is None) and "points" not in c and "sold" not in c for c in cats)
        return [c["name"] for c in sorted((c for c in cats if "rank" in c), key=lambda c: c["rank"])]
    # Nothing has been sold: the three best scores of each decide
    names = ranked()
    assert names[:5] == ["Handloom/Textiles", "Perfumery and Agarbathi", "Metalcrafts", "Handcrafted Jackets", "Home Décor/Linen"] and names[-1] == "Bidriware"
    # A sale puts a heading first, whatever its score. One not paid for, or cancelled, doesn't count
    sku = {p["sku"]: p["id"] for p in client.get("/api/products").json()}
    def order(n, code, qty, **kw):
        run(db.orders.insert_one({"id": n, "public_status": "Delivered", "payment_status": "paid", "items": [{"product_id": sku[code], "qty": qty}], **kw}))
    order("1", "N07", 1)
    order("2", "N23", 3)
    order("3", "N33", 9, public_status="Cancelled")
    order("4", "N33", 9, payment_status="pending")
    assert ranked()[:3] == ["Blue Art Pottery", "Bidriware", "Handloom/Textiles"]
    # An admin's own order comes before either, with whatever they left out behind it
    url = "/api/admin/top-menu"
    menu = client.get(url, headers=admin).json()
    top = {c["name"]: c for c in menu["places"]}
    assert not menu["own"] and [c["name"] for c in menu["places"]] == ranked()
    assert (top["Blue Art Pottery"]["sold"], top["Bidriware"]["score"], top["Handloom/Textiles"]["pieces"]) == (3, 45, 85)
    now = client.put(url, headers=admin, json={"order": [top[n]["id"] for n in ("Lehengas", "Jewellery", "Lehengas")] + ["gone"]}).json()
    assert now["own"] and ranked()[:3] == ["Lehengas", "Jewellery", "Blue Art Pottery"] and len(ranked()) == 16
    # One with nothing in it goes last, unless the admin says otherwise
    client.post("/api/admin/categories", headers=admin, json={"name": "Terracotta"})
    assert not client.put(url, headers=admin, json={"order": []}).json()["own"] and ranked()[0] == "Blue Art Pottery" and ranked()[-1] == "Terracotta"
    assert client.get(url).status_code == 401 and client.put(url, json={"order": []}).status_code == 401
