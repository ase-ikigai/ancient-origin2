"""The first prices (shop_prices.py): what they rest on, and how they reach the shop."""
import csv
from pathlib import Path

import hot_items
import server
from conftest import make_product, run
from shop_prices import PRICES

COMPARED = {r["product_id"]: r for r in csv.DictReader((Path(__file__).resolve().parents[2] / ".claude/skills/shop_items/prices.csv").open(encoding="utf-8"))}


def shop():
    for step in (server.seed_categories_once, server.shop_items_once, server.owners_menu_once, server.hot_items_once):
        run(step())


def test_every_piece_shoppers_see_has_a_price_with_a_comparison_behind_it():
    assert set(PRICES) == set(COMPARED) == set(hot_items.BY_SCORE) and len(PRICES) == 99  # not S01, which is hidden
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
    assert not run(db.products.find_one({"sku": "S01"}))["price"]
    # It happens once: a price the owner clears afterwards stays cleared
    client.patch(f"/api/portal/products/{by['S02']['id']}", headers=admin, json={"clear_price": True})
    run(server.first_prices_once())
    assert client.get(f"/api/products/{by['S02']['id']}").json()["price"] is None


def test_our_price_does_not_make_an_added_piece_the_owners(client, db, admin):
    shop()
    run(server.first_prices_once())
    by = {p["sku"]: p for p in client.get("/api/products").json()}
    client.patch(f"/api/portal/products/{by['H16']['id']}", headers=admin, json={"price": 750})
    assert client.delete("/api/admin/hot-placeholders", headers=admin).json() == {"removed": len(hot_items.MORE) - 1}
    assert "H16" in {p["sku"] for p in client.get("/api/products").json()}
