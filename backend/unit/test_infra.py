"""Startup, migrations, health and the database-outage handler."""
import asyncio

import pytest
from pymongo.errors import PyMongoError, ServerSelectionTimeoutError

import server
from conftest import add_user, make_category, make_product, run


def test_seed_backfills_old_products_and_wipes_once(db):
    add_user(db, "old-admin", "admin")
    make_product(db, id="legacy", status=None, origin=" mysore ", created_at=None)
    run(server.seed())
    # The one-time reset empties a fresh store; the demo catalogue then fills it
    assert run(db.users.count_documents({"role": "admin"})) == 0
    assert run(db.products.count_documents({"id": "legacy"})) == 0
    assert run(db.products.count_documents({"demo": True})) == len(server.DEMO)
    # Only the categories and states its pieces are filed under are there to begin with
    paths = set(run(server.category_paths()))
    assert paths >= {"Handloom/Textiles > Sarees > Jamdani", "Blue Art Pottery"} and "Bidriware" not in paths and len(paths) < 20
    assert set(run(db.states.distinct("name"))) == {"Uttar Pradesh", "Rajasthan", "West Bengal"}
    run(db.states.insert_one({"id": "ka", "name": "Karnataka"}))

    make_product(db, id="legacy", status="odd", origin=" mysore ", created_at="")
    run(server.seed())
    p = run(db.products.find_one({"id": "legacy"}))
    assert (p["status"], p["origin"]) == ("approved", "Mysore") and p["created_at"]
    # Pieces from a known town are filed under its state; a state set by hand is left alone
    assert p["state"] == "Karnataka"
    assert {d["state"] for d in run(db.products.find({"demo": True}).to_list(100))} == {"Uttar Pradesh", "Rajasthan", "West Bengal"}
    make_product(db, id="set", origin="Jaipur", state="Gujarat")
    make_product(db, id="far", origin="Somewhere")
    run(server.seed())
    assert run(db.products.find_one({"id": "set"}))["state"] == "Gujarat"
    assert "state" not in run(db.products.find_one({"id": "far"}))
    # A state the owner took off the list isn't put back on its pieces at the next restart
    run(db.states.delete_one({"id": "ka"}))
    run(db.products.update_one({"id": "legacy"}, {"$set": {"state": ""}}))
    run(server.seed())
    assert run(db.products.find_one({"id": "legacy"}))["state"] == ""


def test_unused_defaults_go_once_and_the_owners_own_stay(db):
    run(server.seed_categories_once())
    run(server.seed_states_once())
    paths = run(server.category_paths())
    make_product(db, id="ring", category_id=paths["Jewellery > Earrings"], state="Goa")
    make_product(db, id="wait", category_id=paths["Bidriware"], state="", status="pending")
    # Empty, but the owner's own: one added inside a starting category, one renamed
    make_category(db, "mine", "Rumals", parent=paths["Handloom/Textiles"])
    run(db.categories.update_one({"id": paths["Metalcrafts"]}, {"$set": {"name": "Brass"}}))
    run(db.states.insert_one({"id": "kutch", "name": "Kutch"}))
    run(server.drop_unused_defaults())
    assert set(run(server.category_paths())) == {"Jewellery", "Jewellery > Earrings", "Bidriware", "Handloom/Textiles", "Handloom/Textiles > Rumals", "Brass"}
    assert set(run(db.states.distinct("name"))) == {"Goa", "Kutch"}
    # It never runs again, so what the owner picks later stays even while it's empty
    run(db.states.insert_one({"id": "assam", "name": "Assam"}))
    run(server.drop_unused_defaults())
    assert run(db.states.count_documents({"name": "Assam"})) == 1


def test_seed_with_retry_gives_up_after_five_tries(monkeypatch):
    calls = []

    async def failing():
        calls.append(1)
        raise ServerSelectionTimeoutError("no db")

    async def no_sleep(_):
        return None
    monkeypatch.setattr(server, "seed", failing)
    monkeypatch.setattr(server.asyncio, "sleep", no_sleep)
    run(server.seed_with_retry())
    assert len(calls) == 5


def test_seed_with_retry_stops_when_it_works(monkeypatch):
    calls = []

    async def ok():
        calls.append(1)
    monkeypatch.setattr(server, "seed", ok)
    run(server.seed_with_retry())
    assert calls == [1]


@pytest.mark.parametrize("slow", [False, True])
def test_startup_never_blocks_the_port(monkeypatch, slow):
    async def seed():
        if slow:
            await asyncio.sleep(0.05)

    async def scenario():
        real_wait = asyncio.wait
        monkeypatch.setattr(server, "seed_with_retry", seed)
        monkeypatch.setattr(server.asyncio, "wait", lambda tasks, timeout: real_wait(tasks, timeout=0.001 if slow else 1))
        await server.startup()
        await server.app.state.seed_task
    run(scenario())


def test_shutdown_closes_the_client(monkeypatch):
    closed = []
    monkeypatch.setattr(server, "client", type("C", (), {"close": lambda self: closed.append(1)})())
    run(server.shutdown())
    assert closed == [1]


class Admin:
    def __init__(self, fail):
        self.fail = fail

    async def command(self, name):
        if self.fail:
            raise ServerSelectionTimeoutError("down")
        return {"ok": 1}


@pytest.mark.parametrize("fail,code", [(False, 200), (True, 503)])
def test_health(client, monkeypatch, fail, code):
    monkeypatch.setattr(server, "client", type("C", (), {"admin": Admin(fail)})())
    assert client.get("/api/health").status_code == code


def test_database_errors_become_a_clear_503(client, monkeypatch, db):
    async def broken(*a, **k):
        raise PyMongoError("connection reset")
    monkeypatch.setattr(type(db.products), "distinct", broken)
    r = client.get("/api/origins")
    assert r.status_code == 503 and "briefly unavailable" in r.json()["detail"]
