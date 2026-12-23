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
    # The one-time reset empties a fresh store. The demo catalogue is there, but hidden
    assert run(db.users.count_documents({"role": "admin"})) == 0
    assert run(db.products.count_documents({"id": "legacy"})) == 0
    assert run(db.products.count_documents({"demo": True})) == len(server.DEMO)
    assert run(db.products.count_documents({"demo": True, **server.LIVE})) == 0
    # The researched categories and every state are there to begin with, each once, whether or not anything
    # is in it. The categories from before are saved
    assert set(run(server.category_paths())) == {" > ".join(p) for p in server.shop_items.paths()}
    assert run(db.categories.count_documents({})) == len(server.shop_items.paths())
    assert run(db.saved_categories.count_documents({})) == len(server.default_paths())
    assert sorted(st["name"] for st in run(db.states.find({}).to_list(99))) == sorted(server.STATES)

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
    run(db.states.delete_one({"name": "Karnataka"}))
    run(db.products.update_one({"id": "legacy"}, {"$set": {"state": ""}}))
    run(server.seed())
    assert run(db.products.find_one({"id": "legacy"}))["state"] == ""


def test_the_starting_lists_come_back_once_and_the_owners_own_stay(db, monkeypatch):
    # As the store was left: a few categories and states, some of them the owner's own
    make_category(db, "jewel", "jewellery", position=0)
    make_category(db, "mine", "Terracotta", position=1)
    make_category(db, "tex", "Handloom/Textiles", position=2)
    make_category(db, "rumal", "Rumals", parent="tex")
    make_product(db, id="ring", category_id="jewel")
    run(db.states.insert_many([{"id": "goa", "name": "Goa"}, {"id": "kutch", "name": "Kutch"}]))

    # A start that fails part way is tried again at the next one
    with monkeypatch.context() as m:
        m.setattr(server, "STATES", None)
        with pytest.raises(TypeError):
            run(server.restore_defaults_once())
    run(server.restore_defaults_once())

    paths, names = run(server.category_paths()), [" > ".join(p) for p in server.default_paths()]
    assert {p.lower() for p in paths} == {n.lower() for n in names} | {"terracotta", "handloom/textiles > rumals"}
    assert run(db.categories.count_documents({})) == len(names) + 2
    assert paths["jewellery"] == "jewel" and paths["Handloom/Textiles"] == "tex"  # so what's filed there still is
    # In the order of the list, with the owner's own after it
    order = lambda parent: [c["name"] for c in run(db.categories.find({"parent_id": parent}).sort("position", 1).to_list(99))]
    top = [n if isinstance(n, str) else n[0] for n in server.CATEGORY_TREE]
    assert order(None) == [*("jewellery" if n == "Jewellery" else n for n in top), "Terracotta"]
    assert order("tex")[0] == "Sarees" and order("tex")[-1] == "Rumals"
    assert sorted(st["name"] for st in run(db.states.find({}).to_list(99))) == sorted([*server.STATES, "Kutch"])

    # What the owner deletes after that stays deleted
    run(db.states.delete_one({"name": "Assam"}))
    run(db.categories.delete_one({"name": "Bidriware"}))
    run(server.restore_defaults_once())
    assert run(db.states.count_documents({"name": "Assam"})) == 0 and "Bidriware" not in run(server.category_paths())


def test_the_two_retired_saree_types_go_once_and_nothing_under_them_is_lost(db):
    make_category(db, "sarees", "Sarees")
    make_category(db, "timeless", "Timeless crafts", parent="sarees")
    make_category(db, "shaped", "Shaped by time", parent="sarees")
    make_category(db, "inner", "Ikat", parent="shaped")
    make_product(db, id="p", category_id="timeless")
    run(server.retire_types_once())
    left = {c["id"]: c["parent_id"] for c in run(db.categories.find({}).to_list(9))}
    assert left == {"sarees": None, "inner": "sarees"}
    assert run(db.products.find_one({"id": "p"}))["category_id"] == "sarees"
    assert not {"Timeless crafts", "Shaped by time"} & {p[-1] for p in server.default_paths()}
    # One the owner adds later under the same name is theirs to keep
    make_category(db, "again", "Timeless crafts", parent="sarees")
    run(server.retire_types_once())
    assert run(db.categories.find_one({"id": "again"}))


def test_ikat_and_ikat_silk_become_two_levels_once(db):
    make_category(db, "sarees", "Sarees")
    make_category(db, "ikat", "Ikat - ikat silk", parent="sarees", position=4)
    make_product(db, id="p", category_id="ikat")
    run(server.split_ikat_once())
    paths = run(server.category_paths())
    assert paths["Sarees > Ikat"] == "ikat" and set(paths) == {"Sarees", "Sarees > Ikat", "Sarees > Ikat > Ikat silk"}
    assert run(db.products.find_one({"id": "p"}))["category_id"] == "ikat"
    # What the owner takes away after that stays away
    run(db.categories.delete_one({"name": "Ikat silk"}))
    run(server.split_ikat_once())
    assert "Sarees > Ikat > Ikat silk" not in run(server.category_paths())
    assert ["Handloom/Textiles", "Sarees", "Ikat", "Ikat silk"] in server.default_paths()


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
    r = client.get("/api/health")
    assert r.status_code == code and r.json()["version"] == ""


def test_health_says_which_version_is_live(client, tmp_path, monkeypatch):
    monkeypatch.setattr(server, "ROOT_DIR", tmp_path)
    (tmp_path / ".deployed").mkdir()
    (tmp_path / ".deployed" / "commit").write_text("abc123\n")
    assert client.get("/api/health").json()["version"] == "abc123"


def test_database_errors_become_a_clear_503(client, monkeypatch, db):
    async def broken(*a, **k):
        raise PyMongoError("connection reset")
    monkeypatch.setattr(type(db.products), "distinct", broken)
    r = client.get("/api/origins")
    assert r.status_code == 503 and "briefly unavailable" in r.json()["detail"]
