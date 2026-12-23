"""The assistant: what it answers, when it brings in the owner, and what the owner can do about it.
Claude's real SDK runs here, with only the network replaced."""
import json

import anthropic
import httpx
import httpx2
import pytest

import assistant
import server
from conftest import add_user, auth, make_category, make_product, run


@pytest.fixture(autouse=True)
def timers(monkeypatch):
    """What would run after the response, as (chat's coroutine, ...) for a test to run or drop."""
    held = []
    monkeypatch.setattr(server, "later", held.append)
    yield held
    for c in held:
        c.close()


@pytest.fixture
def claude(monkeypatch):
    """Answers Claude's API. Set `.reply` to a dict of fields, or `.respond` to a whole response."""
    class Fake:
        asked = []
        reply = {}
        respond = None

        def handle(self, request):
            if request.method == "GET":
                return self.respond or httpx2.Response(200, json={"id": assistant.MODEL, "type": "model", "display_name": "x", "created_at": "2026-01-01T00:00:00Z"})
            self.asked.append(json.loads(request.content))
            if self.respond:
                return self.respond
            text = json.dumps({"reply": "Hello", "items": [], "owner_request": "", "unanswered": "", "customer_name": "", **self.reply})
            return message([{"type": "text", "text": text}])

    fake = Fake()
    fake.asked = []
    real = anthropic.AsyncAnthropic
    monkeypatch.setenv("ANTHROPIC_API_KEY", "sample-key")
    monkeypatch.setattr(assistant.anthropic, "AsyncAnthropic", lambda **kw: real(**{**kw, "max_retries": 0}, http_client=anthropic.DefaultAsyncHttpxClient(transport=httpx2.MockTransport(fake.handle))))
    return fake


def message(content, stop="end_turn"):
    return httpx2.Response(200, json={"id": "msg_1", "type": "message", "role": "assistant", "model": assistant.MODEL, "content": content, "stop_reason": stop, "stop_sequence": None, "usage": {"input_tokens": 1, "output_tokens": 1}})


def say(client, text, chat=None, headers=None):
    r = client.post("/api/support/chat", json={"message": text, "chat_id": chat}, headers=headers or {})
    assert r.status_code == 200, r.text
    return r.json()


def stored(db, cid):
    return run(db.chats.find_one({"id": cid}))


# ---------- with Claude ----------
def test_claude_is_given_the_shop_and_its_answer_is_shown_with_cards(client, db, claude, shopper):
    run(server.seed_knowledge_once())
    make_category(db, "pottery", "Blue Art Pottery")
    make_product(db, id="a", name="Neel Vase", sale_price=800.0)
    make_product(db, id="b", name="Hidden Vase", status="pending")
    run(db.orders.insert_one({"id": "o1", "user_id": "asha", "order_number": "AO-7", "payment_status": "paid", "public_status": "Order sent for packing", "total": 500.0, "items": [{"name": "Stole"}], "created_at": server.now_iso()}))
    claude.reply = {"reply": "This one is lovely.", "items": [1, 1, 99]}
    out = say(client, "A blue vase?", headers=shopper)
    assert out["messages"][-1]["text"] == "This one is lovely."
    assert out["messages"][-1]["items"] == [{"id": "a", "name": "Neel Vase", "price": 800.0, "image_url": ""}]
    asked = claude.asked[0]
    shop, person = asked["system"]
    assert asked["model"] == assistant.MODEL and shop["cache_control"] == {"type": "ephemeral"}
    assert "1. Neel Vase | Blue Art Pottery | Jaipur | Rs 800 | in stock" in shop["text"]
    assert "Hidden" not in shop["text"] and "600" not in shop["text"]  # nothing unpublished, and never the cost price
    assert "What is Dhokra?" in shop["text"]
    assert "AO-7: Order sent for packing" in person["text"] and "asha@example.com" in person["text"]
    # The second message carries the conversation so far
    say(client, "Thanks", out["id"], shopper)
    assert [m["role"] for m in claude.asked[1]["messages"]] == ["user", "assistant", "user"]


def test_a_customer_with_no_orders_and_a_guest(client, db, claude, shopper):
    say(client, "Hi", headers=shopper)
    say(client, "Hi")
    assert "No orders yet" in claude.asked[0]["system"][1]["text"]
    assert "Not signed in" in claude.asked[1]["system"][1]["text"]
    assert "(nothing yet)" in claude.asked[1]["system"][0]["text"]


SUPPORT = "support@theancientorigins.com"


def test_a_guests_question_goes_to_support_with_both_ways_to_reach_them(client, db, admin, claude, mails, timers, monkeypatch):
    monkeypatch.setenv("FRONTEND_URL", "https://shop.example.com/")
    claude.reply = {"reply": "Not shown", "owner_request": "Wants a brass lamp, about 2 feet."}
    out = say(client, "I want a two foot brass lamp")
    assert out["waiting"] is True and out["needs"] == ["email", "phone"] and out["messages"][-1]["text"] == assistant.ASK_CONTACT
    assert not timers  # nothing goes until they can be reached
    url = f"/api/support/chat/{out['id']}/contact"
    for bad, why in (({}, "email address and phone number"), ({"email": "ravi@example.com"}, "email address and phone number"), ({"email": "ravi@example.com", "phone": "12"}, "valid phone number")):
        r = client.post(url, json=bad)
        assert r.status_code == 422 and why in str(r.json()["detail"])
    done = client.post(url, json={"email": "ravi@example.com", "phone": "+91 98450 00000"}).json()
    assert done["needs"] == [] and done["messages"][-1]["text"] == "We have sent your request/clarification to the support team. They will get back to you."
    run(timers.pop())
    m = mails[0]
    assert (m["to"], m["reply_to"], m["subject"]) == (SUPPORT, "ravi@example.com", "Chat question from A customer") and SUPPORT in m["sender"]
    for part in ("Wants a brass lamp", "Email: ravi@example.com\nPhone: +91 98450 00000", "A customer: I want a two foot brass lamp", f"https://shop.example.com/admin?view=support&chat={out['id']}"):
        assert part in m["text"]
    # Thanks, or the same details again, don't send it twice; another question does go
    claude.reply = {"reply": "You're welcome"}
    assert say(client, "Thanks", out["id"])["messages"][-1]["text"] == "You're welcome"
    client.post(url, json={"phone": "98450 11111"})
    run(server.tell_support(out["id"]))
    assert len(mails) == 1 and not timers
    claude.reply = {"owner_request": "Also asks about delivery to Dubai."}
    assert say(client, "Do you deliver to Dubai?", out["id"])["messages"][-1]["text"] == assistant.SENT
    run(timers.pop())
    assert len(mails) == 2 and "Dubai" in mails[1]["text"] and "98450 11111" in mails[1]["text"]
    assert client.post("/api/support/chat/gone/contact", json={"email": "a@b.co", "phone": "9845000000"}).status_code == 404


def test_contact_details_typed_as_messages_count_too(client, db, admin, claude, mails, timers):
    claude.reply = {"owner_request": "Wants a lamp."}
    cid = say(client, "A lamp please")["id"]
    claude.reply = {"reply": "Thank you"}
    assert say(client, "9845000000", cid)["needs"] == ["email"]
    run(server.tell_support(cid))
    assert mails == [] and not timers
    assert say(client, "ravi@example.com", cid)["messages"][-1]["text"] == assistant.SENT
    run(timers.pop())
    assert "Phone: 9845000000" in mails[0]["text"] and "/admin?view" not in mails[0]["text"]


def test_someone_with_an_account_is_not_asked_how_to_reach_them(client, db, admin, shopper, claude, mails, timers, monkeypatch):
    monkeypatch.setenv("SUPPORT_EMAIL", "help@example.com")
    claude.reply = {"owner_request": "Wants to talk."}
    out = say(client, "Can I talk to someone?", headers=shopper)
    assert out["needs"] == [] and out["messages"][-1]["text"] == assistant.SENT
    run(timers.pop())
    assert (mails[0]["to"], mails[0]["reply_to"], mails[0]["subject"]) == ("help@example.com", "asha@example.com", "Chat question from Asha")


def test_what_the_assistant_can_answer_is_not_sent_to_support(client, db, claude, timers):
    out = say(client, "What is ikat?")
    assert out["needs"] == [] and out["waiting"] is False and out["messages"][-1]["text"] == "Hello" and not timers


def test_the_workspace_has_the_phone_number_from_someones_latest_order(client, db, admin, shopper):
    line = {"id": "m", "role": "customer", "text": "Hi", "at": server.now_iso()}
    chat = {"user_id": "asha", "name": "Asha", "messages": [line], "waiting": True, "unread": True, "updated_at": server.now_iso()}
    run(db.chats.insert_many([{**chat, "id": "c1", "contact": {}}, {**chat, "id": "c2", "contact": {"phone": "98111 11111"}}, {**chat, "id": "c3", "user_id": None, "contact": {}}]))
    run(db.orders.insert_many([{"id": n, "order_number": n, "user_id": "asha", "created_at": n, "customer": {"phone": p}} for n, p in (("2", "90000 22222"), ("1", "90000 11111"))]))
    assert client.post("/api/requests", headers=shopper, json={"message": "A vase", "email": "asha.work@example.com", "phone": "98222 33333"}).status_code == 200
    got = {c["id"]: c["contact"] for c in client.get("/api/admin/support/chats", headers=admin).json()}
    assert got == {"c1": {"email": "asha@example.com", "phone": "90000 22222"}, "c2": {"email": "asha@example.com", "phone": "98111 11111"}, "c3": {}}
    [r] = client.get("/api/admin/support/requests", headers=admin).json()
    assert (r["email"], r["phone"]) == ("asha.work@example.com", "98222 33333")  # what they gave comes first
    # Whoever on the team answers is named to the team, not to the customer
    c = client.post("/api/admin/support/chats/c1/reply", headers=admin, json={"text": "Hello"}).json()
    assert c["messages"][-1]["by"] == "Owner" and c["contact"]["phone"] == "90000 22222"
    assert "by" not in client.get("/api/support/chat/c1", headers=shopper).json()["messages"][-1]
    assert client.post(f"/api/admin/support/requests/{r['id']}/reply", headers=admin, json={"text": "Yes"}).json()["replies"][0]["by"] == "Owner"


def guest_chat(db, cid, **over):
    doc = {"id": cid, "user_id": None, "name": "Ravi", "contact": {"email": "ravi@example.com", "phone": "9845000000"},
           "messages": [{"id": "m", "role": "customer", "text": "Hi", "at": "2026-12-22T10:00"}],
           "waiting": True, "unread": True, "emailed": False, "summary": "", "created_at": "2026-12-22T10:00"}
    run(db.chats.insert_one({**doc, **over}))


def test_a_team_reply_is_emailed_to_the_customer_at_once(client, db, admin, shopper, claude, mails, timers, monkeypatch):
    monkeypatch.setenv("FRONTEND_URL", "https://shop.example.com/")
    cid = say(client, "Where is my order?", headers=shopper)["id"]
    r = client.post(f"/api/admin/support/chats/{cid}/reply", headers=admin, json={"text": "It ships tomorrow."})
    assert r.status_code == 200
    run(timers.pop())
    m = mails[0]
    assert (m["to"], m["reply_to"]) == ("asha@example.com", SUPPORT) and SUPPORT in m["sender"]
    assert m["subject"] == "Reply from The Ancient Origins support"
    # It greets them by name, carries the reply and a way back to the shop, and signs off
    for part in ("Namaste Asha,", "It ships tomorrow.", "https://shop.example.com", "— The Ancient Origins support"):
        assert part in m["text"]


def test_a_reply_to_a_nameless_guest_greets_plainly_and_has_no_link(client, db, admin, mails, timers):
    guest_chat(db, "g1", name="")
    client.post("/api/admin/support/chats/g1/reply", headers=admin, json={"text": "Sorted."})
    run(timers.pop())
    assert mails[0]["to"] == "ravi@example.com" and mails[0]["text"].startswith("Namaste,\n\n")
    assert "chat on our shop." in mails[0]["text"] and "http" not in mails[0]["text"]  # no FRONTEND_URL, no link


def test_a_customer_without_an_email_address_is_not_emailed(client, db, admin, mails, timers):
    guest_chat(db, "g2", contact={})
    client.post("/api/admin/support/chats/g2/reply", headers=admin, json={"text": "Hello"})
    assert run(timers.pop()) is None and mails == []  # the reply still waits in the chat and notifications


def test_without_a_mail_server_the_reply_is_only_kept_on_the_shop(client, db, admin, timers, monkeypatch):
    guest_chat(db, "g3")
    monkeypatch.delenv("SMTP_HOST", raising=False)
    sent = []
    monkeypatch.setattr(server, "send_mail", lambda *a, **k: sent.append(a))
    client.post("/api/admin/support/chats/g3/reply", headers=admin, json={"text": "Hello"})
    assert run(timers.pop()) is None and sent == []


def test_a_failed_reply_email_does_not_undo_the_reply(client, db, admin, mails, timers, monkeypatch):
    guest_chat(db, "g4")
    monkeypatch.setattr(server, "send_mail", lambda *a, **k: (_ for _ in ()).throw(RuntimeError("smtp down")))
    r = client.post("/api/admin/support/chats/g4/reply", headers=admin, json={"text": "Hi"})
    assert r.status_code == 200 and r.json()["messages"][-1]["text"] == "Hi"  # saved despite the email failing
    run(timers.pop())  # the error is caught and logged, not raised
    assert mails == []


def test_a_chat_opens_only_to_whoever_it_belongs_to(client, db, admin, shopper, claude):
    add_user(db, "bina", "customer", "Bina")
    bina = auth("bina", "customer")
    cid = say(client, "Asha here", headers=shopper)["id"]
    url = f"/api/support/chat/{cid}"
    assert client.get(url, headers=shopper).status_code == 200
    # Signed out, or as somebody else, in the same browser
    for h in ({}, bina, admin):
        assert client.get(url, headers=h).status_code == 404
        assert client.post(f"{url}/contact", headers=h, json={"email": "x@example.com", "phone": "9845000000"}).status_code == 404
        assert say(client, "Hello", cid, h)["id"] != cid  # a chat of their own instead
    assert stored(db, cid)["user_id"] == "asha" and len(stored(db, cid)["messages"]) == 2
    # A guest's chat opens to its browser, but not to an account with another email address
    guest_chat(db, "g9")
    assert [client.get("/api/support/chat/g9", headers=h).status_code for h in ({}, bina)] == [200, 404]


def test_signing_in_brings_back_your_own_chat_and_nobody_elses(client, db, admin, shopper):
    mine = lambda h, *ids: client.post("/api/support/mine", headers=h, json={"chat_ids": ids})
    look = lambda h, *ids: [n["source"] for n in client.post("/api/notifications", headers=h, json={"chat_ids": ids}).json()]
    said = [{"id": "m", "role": "owner", "text": "Yes", "at": "2026-12-22T10:00"}]
    guest_chat(db, "ravi", messages=said, updated_at="2026-12-22T12:00")
    guest_chat(db, "early", messages=said, name="", contact={"email": "Asha@Example.com"}, updated_at="2026-12-22T11:00")
    assert mine({}, "early").status_code == 401 and mine(admin, "early").json() == {"chat_id": None}
    assert look(shopper, "ravi", "early") == []  # what a guest asked in this browser isn't hers
    assert mine(shopper, "ravi").json() == {"chat_id": None} and stored(db, "ravi")["user_id"] is None
    assert mine(shopper, "ravi", "early").json() == {"chat_id": "early"}
    assert stored(db, "early")["user_id"] == "asha" and stored(db, "early")["name"] == "Asha"
    assert look(shopper) == ["early"] and look({}, "ravi", "early") == ["ravi"]


def test_an_older_address_for_chat_emails_gives_way_once(db):
    run(db.meta.insert_one({"_id": server.SUPPORT_ID, "notify_email": "old@example.com", "enabled": True}))
    run(server.chat_mail_to_support_once())
    assert run(server.support_settings())["notify_email"] == ""
    run(db.meta.update_one({"_id": server.SUPPORT_ID}, {"$set": {"notify_email": "new@example.com"}}))
    run(server.chat_mail_to_support_once())
    assert run(server.support_settings())["notify_email"] == "new@example.com"


def test_while_the_owner_is_talking_the_assistant_stays_out(client, db, admin, claude, timers, mails):
    cid = say(client, "Hello")["id"]
    r = client.post(f"/api/admin/support/chats/{cid}/reply", json={"text": "Owner here. Which colour?"}, headers=admin).json()
    assert r["waiting"] is False
    out = say(client, "Red", cid)
    assert len(claude.asked) == 1 and out["waiting"] is True
    assert [m["role"] for m in out["messages"]] == ["customer", "assistant", "owner", "customer"]
    # If the owner doesn't answer, support hears of it even without a way to reach them
    run(server.tell_support(cid))
    assert mails[0]["to"] == SUPPORT and "have not left" in mails[0]["text"]
    # Later on, the assistant is back and knows what the owner said
    run(db.chats.update_one({"id": cid}, {"$set": {"messages.2.at": server.ago(server.OWNER_TALKING * 2)}}))
    say(client, "Anyone?", cid)
    assert {"role": "assistant", "content": "[The owner wrote] Owner here. Which colour?"} in claude.asked[1]["messages"]


def test_a_long_chat_still_starts_with_the_customer(client, db, claude):
    cid = say(client, "Hello")["id"]
    run(db.chats.update_one({"id": cid}, {"$set": {"messages": [server.chat_line("assistant", "x")] * 45}}))
    say(client, "Still here", cid)
    assert [m["role"] for m in claude.asked[1]["messages"]] == ["user"]


def test_a_large_collection_sends_only_what_matches(client, db, claude, monkeypatch):
    monkeypatch.setattr(server, "CATALOGUE_MAX", 1)
    make_product(db, id="a", name="Neel Vase")
    make_product(db, id="b", name="Silk Stole")
    say(client, "any stoles?")
    shop = claude.asked[0]["system"][0]["text"]
    assert "Silk Stole" in shop and "Neel Vase" not in shop and "only the part" in shop


@pytest.mark.parametrize("response", [
    httpx2.Response(401, json={"type": "error", "error": {"type": "authentication_error", "message": "no"}}),
    httpx2.Response(429, json={"type": "error", "error": {"type": "rate_limit_error", "message": "no"}}),
    httpx2.Response(500, json={"type": "error", "error": {"type": "api_error", "message": "no"}}),
    message([], "refusal"),
    message([{"type": "text", "text": "{not json"}]),
])
def test_when_claude_cannot_answer_the_shop_still_does(client, db, claude, response):
    run(server.seed_knowledge_once())
    claude.respond = response
    assert "lost-wax" in say(client, "What is Dhokra?")["messages"][-1]["text"]


def test_when_claude_cannot_be_reached(client, db, claude):
    def down(request):
        raise httpx2.ConnectError("no route")
    claude.handle = down
    assert say(client, "Hello there")["messages"][-1]["role"] == "assistant"
    assert run(assistant.key_works("sk-ant-x")) is None


# ---------- with Gemini ----------
@pytest.fixture
def google(monkeypatch):
    """Answers Google's API. `.replies` maps a model to its response; `.reply` is what any other says."""
    class Fake:
        def __init__(self):
            self.asked, self.replies, self.reply = [], {}, {}

        def handle(self, request):
            assert request.headers["x-goog-api-key"] == "sample-google-key"
            model = request.url.path.split("/")[-1].split(":")[0]
            if request.method == "GET":
                return self.replies.get("key", httpx.Response(200, json={"name": f"models/{model}"}))
            self.asked.append((model, json.loads(request.content)))
            return self.replies.get(model) or said(json.dumps({"reply": "Namaste", "items": [], "owner_request": "", "unanswered": "", "customer_name": "", **self.reply}))

    fake = Fake()
    real = httpx.AsyncClient
    monkeypatch.setenv("GEMINI_API_KEY", "sample-google-key")
    monkeypatch.setattr(assistant.httpx, "AsyncClient", lambda **kw: real(**kw, transport=httpx.MockTransport(lambda r: fake.handle(r))))
    return fake


def said(text, *before):
    return httpx.Response(200, json={"candidates": [{"content": {"role": "model", "parts": [*before, {"text": text}]}, "finishReason": "STOP"}]})


def test_gemini_answers_with_cards_from_the_shop(client, db, google):
    make_product(db, id="a", name="Neel Vase", sale_price=800.0)
    google.reply = {"reply": "Try this vase.", "items": [1]}
    last = say(client, "A blue vase?")["messages"][-1]
    assert last["text"] == "Try this vase." and [i["name"] for i in last["items"]] == ["Neel Vase"]
    model, body = google.asked[0]
    assert model == assistant.GEMINI_MODELS[0] and "Neel Vase" in body["systemInstruction"]["parts"][0]["text"]
    assert body["contents"] == [{"role": "user", "parts": [{"text": "A blue vase?"}]}]
    assert set(body["generationConfig"]["responseJsonSchema"]["properties"]) == {"reply", "items", "owner_request", "unanswered", "customer_name"}
    assert client.get("/api/support").json() == {"enabled": True, "ai": "Google Gemini"}


def test_google_is_not_sent_contact_details_or_the_name_on_the_account(client, db, google, shopper, timers):
    google.reply = {"owner_request": "Wants a call."}
    cid = say(client, "Call me on 98765 43210 or write to a.b@example.com", headers=shopper)["id"]
    say(client, "Anything yet?", cid, shopper)
    everything = json.dumps([body for _, body in google.asked])
    assert "[phone number]" in everything and "[email address]" in everything
    for private in ("98765 43210", "a.b@example.com", stored(db, cid)["contact"]["email"], stored(db, cid)["name"]):
        assert private and private not in everything
    # The owner still gets them
    assert stored(db, cid)["contact"]["phone"] == "98765 43210"


def test_when_one_free_model_is_used_up_the_next_answers(client, db, google):
    first, second, *rest = assistant.GEMINI_MODELS
    google.replies = {first: httpx.Response(429), second: httpx.Response(503)}
    assert say(client, "Hi")["messages"][-1]["text"] == "Namaste"
    assert [m for m, _ in google.asked] == [first, second, rest[0]]


def test_when_every_free_model_is_used_up_the_shop_still_answers(client, db, google):
    run(server.seed_knowledge_once())
    google.replies = {m: httpx.Response(429) for m in assistant.GEMINI_MODELS}
    assert "lost-wax" in say(client, "What is Dhokra?")["messages"][-1]["text"]
    assert len(google.asked) == len(assistant.GEMINI_MODELS)


@pytest.mark.parametrize("response", [
    httpx.Response(400, json={"error": {"message": "no"}}),
    httpx.Response(200, json={"promptFeedback": {"blockReason": "SAFETY"}}),
    said("{not json"),
    said(json.dumps({"reply": " ", "items": [], "owner_request": "", "unanswered": "", "customer_name": ""})),
])
def test_when_gemini_cannot_answer_the_shop_still_does(client, db, google, response):
    run(server.seed_knowledge_once())
    google.replies = {assistant.GEMINI_MODELS[0]: response}
    assert "lost-wax" in say(client, "What is Dhokra?")["messages"][-1]["text"]
    assert len(google.asked) == 1


def test_geminis_thoughts_are_left_out_of_its_answer(client, db, google):
    text = json.dumps({"reply": "Yes", "items": [], "owner_request": "", "unanswered": "", "customer_name": ""})
    google.replies = {assistant.GEMINI_MODELS[0]: said(text, {"text": "Let me think", "thought": True})}
    assert say(client, "Hi")["messages"][-1]["text"] == "Yes"


def test_when_google_cannot_be_reached(client, db, google):
    def down(request):
        raise httpx.ConnectError("no route")
    google.handle = down
    assert say(client, "Hello there")["messages"][-1]["role"] == "assistant"
    assert run(assistant.key_works("sample-google-key")) is None


def test_a_pasted_google_key_is_checked_and_recognised(client, db, admin, google, monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY")
    url, body = "/api/admin/support/settings", {"enabled": True, "api_key": "sample-google-key"}
    google.replies = {"key": httpx.Response(400)}
    r = client.put(url, json=body, headers=admin)
    assert r.status_code == 422 and "Google AI Studio" in r.json()["detail"]
    google.replies = {"key": httpx.Response(500)}
    assert run(assistant.key_works("sample-google-key")) is None
    google.replies = {}
    d = client.put(url, json=body, headers=admin).json()
    assert (d["ai"], d["ai_name"], d["key_last4"], d["key_from_server"]) == (True, "Google Gemini", "-key", False)
    assert say(client, "Hi")["messages"][-1]["text"] == "Namaste"


# ---------- without a key ----------
def test_without_ai_it_answers_from_knowledge_and_the_collection(client, db):
    run(server.seed_knowledge_once())
    run(server.seed_knowledge_once())
    assert run(db.knowledge.count_documents({})) == len(assistant.STARTER)
    make_product(db, id="a", name="Neel Vase")
    assert "Namaste" in say(client, "hello")["messages"][-1]["text"]
    assert "order number" in say(client, "How do I place an order?")["messages"][-1]["text"]
    assert say(client, "a vase for my mother")["messages"][-1]["items"][0]["id"] == "a"


def test_without_ai_a_request_still_reaches_support_whole(client, db, admin, mails, timers):
    make_product(db, id="a", name="Brass Bowl")
    first = say(client, "I'm looking for a brass lampshade")
    assert first["messages"][-1]["items"] and not first["waiting"]
    out = say(client, "No, do you make lampshades?", first["id"])
    assert out["messages"][-1]["text"] == assistant.ASK_CONTACT
    out = client.post(f"/api/support/chat/{out['id']}/contact", json={"email": "ravi@example.com", "phone": "9845000000"}).json()
    assert out["messages"][-1]["text"] == assistant.SENT
    run(timers.pop())
    summary = mails[0]["text"].split("How to reach them")[0]
    assert "a brass lampshade" in summary and "do you make lampshades" in summary
    assert client.get("/api/admin/support/questions", headers=admin).json()[0]["question"] == "No, do you make lampshades?"


# ---------- learning ----------
def test_questions_it_could_not_answer_become_knowledge(client, db, admin, claude):
    claude.reply = {"unanswered": "Do you gift wrap?"}
    say(client, "gift wrap?")
    claude.reply = {"unanswered": "Do you wrap gifts?"}
    say(client, "wrap gifts?")
    claude.reply = {"unanswered": "Do you ship abroad?"}
    say(client, "ship?")
    asked = client.get("/api/admin/support/questions", headers=admin).json()
    assert [(q["question"], q["count"]) for q in asked] == [("Do you gift wrap?", 2), ("Do you ship abroad?", 1)]
    doc = client.post("/api/admin/knowledge", json={"question": "Do you gift wrap?", "answer": "Yes, free.", "question_id": asked[0]["id"]}, headers=admin).json()
    client.delete(f"/api/admin/support/questions/{asked[1]['id']}", headers=admin)
    assert client.get("/api/admin/support/questions", headers=admin).json() == []
    claude.reply = {}
    say(client, "gift wrap?")
    assert "A: Yes, free." in claude.asked[-1]["system"][0]["text"]
    url = f"/api/admin/knowledge/{doc['id']}"
    assert client.patch(url, json={"question": "Do you gift wrap?", "answer": "Yes."}, headers=admin).json()["answer"] == "Yes."
    client.delete(url, headers=admin)
    assert client.get("/api/admin/knowledge", headers=admin).json() == []
    assert client.patch(url, json={"question": "Do you gift wrap?", "answer": "Yes."}, headers=admin).status_code == 404


# ---------- the owner's side ----------
def test_the_owner_reads_answers_finishes_and_deletes(client, db, admin, claude, timers):
    claude.reply = {"owner_request": "Wants a lamp."}
    cid = say(client, "A lamp")["id"]
    base = f"/api/admin/support/chats/{cid}"
    assert client.get("/api/admin/support/chats", headers=admin).json()[0]["unread"] is True
    assert client.post(base + "/read", headers=admin).json()["unread"] is False
    assert client.post(base + "/done", headers=admin).json()["waiting"] is False
    assert client.get(f"/api/support/chat/{cid}").json()["messages"][0]["text"] == "A lamp"
    client.delete(base, headers=admin)
    assert client.get(f"/api/support/chat/{cid}").status_code == 404
    assert client.post(base + "/done", headers=admin).status_code == 404


def test_only_admins_see_chats(client, db, shopper):
    for url in ("chats", "questions", "settings"):
        assert client.get(f"/api/admin/support/{url}", headers=shopper).status_code == 403
        assert client.get(f"/api/admin/support/{url}").status_code == 401


def test_a_customer_never_sees_the_owners_notes(client, db, claude):
    claude.reply = {"owner_request": "Seems in a hurry."}
    assert set(say(client, "Hi")) == {"id", "waiting", "needs", "messages"}


def test_the_key_is_checked_kept_secret_and_removable(client, db, admin, claude, monkeypatch):
    monkeypatch.delenv("ANTHROPIC_API_KEY")
    url = "/api/admin/support/settings"
    assert client.get(url, headers=admin).json() == {"enabled": True, "notify_email": "", "default_email": SUPPORT, "ai": False, "ai_name": "", "key_last4": "", "key_from_server": False, "email_ready": False}
    r = client.put(url, json={"enabled": True, "notify_email": "me@example.com", "api_key": "sk-ant-sample-1234"}, headers=admin)
    assert r.json()["ai"] is True and r.json()["ai_name"] == "Claude" and r.json()["key_last4"] == "1234" and "sample" not in r.text
    assert "sample" not in str(run(db.meta.find_one({"_id": server.SUPPORT_ID})))
    # Saving other settings keeps it
    assert client.put(url, json={"enabled": True}, headers=admin).json()["ai"] is True
    claude.respond = httpx2.Response(401, json={"type": "error", "error": {"type": "authentication_error", "message": "no"}})
    assert client.put(url, json={"enabled": True, "api_key": "sk-ant-wrong"}, headers=admin).status_code == 422
    assert client.put(url, json={"enabled": False, "remove_key": True}, headers=admin).json()["ai"] is False
    assert client.get("/api/support").json() == {"enabled": False, "ai": ""}
    assert client.post("/api/support/chat", json={"message": "Hi"}).status_code == 403
    add_user(db, "meera", "admin", "Meera")
    assert client.put(url, json={"enabled": True}, headers=auth("meera", "admin")).status_code == 403


def test_too_many_or_empty_messages(client, db, monkeypatch):
    assert client.post("/api/support/chat", json={"message": "   "}).status_code == 422
    monkeypatch.setattr(server, "CHAT_LIMITS", (1, 100))
    say(client, "Hi")
    assert client.post("/api/support/chat", json={"message": "Hi"}).status_code == 429


# ---------- the email ----------
def test_no_email_without_smtp_and_a_failed_one_can_be_retried(client, db, shopper, claude, timers, monkeypatch):
    claude.reply = {"owner_request": "Wants a lamp."}
    cid = say(client, "A lamp", headers=shopper)["id"]
    run(server.tell_support(cid))
    assert stored(db, cid)["emailed"] is False
    monkeypatch.setenv("SMTP_HOST", "smtp.example.com")

    def boom(*a):
        raise OSError("down")
    monkeypatch.setattr(server, "send_mail", boom)
    run(server.tell_support(cid))
    assert stored(db, cid)["emailed"] is False


def test_send_mail_sets_who_to_reply_to_and_keeps_the_subject_on_one_line(monkeypatch):
    sent = []

    class SMTP:
        def __init__(self, *a, **k): pass
        def __enter__(self): return self
        def __exit__(self, *a): pass
        def starttls(self): pass
        def send_message(self, m): sent.append(m)
    monkeypatch.setenv("SMTP_HOST", "smtp.example.com")
    monkeypatch.setattr(server.smtplib, "SMTP", SMTP)
    server.send_mail("a@example.com", "Ravi\nBcc: x@example.com", "Hi", "ravi@example.com")
    assert sent[0]["Reply-To"] == "ravi@example.com" and sent[0]["Subject"] == "Ravi Bcc: x@example.com" and sent[0]["Bcc"] is None


def test_a_restart_picks_waiting_customers_up_again(client, db, timers):
    run(db.chats.insert_one({"id": "c1", "waiting": True, "emailed": False}))
    run(db.chats.insert_one({"id": "c2", "waiting": False, "emailed": False}))
    run(server.seed())
    assert len(timers) == 1


def test_later_holds_the_task_until_it_is_done(monkeypatch):
    monkeypatch.undo()
    done = []

    async def go():
        async def work():
            done.append(1)
        server.later(work())
        assert server._later
        await server.asyncio.sleep(0.01)
    run(go())
    assert done and not server._later


# ---------- chats are deleted after a day ----------
def test_a_chat_goes_a_day_after_its_last_message_unless_it_is_kept(client, db, admin, shopper):
    hours = lambda n: server.ago(server.timedelta(hours=n))
    for cid, at in (("fresh", hours(23)), ("old", hours(25)), ("kept", hours(900))):
        guest_chat(db, cid, updated_at=at, created_at=hours(1000))
    guest_chat(db, "begun", created_at=hours(30))  # nothing was ever added to it
    # Kept while it was still there; anyone else is refused
    assert client.post("/api/admin/support/chats/kept/keep", headers=shopper, json={"keep": True}).status_code == 403
    assert client.post("/api/admin/support/chats/kept/keep", headers=admin, json={"keep": True}).json()["keep"] is True
    assert client.post("/api/admin/support/chats/gone/keep", headers=admin, json={"keep": True}).status_code == 404
    assert {c["id"] for c in client.get("/api/admin/support/chats", headers=admin).json()} == {"fresh", "kept"}
    assert client.get("/api/support/chat/old").status_code == 404
    # No longer kept, it goes as any other would
    client.post("/api/admin/support/chats/kept/keep", headers=admin, json={"keep": False})
    run(server.forget_old_chats())
    assert run(db.chats.distinct("id")) == ["fresh"]


def test_tidying_carries_on_when_one_round_fails(monkeypatch):
    rounds = []

    async def fails():
        rounds.append("chats")
        raise RuntimeError("no database")

    async def works():
        rounds.append("requests")

    async def sleep(_):
        if len(rounds) == 4:
            raise server.asyncio.CancelledError
    monkeypatch.setattr(server, "forget_old_chats", fails)
    monkeypatch.setattr(server, "send_unsent_requests", works)
    monkeypatch.setattr(server.asyncio, "sleep", sleep)
    with pytest.raises(server.asyncio.CancelledError):
        run(server.keep_tidy())
    assert rounds == ["chats", "requests"] * 2


def test_the_assistant_never_invents_a_price(db):
    make_product(db, id="p", name="Brass lamp", price=None, category_id=None)
    [item] = run(server.for_sale())
    assert item["price"] is None
    assert "Brass lamp | - | Jaipur | price on request | ask the support team" in server.assistant.shop_text("Shop", "", [], [item], False)
    assert "not on sale yet" in server.assistant.shop_text("Shop", "", [], [{**item, "price": 500, "for_sale": False}], False)
