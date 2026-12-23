"""A piece in every other title of the menu that had none (gap_items.py), and the KSIC saree shown on trial."""
import re
from datetime import datetime, timedelta, timezone

import pytest

import added_items
import gap_items
import item_states
import server
import shop_items
import shop_prices
import textile_items
from conftest import run

PIECES = gap_items.PIECES


@pytest.fixture
def live(db, monkeypatch):
    """The live shop before these"""
    monkeypatch.setattr(server, "SALE_ENDS", datetime.now(timezone.utc) + timedelta(days=1))
    for step in (server.seed_states_once, server.seed_categories_once, server.shop_items_once, server.owners_menu_once, server.add_items_once, server.first_prices_once, server.price_the_rest_once):
        run(step())
    run(db.products.delete_many({"sku": {"$in": list(PIECES)}}))
    run(server.holiday_sale_once())


def by_code(client):
    return {p["sku"]: p for p in client.get("/api/products").json()}


def test_they_are_for_the_titles_that_had_nothing_in_the_order_of_the_menu():
    paths = [" > ".join(p) for p in server.default_paths()]
    last = [p for p in paths if not any(q.startswith(f"{p} > ") for q in paths)]
    had = {*shop_items.MENU.values(), *(m[2] for m in [*added_items.MORE, *added_items.ASKED]), *(p[1] for p in textile_items.PIECES.values())}
    assert [p[1] for p in PIECES.values()] == [p for p in last if p not in had]
    assert list(PIECES) == [f"F{n:02d}" for n in range(1, 16)]


def test_each_listing_is_complete_and_claims_nothing_a_maker_has_not_confirmed():
    names = [p[0] for p in [*PIECES.values(), *textile_items.PIECES.values()]] + [m[1] for m in added_items.MORE]
    assert len(set(names)) == len(names)
    for code, (name, path, price, about, says, check) in PIECES.items():
        server.ProductIn(name=name, description=about, price=price, highlights=says)  # as the form in Inventory would have it
        assert len(says) == 3 and check.endswith(".") and price > 0, code
        facts = re.findall(r"^- \*\*(.+?):\*\* .", about, re.M)
        assert {"Colour", "Design", "Size"} <= set(facts) and {"Fabric", "Material"} & set(facts), code
        assert about.index("## Details") > 60 and about.endswith(textile_items.ASK), code
        assert not re.search(r"hand-?(made|woven|crafted)|\bpure\b|genuine|authentic|antique|best-?sell|₹|limited|\brare\b", f"{name} {about} {says}", re.I), code
        assert not re.search(r"(Sujani|Kundan)(?!-style)", name), code


def test_no_title_is_empty_once_they_have_joined_the_live_shop(client, db, admin, live):
    before = by_code(client)
    assert "S01" not in before
    run(server.gap_pieces_once())
    now = by_code(client)
    cats = {c["id"]: c for c in client.get("/api/categories").json()}
    assert set(now) == {*before, "S01", *PIECES}
    parents, filled = {c["parent_id"] for c in cats.values()}, {p["category_id"] for p in now.values()}
    assert not [c["name"] for c in cats.values() if c["id"] not in parents and c["id"] not in filled]
    for code, (name, path, price, about, says, _) in PIECES.items():
        p = now[code]
        assert (p["name"], p["price"], p["sale_price"], p["description"], p["highlights"]) == (name, price, price * 60 // 100, about, says)
        assert p["image_url"] == f"/hot/{code}.webp" and cats[p["category_id"]]["name"] == path.split(" > ")[-1] and p["state"] == item_states.STATE_OF[code]
        assert "research" not in p
    ksic, full = now["S01"], shop_prices.PRICES["S01"]
    assert (ksic["price"], ksic["sale_price"], cats[ksic["category_id"]]["name"]) == (full, full * 60 // 100, "KSIC Mysore Silk")
    # Nobody can buy one until an admin marks it real, and what to check first is for admins
    assert not [code for code in ["S01", *PIECES] if now[code]["for_sale"]]
    kept = {p["sku"]: p for p in client.get("/api/portal/products", headers=admin).json()}
    assert kept["F03"]["research"] == {"check": PIECES["F03"][5]}
    # Once: what the owner takes out or hides afterwards stays so
    client.delete(f"/api/portal/products/{now['F03']['id']}", headers=admin)
    run(db.products.update_one({"sku": "S01"}, {"$set": {"status": "pending"}}))
    run(server.gap_pieces_once())
    assert not {"F03", "S01"} & set(by_code(client))


def test_after_the_sale_they_come_at_their_full_price(client, live, monkeypatch):
    monkeypatch.setattr(server, "SALE_ENDS", datetime.now(timezone.utc) - timedelta(days=1))
    run(server.gap_pieces_once())
    assert by_code(client)["F14"]["price"] == 3999 and by_code(client)["F14"]["sale_price"] is None


def test_a_saree_the_owner_marked_real_is_not_put_on_sale_by_this(client, db, live):
    run(db.products.update_one({"sku": "S01"}, {"$set": {"real": True}}))
    run(server.gap_pieces_once())
    assert "S01" not in by_code(client)
