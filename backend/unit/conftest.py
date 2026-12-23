"""Shared fixtures: an in-memory Mongo per test, a client, and signed-in users of each role."""
import asyncio
import os
import sys
from pathlib import Path

os.environ.setdefault("MONGO_URL", "mongodb://localhost/unit")
os.environ.setdefault("JWT_SECRET", "unit-test-secret-" + "x" * 32)
for k in ("RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "GOOGLE_CLIENT_ID", "SMTP_HOST", "ANTHROPIC_API_KEY", "GEMINI_API_KEY", "FRONTEND_URL", "ORDERS_EMAIL", "SUPPORT_EMAIL"):
    os.environ.pop(k, None)
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import pytest
from fastapi.testclient import TestClient
from mongomock_motor import AsyncMongoMockClient

import server


def run(coro):
    return asyncio.run(coro)


@pytest.fixture(autouse=True)
def db(monkeypatch, tmp_path):
    mock = AsyncMongoMockClient()["unit"]
    monkeypatch.setattr(server, "db", mock)
    monkeypatch.setattr(server, "SECRETS_FILE", tmp_path / "missing.env")
    monkeypatch.setattr(server, "UPLOAD_DIR", tmp_path)
    return mock


@pytest.fixture
def client():
    return TestClient(server.app, raise_server_exceptions=False)


def add_user(db, uid, role, name=None, email=None, password=None, **extra):
    doc = {"id": uid, "role": role, "name": name or uid.title(), "email": email or f"{uid}@example.com",
           "password_hash": server.hash_password(password) if password else None, "created_at": server.now_iso(), **extra}
    run(db.users.insert_one(doc))
    return doc


def auth(uid, role):
    return {"Authorization": "Bearer " + server.make_token({"id": uid, "role": role})}


@pytest.fixture
def admin(db):
    add_user(db, "owner", "admin", "Owner")
    return auth("owner", "admin")


@pytest.fixture
def shopper(db):
    add_user(db, "asha", "customer", "Asha")
    return auth("asha", "customer")


@pytest.fixture
def mails(monkeypatch):
    sent = []
    monkeypatch.setenv("SMTP_HOST", "smtp.example.com")
    monkeypatch.setattr(server, "send_mail", lambda to, subject, text, reply_to="", sender="": sent.append({"to": to, "subject": subject, "text": text, "reply_to": reply_to, "sender": sender}))
    return sent


def make_product(db, **kw):
    doc = {"id": kw.pop("id", "p1"), "name": "Neel Vase", "category_id": "pottery", "origin": "Jaipur", "price": 1000.0,
           "sale_price": None, "cost_price": 600.0, "sku": "AO-1", "description": "", "image_url": "", "is_new": False,
           "in_stock": True, "real": True, "status": "approved", "created_at": server.now_iso(), "created_by": "owner", "created_by_name": "Owner", **kw}
    run(db.products.insert_one(doc))
    return doc


def make_category(db, cid, name=None, parent=None, position=0):
    doc = {"id": cid, "name": name or cid.title(), "parent_id": parent, "position": position, "created_at": server.now_iso()}
    run(db.categories.insert_one(doc))
    return doc
