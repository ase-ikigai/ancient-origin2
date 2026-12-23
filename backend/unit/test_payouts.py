"""Several admins: their accounts, their own payment details, and each order paying the right one."""
import pytest

import server
from conftest import add_user, auth, make_product, run

ORDER = {"name": "Asha", "phone": "9845000000", "email": "asha@example.com", "address": "Sample Road, Bengaluru"}
BANK = {"method": "bank", "account_name": "Meera Crafts", "bank_name": "Sample Bank", "ifsc": "sbin 0001234", "account_number": "1234 5678 9012", "password": "secret123"}


@pytest.fixture
def two(db):
    """The main admin and a second one, each with an item."""
    add_user(db, "owner", "admin", "Owner", password="secret123")
    run(db.users.update_one({"id": "owner"}, {"$set": {"created_at": "2026-01-01"}}))
    add_user(db, "meera", "admin", "Meera", password="secret123")
    make_product(db, id="vase", price=1000, created_by="owner")
    make_product(db, id="shawl", name="Shawl", price=500, created_by="demo", payee_id="meera")
    return auth("owner", "admin"), auth("meera", "admin")


def buy(client, *ids, headers=None):
    return client.post("/api/orders", headers=headers, json={**ORDER, "items": [{"product_id": i, "qty": 1} for i in ids]})


def save(client, who, **kw):
    return client.put("/api/admin/payout", headers=who, json={**BANK, **kw})


# ---------- admin accounts ----------
def test_only_the_main_admin_adds_and_removes_admins(client, db, two, shopper):
    owner, meera = two
    assert [(a["name"], a["main"], a["me"]) for a in client.get("/api/admin/admins", headers=meera).json()] == [("Owner", True, False), ("Meera", False, True)]
    new = {"name": "Ravi", "email": " Ravi@Example.com ", "password": "secret123"}
    assert client.post("/api/admin/admins", headers=meera, json=new).status_code == 403
    r = client.post("/api/admin/admins", headers=owner, json=new)
    assert r.status_code == 200 and r.json()["email"] == "ravi@example.com" and "password_hash" not in r.json()
    assert client.post("/api/auth/login", json={"email": "ravi@example.com", "password": "secret123", "role": "admin"}).status_code == 200
    assert client.post("/api/admin/admins", headers=owner, json=new).status_code == 409
    assert client.post("/api/admin/admins", headers=owner, json={**new, "email": "nope"}).status_code == 422
    assert client.post("/api/admin/admins", headers=owner, json={**new, "password": "12345678"}).status_code == 422
    assert client.delete(f"/api/admin/admins/{r.json()['id']}", headers=meera).status_code == 403
    assert client.delete(f"/api/admin/admins/{r.json()['id']}", headers=owner).json() == {"ok": True}
    assert client.delete("/api/admin/admins/owner", headers=owner).status_code == 400
    assert client.patch("/api/admin/brand", headers=meera, json={"name": "Mine"}).status_code == 403
    assert client.get("/api/admin/payout", headers=shopper).status_code == 403


def test_an_admin_with_money_on_its_way_cannot_be_removed(client, db, two):
    owner, meera = two
    save(client, meera)
    oid = buy(client, "shawl").json()["order_id"]
    r = client.delete("/api/admin/admins/meera", headers=owner)
    assert r.status_code == 409 and r.json()["detail"].startswith("1 of their orders is")
    client.post(f"/api/orders/{oid}/paid", headers=meera)
    assert client.delete("/api/admin/admins/meera", headers=owner).status_code == 200
    assert run(db.payouts.count_documents({})) == 0
    # What they sold now pays the main admin
    buy(client, "shawl")
    assert run(db.orders.find_one({"payment_method": "later"}))["payee_id"] == "owner"


# ---------- payment details ----------
def test_account_numbers_are_encrypted_masked_and_private(client, db, two):
    owner, meera = two
    assert client.get("/api/admin/payout", headers=meera).json()["method"] == "later"
    r = save(client, meera)
    assert r.json() == {"method": "bank", "account_name": "Meera Crafts", "bank_name": "Sample Bank", "ifsc": "SBIN0001234", "upi_id": "",
                        "razorpay_key_id": "", "account_last4": "9012", "razorpay_secret_saved": False}
    stored = run(db.payouts.find_one({"admin_id": "meera"}))
    assert "123456789012" not in str(stored) and server.unseal(stored["account_number"]) == "123456789012"
    # The other admin sees only their own, which is still empty
    assert client.get("/api/admin/payout", headers=owner).json()["account_last4"] == ""
    # Leaving the number blank keeps it
    assert save(client, meera, account_number="", bank_name="Other Bank").json()["account_last4"] == "9012"
    assert run(db.audit.count_documents({"path": "/api/admin/payout", "admin_id": "meera"})) == 2


@pytest.mark.parametrize("change,code", [
    ({"password": "wrong999"}, 403), ({"method": "cash"}, 422), ({"account_number": "12"}, 422), ({"account_number": ""}, 422),
    ({"account_name": " "}, 422), ({"ifsc": "123"}, 422), ({"method": "upi", "upi_id": "nope"}, 422), ({"method": "razorpay", "razorpay_key_id": "k"}, 422),
])
def test_bad_payment_details_change_nothing(client, db, two, change, code):
    assert save(client, two[0], **change).status_code == code
    assert run(db.payouts.count_documents({})) == 0


# ---------- who gets paid ----------
def test_a_mixed_bag_becomes_one_order_per_admin(client, db, two, shopper):
    owner, meera = two
    save(client, meera)
    save(client, owner, method="upi", upi_id="owner@bank", account_name="", account_number="", ifsc="")
    bag = {"items": [{"product_id": "vase", "qty": 1}, {"product_id": "shawl", "qty": 1}]}
    assert client.post("/api/payments/preview", json=bag).json() == [{"method": "upi", "total": 1000, "items": ["Neel Vase"]}, {"method": "bank", "total": 500, "items": ["Shawl"]}]
    a, b = buy(client, "vase", "shawl", headers=shopper).json()["orders"]
    assert a["pay_to"] == {"method": "upi", "upi_id": "owner@bank", "account_name": "Owner"} and a["product_ids"] == ["vase"]
    assert b["pay_to"] == {"method": "bank", "account_name": "Meera Crafts", "account_number": "123456789012", "ifsc": "SBIN0001234", "bank_name": "Sample Bank"}
    # The customer can look the details up again; anyone holding just the order number can't
    assert {o["total"]: o["pay_to"]["method"] for o in client.get("/api/my/orders", headers=shopper).json()} == {1000: "upi", 500: "bank"}
    assert "pay_to" not in client.get(f"/api/track/{b['order_number']}").json()
    assert "payee_id" not in client.get("/api/products/shawl").json()

    # Only the admin being paid can say the money has come
    r = client.post(f"/api/orders/{b['order_id']}/paid", headers=owner)
    assert r.status_code == 403 and "Meera" in r.json()["detail"]
    assert client.post(f"/api/orders/{b['order_id']}/paid", headers=meera).json()["payment_status"] == "paid"
    assert client.post(f"/api/orders/{b['order_id']}/paid", headers=meera).status_code == 400
    assert {o["total"]: bool(o["pay_to"]) for o in client.get("/api/my/orders", headers=shopper).json()} == {1000: True, 500: False}
    # If they switch to being paid another way, nothing out of date is shown
    save(client, owner, method="later")
    assert not any(o["pay_to"] for o in client.get("/api/my/orders", headers=shopper).json())


class FakeRazorpay:
    def __init__(self, auth):
        self.auth = auth
        self.order = self.utility = self

    def create(self, data):
        return {"id": "order_" + self.auth[0], "amount": data["amount"]}

    def verify_payment_signature(self, params):
        assert self.auth == ("rzp_meera", "shh")


def test_razorpay_goes_to_the_admins_own_account(client, db, two, monkeypatch):
    owner, meera = two
    monkeypatch.setattr(server.razorpay, "Client", FakeRazorpay)
    monkeypatch.setattr(server, "get_rzp", lambda: (FakeRazorpay(("rzp_store", "x")), "rzp_store"))
    # Until she saves her own details her items never use the store's keys, which are the main admin's
    assert [o["payment"] for o in buy(client, "vase", "shawl").json()["orders"]] == ["razorpay", "pay_later"]
    assert save(client, meera, method="razorpay", razorpay_key_id="rzp_meera", razorpay_secret="shh").json()["razorpay_secret_saved"] is True
    o = buy(client, "shawl").json()
    assert (o["key_id"], o["razorpay_order_id"]) == ("rzp_meera", "order_rzp_meera")
    # Paid in her account even if she has just chosen another way to be paid
    save(client, meera)
    body = {"order_id": o["order_id"], "razorpay_order_id": o["razorpay_order_id"], "razorpay_payment_id": "p", "razorpay_signature": "s"}
    assert client.post("/api/payments/verify", json=body).status_code == 200


def test_details_that_can_no_longer_be_read_fall_back_to_pay_later(client, db, two, monkeypatch):
    save(client, two[1])
    monkeypatch.setenv("JWT_SECRET", "a-new-secret-" + "y" * 32)
    assert run(server.pay_route("meera")) == {"method": "later"}
    run(db.payouts.update_one({"admin_id": "meera"}, {"$set": {"method": "razorpay", "razorpay_key_id": "k"}}))
    assert run(server.pay_route("meera")) == {"method": "later"}


def test_items_belong_to_an_admin_and_only_they_can_give_them_away(client, db, two):
    owner, meera = two
    new = {"name": "Bowl", "price": 100}
    mine = client.post("/api/portal/products", headers=meera, json=new).json()
    assert mine["payee_id"] == "meera"
    assert client.post("/api/portal/products", headers=meera, json={**new, "payee_id": "owner"}).json()["payee_id"] == "owner"
    assert client.post("/api/portal/products", headers=meera, json={**new, "payee_id": "stranger"}).status_code == 422
    # Meera can't take the owner's item; the owner can hand it over, and she can hand hers back
    vase = "/api/portal/products/vase"
    assert client.patch(vase, headers=meera, json={"payee_id": "meera"}).status_code == 403
    assert client.patch(vase, headers=meera, json={"payee_id": "owner", "name": "Vase"}).json()["name"] == "Vase"
    assert client.patch(vase, headers=owner, json={"payee_id": "stranger"}).status_code == 422
    assert client.patch(vase, headers=owner, json={"payee_id": "meera"}).json()["payee_id"] == "meera"
    assert client.patch(vase, headers=meera, json={"payee_id": "owner"}).status_code == 200
    assert {p["id"]: p["payee_name"] for p in client.get("/api/portal/products", headers=owner).json()}["shawl"] == "Meera"


def test_admins_see_how_each_is_paid_but_not_their_details(client, db, two):
    owner, meera = two
    save(client, meera)
    assert [(a["name"], a["method"]) for a in client.get("/api/admin/admins", headers=owner).json()] == [("Owner", "later"), ("Meera", "bank")]
    assert "9012" not in client.get("/api/admin/admins", headers=owner).text


# ---------- the second look before anyone is charged ----------
@pytest.mark.parametrize("change,says", [
    (lambda db: db.products.update_one({"id": "shawl"}, {"$set": {"payee_id": "owner"}}), "Shawl has just been changed"),
    (lambda db: db.products.update_one({"id": "shawl"}, {"$set": {"price": 900}}), "Shawl has just been changed"),
    (lambda db: db.products.delete_one({"id": "shawl"}), "Shawl has just been changed"),
    (lambda db: db.products.update_one({"id": "shawl"}, {"$set": {"real": False}}), "Shawl has just been changed"),
    (lambda db: db.payouts.update_one({"admin_id": "meera"}, {"$set": {"razorpay_key_id": "rzp_other"}}), "way to pay"),
    (lambda db: db.payouts.update_one({"admin_id": "meera"}, {"$set": {"method": "later"}}), "way to pay"),
])
def test_nobody_is_charged_if_the_admin_changes_mid_checkout(client, db, two, monkeypatch, change, says):
    """The change lands while Razorpay is opening the payment, after the bag was first read."""
    opened = []

    class Slow(FakeRazorpay):
        def create(self, data):
            opened.append(data)
            run(change(db))
            return super().create(data)
    monkeypatch.setattr(server.razorpay, "Client", Slow)
    save(client, two[1], method="razorpay", razorpay_key_id="rzp_meera", razorpay_secret="shh")
    r = buy(client, "shawl")
    assert r.status_code == 409 and says in r.json()["detail"]
    assert run(db.orders.count_documents({})) == 0
    # Razorpay's own dashboard also shows whose order it was
    assert opened[0]["notes"]["paid to"] == "Meera"
