"""Reviews by customers whose order arrived, the pictures of categories, and what "All …" shows."""
from conftest import add_user, auth, make_category, make_product, run


def order(db, number="AO-1", uid="asha", status="Delivered"):
    run(db.orders.insert_one({"id": number, "order_number": number, "user_id": uid, "public_status": status, "total": 1000, "created_at": "2026-12-01T00:00:00+00:00",
                              "timeline": [], "items": [{"product_id": "p1", "name": "Neel Vase", "price": 1000, "qty": 1}]}))


def say(client, who, number="AO-1", **kw):
    return client.post(f"/api/my/orders/{number}/reviews", headers=who, json={"product_id": "p1", "stars": 4, "text": " Lovely glaze. ", **kw})


def test_a_delivered_item_is_reviewed_once(client, db, shopper):
    order(db)
    assert client.get("/api/my/orders", headers=shopper).json()[0]["reviewed"] == []
    r = say(client, shopper)
    assert r.status_code == 200 and r.json()["text"] == "Lovely glaze."
    assert say(client, shopper, stars=1).status_code == 409
    assert client.get("/api/my/orders", headers=shopper).json()[0]["reviewed"] == ["p1"]
    [shown] = client.get("/api/reviews").json()
    assert (shown["name"], shown["stars"], shown["product_name"]) == ("Asha", 4, "Neel Vase")
    # Nothing that leads to the order or the account
    assert set(shown) == {"id", "name", "stars", "text", "at", "product_id", "product_name"} and "AO-1" not in shown["id"]
    assert len(client.get("/api/reviews", params={"product": "p1"}).json()) == 1
    assert client.get("/api/reviews", params={"product": "p2"}).json() == []


def test_only_the_customer_and_only_once_it_has_arrived(client, db, shopper):
    order(db, status="Out for delivery")
    assert say(client, {}).status_code == 401
    assert say(client, shopper).status_code == 400
    add_user(db, "ravi", "customer")
    assert say(client, auth("ravi", "customer")).status_code == 404
    order(db, "AO-2")
    assert say(client, shopper, "AO-2", product_id="p9").status_code == 404
    assert say(client, shopper, "AO-2", stars=6).status_code == 422
    assert say(client, shopper, "AO-2", text="   ").status_code == 422
    assert client.get("/api/reviews").json() == []


def test_an_admin_takes_one_down(client, db, shopper, admin):
    order(db)
    rid = say(client, shopper).json()["id"]
    assert client.delete(f"/api/admin/reviews/{rid}", headers=shopper).status_code == 403
    assert client.delete("/api/admin/reviews/nope", headers=admin).status_code == 404
    assert client.delete(f"/api/admin/reviews/{rid}", headers=admin).json() == {"ok": True}
    assert client.get("/api/reviews").json() == []


def test_a_category_picture(client, db, admin):
    make_category(db, "sarees")
    make_product(db, image_url="/demo/saree.jpg")
    url = client.post("/api/upload", headers=admin, files={"file": ("a.jpg", b"jpeg", "image/jpeg")}).json()["url"]
    for chosen in (url, "/demo/saree.jpg", ""):
        assert client.patch("/api/admin/categories/sarees", headers=admin, json={"image_url": chosen}).json()["image_url"] == chosen
        assert client.get("/api/categories").json()[0]["image_url"] == chosen
    assert client.patch("/api/admin/categories/sarees", headers=admin, json={"image_url": "https://elsewhere.example/x.jpg"}).status_code == 422


def test_all_kanjeevaram_is_everything_in_kanjeevaram(client, db):
    make_category(db, "k", "Kanjeevaram")
    make_category(db, "all", "All Kanjeevaram", parent="k")
    make_category(db, "zari", "Pure Zari", parent="k")
    make_product(db, id="z", category_id="zari")
    ids = lambda c: [p["id"] for p in client.get("/api/products", params={"category": c}).json()]
    assert ids("all") == ["z"] and ids("zari") == ["z"] and ids("k") == ["z"]
    make_product(db, id="a", category_id="all")
    assert ids("zari") == ["z"] and sorted(ids("all")) == ["a", "z"]


def test_what_customers_gave_an_item_goes_with_it_once_somebody_has(client, db, shopper):
    make_product(db, id="p1")
    make_product(db, id="p2", name="Bowl")
    order(db)
    order(db, "AO-2")
    assert "rating" not in client.get("/api/products/p1").json()
    say(client, shopper)
    say(client, shopper, "AO-2", stars=5)
    by = {p["id"]: p for p in client.get("/api/products").json()}
    assert by["p1"]["rating"] == client.get("/api/products/p1").json()["rating"] == {"average": 4.5, "count": 2}
    assert "rating" not in by["p2"]
