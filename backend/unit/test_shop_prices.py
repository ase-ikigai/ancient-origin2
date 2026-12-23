"""The first prices (shop_prices.py): what they rest on, and how they reach the shop."""
import csv
from datetime import datetime, timedelta, timezone
from pathlib import Path

import added_items
import gap_items
import server
import textile_items
from conftest import make_product, run
from shop_prices import PRICES

COMPARED = {r["product_id"]: r for r in csv.DictReader((Path(__file__).resolve().parents[2] / ".claude/skills/shop_items/prices.csv").open(encoding="utf-8"))}


def shop():
    for step in (server.seed_categories_once, server.shop_items_once, server.owners_menu_once, server.add_items_once):
        run(step())


def test_every_piece_shoppers_see_has_a_price_with_a_comparison_behind_it():
    assert set(PRICES) == set(COMPARED) == set(added_items.PICTURED) and len(PRICES) == 189  # S01 too, though it is hidden
    for code, r in COMPARED.items():
        low, high = int(r["others_low"]), int(r["others_high"])
        assert PRICES[code] == int(r["price_inr"]) and 0 < low <= high and r["compared_with"], code
        # Never far from what others ask
        assert low * 0.9 <= PRICES[code] <= high * 1.7, code


def test_whatever_the_owner_has_not_priced_takes_ours_once(client, db, admin):
    shop()
    by = {p["sku"]: p for p in client.get("/api/products").json()}
    client.patch(f"/api/portal/products/{by['H16']['id']}", headers=admin, json={"price": 750})
    make_product(db, id="mine", sku="N33", name="My own jhumkas", price=None, created_by="owner")  # the same code by chance
    run(server.first_prices_once())
    now = {p["id"]: p for p in client.get("/api/products").json()}
    assert now["mine"]["price"] is None and now[by["H16"]["id"]]["price"] == 750
    assert all(now[p["id"]]["price"] == PRICES[sku] for sku, p in by.items() if sku != "H16")
    # On the live shop this had run before S01 had a price, which it then got, once, still hidden
    ksic = lambda: run(db.products.find_one({"sku": "S01"}))
    run(db.products.update_one({"sku": "S01"}, {"$set": {"price": None}}))
    run(server.first_prices_once())
    assert ksic()["price"] is None
    run(server.price_the_rest_once())
    assert ksic()["price"] == PRICES["S01"] and ksic()["status"] == "pending"
    client.patch(f"/api/portal/products/{ksic()['id']}", headers=admin, json={"price": 21000})
    run(server.price_the_rest_once())
    assert ksic()["price"] == 21000


def test_our_price_does_not_make_an_added_piece_the_owners(client, db, admin):
    shop()
    run(server.first_prices_once())
    by = {p["sku"]: p for p in client.get("/api/products").json()}
    client.patch(f"/api/portal/products/{by['H16']['id']}", headers=admin, json={"price": 750})
    assert client.delete("/api/admin/added-items", headers=admin).json() == {"removed": len(added_items.MORE) + len(textile_items.PIECES) + len(gap_items.PIECES)}
    assert "H16" in {p["sku"] for p in client.get("/api/products").json()}


def test_the_holiday_sale_takes_40_percent_off_and_ends_by_itself(client, db, admin, monkeypatch):
    now = datetime.now(timezone.utc)
    monkeypatch.setattr(server, "SALE_ENDS", now + timedelta(days=1))
    shop()
    run(server.first_prices_once())
    make_product(db, id="own", sku="OWN", price=1000, sale_price=900)
    make_product(db, id="ask", sku="ASK", price=None)
    make_product(db, id="kept", sku="KEPT", price=1000, status="rejected")
    run(server.holiday_sale_once())
    by = {p["sku"]: p for p in client.get("/api/products").json()}
    for code, price in PRICES.items():
        if code == "S01":  # hidden
            continue
        p = by[code]
        assert p["price"] == price and p["sale_price"] == p["holiday_sale"] == price * 60 // 100
        assert round((1 - p["sale_price"] / price) * 100) == 40, code  # what the card says
    assert by["OWN"]["sale_price"] == 900 and by["ASK"]["sale_price"] is None
    assert run(db.products.find_one({"id": "kept"}))["sale_price"] is None

    # What the owner changes stays, during the sale and after it
    def change(sku, **body):
        assert client.patch(f"/api/portal/products/{by[sku]['id']}", headers=admin, json=body).status_code == 200
    change("S02", clear_sale=True)
    change("S03", sale_price=555)
    change("S04", price=4000)
    run(server.holiday_sale_once())
    run(server.end_holiday_sale())  # not yet
    during = {p["sku"]: p for p in client.get("/api/products").json()}
    assert during["S02"]["sale_price"] is None and during["S05"]["sale_price"] == by["S05"]["sale_price"]

    monkeypatch.setattr(server, "SALE_ENDS", now - timedelta(seconds=1))
    run(server.end_holiday_sale())
    after = {p["sku"]: p for p in client.get("/api/products").json()}
    assert {s for s, p in after.items() if p["sale_price"]} == {"OWN", "S03"} and after["S03"]["sale_price"] == 555
    assert after["S04"]["price"] == 4000 and after["S05"]["price"] == PRICES["S05"]
    assert not any("holiday_sale" in p for p in after.values())


def test_a_shop_first_started_after_the_sale_never_has_it(client, db, monkeypatch):
    monkeypatch.setattr(server, "SALE_ENDS", datetime.now(timezone.utc) - timedelta(days=1))
    make_product(db, id="p", price=1000)
    run(server.holiday_sale_once())
    assert client.get("/api/products/p").json()["sale_price"] is None


def test_the_sale_and_the_banners_end_at_the_same_moment():
    page = (Path(__file__).resolve().parents[2] / "frontend/src/components/site/HolidayBanners.jsx").read_text(encoding="utf-8")
    assert server.SALE_ENDS.isoformat() in page
