"""A full listing in every title under Handloom/Textiles (textile_items.py), and everything by state (item_states.py)."""
import re
from datetime import datetime, timedelta, timezone

import pytest

import added_items
import item_states
import server
import shop_items
import shop_prices
import textile_items
from conftest import make_product, run

PIECES = textile_items.PIECES


@pytest.fixture
def live(db, monkeypatch):
    """The live shop before these: everything else in it, priced and in the sale, under no state"""
    monkeypatch.setattr(server, "SALE_ENDS", datetime.now(timezone.utc) + timedelta(days=1))
    for step in (server.seed_states_once, server.seed_categories_once, server.shop_items_once, server.owners_menu_once, server.add_items_once, server.first_prices_once, server.holiday_sale_once):
        run(step())
    run(db.products.delete_many({"sku": {"$in": list(PIECES)}}))
    run(db.products.update_many({}, {"$set": {"state": ""}}))


def by_code(client):
    return {p["sku"]: p for p in client.get("/api/products").json()}


def test_every_title_without_titles_under_it_has_a_piece():
    paths = [" > ".join(p) for p in server.default_paths() if p[0] == "Handloom/Textiles"]
    last = {p for p in paths if not any(q.startswith(f"{p} > ") for q in paths)}
    had = set(shop_items.MENU.values())
    assert [p[1] for p in PIECES.values()] == [p for p in paths if p in last - had]  # in the order of the menu, one each
    assert list(PIECES) == [f"T{n:02d}" for n in range(1, 74)]


def test_each_listing_is_complete_and_claims_nothing_a_maker_has_not_confirmed():
    names = [p[0] for p in PIECES.values()] + [m[1] for m in added_items.MORE]
    assert len(set(names)) == len(names)
    for code, (name, path, price, about, says, check) in PIECES.items():
        server.ProductIn(name=name, description=about, price=price, highlights=says)  # as the form in Inventory would have it
        assert len(says) == 3 and check.endswith(".") and price > 0, code
        assert re.findall(r"^- \*\*(.+?):\*\* .", about, re.M) == ["Colour", "Design", "Border and finish", "Fabric", "Size"], code
        assert about.index("## Details") > 60 and about.endswith(textile_items.ASK), code
        said = f"{name} {about} {says}".replace("One pure line of gold", "")
        assert not re.search(r"hand-?(made|woven|crafted)|\bpure\b|real zari|genuine|authentic|antique|best-?sell|₹|limited|\brare\b", said, re.I), code
        # A name that belongs to one place's weavers is only ever a style here
        assert not re.search(r"(Kanjeevaram|Banarasi|Paithani|Patola|Gadwal|Kalamkari|Bandhani|Munga|Mashru)(?!-style| style| look)", name), code
        assert not re.search(r"\bkhadi\b(?! look)", said, re.I), code
    assert set(textile_items.DETAILS) == {code for code in shop_items.MENU if code[0] == "S"}


def test_they_join_the_live_shop_once_each_with_a_full_and_a_sale_price(client, db, admin, live):
    before = by_code(client)
    client.patch(f"/api/portal/products/{before['S04']['id']}", headers=admin, json={"description": "My own words", "highlights": ["Mine"]})
    run(db.products.delete_one({"sku": "N05"}))
    run(server.textile_pieces_once())
    now = by_code(client)
    cats = {c["id"]: c for c in client.get("/api/categories").json()}
    assert set(now) == set(before) - {"N05"} | set(PIECES)  # and nothing the owner has deleted
    for code, (name, path, price, about, says, _) in PIECES.items():
        p = now[code]
        assert (p["name"], p["price"], p["sale_price"], p["description"], p["highlights"]) == (name, price, price * 60 // 100, about, says)
        assert p["image_url"] == f"/hot/{code}.webp" and p["in_stock"] and not p["for_sale"]  # on trial, until the owner marks it real
        assert cats[p["category_id"]]["name"] == path.split(" > ")[-1] and "research" not in p
        assert p["state"] == item_states.STATE_OF[code]
    fresh = {p["sku"] for p in client.get("/api/products", params={"section": "fresh"}).json()}
    assert not fresh & set(PIECES)
    # What to check first is for admins
    kept = {p["sku"]: p for p in client.get("/api/portal/products", headers=admin).json()}
    assert kept["T06"]["research"] == {"check": PIECES["T06"][5]}
    # The textile pieces that were there have their details, S01 too while it waits, and the owner's own words stay
    assert now["S08"]["description"].startswith(before["S08"]["description"]) and "**Colour:** Green" in now["S08"]["description"]
    assert now["S08"]["highlights"] == textile_items.DETAILS["S08"][-1] and kept["S01"]["highlights"]
    assert (now["S04"]["description"], now["S04"]["highlights"]) == ("My own words", ["Mine"])
    assert kept["S01"]["status"] == "pending" and kept["S01"]["price"] == shop_prices.PRICES["S01"]
    # Once: one the owner takes out stays out
    client.delete(f"/api/portal/products/{now['T06']['id']}", headers=admin)
    run(server.textile_pieces_once())
    assert "T06" not in by_code(client)


def test_after_the_sale_they_come_at_their_full_price(client, live, monkeypatch):
    monkeypatch.setattr(server, "SALE_ENDS", datetime.now(timezone.utc) - timedelta(days=1))
    run(server.textile_pieces_once())
    assert by_code(client)["T06"]["price"] == 2499 and by_code(client)["T06"]["sale_price"] is None


def test_every_piece_is_filed_under_one_state_on_the_list():
    codes = [c for codes in item_states.CRAFTS.values() for c in codes.split()]
    assert sorted(codes) == sorted(added_items.PICTURED) and len(codes) == 174
    assert set(item_states.CRAFTS) <= set(server.STATES)


def test_everything_is_filed_by_state_once_and_the_owners_choice_stays(client, db, admin, live):
    run(server.textile_pieces_once())
    p = by_code(client)
    client.patch(f"/api/portal/products/{p['N07']['id']}", headers=admin, json={"state": "Telangana"})
    make_product(db, id="mine", sku="N33", name="My own jhumkas", created_by="owner", state="")
    kerala = next(s for s in client.get("/api/states").json() if s["name"] == "Kerala")
    client.delete(f"/api/admin/states/{kerala['id']}", headers=admin)
    run(server.file_by_state_once())
    everything = client.get("/api/products").json()
    now = {p["sku"]: p["state"] for p in everything if p["id"] != "mine"}
    want = {**item_states.STATE_OF, "N07": "Telangana", "H26": "", "N12": ""}  # Kerala isn't on the owner's list
    assert now == {code: want[code] for code in now} and len(now) == 173
    assert next(p for p in everything if p["id"] == "mine")["state"] == ""
    # Each state's page and its count in the menu agree
    counts = {s["name"]: s["count"] for s in client.get("/api/states").json()}
    assert counts["Assam"] == 1 and counts["Goa"] == 0
    assert len(client.get("/api/products", params={"state": "Tamil Nadu"}).json()) == counts["Tamil Nadu"] == 24
    # Once: one the owner takes out of a state stays out
    client.patch(f"/api/portal/products/{p['T41']['id']}", headers=admin, json={"state": ""})
    run(server.file_by_state_once())
    assert by_code(client)["T41"]["state"] == ""
