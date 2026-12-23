"""Checkout, payments, the order workflow, tracking and reports."""
import json
from datetime import timedelta
from pathlib import Path

import pytest

import server
from conftest import add_user, auth, make_category, make_product, run

ORDER = {"name": "Asha", "phone": "9845000000", "email": "asha@example.com", "address": "Sample Road, Bengaluru"}


def place(client, items=None, **kw):
    return client.post("/api/orders", json={**ORDER, **kw, "items": items if items is not None else [{"product_id": "p1", "qty": 2}]})


@pytest.fixture
def product(db):
    return make_product(db)


# ---------- placing orders ----------
def test_pay_later_order(client, db, product):
    r = place(client)
    assert r.json()["payment"] == "pay_later" and r.json()["total"] == 2000
    o = run(db.orders.find_one({}))
    assert o["status"] == server.NEW_ORDER and o["unread_admin"] is True and o["timeline"][0]["status"] == server.NEW_ORDER


def test_cash_on_delivery_is_the_shoppers_choice(client, db, admin, product):
    r = place(client, method="cod")
    assert r.json()["payment"] == "cod" and r.json()["total"] == 2000
    o = run(db.orders.find_one({}))
    assert o["payment_status"] == "cod" and o["status"] == server.NEW_ORDER and o["payment_method"] == "cod"
    assert o["timeline"][0]["note"] == "Cash on delivery" and o["unread_admin"] is True
    # The admin confirms the cash was collected on delivery
    assert client.post(f"/api/orders/{o['id']}/paid", headers=admin).json()["payment_status"] == "paid"


def test_sale_price_is_charged(client, db):
    make_product(db, sale_price=700)
    assert place(client).json()["total"] == 1400


def test_bad_carts_are_refused(client, db, product):
    assert place(client, items=[]).status_code == 400
    assert place(client, items=[{"product_id": "nope", "qty": 1}]).status_code == 400
    make_product(db, id="gone", in_stock=False)
    r = place(client, items=[{"product_id": "gone", "qty": 1}])
    assert r.status_code == 400 and "Neel Vase" in r.json()["detail"]


class FakeOrderApi:
    def __init__(self, error=None):
        self.error = error

    def create(self, data):
        if self.error:
            raise self.error
        return {"id": "order_rzp_1", "amount": data["amount"]}


class FakeUtility:
    def __init__(self, error=None):
        self.error = error

    def verify_payment_signature(self, params):
        if self.error:
            raise self.error


class FakeRzp:
    def __init__(self, create_error=None, verify_error=None):
        self.order = FakeOrderApi(create_error)
        self.utility = FakeUtility(verify_error)


def online(monkeypatch, **kw):
    monkeypatch.setattr(server, "get_rzp", lambda: (FakeRzp(**kw), "rzp_key"))


def test_online_payment_round_trip(client, db, product, monkeypatch):
    online(monkeypatch)
    assert client.post("/api/payments/preview", json={"items": [{"product_id": "p1", "qty": 2}]}).json() == [{"method": "razorpay", "total": 2000, "items": ["Neel Vase"]}]
    r = place(client).json()
    assert r["payment"] == "razorpay" and r["amount"] == 200000 and r["razorpay_order_id"] == "order_rzp_1"
    # Unpaid orders stay out of the owner's queue
    assert run(db.orders.find_one({}))["status"] == "Awaiting payment"
    body = {"order_id": r["order_id"], "razorpay_order_id": "order_rzp_1", "razorpay_payment_id": "pay_1", "razorpay_signature": "sig"}
    assert client.post("/api/payments/verify", json=body).json()["order_number"] == r["order_number"]
    o = run(db.orders.find_one({}))
    assert o["payment_status"] == "paid" and o["status"] == server.NEW_ORDER
    # Verifying twice is harmless
    assert client.post("/api/payments/verify", json=body).status_code == 200
    assert client.post("/api/payments/verify", json={**body, "order_id": "nope"}).status_code == 404


@pytest.mark.parametrize("error,status", [
    (server.razorpay.errors.BadRequestError("Authentication failed"), "misconfigured"),
    (RuntimeError("timeout"), "unavailable"),
])
def test_payment_provider_failures_are_explained(client, product, monkeypatch, error, status):
    online(monkeypatch, create_error=error)
    r = place(client)
    assert r.status_code == 502 and status in r.json()["detail"]


@pytest.mark.parametrize("error,code", [(server.razorpay.errors.SignatureVerificationError("bad"), 400), (RuntimeError("down"), 502)])
def test_payment_verification_failures(client, product, monkeypatch, error, code):
    online(monkeypatch, verify_error=error)
    r = place(client).json()
    body = {"order_id": r["order_id"], "razorpay_order_id": "order_rzp_1", "razorpay_payment_id": "p", "razorpay_signature": "s"}
    assert client.post("/api/payments/verify", json=body).status_code == code


def test_verify_without_payments_enabled(client, db, product, monkeypatch):
    online(monkeypatch)
    r = place(client).json()
    monkeypatch.setattr(server, "get_rzp", lambda: (None, None))  # the store's keys were taken away meanwhile
    body = {"order_id": r["order_id"], "razorpay_order_id": "order_rzp_1", "razorpay_payment_id": "p", "razorpay_signature": "s"}
    assert client.post("/api/payments/verify", json=body).status_code == 400
    assert client.post("/api/payments/preview", json={"items": [{"product_id": "p1", "qty": 1}]}).json()[0]["method"] == "later"


def test_razorpay_keys_come_from_env_or_secrets_file(monkeypatch, tmp_path):
    monkeypatch.setattr(server, "SECRETS_FILE", tmp_path / "s.env")
    (tmp_path / "s.env").write_text("RAZORPAY_KEY_ID=file_id\nRAZORPAY_KEY_SECRET=file_secret\n")
    assert server.rzp_keys() == ("file_id", "file_secret")
    monkeypatch.setenv("RAZORPAY_KEY_ID", " env_id ")
    assert server.rzp_keys()[0] == "env_id"
    client, kid = server.get_rzp()
    assert client is not None and kid == "env_id"


# ---------- the workflow ----------
@pytest.fixture
def order(client, db, product):
    place(client)
    return run(db.orders.find_one({}, {"_id": 0}))


def test_an_admin_moves_an_order_along(client, db, admin, order):
    oid = order["id"]
    assert client.get("/api/orders/unread", headers=admin).json() == {"count": 1}
    assert client.post(f"/api/orders/{oid}/read", headers=admin).json() == {"ok": True}
    assert client.get("/api/orders/unread", headers=admin).json() == {"count": 0}
    assert client.post("/api/orders/nope/read", headers=admin).status_code == 404
    for status in ("Order approved by manufacturing", "Delivered"):
        o = client.post(f"/api/orders/{oid}/updates", headers=admin, json={"status": status, "note": "ok"}).json()
        assert o["status"] == o["public_status"] == status and o["timeline"][-1]["note"] == "ok"
    for bad in ("Teleported", "Assigned", "Weaving"):
        assert client.post(f"/api/orders/{oid}/updates", headers=admin, json={"status": bad}).status_code == 400
    assert [x["id"] for x in client.get("/api/orders", headers=admin).json()] == [oid]
    track = client.get(f"/api/track/{order['order_number'].lower()}").json()
    assert track["public_status"] == "Delivered" and [x["status"] for x in track["steps"]] == ["Order placed", "Order approved by manufacturing", "Delivered"]
    assert client.get("/api/track/AO-0").status_code == 404
    assert client.get("/api/activity", headers=admin).json()[0]["entry"]["status"] == "Delivered"


def test_out_for_delivery_needs_the_couriers_tracking_number(client, db, admin, shopper, order):
    url, number = f"/api/orders/{order['id']}/updates", order["order_number"]
    r = client.post(url, headers=admin, json={"status": "Out for delivery", "tracking_number": "  "})
    assert r.status_code == 400 and "tracking number" in r.json()["detail"]
    assert client.post(url, headers=admin, json={"status": "Out for delivery", "tracking_number": "x" * 61}).status_code == 422
    assert run(db.orders.find_one({}))["status"] == server.NEW_ORDER
    o = client.post(url, headers=admin, json={"status": "Out for delivery", "tracking_number": " DT 123 ", "note": "Left today"}).json()
    assert o["tracking_number"] == "DT 123" and o["timeline"][-1]["note"] == "Courier tracking number DT 123. Left today"
    # A wrong number can be put right, and it stays once the order is delivered
    client.post(url, headers=admin, json={"status": "Out for delivery", "tracking_number": "DT 124"})
    assert client.post(url, headers=admin, json={"status": "Delivered"}).json()["tracking_number"] == "DT 124"
    # Only whoever ordered it is given the number: order numbers can be guessed
    assert "tracking_number" not in client.get(f"/api/track/{number}").json()
    assert "tracking_number" not in client.get(f"/api/track/{number}", headers=shopper).json()
    me = client.get("/api/auth/me", headers=shopper).json()
    run(db.orders.update_one({}, {"$set": {"user_id": me.get("user", me)["id"]}}))
    assert client.get(f"/api/track/{number}", headers=shopper).json()["tracking_number"] == "DT 124"
    assert client.get("/api/my/orders", headers=shopper).json()[0]["tracking_number"] == "DT 124"


DESK = "orders@theancientorigins.com"


def test_every_step_is_emailed_to_the_customer_and_the_orders_desk(client, db, admin, product, mails, monkeypatch):
    monkeypatch.setenv("FRONTEND_URL", "https://shop.example/")
    number = place(client).json()["order_number"]
    o = run(db.orders.find_one({}))
    assert [(m["to"], m["reply_to"]) for m in mails] == [("asha@example.com", DESK), (DESK, "asha@example.com")]
    assert {m["sender"] for m in mails} == {f"The Ancient Origins <{DESK}>"}
    assert mails[0]["subject"] == f"Hooray, we have your order {number}!" and mails[1]["subject"] == f"Order {number}: Order placed (Asha)"
    assert "Namaste Asha" in mails[0]["text"] and "- Neel Vase x 2: ₹2,000" in mails[0]["text"] and "/store" not in mails[0]["text"]  # a guest has no Orders to sign in to
    assert "Sample Road" in mails[1]["text"] and f"https://shop.example/admin?view=orders&order={o['id']}" in mails[1]["text"]
    assert o["timeline"][0]["emailed"] == ["asha@example.com", DESK] and o["timeline"][0]["email_problem"] == ""
    for status in server.ORDER_STATUSES[1:]:
        mails.clear()
        body = {"status": status, "note": "Shelf 4", "tracking_number": "DT 123"}
        assert client.post(f"/api/orders/{o['id']}/updates", headers=admin, json=body).status_code == 200
        assert [m["to"] for m in mails] == ["asha@example.com", DESK] and status in mails[1]["subject"]
        assert mails[0]["subject"] == server.order_mail.SUBJECTS[status].format(n=number) and number in mails[0]["subject"]
        assert server.order_mail.SAYS[status] in mails[0]["text"]
        assert ("With care,\nThe Ancient Origins" in mails[0]["text"]) == (status == "Cancelled")
        # The team's note stays with the team
        assert "Shelf 4" in mails[1]["text"] and "By Owner" in mails[1]["text"] and "Shelf 4" not in mails[0]["text"]
        assert ("Courier tracking number: DT 123" in mails[0]["text"]) == (status == "Out for delivery")
    # Steps a customer can see never carry who was emailed
    assert set(client.get(f"/api/track/{number}").json()["steps"][0]) == {"status", "at"}


def test_the_whole_progress_is_inside_each_email(client, db, admin, product, mails):
    place(client)
    oid = run(db.orders.find_one({}))["id"]
    run(db.orders.update_one({}, {"$set": {"timeline.0.at": "2026-12-04T20:00:00+00:00"}}))  # past midnight in India
    mails.clear()
    client.post(f"/api/orders/{oid}/updates", headers=admin, json={"status": server.ORDER_STEPS[2]})
    text = mails[0]["text"]
    assert "Your order's journey\n✓ Order placed, 5 Dec 2026\n✓ Order approved by manufacturing\n✓ Order ready for dispatch, " in text
    assert "(now)\n○ Order sent for packing\n○ Out for delivery\n○ Delivered\n" in text
    client.post(f"/api/orders/{oid}/updates", headers=admin, json={"status": "Delivered"})
    assert "✓ Delivered, " in mails[2]["text"] and "○" not in mails[2]["text"] and "(now)" not in mails[2]["text"]
    client.post(f"/api/orders/{oid}/updates", headers=admin, json={"status": "Cancelled"})
    assert "journey" not in mails[4]["text"]
    assert server.order_mail.STEPS == server.ORDER_STEPS


def test_a_confirmed_payment_is_emailed(client, db, admin, product, mails):
    place(client)
    o = run(db.orders.find_one({}))
    run(db.orders.update_one({}, {"$set": {"payment_status": "awaiting_transfer"}}))
    mails.clear()
    assert client.post(f"/api/orders/{o['id']}/paid", headers=admin).status_code == 200
    assert [m["to"] for m in mails] == ["asha@example.com", DESK] and mails[1]["subject"].endswith("Payment received (Asha)")
    assert "Your payment has arrived" in mails[0]["text"] and "We have received it" in mails[0]["text"] and "✓ Order placed" in mails[0]["text"] and "Payment: Paid" in mails[1]["text"]


def test_the_address_is_kept_line_by_line(client, db, admin, product, mails):
    who = {k: v for k, v in ORDER.items() if k != "address"}
    place = lambda **lines: client.post("/api/orders", json={**who, **lines, "items": [{"product_id": "p1", "qty": 1}]})
    assert place(address_line1=" Flat 1,  Lotus ", address_line2="Sample Road", address_line3="Bengaluru 560001").status_code == 200
    assert place(address_line1="Flat 1", address_line3="Bengaluru 560001").status_code == 200
    got = [o["customer"]["address"] for o in run(db.orders.find({}).to_list(9))]
    assert got == ["Flat 1, Lotus\nSample Road\nBengaluru 560001", "Flat 1\nBengaluru 560001"]
    assert any(got[0] in m["text"] for m in mails)
    for bad in ({}, {"address_line1": "Flat 1"}, {"address_line3": "Bengaluru 560001"}, {"address": "Road"}):
        r = place(**bad)
        assert r.status_code == 422 and "address" in r.json()["detail"][0]["msg"]


def test_a_guest_can_order_but_has_to_leave_an_email_address(client, db, shopper, product):
    r = place(client, email="")
    assert r.status_code == 422 and "email address" in r.json()["detail"] and run(db.orders.count_documents({})) == 0
    ok = place(client)
    assert ok.status_code == 200 and ok.json()["emails"] is False and run(db.orders.find_one({}))["user_id"] is None
    # With an account there's already an address to write to
    assert client.post("/api/orders", headers=shopper, json={**ORDER, "email": "", "items": [{"product_id": "p1", "qty": 1}]}).status_code == 200


def test_updates_go_to_the_registered_address_and_a_different_one_typed_at_the_checkout(client, db, admin, shopper, product, mails, monkeypatch):
    items = [{"product_id": "p1", "qty": 1}]
    client.post("/api/orders", headers=shopper, json={**ORDER, "email": "Gift@example.com", "items": items})
    assert [m["to"] for m in mails] == ["asha@example.com", "Gift@example.com", DESK] and mails[2]["reply_to"] == "asha@example.com"
    mails.clear()
    oid = run(db.orders.find_one({}))["id"]
    client.post(f"/api/orders/{oid}/updates", headers=admin, json={"status": server.ORDER_STEPS[1]})
    assert [m["to"] for m in mails] == ["asha@example.com", "Gift@example.com", DESK]
    # The same address in other capitals is written to once
    mails.clear()
    client.post("/api/orders", headers=shopper, json={**ORDER, "email": "ASHA@example.com", "items": items})
    assert [m["to"] for m in mails] == ["asha@example.com", DESK]
    # Leaving the address out, or changing it, doesn't get an account round the limit
    mails.clear()
    monkeypatch.setattr(server, "NEW_ORDER_EMAILS", 2)
    client.post("/api/orders", headers=shopper, json={**ORDER, "email": "other@example.com", "items": items})
    assert [m["to"] for m in mails] == ["other@example.com", DESK]


# ---------- requests ----------
SUPPORT = "support@theancientorigins.com"
WHO = {"email": "ravi@example.com", "phone": "+91 98765 43210"}


def test_a_request_is_emailed_to_the_support_team(client, db, shopper, mails, monkeypatch):
    make_category(db, "tex", "Handloom/Textiles")
    make_category(db, "saree", "Sarees", parent="tex")
    run(db.states.insert_one({"id": "goa", "name": "Goa"}))
    r = client.post("/api/requests", json={**WHO, "message": " A red Paithani, under 9000 ", "category": "saree"})
    assert r.status_code == 200 and r.json()["message"] == "We have sent your request/clarification to the support team. They will get back to you."
    m = mails[0]
    assert (m["to"], m["reply_to"], m["subject"]) == (SUPPORT, "ravi@example.com", "Request: Sarees") and SUPPORT in m["sender"]
    assert "What they need\nA red Paithani, under 9000\n" in m["text"] and "Category: Handloom/Textiles > Sarees" in m["text"] and "From\nEmail: ravi@example.com\nMobile: +91 98765 43210\n" in m["text"]
    # Someone signed in is named, and reached at what they gave
    monkeypatch.setenv("SUPPORT_EMAIL", "desk@example.com")
    assert client.post("/api/requests", headers=shopper, json={**WHO, "message": "Azulejo tiles", "state": "goa"}).status_code == 200
    m = mails[1]
    assert (m["to"], m["reply_to"], m["subject"]) == ("desk@example.com", "ravi@example.com", "Request: Goa") and "From\nAsha\nEmail: ravi@example.com\nMobile: +91" in m["text"]
    # A shelf that has gone since the page was opened doesn't lose the request
    assert client.post("/api/requests", headers=shopper, json={**WHO, "message": "Anything", "category": "gone", "state": "gone"}).status_code == 200
    assert mails[2]["subject"] == "Request: from the shop"


def test_a_request_says_what_how_many_and_what_to_change(client, db, admin, mails):
    make_category(db, "metal", "Metalcrafts")
    ask = {**WHO, "product": " Brass  lamp ", "category": "metal"}
    ids = [client.post("/api/requests", json={**ask, **more}).json()["id"] for more in ({}, {"quantity": 10}, {"quantity": 11, "custom": " Engrave our name "})]
    assert [m["subject"] for m in mails] == ["Request: Metalcrafts", "Request: Metalcrafts", "Bulk request: Metalcrafts"]
    assert "What they need\nBrass lamp\nQuantity: 11 (bulk order)\nCustom request: Engrave our name\n" in mails[2]["text"]
    kept = {r["id"]: r for r in client.get("/api/admin/support/requests", headers=admin).json()}
    assert kept[ids[0]]["message"] == "Brass lamp\nQuantity: 1"
    assert [(kept[i]["product"], kept[i]["quantity"], kept[i]["bulk"]) for i in ids] == [("Brass lamp", 1, False), ("Brass lamp", 10, False), ("Brass lamp", 11, True)]
    for bad in ({"quantity": 0}, {"quantity": 1.5}, {"product": " "}):
        assert client.post("/api/requests", json={**ask, **bad}).status_code == 422


def test_a_request_needs_a_mobile_number_and_an_email_address(client, shopper, mails):
    for h in ({}, shopper):
        for bad in ({"email": ""}, {"phone": " "}):
            r = client.post("/api/requests", headers=h, json={**WHO, "product": "A vase", **bad})
            assert r.status_code == 422 and "mobile number and email address" in r.json()["detail"]
    for bad in ({"email": "ravi"}, {"phone": "call me"}, {"phone": "123"}):
        assert client.post("/api/requests", json={**WHO, "product": "A vase", **bad}).status_code == 422
    assert mails == []


def test_a_request_needs_words(client, mails):
    r = client.post("/api/requests", json={**WHO, "message": "  "})
    assert r.status_code == 422 and r.json()["detail"] == "Tell us what you're looking for."
    assert mails == [] and client.post("/api/requests", json={**WHO, "message": "A vase"}).status_code == 200


def test_the_workspace_shows_who_asked_for_what(client, db, admin, shopper, mails, monkeypatch):
    make_category(db, "wood", "Wooden handicrafts")
    client.post("/api/requests", json={**WHO, "message": "An elephant", "category": "wood"})
    # One that can't be emailed is still kept, and says so
    monkeypatch.delenv("SMTP_HOST")
    assert client.post("/api/requests", headers=shopper, json={**WHO, "message": "A vase"}).status_code == 200
    url = "/api/admin/support/requests"
    vase, elephant = client.get(url, headers=admin).json()
    assert (elephant["name"], elephant["email"], elephant["phone"], elephant["user_id"], elephant["category"], elephant["emailed"]) == ("", *WHO.values(), None, "Wooden handicrafts", True)
    assert (vase["name"], vase["email"], vase["user_id"], vase["message"], vase["emailed"]) == ("Asha", "ravi@example.com", "asha", "A vase", False)
    # Answered ones go below those still waiting
    assert client.patch(f"{url}/{vase['id']}", headers=admin, json={"done": True}).json()["done"] is True
    assert [r["message"] for r in client.get(url, headers=admin).json()] == ["An elephant", "A vase"]
    client.delete(f"{url}/{vase['id']}", headers=admin)
    assert len(client.get(url, headers=admin).json()) == 1
    assert client.patch(f"{url}/gone", headers=admin, json={"done": True}).status_code == 404
    assert client.get(url, headers=shopper).status_code == 403 and client.get(url).status_code == 401


def test_replies_reach_whoever_asked_in_their_notifications(client, db, admin, shopper, mails, monkeypatch):
    monkeypatch.setenv("FRONTEND_URL", "https://shop.example/")
    ask = {**WHO, "message": "An elephant"}
    guest, mine = (client.post("/api/requests", json=ask, headers=h).json()["id"] for h in ({}, shopper))
    assert "https://shop.example/admin?view=support&tab=requests" in mails[0]["text"] and "notifications" in mails[0]["text"]
    look = lambda headers={}, **ids: client.post("/api/notifications", headers=headers, json=ids).json()
    assert look(request_ids=[guest]) == []
    for rid, text in ((guest, " We have one. "), (mine, "In January.")):
        r = client.post(f"/api/admin/support/requests/{rid}/reply", headers=admin, json={"text": text}).json()
        assert r["done"] is True and r["replies"][0]["text"] == text.strip()
    [n] = look(request_ids=[guest])
    assert (n["kind"], n["source"], n["about"], n["text"], n["read"]) == ("request", guest, "An elephant", "We have one.", False)
    # Someone signed in finds theirs on any device; nobody else can, even with its id
    assert [x["text"] for x in look(shopper)] == ["In January."]
    assert look(request_ids=[mine]) == [] and look() == []
    assert client.post("/api/notifications/read", json={"request_ids": [mine, guest], "upto": n["at"]}).json() == {"ok": True}
    assert look(request_ids=[guest])[0]["read"] is True and look(shopper)[0]["read"] is False
    # A later reply is new again
    client.post(f"/api/admin/support/requests/{guest}/reply", headers=admin, json={"text": "It has shipped."})
    assert [(x["text"], x["read"]) for x in look(request_ids=[guest])] == [("It has shipped.", False), ("We have one.", True)]
    url = "/api/admin/support/requests"
    assert client.post(f"{url}/gone/reply", headers=admin, json={"text": "Hi"}).status_code == 404
    assert client.post(f"{url}/{guest}/reply", headers=admin, json={"text": "  "}).status_code == 422
    assert client.post(f"{url}/{guest}/reply", headers=shopper, json={"text": "Hi"}).status_code == 403


def test_replies_in_the_chat_are_notified_too(client, db, admin, shopper):
    line = lambda role, text, at: {"id": text, "role": role, "text": text, "at": at}
    talk = [line("customer", "Any urlis?", "2026-12-22T10:00"), line("assistant", "One moment", "2026-12-22T10:01"), line("owner", "Yes, two", "2026-12-22T10:02"), line("customer", "Big ones?", "2026-12-22T10:03"), line("owner", "One is", "2026-12-22T10:04")]
    run(db.chats.insert_one({"id": "c1", "user_id": "asha", "messages": talk}))
    got = client.post("/api/notifications", headers=shopper, json={"chat_ids": ["c1"]}).json()
    assert [(n["kind"], n["about"], n["text"]) for n in got] == [("chat", "Big ones?", "One is"), ("chat", "Any urlis?", "Yes, two")]
    client.post("/api/notifications/read", headers=shopper, json={"chat_ids": ["c1"], "upto": "2026-12-22T10:02"})
    assert [n["read"] for n in client.post("/api/notifications", headers=shopper, json={}).json()] == [False, True]


def test_admins_are_notified_of_orders_placed(client, db, admin, shopper, product):
    place(client)
    add_user(db, "meera", "admin", "Meera")
    look = lambda h: client.post("/api/notifications", headers=h, json={}).json()
    [n] = look(admin)
    o = run(db.orders.find_one({}))
    assert (n["kind"], n["source"], n["about"], n["who"], n["total"], n["read"]) == ("order", o["id"], o["order_number"], "Asha", 2000, False)
    assert n["text"] == f"{o['items'][0]['name']} × 2" and n["at"] == o["timeline"][0]["at"]
    # Nobody else hears of it, or can mark it read, and one still being paid for isn't placed yet
    assert look(shopper) == [] and client.post("/api/notifications", json={}).json() == []
    seen = lambda h, **kw: client.post("/api/notifications/read", headers=h, json={"upto": n["at"], **kw})
    seen(shopper, orders=True), seen(admin)
    assert look(admin)[0]["read"] is False
    run(db.orders.insert_one({**{k: v for k, v in o.items() if k != "_id"}, "id": "unpaid", "payment_status": "pending"}))
    assert len(look(admin)) == 1
    # Each admin reads it for themselves, until one of them opens it in the workspace
    seen(admin, orders=True)
    assert look(admin)[0]["read"] is True and look(auth("meera", "admin"))[0]["read"] is False
    client.post(f"/api/orders/{o['id']}/read", headers=admin)
    assert look(auth("meera", "admin"))[0]["read"] is True


def test_requests_cannot_flood_the_support_team(client, mails):
    ask = {**WHO, "message": "A vase"}
    codes = [client.post("/api/requests", json=ask).status_code for _ in range(server.REQUEST_LIMITS[0] + 1)]
    assert codes == [200] * server.REQUEST_LIMITS[0] + [429] and len(mails) == server.REQUEST_LIMITS[0]


def test_an_online_order_is_emailed_once_it_is_paid(client, db, product, mails, monkeypatch):
    online(monkeypatch)
    r = place(client).json()
    assert mails == []
    body = {"order_id": r["order_id"], "razorpay_order_id": "order_rzp_1", "razorpay_payment_id": "pay_1", "razorpay_signature": "sig"}
    for _ in range(2):
        assert client.post("/api/payments/verify", json=body).status_code == 200
    assert [m["to"] for m in mails] == ["asha@example.com", DESK] and "Payment: Paid" in mails[1]["text"]


def test_order_emails_that_cannot_go_are_noted(client, db, admin, shopper, product, mails, monkeypatch):
    last = lambda: run(db.orders.find({}, {"_id": 0}).sort("created_at", -1).to_list(1))[0]["timeline"][-1]
    # Without an address on the order, the one on the account is used; without either, only the desk is told
    monkeypatch.setenv("FRONTEND_URL", "https://shop.example")
    client.post("/api/orders", headers=shopper, json={**ORDER, "email": "", "items": [{"product_id": "p1", "qty": 1}]})
    assert "https://shop.example/store" in mails[0]["text"]
    assert last()["emailed"] == ["asha@example.com", DESK]
    monkeypatch.setenv("ORDERS_EMAIL", "desk@example.com")
    run(db.orders.update_one({}, {"$set": {"user_id": None}}))  # as orders from before addresses were asked for
    oid = run(db.orders.find_one({}))["id"]
    client.post(f"/api/orders/{oid}/updates", headers=admin, json={"status": "Delivered"})
    assert last()["emailed"] == ["desk@example.com"] and "no email address" in last()["email_problem"]
    # One address failing doesn't stop the other
    def half(to, *_):
        if to != "desk@example.com":
            raise RuntimeError("refused")
    monkeypatch.setattr(server, "send_mail", half)
    assert place(client).status_code == 200
    assert last()["emailed"] == ["desk@example.com"] and last()["email_problem"] == "Couldn't email asha@example.com"
    # Nobody's inbox can be flooded from the checkout
    monkeypatch.setattr(server, "NEW_ORDER_EMAILS", 0)
    place(client)
    assert last()["emailed"] == ["desk@example.com"] and "Too many orders" in last()["email_problem"]
    monkeypatch.delenv("SMTP_HOST")
    place(client)
    assert last()["emailed"] == [] and "isn't set up" in last()["email_problem"]


def test_the_first_email_says_how_to_pay_when_payment_is_due():
    o = {"id": "o1", "order_number": "AO-1", "customer": {"name": "Asha", "phone": "1", "address": "Road"}, "items": [{"name": "Vase", "qty": 1, "price": 99.5}], "total": 99.5, "payment_status": "awaiting_transfer", "payee_name": "Meera"}
    shop = {"name": "Shop", "phone": ""}
    text = server.order_mail.for_customer(o, "Order placed", shop, "", {"method": "upi", "upi_id": "meera@bank", "account_name": "Meera"})
    assert "send ₹99.50 to:\nUPI ID: meera@bank\nName: Meera\nReference: AO-1" in text and "http" not in text
    assert "haven't paid" not in server.order_mail.for_customer(o, "Delivered", shop, "")
    desk = server.order_mail.for_desk(o, server.tl("customer", "Asha", "Order placed"), "")
    assert "By the customer" in desk and "Waiting for the customer's payment, to Meera" in desk
    assert set(server.order_mail.SAYS) == set(server.order_mail.SUBJECTS) == {*server.ORDER_STATUSES, "Payment received"}


def test_older_orders_move_to_the_step_that_matches(client, db, order):
    made = [server.tl("admin", "Owner", s) for s in ("Accepted", "Weaving", "Ready", "Payment received")]
    run(db.orders.update_one({}, {"$set": {"status": "Weaving", "public_status": "Weaving"}, "$push": {"timeline": {"$each": made}}}))
    run(db.orders.insert_one({"id": "new", "status": "Awaiting payment", "public_status": "Awaiting payment", "timeline": []}))
    run(db.orders.insert_one({"id": "sent", "status": "Dispatched", "public_status": "Dispatched", "timeline": []}))
    run(db.knowledge.insert_many([{"id": "k1", "answer": list(server.assistant.REWORDED)[2]}, {"id": "k2", "answer": "Mine"}, {"id": "k3", "answer": list(server.assistant.REWORDED)[0]}]))
    for _ in range(2):  # every start runs it, and only the first changes anything
        run(server.rename_order_steps())
        o = run(db.orders.find_one({"id": order["id"]}))
        assert o["status"] == o["public_status"] == "Order approved by manufacturing"
        assert [e["status"] for e in o["timeline"]] == ["Order placed", "Order approved by manufacturing", "Weaving", "Order ready for dispatch", "Payment received"]
        assert run(db.orders.find_one({"id": "new"}))["status"] == "Awaiting payment"
        assert run(db.orders.find_one({"id": "sent"}))["public_status"] == "Out for delivery"
        assert [k["answer"] for k in run(db.knowledge.find({}).to_list(9))] == [server.assistant.PROGRESS, "Mine", server.assistant.ORDERING]


def test_the_site_and_the_server_agree_on_the_steps():
    js = (Path(server.__file__).parent.parent / "frontend/src/lib/orderStates.js").read_text()
    assert json.dumps(server.ORDER_STEPS) in js


def test_maker_accounts_and_their_orders_are_retired(client, db, admin, order):
    add_user(db, "studio", "manufacturer", "Sample Studio", password="secret123")
    internal = {**server.tl("admin", "Owner", "Assigned"), "confirmed": True}
    unseen = {**server.tl("manufacturer", "Sample Studio", "Ready"), "confirmed": False}
    run(db.orders.update_one({}, {"$set": {"status": "Assigned"}, "$push": {"timeline": {"$each": [internal, unseen]}}}))
    run(server.retire_makers())
    # They can still sign in, as a customer, but not into the workspace
    login = {"email": "studio@example.com", "password": "secret123"}
    assert client.post("/api/auth/login", json=login).json()["user"]["role"] == "customer"
    assert client.post("/api/auth/login", json={**login, "role": "admin"}).status_code == 401
    assert run(db.orders.find_one({}))["status"] == "Order placed"
    # What only the store saw before stays out of the customer's view
    assert [x["status"] for x in client.get(f"/api/track/{order['order_number']}").json()["steps"]] == ["Order placed"]


def test_stats(client, db, admin, order):
    make_product(db, id="pend", status="pending")
    make_product(db, id="out", in_stock=False)
    s = client.get("/api/admin/stats", headers=admin).json()
    assert s == {"new_orders": 1, "out_of_stock": 1, "live_products": 2, "unread": 1}


# ---------- reports ----------
def add_order(db, oid, created, items, status="Order sent for packing", payment="paid", payee=None, customer=None):
    run(db.orders.insert_one({"id": oid, "order_number": oid, "created_at": created, "payment_status": payment, "status": status,
                              "payee_name": payee, "customer": customer or {"name": "Asha", "email": "asha@example.com", "phone": "1"},
                              "items": items, "total": sum(i["price"] * i["qty"] for i in items), "timeline": []}))


def test_reports_totals_breakdowns_and_period(client, db, admin):
    make_product(db, id="costed", cost_price=600)
    make_product(db, id="uncosted", cost_price=None)
    line = lambda pid, price, qty: {"product_id": pid, "price": price, "qty": qty}
    add_order(db, "o1", "2026-12-10T00:00:00+00:00", [line("costed", 1000, 2), line("uncosted", 500, 1)], payee="Meera")
    add_order(db, "o2", "2026-12-12T00:00:00+00:00", [line("costed", 1000, 1)], customer={"name": "Ravi", "phone": "2"})
    add_order(db, "o3", "2026-11-01T00:00:00+00:00", [line("costed", 1000, 1)])
    add_order(db, "x1", "2026-12-11T00:00:00+00:00", [line("costed", 1000, 9)], status="Cancelled")
    add_order(db, "x2", "2026-12-11T00:00:00+00:00", [line("costed", 1000, 9)], payment="pending", status="Awaiting payment")

    everything = client.get("/api/admin/reports", headers=admin).json()
    assert everything["total"] == {"orders": 3, "units": 5, "sales": 4500, "profit": 1600, "uncosted": 1}

    dec = client.get("/api/admin/reports", headers=admin, params={"start": "2026-12-01", "end": "2027-01-01"}).json()
    assert dec["total"] == {"orders": 2, "units": 4, "sales": 3500, "profit": 1200, "uncosted": 1}
    assert [(r["name"], r["sales"]) for r in dec["by_admin"]] == [("Meera", 2500), ("Owner", 1000)]
    assert [(r["name"], r["key"]) for r in dec["by_customer"]] == [("Asha", "asha@example.com"), ("Ravi", "2")]
    assert client.get("/api/admin/reports", headers=admin, params={"start": "2026-11-01"}).json()["total"]["orders"] == 3


def test_reports_are_owner_only(client, shopper):
    assert client.get("/api/admin/reports", headers=shopper).status_code == 403


def test_orders_belong_to_the_signed_in_customer(client, db, shopper, product):
    assert place(client).status_code == 200  # a guest's order has no owner
    r = client.post("/api/orders", headers=shopper, json={**ORDER, "items": [{"product_id": "p1", "qty": 1}]})
    mine = client.get("/api/my/orders", headers=shopper).json()
    assert [o["order_number"] for o in mine] == [r.json()["order_number"]]
    assert set(mine[0]) == {"order_number", "public_status", "payment_status", "total", "items", "created_at", "steps", "pay_to", "tracking_number", "reviewed"}
    assert client.get("/api/my/orders").status_code == 401


def test_a_bad_session_still_lets_a_guest_order(client, product):
    r = client.post("/api/orders", headers={"Authorization": "Bearer junk"}, json={**ORDER, "items": [{"product_id": "p1", "qty": 1}]})
    assert r.status_code == 200


# ---------- custom orders, photos and the discussion ----------
JPG = b"\xff\xd8\xff\xe0 a photo"
DESIGN = {**WHO, "kind": "custom", "product": "Carved door", "quantity": 12, "custom": "Peacocks on both panels", "advance": True}


def photo(client, data=JPG, name="p.jpg"):
    return client.post("/api/requests/photos", files={"file": (name, data)})


def test_a_custom_order_carries_the_design_the_date_and_the_photos(client, db, admin, mails, monkeypatch):
    monkeypatch.setenv("FRONTEND_URL", "https://shop.example")
    make_category(db, "wood", "Wooden handicrafts")
    url, day = photo(client).json()["url"], (server.datetime.now(server.timezone.utc) + timedelta(days=40)).date()
    ask = {**DESIGN, "category": "wood", "needed_by": day.isoformat(), "budget": 25000, "discuss": True, "photos": [url]}
    rid = client.post("/api/requests", json=ask).json()["id"]
    assert mails[0]["subject"] == "Custom order: Wooden handicrafts"
    for part in ("made to their own design", f"Carved door\nQuantity: 12 (bulk order)\nNeeded by: {day:%d %b %Y}\nBudget: Rs 25,000 for each piece\nDesign: Peacocks on both panels\nReady to order the minimum quantity and pay an advance\nWould like to discuss the design first", f"https://shop.example{url}"):
        assert part in mails[0]["text"]
    [r] = client.get("/api/admin/support/requests", headers=admin).json()
    assert (r["kind"], r["photos"], r["needed_by"], r["budget"]) == ("custom", [url], day.isoformat(), 25000)
    assert client.get(url).content == JPG
    # A photo belongs to one request, and goes with it
    assert client.post("/api/requests", json=ask).status_code == 422
    client.delete(f"/api/admin/support/requests/{rid}", headers=admin)
    assert client.get(url).status_code == 404


def test_a_custom_order_needs_a_design_and_an_advance(client, mails):
    for bad, why in (({"custom": " "}, "design"), ({"advance": False}, "advance"), ({"needed_by": "2020-01-01"}, "passed"), ({"photos": ["/api/uploads/logo.png"]}, "photos")):
        r = client.post("/api/requests", json={**DESIGN, **bad})
        assert r.status_code == 422 and why in r.json()["detail"]
    for bad in ({"photos": ["x"] * 6}, {"budget": 0}, {"needed_by": "soon"}, {"kind": "other"}):
        assert client.post("/api/requests", json={**DESIGN, **bad}).status_code == 422
    assert mails == []


def test_only_small_real_photos_are_taken_and_unsent_ones_are_cleared(client, db, monkeypatch):
    for data, name in ((JPG, "a.exe"), (b"\x89PNG\r\n\x1a\n..", "b"), (b"RIFF1234WEBP", "c")):
        assert photo(client, data, name).status_code == 200
    for data in (b"<svg onload=x>", b"", JPG + b"0" * server.PHOTO_MAX):
        assert photo(client, data).status_code == 400
    run(db.uploads.insert_one({"name": "logo.png", "at": "2020"}))
    run(db.uploads.update_many({"shopper": True}, {"$set": {"at": "2020"}}))
    assert photo(client).status_code == 200
    assert run(db.uploads.count_documents({})) == 2  # the shop's own are never touched
    monkeypatch.setattr(server, "PHOTO_LIMITS", (1, 100))
    assert photo(client).status_code == 429


def test_the_design_is_discussed_by_its_owner_and_the_team_only(client, db, admin, shopper, mails, monkeypatch):
    held = []
    monkeypatch.setattr(server, "later", held.append)
    guest, hers = (client.post("/api/requests", json=DESIGN, headers=h).json()["id"] for h in ({}, shopper))
    mine = lambda h={}, *ids: [r["id"] for r in client.post("/api/requests/mine", headers=h, json={"request_ids": ids}).json()]
    assert mine({}, guest, hers) == [guest] and mine(shopper, guest) == [hers] and mine() == []
    sketch = photo(client).json()["url"]
    client.post(f"/api/admin/support/requests/{hers}/reply", headers=admin, json={"text": "Like this?", "photos": ["/api/uploads/sketch.png"]})
    say = lambda rid, h, **more: client.post(f"/api/requests/{rid}/messages", headers=h, json={"text": "Bigger, please", **more})
    assert [say(hers, {}).status_code, say(guest, shopper).status_code, say("gone", {}).status_code] == [404] * 3
    got = say(hers, shopper, photos=[sketch]).json()
    assert (got["kind"], got["title"]) == ("custom", "Carved door")
    assert [(m["role"], m["photos"]) for m in got["messages"]] == [("customer", []), ("owner", ["/api/uploads/sketch.png"]), ("customer", [sketch])]
    assert "by" not in got["messages"][1]
    # It waits for the team again, who hear of it by email
    kept = {r["id"]: r for r in client.get("/api/admin/support/requests", headers=admin).json()}
    assert kept[hers]["done"] is False
    run(held.pop())
    assert mails[-1]["subject"] == "About a request: Carved door" and "Asha wrote again" in mails[-1]["text"] and sketch in mails[-1]["text"]
    # Only the team's words are notified
    assert [n["text"] for n in client.post("/api/notifications", headers=shopper, json={}).json()] == ["Like this?"]
    assert say(guest, {}).status_code == 200
    monkeypatch.setattr(server, "send_mail", lambda *a: 1 / 0)
    run(held.pop())
    say(guest, {})
    monkeypatch.delenv("SMTP_HOST")
    run(held.pop())


def test_a_request_whose_email_failed_is_sent_again(client, db, mails, monkeypatch):
    monkeypatch.delenv("SMTP_HOST")
    rid = client.post("/api/requests", json={**WHO, "message": "A brass lamp"}).json()["id"]
    run(server.send_unsent_requests())  # still no mail server
    monkeypatch.setenv("SMTP_HOST", "smtp.example.com")
    run(server.send_unsent_requests())  # so new that it may still be on its way
    assert mails == [] and run(db.requests.find_one({"id": rid}))["emailed"] is False
    earlier = lambda **t: {"$set": {"at": server.ago(server.timedelta(**t))}}
    run(db.requests.update_one({"id": rid}, earlier(hours=1)))
    # One already answered, and one from long ago, are left alone
    old = run(db.requests.find_one({"id": rid}, server.NO_ID))
    run(db.requests.insert_many([{**old, "id": "answered", "done": True}, {**old, "id": "ancient", "at": server.ago(server.timedelta(days=9))}]))
    run(server.send_unsent_requests())
    run(server.send_unsent_requests())
    assert [(m["to"], m["reply_to"], m["subject"]) for m in mails] == [(SUPPORT, "ravi@example.com", "Request: from the shop")]
    assert "What they need\nA brass lamp\n" in mails[0]["text"] and run(db.requests.find_one({"id": rid}))["emailed"] is True


def test_an_item_without_a_price_cannot_be_ordered(client, db, product):
    run(db.products.update_one({"id": "p1"}, {"$set": {"price": None}}))
    r = client.post("/api/orders", json={**ORDER, "items": [{"product_id": "p1", "qty": 1}]})
    assert r.status_code == 400 and "has no price yet" in r.json()["detail"] and run(db.orders.count_documents({})) == 0


@pytest.mark.parametrize("mark", [{"$set": {"real": False}}, {"$unset": {"real": ""}}])
def test_a_trial_item_cannot_be_bought_until_it_is_marked_real(client, db, admin, product, mark):
    run(db.products.update_one({"id": "p1"}, mark))
    bag = [{"product_id": "p1", "qty": 1}]
    for path, body in (("/api/payments/preview", {"items": bag}), ("/api/orders", {**ORDER, "items": bag}), ("/api/orders", {**ORDER, "method": "cod", "items": bag})):
        r = client.post(path, json=body)
        assert r.status_code == 400 and "isn't on sale yet" in r.json()["detail"] and "trial" not in r.json()["detail"]
    assert run(db.orders.count_documents({})) == 0
    client.patch("/api/portal/products/p1", headers=admin, json={"real": True})
    assert client.post("/api/orders", json={**ORDER, "items": bag}).status_code == 200
