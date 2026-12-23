from dotenv import load_dotenv, dotenv_values
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')
SECRETS_FILE = ROOT_DIR / '.secrets.env'

import os
import asyncio
import base64
import uuid
import logging
import random
import re
import hashlib
import secrets
import smtplib
from email.message import EmailMessage
from email.utils import formataddr
from collections import Counter
from datetime import date, datetime, timezone, timedelta
from typing import Annotated, List, Literal, Optional

import added_items
import gap_items
import assistant
import item_states
import order_mail
import shop_items
import shop_prices
import textile_items
import bcrypt
import httpx
import razorpay
from cryptography.fernet import Fernet, InvalidToken
import jwt
from fastapi import BackgroundTasks, FastAPI, APIRouter, HTTPException, Depends, Request, UploadFile, File
from fastapi.responses import FileResponse, JSONResponse, Response
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo.errors import PyMongoError
from pydantic import AfterValidator, BaseModel, Field, StringConstraints, model_validator
from pydantic_core import PydanticCustomError

MONGO_URL = os.environ['MONGO_URL']
# Without these, an unreachable database makes every request hang for 30s before erroring
client = AsyncIOMotorClient(MONGO_URL, serverSelectionTimeoutMS=10000, connectTimeoutMS=10000)
db = client[os.environ.get('DB_NAME') or MONGO_URL.rsplit('/', 1)[-1].split('?')[0] or 'ancient-origin']

app = FastAPI()
api = APIRouter(prefix="/api")
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

JWT_ALG = "HS256"
APP_NAME = os.environ.get("APP_NAME", "ancient-origin")
NO_ID = {"_id": 0}


def rzp_keys():
    # Prefer real env (production secrets); else read private .secrets.env fresh so no restart is needed.
    file_vals = dotenv_values(SECRETS_FILE) if SECRETS_FILE.exists() else {}
    kid = (os.environ.get("RAZORPAY_KEY_ID") or file_vals.get("RAZORPAY_KEY_ID") or "").strip()
    sec = (os.environ.get("RAZORPAY_KEY_SECRET") or file_vals.get("RAZORPAY_KEY_SECRET") or "").strip()
    return kid, sec


def get_rzp():
    kid, sec = rzp_keys()
    return (razorpay.Client(auth=(kid, sec)), kid) if kid and sec else (None, None)


UPLOAD_DIR = ROOT_DIR / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)
ALLOWED_EXT = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
MAX_SIZE = 5 * 1024 * 1024
MAX_VIDEO = 15 * 1024 * 1024  # each upload is one Mongo document, which can hold 16 MB


PAID_FILTER = {"payment_status": {"$ne": "pending"}}
# Every order goes through these, in this order (frontend/src/lib/orderStates.js shows them)
ORDER_STEPS = ["Order placed", "Order approved by manufacturing", "Order ready for dispatch", "Order sent for packing", "Out for delivery", "Delivered"]
NEW_ORDER, WITH_COURIER = ORDER_STEPS[0], "Out for delivery"
ORDER_STATUSES = [*ORDER_STEPS, "Cancelled"]
NEW_ORDER_EMAILS = 10  # the most new orders in an hour that one address is emailed about
# What the steps were called before 22 December 2026
OLD_STATUSES = {"Placed": NEW_ORDER, "Accepted": ORDER_STEPS[1], "Weaving": ORDER_STEPS[1], "Ready": ORDER_STEPS[2], "Dispatched": WITH_COURIER}


def now_iso():
    return datetime.now(timezone.utc).isoformat()


# ---------- auth ----------
def client_ip(request: Request) -> str:
    return request.headers.get("x-forwarded-for", request.client.host if request.client else "x").split(",")[0].strip()


def hash_password(p: str) -> str:
    return bcrypt.hashpw(p.encode(), bcrypt.gensalt()).decode()


def verify_password(p: str, h: str) -> bool:
    return bcrypt.checkpw(p.encode(), h.encode())


# A session lasts six months, and every visit renews it (POST /auth/refresh), so a device that's
# used at least that often never has to sign in again. Signing out ends it at once on that device.
SESSION_DAYS = 180


def make_token(user: dict) -> str:
    payload = {"sub": user["id"], "role": user["role"], "type": "access", "exp": datetime.now(timezone.utc) + timedelta(days=SESSION_DAYS)}
    return jwt.encode(payload, os.environ["JWT_SECRET"], algorithm=JWT_ALG)


async def current_user(request: Request) -> dict:
    auth = request.headers.get("Authorization", "")
    if not auth.startswith("Bearer "):
        raise HTTPException(401, "Not authenticated")
    try:
        payload = jwt.decode(auth[7:], os.environ["JWT_SECRET"], algorithms=[JWT_ALG])
    except jwt.ExpiredSignatureError:
        raise HTTPException(401, "Session expired")
    except jwt.InvalidTokenError:
        raise HTTPException(401, "Invalid token")
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(401, "User not found")
    return user


async def optional_user(request: Request) -> Optional[dict]:
    """The signed-in user if the request carries a valid session, else None (guests may still browse)."""
    try:
        return await current_user(request)
    except HTTPException:
        return None


async def admin_only(user=Depends(current_user)):
    if user["role"] != "admin":
        raise HTTPException(403, "Admin only")
    return user


async def main_admin() -> Optional[dict]:
    """The store's owner: whoever has been an admin longest."""
    found = await db.users.find({"role": "admin"}, {"_id": 0, "password_hash": 0}).sort("created_at", 1).limit(1).to_list(1)
    return found[0] if found else None


async def main_admin_only(user=Depends(admin_only)):
    if (await main_admin())["id"] != user["id"]:
        raise HTTPException(403, "Only the store's main admin can do this")
    return user


class LoginIn(BaseModel):
    email: str
    password: str
    # The portal login names a role; the shop's log-in leaves it out and accepts any account
    role: Optional[str] = None


def check_password(p: str):
    # A number, and something that isn't one: a letter or a symbol
    if len(p) < 8 or not re.search(r"\d", p) or not re.search(r"[^\d\s]", p):
        raise HTTPException(422, "Use at least 8 characters, with a number and a letter or symbol.")


def auth_response(user: dict) -> dict:
    user = {k: v for k, v in user.items() if k not in ("_id", "password_hash")}
    return {"token": make_token(user), "user": user}


class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: str = Field(max_length=200)
    password: str = Field(max_length=200)


@api.post("/auth/register")
async def register(body: RegisterIn):
    email = body.email.strip().lower()
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        raise HTTPException(422, "Enter a valid email address")
    check_password(body.password)
    if await db.users.find_one({"email": email}):
        raise HTTPException(409, "This email already has an account. Log in instead.")
    user = {"id": str(uuid.uuid4()), "email": email, "name": body.name.strip(), "role": "customer", "password_hash": hash_password(body.password), "created_at": now_iso()}
    await db.users.insert_one(user)
    return auth_response(user)


@api.post("/auth/login")
async def login(body: LoginIn, request: Request):
    email = body.email.strip().lower()
    ident = f"{client_ip(request)}:{email}"
    att = await db.login_attempts.find_one({"identifier": ident})
    if att and att.get("count", 0) >= 5 and att.get("locked_until", "") > now_iso():
        raise HTTPException(429, "Too many attempts. Try again in 15 minutes.")
    user = await db.users.find_one({"email": email}, NO_ID)
    if not user or not user.get("password_hash") or not verify_password(body.password, user["password_hash"]) or (body.role and body.role != "customer" and user["role"] != body.role):
        count = (att or {}).get("count", 0) + 1
        await db.login_attempts.update_one({"identifier": ident}, {"$set": {"count": count, "locked_until": (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat()}}, upsert=True)
        raise HTTPException(401, "Invalid email or password")
    await db.login_attempts.delete_one({"identifier": ident})
    return auth_response(user)


class GoogleIn(BaseModel):
    access_token: str = Field(min_length=10, max_length=4096)


@api.post("/auth/google")
async def google_login(body: GoogleIn):
    client_id = os.environ.get("GOOGLE_CLIENT_ID", "").strip()
    if not client_id:
        raise HTTPException(503, "Google sign-in isn't set up yet")
    headers = {"Authorization": f"Bearer {body.access_token}"}
    async with httpx.AsyncClient(timeout=10) as c:
        info = await c.get("https://oauth2.googleapis.com/tokeninfo", params={"access_token": body.access_token})
        profile = await c.get("https://www.googleapis.com/oauth2/v3/userinfo", headers=headers)
    t = info.json() if info.status_code == 200 else {}
    # The token must have been issued to our own client id, otherwise any site's Google token would work here
    if t.get("aud") != client_id or str(t.get("email_verified")).lower() != "true" or not t.get("email"):
        raise HTTPException(401, "Google sign-in failed. Please try again.")
    email = t["email"].strip().lower()
    user = await db.users.find_one({"email": email}, NO_ID)
    created = not user
    if created:
        name = (profile.json().get("name") if profile.status_code == 200 else "") or email.split("@")[0]
        user = {"id": str(uuid.uuid4()), "email": email, "name": name[:100], "role": "customer", "password_hash": None, "google": True, "created_at": now_iso()}
        await db.users.insert_one(user)
    return {**auth_response(user), "created": created}


# ---------- password reset ----------
RESET_TTL = timedelta(minutes=30)


def frontend_url() -> str:
    url = os.environ.get("FRONTEND_URL", "").strip()
    if not url:
        origins = [o.strip() for o in os.environ.get("CORS_ORIGINS", "").split(",") if o.strip() and o.strip() != "*"]
        url = origins[0] if origins else ""
    return url.rstrip("/")


def mail_ready() -> bool:
    return bool(os.environ.get("SMTP_HOST", "").strip())


def send_mail(to: str, subject: str, text: str, reply_to: str = "", sender: str = ""):
    """`sender` is who it comes from, if not the store's usual address."""
    host, login = os.environ["SMTP_HOST"].strip(), os.environ.get("SMTP_USER", "")
    msg = EmailMessage()
    msg["Subject"] = " ".join(subject.split())
    # Some mail services sign in with a plain word like "resend", which is no address to write from
    msg["From"] = sender or os.environ.get("MAIL_FROM") or (login if "@" in login else orders_desk())
    msg["To"] = to
    if reply_to:
        msg["Reply-To"] = reply_to
    msg.set_content(text)
    port = int(os.environ.get("SMTP_PORT", "587"))
    with (smtplib.SMTP_SSL(host, port, timeout=20) if port == 465 else smtplib.SMTP(host, port, timeout=20)) as s:
        if port != 465:
            s.starttls()
        if login:
            s.login(login, os.environ.get("SMTP_PASSWORD", ""))
        s.send_message(msg)


def send_reset_email(to: str, name: str, link: str, company: str):
    if not mail_ready():
        logger.warning("SMTP_HOST is not set, so the password reset email was not sent")
        return
    send_mail(to, f"Reset your password for {company}", f"Namaste {name},\n\nUse this link to choose a new password. It works once and expires in 30 minutes:\n\n{link}\n\nIf you didn't ask for this, you can ignore this email.\n\n{company}")


def token_hash(raw: str) -> str:
    return hashlib.sha256(raw.encode()).hexdigest()


class ForgotIn(BaseModel):
    email: str = Field(max_length=200)


@api.post("/auth/forgot")
async def forgot_password(body: ForgotIn):
    email = body.email.strip().lower()
    user = await db.users.find_one({"email": email}, NO_ID)
    hour_ago = (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat()
    # Same answer whether or not the account exists, so this can't be used to discover who has an account
    if user and await db.password_resets.count_documents({"user_id": user["id"], "created_at": {"$gte": hour_ago}}) < 3:
        raw = secrets.token_urlsafe(32)
        await db.password_resets.insert_one({"token_hash": token_hash(raw), "user_id": user["id"], "created_at": now_iso(),
                                             "expires_at": (datetime.now(timezone.utc) + RESET_TTL).isoformat(), "used": False})
        base = frontend_url()
        if base:
            try:
                await asyncio.to_thread(send_reset_email, email, user["name"], f"{base}/reset-password?token={raw}", (await get_brand())["name"])
            except Exception as e:
                logger.error(f"reset email failed: {e}")
        else:
            logger.warning("FRONTEND_URL is not set, so the password reset email was not sent")
    return {"ok": True}


class ResetIn(BaseModel):
    token: str = Field(min_length=10, max_length=200)
    password: str = Field(max_length=200)


@api.post("/auth/reset")
async def reset_password(body: ResetIn):
    check_password(body.password)
    rec = await db.password_resets.find_one({"token_hash": token_hash(body.token), "used": False}, NO_ID)
    if not rec or rec["expires_at"] < now_iso():
        raise HTTPException(400, "This reset link is invalid or has expired. Please request a new one.")
    await db.password_resets.update_one({"token_hash": rec["token_hash"]}, {"$set": {"used": True}})
    await db.users.update_one({"id": rec["user_id"]}, {"$set": {"password_hash": hash_password(body.password)}})
    user = await db.users.find_one({"id": rec["user_id"]}, NO_ID)
    if not user:
        raise HTTPException(400, "This reset link is invalid or has expired. Please request a new one.")
    return auth_response(user)


@api.get("/auth/me")
async def me(user=Depends(current_user)):
    return user


@api.post("/auth/refresh")
async def refresh(user=Depends(current_user)):
    """A fresh six-month token for the signed-in account."""
    return {"token": make_token(user)}


# ---------- first-run setup ----------
# Until someone claims the store there is no admin at all, so the portal offers to create one.
# The moment an admin exists this closes for good: it is the only unauthenticated way in.
class SetupIn(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: str = Field(max_length=200)
    password: str = Field(max_length=200)


async def setup_open() -> bool:
    return await db.users.count_documents({"role": "admin"}) == 0


@api.get("/portal/setup")
async def setup_state():
    return {"needed": await setup_open()}


@api.post("/portal/setup")
async def create_first_admin(body: SetupIn):
    if not await setup_open():
        raise HTTPException(409, "This store already has an admin. Log in instead.")
    email = body.email.strip().lower()
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        raise HTTPException(422, "Enter a valid email address")
    check_password(body.password)
    # A shopper may already own this address; claiming the store promotes that same account
    existing = await db.users.find_one({"email": email})
    user = {"id": existing["id"] if existing else str(uuid.uuid4()), "email": email, "name": body.name.strip(),
            "role": "admin", "password_hash": hash_password(body.password), "created_at": now_iso()}
    await db.users.replace_one({"email": email}, user, upsert=True)
    logger.info("store claimed by its first admin")
    return auth_response(user)


# ---------- uploads ----------
# Stored in Mongo, not on disk: the app's filesystem is wiped on every restart/redeploy,
# which is what left already-saved products showing a blank image.
CONTENT_TYPES = {".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif"}
VIDEO_TYPES = {".mp4": "video/mp4", ".webm": "video/webm"}


@api.post("/upload")
async def upload_image(file: UploadFile = File(...), _=Depends(admin_only)):
    ext = Path(file.filename or "").suffix.lower()
    video = ext in VIDEO_TYPES
    if ext not in ALLOWED_EXT and not video:
        raise HTTPException(400, f"File type {ext} not allowed. Use jpg, png, webp or gif for a photo, or mp4 or webm for a video.")
    data = await file.read()
    if not data:
        raise HTTPException(400, "That file is empty.")
    if len(data) > (MAX_VIDEO if video else MAX_SIZE):
        raise HTTPException(400, f"File too large. Max {15 if video else 5} MB.")
    name = f"{uuid.uuid4().hex}{ext}"
    await db.uploads.insert_one({"name": name, "data": data, "content_type": VIDEO_TYPES[ext] if video else CONTENT_TYPES[ext], "at": now_iso()})
    return {"url": f"/api/uploads/{name}"}


def part_of(data: bytes, wanted: str) -> Optional[tuple]:
    """(first byte, last byte) of a "bytes=…" request, or None if it isn't one that can be met."""
    m = re.fullmatch(r"bytes=(\d*)-(\d*)", wanted.strip())
    if not m or not any(m.groups()):
        return None
    first, last = m.groups()
    if not first:  # the last so many bytes
        return (max(0, len(data) - int(last)), len(data) - 1) if int(last) else None
    end = min(int(last), len(data) - 1) if last else len(data) - 1
    return (int(first), end) if int(first) <= end else None


@api.get("/uploads/{name}")
async def serve_upload(name: str, request: Request):
    doc = await db.uploads.find_one({"name": name})
    if doc:
        data, kind = bytes(doc["data"]), doc.get("content_type", "application/octet-stream")
        headers = {"Cache-Control": "public, max-age=31536000, immutable", "Accept-Ranges": "bytes"}
        wanted = request.headers.get("range")
        if not wanted:
            return Response(content=data, media_type=kind, headers=headers)
        # Browsers ask for a video a part at a time, and Safari won't play one it can't get that way
        part = part_of(data, wanted)
        if not part:
            return Response(status_code=416, headers={"Content-Range": f"bytes */{len(data)}"})
        return Response(content=data[part[0]:part[1] + 1], status_code=206, media_type=kind, headers={**headers, "Content-Range": f"bytes {part[0]}-{part[1]}/{len(data)}"})
    # Anything uploaded before images moved into Mongo may still be on disk
    path = UPLOAD_DIR / name
    if path.is_file() and path.parent == UPLOAD_DIR:
        return FileResponse(path)
    raise HTTPException(404, "File not found")


# ---------- company details ----------
# What the shop calls itself, its logo and how to reach it. An empty logo_url is the original logo.
BRAND_ID = "brand"
BRAND = {"name": "The Ancient Origins", "tagline": "Wear a story, carry a legacy.", "logo_url": "", "email": "", "phone": "", "address": "", "theme": "default", "shipping_note": ""}
# How the shop looks (the palettes are in the frontend's index.css). Only the owner chooses it.
THEMES = ("default", "christmas", "festive", "fun", "handicrafts", "blockprint", "handwork")


class BrandPatch(BaseModel):
    name: Optional[str] = Field(None, max_length=40)
    tagline: Optional[str] = Field(None, max_length=80)
    logo_url: Optional[str] = Field(None, max_length=200)
    email: Optional[str] = Field(None, max_length=200)
    phone: Optional[str] = Field(None, max_length=40)
    address: Optional[str] = Field(None, max_length=300)
    theme: Optional[str] = None
    shipping_note: Optional[str] = Field(None, max_length=60)  # shown on every item, e.g. "Free shipping over ₹899"


async def get_brand() -> dict:
    return {**BRAND, **(await db.meta.find_one({"_id": BRAND_ID}, NO_ID) or {})}


@api.get("/brand")
async def brand(response: Response):
    response.headers["Cache-Control"] = "no-store"  # a phone that kept a copy would stay on the old theme
    return await get_brand()


@api.patch("/admin/brand")
async def update_brand(body: BrandPatch, _=Depends(main_admin_only)):
    # The address keeps its line breaks; everything else is one line
    data = {k: v.strip() if k == "address" else " ".join(v.split()) for k, v in body.model_dump(exclude_none=True).items()}
    if data.get("name") == "":
        raise HTTPException(422, "Give the company a name.")
    if data.get("email") and not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", data["email"]):
        raise HTTPException(422, "Enter a valid email address")
    if "theme" in data and data["theme"] not in THEMES:
        raise HTTPException(422, "Choose one of the themes.")
    if data.get("logo_url") and not await db.uploads.find_one({"name": data["logo_url"].removeprefix("/api/uploads/")}, {"_id": 1}):
        raise HTTPException(422, "Upload the logo again; that picture wasn't found.")
    if data:
        await db.meta.update_one({"_id": BRAND_ID}, {"$set": data}, upsert=True)
    return await get_brand()


# ---------- products ----------
# Owner-only fields: what an item cost to source, which admin is paid for it, and what to check before
# selling it. Never sent to shoppers.
PRIVATE = {"_id": 0, "cost_price": 0, "payee_id": 0, "research": 0}


def for_shoppers(p: dict) -> dict:
    """Only what an admin has marked real can be bought. Shoppers aren't told of the mark, just whether it's on sale."""
    return {**{k: v for k, v in p.items() if k != "real"}, "for_sale": bool(p.get("real"))}


# The first photograph is the one cards, bags and orders show; image_url always repeats it
MAX_IMAGES = 5
Photo = Annotated[str, Field(min_length=1, max_length=500)]
Photos = Annotated[List[Photo], Field(max_length=MAX_IMAGES)]


def tidy(messages: List[str]) -> List[str]:
    """One line each, without empty ones or repeats."""
    return list(dict.fromkeys(t for m in messages if (t := " ".join(m.split()))))


# Short promises the owner puts on an item, like "Plastic free" or "Handmade"
Highlights = Annotated[List[Annotated[str, Field(max_length=40)]], Field(max_length=6), AfterValidator(tidy)]


class ProductIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    description: str = ""
    origin: str = ""
    state: str = ""
    category_id: Optional[str] = None
    price: float = Field(gt=0)  # everything in the shop has one
    sale_price: Optional[float] = Field(None, gt=0)
    cost_price: Optional[float] = Field(None, ge=0)
    sku: str = Field("", max_length=40)
    image_url: str = ""
    images: Photos = []
    video_url: str = Field("", max_length=500)
    highlights: Highlights = []
    is_new: bool = False
    # Ticked by the owner to put it on the home page
    is_best: bool = False
    is_deal: bool = False
    in_stock: bool = True
    real: bool = False  # every item is a trial one until an admin marks it real
    payee_id: Optional[str] = None


class ProductPatch(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    origin: Optional[str] = None
    state: Optional[str] = None
    category_id: Optional[str] = None
    clear_category: Optional[bool] = None
    price: Optional[float] = None
    sale_price: Optional[float] = None
    clear_sale: Optional[bool] = None
    cost_price: Optional[float] = None
    clear_cost: Optional[bool] = None
    sku: Optional[str] = None
    image_url: Optional[str] = None
    images: Optional[Photos] = None
    video_url: Optional[str] = Field(None, max_length=500)
    highlights: Optional[Highlights] = None
    is_new: Optional[bool] = None
    is_best: Optional[bool] = None
    is_deal: Optional[bool] = None
    in_store: Optional[bool] = None  # False hides it from shoppers without deleting it
    in_stock: Optional[bool] = None
    real: Optional[bool] = None
    payee_id: Optional[str] = None


def price_of(p: dict) -> Optional[float]:
    """What an item sells for today. None if the owner hasn't given it a price yet."""
    return p.get("price") and (p.get("sale_price") or p["price"])


def fresh_cutoff():
    return (datetime.now(timezone.utc) - timedelta(days=30)).isoformat()


# Anything not held back (pending or rejected) is live; older items may lack a status
LIVE = {"status": {"$nin": ["pending", "rejected"]}}


DEFAULT_ORIGINS = ["Banaras", "Bishnupur", "Chanderi", "Kanchipuram", "Kerala", "Mysore", "Paithan", "Pochampally"]


def clean_origin(o) -> str:
    # " mysore " and "MYSORE" are the same region
    return " ".join(str(o or "").split()).title()


# The owner files every piece under the Indian state (or union territory) it comes from; the
# shop menu lists them all. The list lives in db.states and starts as these 36; the owner can add
# their own, rename or remove them. Only names on the list are accepted, so "rajasthan " and "RAJASTHAN" land on the same shelf.
STATES_MARK = "states_v1"
STATES = [
    "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana",
    "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
    "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana",
    "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
    "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi",
    "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry",
]

# Where the usual weaving and craft towns are, so pieces filed before states existed get one
ORIGIN_STATE = {
    "Banaras": "Uttar Pradesh", "Varanasi": "Uttar Pradesh", "Moradabad": "Uttar Pradesh", "Bishnupur": "West Bengal",
    "Chanderi": "Madhya Pradesh", "Kanchipuram": "Tamil Nadu", "Kerala": "Kerala", "Mysore": "Karnataka",
    "Paithan": "Maharashtra", "Pochampally": "Telangana", "Jaipur": "Rajasthan", "Jodhpur": "Rajasthan",
}


def tidy(s) -> str:
    return " ".join(str(s or "").split())


async def find_state(s) -> Optional[dict]:
    key = tidy(s).lower()
    async for st in db.states.find({}, {"_id": 0}):
        if st["name"].lower() == key:
            return st
    return None


async def clean_state(s) -> str:
    if not tidy(s):
        return ""
    found = await find_state(s)
    if not found:
        raise HTTPException(422, "Choose a state from the list, or add it under States first.")
    return found["name"]


async def seed_states_once():
    res = await db.meta.update_one({"_id": STATES_MARK}, {"$setOnInsert": {"at": now_iso()}}, upsert=True)
    if res.upserted_id is not None:
        await db.states.insert_many([{"id": str(uuid.uuid4()), "name": n, "created_at": now_iso()} for n in STATES])


async def subtree_ids(cid: str) -> List[str]:
    """A category and every category beneath it, so a shelf shows what its subcategories hold."""
    cats = await db.categories.find({}, {"_id": 0, "id": 1, "parent_id": 1}).to_list(5000)
    kids = {}
    for c in cats:
        kids.setdefault(c.get("parent_id"), []).append(c["id"])
    out, todo = [], [cid]
    while todo:
        n = todo.pop()
        out.append(n)
        todo.extend(kids.get(n, []))
    return out


async def shelf_ids(cid: str) -> List[str]:
    """What a category's page shows. "All Kanjeevaram" inside Kanjeevaram means the whole of Kanjeevaram."""
    c = await db.categories.find_one({"id": cid}, NO_ID)
    up = await db.categories.find_one({"id": c["parent_id"]}, NO_ID) if c and c.get("parent_id") else None
    return await subtree_ids(up["id"] if up and c["name"].lower() == f"all {up['name']}".lower() else cid)


async def check_category(cid: Optional[str], put_back: bool = False, strict: bool = True) -> Optional[str]:
    """The category to file under. `put_back` returns a saved one to the shop first. With `strict` off,
    one that is gone for good leaves the item in no category instead of being refused."""
    if not cid or await db.categories.find_one({"id": cid}, {"_id": 1}):
        return cid
    if saved := await db.saved_categories.find_one({"id": cid}, NO_ID):
        return (await restore_category(saved))["id"] if put_back else cid
    if strict:
        raise HTTPException(422, "That category no longer exists. Choose another.")
    return None


# Categories taken out of the shop but kept, with their places, pictures and everything filed under them
# (db.saved_categories). The owner can put any of them back.
def same_name(name: str, parent: Optional[str]) -> dict:
    return {"parent_id": parent, "name": {"$regex": f"^{re.escape(name)}$", "$options": "i"}}


async def restore_category(c: dict) -> dict:
    """Puts a saved category back in the shop, with whatever it sits inside. If one of the same name is
    already in that place, the saved one becomes part of it."""
    parent = c.get("parent_id")
    if parent and (up := await db.saved_categories.find_one({"id": parent}, NO_ID)):
        parent = (await restore_category(up))["id"]
    elif parent and not await db.categories.find_one({"id": parent}, {"_id": 1}):
        parent = None  # what it sat inside was deleted for good
    here = await db.categories.find_one(same_name(c["name"], parent), NO_ID)
    if here:
        await db.products.update_many({"category_id": c["id"]}, {"$set": {"category_id": here["id"]}})
        await db.saved_categories.update_many({"parent_id": c["id"]}, {"$set": {"parent_id": here["id"]}})
    else:
        here = {**c, "parent_id": parent, "position": await next_position(parent)}
        await db.categories.insert_one(dict(here))
    await db.saved_categories.delete_one({"id": c["id"]})
    return here


@api.get("/products")
async def list_products(section: str = "all", origin: str = "", sort: str = "newest", category: str = "", state: str = ""):
    q = dict(LIVE)
    if section == "fresh":
        q["in_stock"] = True
        # A piece added only to fill the menu is no new arrival, unless the owner ticks it as one
        q["$or"] = [{"is_new": True}, {"created_at": {"$gte": fresh_cutoff()}, "placeholder": {"$ne": True}}]
    elif section in ("best", "deals"):
        q[{"best": "is_best", "deals": "is_deal"}[section]] = True
    elif section == "clearance":
        q["sale_price"] = {"$ne": None}
        q["in_stock"] = True
    elif section == "out":
        q["in_stock"] = False
    if category:
        q["category_id"] = {"$in": await shelf_ids(category)}
    if origin.strip():
        q["origin"] = {"$regex": rf"^\s*{re.escape(origin.strip())}\s*$", "$options": "i"}
    if state.strip():
        found = await find_state(state)
        q["state"] = found["name"] if found else tidy(state)
    items = await db.products.find(q, PRIVATE).to_list(1000)
    if sort in ("price_desc", "price_asc"):
        # Whatever has no price yet comes last, whichever way round
        sign = -1 if sort == "price_desc" else 1
        items.sort(key=lambda p: (not price_of(p), sign * (price_of(p) or 0)))
    else:
        items.sort(key=lambda p: p.get("created_at") or "", reverse=True)
    said = await ratings()
    return [{**for_shoppers(p), **said.get(p["id"], {})} for p in items]


@api.get("/origins")
async def origins():
    found = await db.products.distinct("origin", LIVE)
    return sorted({clean_origin(o) for o in found if clean_origin(o)})


@api.get("/states")
async def states():
    """Every state on the owner's list, with how many live pieces each has, for the shop menu and the product form."""
    counts = {}
    async for p in db.products.find({**LIVE, "state": {"$nin": [None, ""]}}, {"_id": 0, "state": 1}):
        counts[p["state"]] = counts.get(p["state"], 0) + 1
    found = await db.states.find({}, {"_id": 0}).to_list(1000)
    return [{"id": st["id"], "name": st["name"], "count": counts.get(st["name"], 0)} for st in sorted(found, key=lambda x: x["name"].lower())]


class StateIn(BaseModel):
    name: str = Field(min_length=1, max_length=60)


async def state_name_free(name: str, but: Optional[str] = None) -> str:
    name = tidy(name)
    if not name:
        raise HTTPException(422, "Give the state a name.")
    same = await find_state(name)
    if same and same["id"] != but:
        raise HTTPException(409, f"{same['name']} is already on the list.")
    return name


@api.post("/admin/states")
async def add_state(body: StateIn, _=Depends(admin_only)):
    doc = {"id": str(uuid.uuid4()), "name": await state_name_free(body.name), "created_at": now_iso()}
    await db.states.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.patch("/admin/states/{sid}")
async def rename_state(sid: str, body: StateIn, _=Depends(admin_only)):
    st = await db.states.find_one({"id": sid}, {"_id": 0})
    if not st:
        raise HTTPException(404, "That state is no longer on the list.")
    name = await state_name_free(body.name, but=sid)
    await db.states.update_one({"id": sid}, {"$set": {"name": name}})
    # Its pieces follow it to the new name
    await db.products.update_many({"state": st["name"]}, {"$set": {"state": name}})
    return {**st, "name": name}


@api.delete("/admin/states/{sid}")
async def remove_state(sid: str, _=Depends(admin_only)):
    st = await db.states.find_one({"id": sid}, {"_id": 0})
    if not st:
        raise HTTPException(404, "That state is no longer on the list.")
    await db.states.delete_one({"id": sid})
    # Its pieces stay in the store, just without a state
    moved = await db.products.update_many({"state": st["name"]}, {"$set": {"state": ""}})
    return {"ok": True, "unfiled": moved.modified_count}


@api.get("/portal/origins")
async def portal_origins(_=Depends(admin_only)):
    # Every region in use plus the usual weaving towns, for the product form's region picker
    found = await db.products.distinct("origin", {})
    return sorted({clean_origin(o) for o in [*found, *DEFAULT_ORIGINS] if clean_origin(o)})


@api.get("/products/{pid}")
async def get_product(pid: str):
    p = await db.products.find_one({"id": pid, **LIVE}, PRIVATE)
    if not p:
        raise HTTPException(404, "Not found")
    return {**for_shoppers(p), **(await ratings(pid)).get(pid, {})}


def with_photos(data: dict) -> dict:
    """Keeps the list of photographs and the main one in step, whichever of them was sent."""
    if data.get("images") or ("images" in data and "image_url" not in data):
        data["image_url"] = data["images"][0] if data["images"] else ""
    elif "image_url" in data:
        data["images"] = [data["image_url"]] if data["image_url"] else []
    return data


async def check_payee(uid: str, people: dict):
    if uid not in people:
        raise HTTPException(422, "Choose which of the store's admins this item belongs to.")


@api.get("/portal/products")
async def portal_products(_=Depends(admin_only)):
    people = await admins_by_id()
    found = await db.products.find({}, NO_ID).sort("created_at", -1).to_list(1000)
    # One never marked either way is a trial one
    return [{**p, "real": bool(p.get("real")), "payee_id": (uid := payee_of(p, people)), "payee_name": people[uid]["name"]} for p in found]


@api.get("/portal/real")
async def real_products(_=Depends(admin_only)):
    """The ids of the items marked real, for the mark admins see beside each item in the shop."""
    return await db.products.distinct("id", {"real": True})


@api.post("/portal/products")
async def create_product(body: ProductIn, user=Depends(admin_only)):
    doc = with_photos(body.model_dump())
    doc["payee_id"] = doc["payee_id"] or user["id"]
    await check_payee(doc["payee_id"], await admins_by_id())
    doc["sku"] = doc["sku"].strip()
    doc["origin"] = clean_origin(doc["origin"])
    doc["state"] = await clean_state(doc["state"])
    await check_category(doc["category_id"], put_back=True)
    doc.update({"id": str(uuid.uuid4()), "created_at": now_iso(), "created_by": user["id"], "created_by_name": user["name"], "status": "approved"})
    await db.products.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.patch("/portal/products/{pid}")
async def update_product(pid: str, body: ProductPatch, user=Depends(admin_only)):
    p = await db.products.find_one({"id": pid}, NO_ID)
    if not p:
        raise HTTPException(404, "Not found")
    data = with_photos(body.model_dump(exclude_none=True))
    if data.get("price") is not None and data["price"] <= 0:
        raise HTTPException(400, "Price must be positive")
    if "payee_id" in data:
        people = await admins_by_id()
        now = payee_of(p, people)
        if data["payee_id"] == now:
            data.pop("payee_id")
        else:
            await check_payee(data["payee_id"], people)
            # Nobody can point another admin's money at themselves
            if user["id"] not in (now, next(iter(people))):
                raise HTTPException(403, "Only the admin who is paid for this item, or the main admin, can change that")
    if "in_store" in data:
        data["status"] = "approved" if data.pop("in_store") else "rejected"
    if data.pop("clear_sale", None):
        data["sale_price"] = None
    if (data.get("sale_price") or data.get("status") == "approved") and not data.get("price", p.get("price")):
        raise HTTPException(422, "Give it a price first. Everything in the shop has one.")
    if data.pop("clear_cost", None):
        data["cost_price"] = None
    if data.pop("clear_category", None):
        data["category_id"] = None
    if data.get("cost_price") is not None and data["cost_price"] < 0:
        raise HTTPException(400, "Cost can't be negative")
    if "sku" in data:
        data["sku"] = data["sku"].strip()[:40]
    # An item in the shop needs its category there too, so one that was taken out and saved comes back.
    # A hidden item can stay filed under a saved category without bringing it back
    shown = data.get("status", p.get("status")) not in ("pending", "rejected")
    if data.get("category_id") or ("category_id" not in data and data.get("status") == "approved" and p.get("category_id")):
        cid = await check_category(data.get("category_id") or p["category_id"], put_back=shown, strict="category_id" in data)
        data["category_id"] = cid
    if "origin" in data:
        data["origin"] = clean_origin(data["origin"])
    if "state" in data:
        data["state"] = await clean_state(data["state"])
    if data:
        await db.products.update_one({"id": pid}, {"$set": data})
    return await db.products.find_one({"id": pid}, NO_ID)


# ---------- categories ----------
# An owner-edited tree (Handloom/Textiles > Sarees > Kanjeevaram > Pure Zari ...). Each node keeps
# its parent and its place among its siblings; a product sits on any node.
class CategoryIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    parent_id: Optional[str] = None


class CategoryPatch(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=80)
    parent_id: Optional[str] = None
    to_top: Optional[bool] = None
    image_url: Optional[str] = Field(None, max_length=500)  # "" goes back to the picture it started with


class MoveIn(BaseModel):
    direction: str = Field(pattern="^(up|down)$")


@api.get("/categories")
async def list_categories():
    """The whole tree, flat and in order, with how many live pieces sit on each node itself."""
    cats = await db.categories.find({}, NO_ID).sort([("parent_id", 1), ("position", 1)]).to_list(5000)
    counts = Counter()
    places = {c["id"]: n for n, c in enumerate(await menu_places(cats, counts))}
    return [{**c, "count": counts[c["id"]], **({"rank": places[c["id"]]} if c["id"] in places else {})} for c in cats]


# The header has room for only a few top-level categories. They go in the order an admin gives them in
# Admin > Categories; until one does, those that sell and score best come first (the owner's rule, 24 December 2026)
TOP_MENU_ID = "top_menu"


async def units_sold() -> Counter:
    """How many of each item customers have ordered, leaving out orders unpaid or cancelled."""
    sold = Counter()
    async for o in db.orders.find({**PAID_FILTER, "public_status": {"$ne": "Cancelled"}}, {"_id": 0, "items.product_id": 1, "items.qty": 1}):
        for i in o.get("items", []):
            sold[i["product_id"]] += i["qty"]
    return sold


async def menu_places(cats: List[dict], counts: Counter) -> List[dict]:
    """The top-level categories in the order the header shows them, each with what it has sold and how it scores
    (out of 100, by its three best pieces). Fills `counts` with how many pieces each category holds itself."""
    parent, sold = {c["id"]: c["parent_id"] for c in cats}, await units_sold()
    pieces, units, points = Counter(), Counter(), {}
    async for p in db.products.find({**LIVE, "category_id": {"$ne": None}}, {"_id": 0, "id": 1, "category_id": 1, "sku": 1, "created_by": 1}):
        top = p["category_id"]
        counts[top] += 1
        while parent.get(top):
            top = parent[top]
        pieces[top] += 1
        units[top] += sold[p["id"]]
        if p.get("created_by") in OURS:
            points.setdefault(top, []).append(added_items.POINTS.get(p.get("sku"), 0))
    tops = [{"id": c["id"], "name": c["name"], "position": c["position"], "pieces": pieces[c["id"]], "sold": units[c["id"]],
             "score": round(sum(sorted(points.get(c["id"], []))[-3:]) / 3)} for c in cats if not c["parent_id"]]
    tops.sort(key=lambda c: (not c["pieces"], -c["sold"], -c["score"], c["position"]))
    own = {cid: n for n, cid in enumerate((await db.meta.find_one({"_id": TOP_MENU_ID}) or {}).get("order", []))}
    # One added since the admin set the order follows theirs
    return sorted(tops, key=lambda c: own.get(c["id"], len(own)))


class TopMenuIn(BaseModel):
    order: Annotated[List[str], Field(max_length=500)]  # none: back to what sells and scores best


@api.get("/admin/top-menu")
async def top_menu(_=Depends(admin_only)):
    cats = await db.categories.find({}, NO_ID).to_list(5000)
    return {"own": bool(await db.meta.find_one({"_id": TOP_MENU_ID})), "places": await menu_places(cats, Counter())}


@api.put("/admin/top-menu")
async def set_top_menu(body: TopMenuIn, admin=Depends(admin_only)):
    if body.order:
        await db.meta.update_one({"_id": TOP_MENU_ID}, {"$set": {"order": list(dict.fromkeys(body.order))}}, upsert=True)
    else:
        await db.meta.delete_one({"_id": TOP_MENU_ID})
    return await top_menu(admin)


async def next_position(parent_id):
    last = await db.categories.find({"parent_id": parent_id}).sort("position", -1).limit(1).to_list(1)
    return (last[0]["position"] + 1) if last else 0


async def ensure_category(path: List[str]) -> dict:
    """The category at this path, adding whichever levels of it aren't there yet."""
    parent, node = None, None
    for name in path:
        node = await db.categories.find_one(same_name(name, parent), NO_ID)
        if not node and (saved := await db.saved_categories.find_one(same_name(name, parent), NO_ID)):
            node = await restore_category(saved)
        if not node:
            node = {"id": str(uuid.uuid4()), "name": name, "parent_id": parent, "position": await next_position(parent), "created_at": now_iso()}
            await db.categories.insert_one(dict(node))
        parent = node["id"]
    return node


@api.get("/admin/suggestions")
async def suggestions(_=Depends(admin_only)):
    """The usual categories (each as its path from the top) and states, for the owner to pick from."""
    return {"categories": default_paths(), "states": STATES}


class SuggestedIn(BaseModel):
    path: List[str]


@api.post("/admin/categories/suggested")
async def add_suggested_category(body: SuggestedIn, _=Depends(admin_only)):
    if body.path not in default_paths():
        raise HTTPException(422, "Choose a category from the suggestions, or type your own.")
    return await ensure_category(body.path)


@api.get("/admin/categories/saved")
async def saved_categories(_=Depends(admin_only)):
    """The categories out of the shop, each with its path and how many items are kept under it alone."""
    saved = await db.saved_categories.find({}, NO_ID).sort("position", 1).to_list(5000)
    names = {c["id"]: c for c in [*await db.categories.find({}, NO_ID).to_list(5000), *saved]}
    items = [p["category_id"] async for p in db.products.find({"category_id": {"$in": [c["id"] for c in saved]}}, {"_id": 0, "category_id": 1})]

    def path(c):
        out = []
        while c:
            out.append(c["name"])
            c = names.get(c.get("parent_id"))
        return out[::-1]
    return [{"id": c["id"], "name": c["name"], "parent_id": c.get("parent_id"), "path": path(c), "items": items.count(c["id"])} for c in saved]


@api.post("/admin/categories/saved/{cid}/restore")
async def put_category_back(cid: str, _=Depends(admin_only)):
    """Back into the shop with everything under it. The items stay hidden until they are put back too."""
    c = await db.saved_categories.find_one({"id": cid}, NO_ID)
    if not c:
        raise HTTPException(404, "That category isn't among the saved ones any more.")
    top = await restore_category(c)

    async def rest(old: str, new: str):
        for k in await db.saved_categories.find({"parent_id": {"$in": [old, new]}}, NO_ID).sort("position", 1).to_list(5000):
            await rest(k["id"], (await restore_category(k))["id"])
    await rest(cid, top["id"])
    return top


@api.post("/admin/categories")
async def create_category(body: CategoryIn, _=Depends(admin_only)):
    name = " ".join(body.name.split())
    if body.parent_id:
        await check_category(body.parent_id)
    if await db.categories.find_one(same_name(name, body.parent_id)):
        raise HTTPException(409, f"{name} is already there")
    if saved := await db.saved_categories.find_one(same_name(name, body.parent_id), NO_ID):
        return await restore_category(saved)
    doc = {"id": str(uuid.uuid4()), "name": name, "parent_id": body.parent_id, "position": await next_position(body.parent_id), "created_at": now_iso()}
    await db.categories.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.patch("/admin/categories/{cid}")
async def update_category(cid: str, body: CategoryPatch, _=Depends(admin_only)):
    c = await db.categories.find_one({"id": cid}, NO_ID)
    if not c:
        raise HTTPException(404, "Category not found")
    upd = {}
    if body.name is not None:
        upd["name"] = " ".join(body.name.split())
    new_parent = None if body.to_top else body.parent_id
    if body.to_top or (body.parent_id and body.parent_id != c.get("parent_id")):
        if new_parent:
            await check_category(new_parent)
            if new_parent in await subtree_ids(cid):
                raise HTTPException(400, "A category can't go inside itself or one of its own subcategories")
        upd["parent_id"] = new_parent
        upd["position"] = await next_position(new_parent)
    if body.image_url is not None:
        if body.image_url and not (await db.uploads.find_one({"name": body.image_url.removeprefix("/api/uploads/")}, {"_id": 1})
                                   or await db.products.find_one({"$or": [{"image_url": body.image_url}, {"images": body.image_url}]}, {"_id": 1})):
            raise HTTPException(422, "Upload the picture again; it wasn't found.")
        upd["image_url"] = body.image_url
    if upd:
        await db.categories.update_one({"id": cid}, {"$set": upd})
    return await db.categories.find_one({"id": cid}, NO_ID)


@api.post("/admin/categories/{cid}/move")
async def move_category(cid: str, body: MoveIn, _=Depends(admin_only)):
    c = await db.categories.find_one({"id": cid}, NO_ID)
    if not c:
        raise HTTPException(404, "Category not found")
    sibs = await db.categories.find({"parent_id": c.get("parent_id")}, NO_ID).sort("position", 1).to_list(5000)
    i = next(n for n, s in enumerate(sibs) if s["id"] == cid)
    j = i - 1 if body.direction == "up" else i + 1
    if 0 <= j < len(sibs):
        sibs[i], sibs[j] = sibs[j], sibs[i]
        for n, s in enumerate(sibs):
            await db.categories.update_one({"id": s["id"]}, {"$set": {"position": n}})
    return {"ok": True}


@api.delete("/admin/categories/{cid}")
async def delete_category(cid: str, _=Depends(admin_only)):
    """Removes an empty-of-subcategories node; its pieces move up to its parent so none go missing."""
    c = await db.categories.find_one({"id": cid}, NO_ID)
    if not c:
        raise HTTPException(404, "Category not found")
    if await db.categories.find_one({"parent_id": cid}):
        raise HTTPException(409, "Move or delete its subcategories first")
    moved = await db.products.update_many({"category_id": cid}, {"$set": {"category_id": c.get("parent_id")}})
    await db.categories.delete_one({"id": cid})
    return {"moved": moved.modified_count}


@api.delete("/portal/products/{pid}")
async def delete_product(pid: str, _=Depends(admin_only)):
    if not (await db.products.delete_one({"id": pid})).deleted_count:
        raise HTTPException(404, "Not found")
    return {"deleted": True}


# ---------- admins, and where each one's money goes ----------
# Every item belongs to one admin (payee_id), whose own payment details its buyer pays into. Items
# with no admin of their own, or whose admin has left, pay the main admin.
async def admins_by_id() -> dict:
    """Every admin, the main one first."""
    return {u["id"]: u async for u in db.users.find({"role": "admin"}, {"_id": 0, "password_hash": 0}).sort("created_at", 1)}


def payee_of(p: dict, people: dict) -> Optional[str]:
    for uid in (p.get("payee_id"), p.get("created_by")):
        if uid in people:
            return uid
    return next(iter(people), None)


class AdminIn(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: str = Field(max_length=200)
    password: str = Field(max_length=200)


@api.get("/admin/admins")
async def list_admins(user=Depends(admin_only)):
    # How each is paid, so an item isn't given to someone who can't take money yet; never their details
    return [{"id": u["id"], "name": u["name"], "email": u["email"], "main": n == 0, "me": u["id"] == user["id"], "method": (await pay_route(u["id"]))["method"]}
            for n, u in enumerate((await admins_by_id()).values())]


@api.post("/admin/admins")
async def create_admin(body: AdminIn, _=Depends(main_admin_only)):
    email = body.email.strip().lower()
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        raise HTTPException(422, "Enter a valid email address")
    check_password(body.password)
    if await db.users.find_one({"email": email}):
        raise HTTPException(409, "This email already has an account.")
    doc = {"id": str(uuid.uuid4()), "email": email, "name": body.name.strip(), "role": "admin", "password_hash": hash_password(body.password), "created_at": now_iso()}
    await db.users.insert_one(doc)
    return {"id": doc["id"], "name": doc["name"], "email": email, "main": False, "me": False, "method": "later"}


@api.delete("/admin/admins/{uid}")
async def delete_admin(uid: str, user=Depends(main_admin_only)):
    if uid == user["id"]:
        raise HTTPException(400, "The main admin can't be removed")
    waiting = await db.orders.count_documents({"payee_id": uid, "payment_status": {"$in": ["awaiting_transfer", "pay_later", "cod"]}, "status": {"$ne": "Cancelled"}})
    if waiting:
        raise HTTPException(409, f"{waiting} of their orders {'is' if waiting == 1 else 'are'} still waiting for a customer's payment. Settle or cancel them first.")
    await db.users.delete_one({"id": uid, "role": "admin"})
    await db.payouts.delete_one({"admin_id": uid})
    return {"ok": True}


def vault() -> Fernet:
    """Encrypts account numbers and Razorpay secrets, so a copy of the database alone doesn't reveal them."""
    key = hashlib.sha256(b"payouts:" + os.environ["JWT_SECRET"].encode()).digest()
    return Fernet(base64.urlsafe_b64encode(key))


def seal(v: str) -> str:
    return vault().encrypt(v.encode()).decode()


def unseal(v: Optional[str]) -> str:
    try:
        return vault().decrypt((v or "").encode()).decode()
    except InvalidToken:  # nothing saved, or JWT_SECRET has changed since: it has to be entered again
        return ""


PAY_METHODS = ("later", "razorpay", "bank", "upi")


class PayoutIn(BaseModel):
    method: str
    account_name: str = Field("", max_length=100)
    bank_name: str = Field("", max_length=100)
    ifsc: str = Field("", max_length=20)
    # Blank keeps the one already saved, since a saved one is never sent back in full
    account_number: str = Field("", max_length=30)
    upi_id: str = Field("", max_length=100)
    razorpay_key_id: str = Field("", max_length=60)
    razorpay_secret: str = Field("", max_length=100)
    # Asked for on every change: a session left signed in shouldn't be enough to redirect money
    password: str = Field(max_length=200)


def masked_payout(d: Optional[dict]) -> dict:
    d = d or {}
    number = unseal(d.get("account_number"))
    return {**{k: d.get(k, "") for k in ("account_name", "bank_name", "ifsc", "upi_id", "razorpay_key_id")}, "method": d.get("method", "later"),
            "account_last4": number[-4:], "razorpay_secret_saved": bool(unseal(d.get("razorpay_secret")))}


@api.get("/admin/payout")
async def my_payout(user=Depends(admin_only)):
    return masked_payout(await db.payouts.find_one({"admin_id": user["id"]}, NO_ID))


@api.put("/admin/payout")
async def save_payout(body: PayoutIn, user=Depends(admin_only)):
    """An admin's own payment details. There is deliberately no way to set or see another admin's."""
    me = await db.users.find_one({"id": user["id"]}, NO_ID)
    if not verify_password(body.password, me["password_hash"]):
        raise HTTPException(403, "That password isn't right, so nothing was changed.")
    old = await db.payouts.find_one({"admin_id": user["id"]}, NO_ID) or {}
    d = {k: getattr(body, k).strip() for k in ("method", "account_name", "bank_name", "upi_id", "razorpay_key_id")}
    d["ifsc"] = re.sub(r"\s", "", body.ifsc).upper()
    number, secret = re.sub(r"[\s-]", "", body.account_number), body.razorpay_secret.strip()
    d["razorpay_key_id"] = d["razorpay_key_id"] or old.get("razorpay_key_id", "")
    d["account_number"] = seal(number) if number else old.get("account_number", "")
    d["razorpay_secret"] = seal(secret) if secret else old.get("razorpay_secret", "")
    if d["method"] not in PAY_METHODS:
        raise HTTPException(422, "Choose how you want to be paid.")
    if number and not re.fullmatch(r"\d{9,18}", number):
        raise HTTPException(422, "An account number has 9 to 18 digits.")
    if d["method"] == "bank":
        if not d["account_name"] or not unseal(d["account_number"]):
            raise HTTPException(422, "Enter the account holder's name and the account number.")
        if not re.fullmatch(r"[A-Z]{4}0[A-Z0-9]{6}", d["ifsc"]):
            raise HTTPException(422, "Enter the bank's 11-character IFSC code, such as SBIN0001234.")
    if d["method"] == "upi" and not re.fullmatch(r"[\w.\-]{2,}@[A-Za-z][\w.\-]+", d["upi_id"]):
        raise HTTPException(422, "Enter a UPI ID, such as name@bank.")
    if d["method"] == "razorpay" and not (d["razorpay_key_id"] and unseal(d["razorpay_secret"])):
        raise HTTPException(422, "Enter both the Razorpay key ID and the key secret.")
    await db.payouts.update_one({"admin_id": user["id"]}, {"$set": {**d, "updated_at": now_iso()}}, upsert=True)
    await db.audit.insert_one({"at": now_iso(), "admin_id": user["id"], "path": "/api/admin/payout", "method": "PUT"})
    return masked_payout(await db.payouts.find_one({"admin_id": user["id"]}, NO_ID))


async def pay_route(payee: Optional[str]) -> dict:
    """How an admin is paid: {"method", and for Razorpay its client and key id}. The store's own Razorpay
    keys (from the environment) serve the main admin until they save details of their own."""
    d = await db.payouts.find_one({"admin_id": payee}, NO_ID) if payee else None
    if d:
        if d["method"] == "razorpay":
            secret = unseal(d["razorpay_secret"])
            return {"method": "razorpay", "rzp": razorpay.Client(auth=(d["razorpay_key_id"], secret)), "key_id": d["razorpay_key_id"]} if secret else {"method": "later"}
        return {"method": "later" if d["method"] == "bank" and not unseal(d["account_number"]) else d["method"]}
    main = await main_admin()
    rzp, key_id = get_rzp() if not payee or (main and main["id"] == payee) else (None, None)
    return {"method": "razorpay", "rzp": rzp, "key_id": key_id} if rzp else {"method": "later"}


async def order_rzp(o: dict):
    """The Razorpay account an order was opened in, even if its admin has since chosen another way to be paid."""
    key_id = o.get("razorpay_key_id")
    d = await db.payouts.find_one({"razorpay_key_id": key_id, "admin_id": o.get("payee_id")}, NO_ID) if key_id else None
    if d and unseal(d["razorpay_secret"]):
        return razorpay.Client(auth=(key_id, unseal(d["razorpay_secret"])))
    rzp, own = get_rzp()
    return rzp if key_id in (None, own) else None


async def pay_to(order: dict) -> Optional[dict]:
    """The account or UPI ID a customer still has to pay for this order. Only for that customer's eyes."""
    if order.get("payment_status") != "awaiting_transfer" or order.get("status") == "Cancelled":
        return None
    d = await db.payouts.find_one({"admin_id": order["payee_id"]}, NO_ID) or {}
    if d.get("method") == "bank":
        return {"method": "bank", "account_name": d["account_name"], "account_number": unseal(d["account_number"]), "ifsc": d["ifsc"], "bank_name": d["bank_name"]}
    if d.get("method") == "upi":
        return {"method": "upi", "upi_id": d["upi_id"], "account_name": d["account_name"] or order["payee_name"]}
    return None


# ---------- orders ----------
class CartItem(BaseModel):
    product_id: str
    qty: int = Field(ge=1, le=20)


class OrderIn(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    phone: str = Field(min_length=6, max_length=20)
    email: str = Field("", pattern=r"^$|^[^@\s]+@[^@\s]+\.[^@\s]+$")
    address_line1: str = Field("", max_length=150)  # house or flat, and building
    address_line2: str = Field("", max_length=150)  # street, area, landmark
    address_line3: str = Field("", max_length=150)  # city, state and PIN code
    address: str = Field("", max_length=500)  # all of it, one line under another
    items: List[CartItem]
    method: str = ""  # the shopper's choice: "cod" for cash on delivery, otherwise pay online now

    @model_validator(mode="after")
    def whole_address(self):
        lines = [" ".join(v.split()) for v in (self.address_line1, self.address_line2, self.address_line3)]
        if any(lines):
            if not lines[0] or not lines[2]:
                raise PydanticCustomError("address", "Enter address line 1, and the city, state and PIN code in line 3")
            self.address = "\n".join(filter(None, lines))
        # A checkout page opened before there were three lines still sends it as one
        if len(self.address.strip()) < 5:
            raise PydanticCustomError("address", "Enter your full delivery address")
        return self


def tl(user_role, name, status, note=""):
    return {"id": str(uuid.uuid4()), "at": now_iso(), "by_role": user_role, "by_name": name, "status": status, "note": note, "confirmed": True}


async def split_cart(cart: List[CartItem]) -> List[dict]:
    """The cart as one group per admin to be paid, each with its items, total and how it's paid."""
    if not cart:
        raise HTTPException(400, "Cart is empty")
    people, groups = await admins_by_id(), {}
    for it in cart:
        p = await db.products.find_one({"id": it.product_id, **LIVE}, NO_ID)
        if not p or not p.get("in_stock"):
            raise HTTPException(400, f"Item unavailable: {p['name'] if p else it.product_id}")
        if not p.get("real"):
            raise HTTPException(400, f"{p['name']} isn't on sale yet. Take it out of your bag to go on, or ask us for it under Special requests.")
        price = price_of(p)
        if not price:
            raise HTTPException(400, f"{p['name']} has no price yet. Ask us for it under Special requests.")
        payee = payee_of(p, people)
        g = groups.setdefault(payee, {"payee_id": payee, "payee_name": people[payee]["name"] if payee else None, "items": [], "total": 0})
        g["items"].append({"product_id": p["id"], "name": p["name"], "price": price, "qty": it.qty, "image_url": p.get("image_url", ""), "origin": p.get("origin", "")})
        g["total"] += price * it.qty
    for g in groups.values():
        g["route"] = await pay_route(g["payee_id"])
    return list(groups.values())


async def double_check(g: dict):
    """Asks a second time, once everything is ready and before the customer can pay, that every item in
    this order is still on sale and belongs to the admin it is about to pay, at the same price, and that the payment
    was opened in that admin's own account. If anything moved in between, nobody is charged."""
    people = await admins_by_id()
    for i in g["items"]:
        p = await db.products.find_one({"id": i["product_id"], **LIVE}, NO_ID)
        if not p or not p.get("real") or payee_of(p, people) != g["payee_id"] or price_of(p) != i["price"]:
            raise HTTPException(409, f"{i['name']} has just been changed by the store, so nothing was charged. Please check your bag and try again.")
    now = await pay_route(g["payee_id"])
    if (now["method"], now.get("key_id")) != (g["route"]["method"], g["route"].get("key_id")):
        raise HTTPException(409, "The way to pay for this order has just changed, so nothing was charged. Please try again.")


class PreviewIn(BaseModel):
    items: List[CartItem]


@api.post("/payments/preview")
async def preview_payment(body: PreviewIn):
    """What the customer is about to pay, before they commit: one line per order the bag becomes."""
    return [{"method": g["route"]["method"], "total": g["total"], "items": [i["name"] for i in g["items"]]} for g in await split_cart(body.items)]


def orders_desk() -> str:
    return os.environ.get("ORDERS_EMAIL", "").strip() or "orders@theancientorigins.com"


async def email_step(oid: str, entry: dict):
    """Tells the customer and the orders desk that an order has reached a step, then notes in its
    history who was told. The customer is written to at the address they registered with, and at the
    one they typed at the checkout if that's different. The emails come from the orders desk. Runs
    after the reply has gone, so a slow mail server holds nobody up."""
    o, b, site = await get_order(oid), await get_brand(), os.environ.get("FRONTEND_URL", "").strip().rstrip("/")
    uid, typed = o.get("user_id"), o["customer"].get("email") or ""
    account = (await db.users.find_one({"id": uid}, NO_ID) or {}).get("email", "") if uid else ""
    people = list({a.lower(): a for a in (typed, account) if a}.values())[::-1]  # the registered one first
    subject, desk = order_mail.subject(o, entry["status"]), orders_desk()
    sender = formataddr((b["name"], desk))
    pay = await pay_to(o) if entry["status"] == NEW_ORDER else None
    told, problems = [], [] if people else ["The customer left no email address"]
    # Anyone can type anyone's address at the checkout, so it can't be used to flood somebody
    if entry["status"] == NEW_ORDER:
        for addr in list(people):
            theirs = [{"customer.email": addr}, *([{"user_id": uid}] if addr == account else [])]
            if await db.orders.count_documents({"$or": theirs, "created_at": {"$gt": ago(timedelta(hours=1))}}) > NEW_ORDER_EMAILS:
                problems.append(f"Too many orders in an hour from {addr}, so it was not emailed")
                people.remove(addr)
    if mail_ready():
        text = order_mail.for_customer(o, entry["status"], b, site, pay)
        for addr, subj, text, reply in (*((a, order_mail.customer_subject(o, entry["status"]), text, desk) for a in people),
                                        (desk, f"{subject} ({o['customer']['name']})", order_mail.for_desk(o, entry, site), people[0] if people else "")):
            try:
                await asyncio.to_thread(send_mail, addr, subj, text, reply, sender)
                told.append(addr)
            except Exception:
                logger.exception("could not send an email about order %s", o["order_number"])
                problems.append(f"Couldn't email {addr}")
    else:
        logger.warning("SMTP_HOST is not set, so nobody was emailed about order %s", o["order_number"])
        problems = ["Nobody was emailed: email isn't set up on the server"]
    await db.orders.update_one({"id": oid, "timeline.id": entry["id"]}, {"$set": {"timeline.$.emailed": told, "timeline.$.email_problem": ". ".join(problems)}})


# ---------- requests ----------
# A shelf with nothing to buy on it offers to take a request, which is emailed to the support team.
REQUEST_LIMITS = (5, 100)  # an hour from one visitor, and a day from everyone


def support_desk() -> str:
    """Where shoppers' requests and their questions from the chat go. Orders go to orders_desk()."""
    return os.environ.get("SUPPORT_EMAIL", "").strip() or "support@theancientorigins.com"


def clean_phone(v: str) -> str:
    v = " ".join(v.split())
    if v and not (re.fullmatch(r"\+?[\d ()-]+", v) and 7 <= len(re.sub(r"\D", "", v)) <= 15):
        raise PydanticCustomError("phone", "Enter a valid phone number")
    return v


Phone = Annotated[str, Field(max_length=30), AfterValidator(clean_phone)]


BULK_OVER = 10  # asking for more than this many is a bulk order


Photos = Annotated[List[Annotated[str, Field(max_length=100)]], Field(max_length=5)]


class RequestIn(BaseModel):
    email: str = Field("", max_length=200, pattern=r"^$|^[^@\s]+@[^@\s]+\.[^@\s]+$")
    phone: Phone = ""
    product: str = Field("", max_length=200)
    quantity: int = Field(1, ge=1, le=100000)
    custom: str = Field("", max_length=2000)  # anything to be made differently
    message: str = Field("", max_length=2000)  # all a page opened before there was a form sends
    category: str = Field("", max_length=60)
    state: str = Field("", max_length=80)
    kind: Literal["item", "custom"] = "item"  # custom: made to the shopper's own design
    needed_by: Optional[date] = None
    budget: Optional[int] = Field(None, ge=1, le=100_000_000)  # rupees for each piece
    photos: Photos = []
    advance: bool = False  # ready to order the minimum quantity and pay an advance
    discuss: bool = False  # wants to talk the design over first


# Pictures shoppers send with a request. Anyone can send them, so they are few and small (the shop
# shrinks them first), each belongs to one request, and one that never got sent is cleared after a day.
PHOTO_MAX = 2 * 1024 * 1024
PHOTO_LIMITS = (15, 150)  # an hour from one visitor, and a day from everyone


def picture_type(data: bytes) -> Optional[str]:
    """What the file really is, whatever it's called."""
    if data[:3] == b"\xff\xd8\xff":
        return "image/jpeg"
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return "image/png"
    return "image/webp" if data[:4] == b"RIFF" and data[8:12] == b"WEBP" else None


@api.post("/requests/photos")
async def add_request_photo(request: Request, file: UploadFile = File(...)):
    data = await file.read(PHOTO_MAX + 1)
    kind = picture_type(data)
    if not kind:
        raise HTTPException(400, "That file isn't a photo we can open. Use a JPG, PNG or WebP picture.")
    if len(data) > PHOTO_MAX:
        raise HTTPException(400, "That photo is too large. Please use one under 2 MB.")
    await count_message(client_ip(request), PHOTO_LIMITS, "photo:")
    await db.uploads.delete_many({"shopper": True, "request": None, "at": {"$lt": ago(timedelta(days=1))}})
    name = f"{uuid.uuid4().hex}.{kind.split('/')[1]}"
    await db.uploads.insert_one({"name": name, "data": data, "content_type": kind, "at": now_iso(), "shopper": True, "request": None})
    return {"url": f"/api/uploads/{name}"}


async def keep_photos(urls: List[str], rid: str):
    """Gives a request the photos sent for it. Only ones a shopper has just sent will do."""
    names = list({u.removeprefix("/api/uploads/") for u in urls})
    mine = {"name": {"$in": names}, "shopper": True, "request": None}
    if await db.uploads.count_documents(mine) != len(names):
        raise HTTPException(422, "One of the photos didn't arrive. Please remove it and add it again.")
    await db.uploads.update_many(mine, {"$set": {"request": rid}})


@api.post("/requests")
async def place_request(body: RequestIn, request: Request, user=Depends(optional_user)):
    """Keeps what a shopper is looking for, for the workspace, and emails it to the support team.
    Everyone leaves an email address and a mobile number, signed in or not. The reply goes to their
    notifications."""
    product, custom, bulk = " ".join(body.product.split()), body.custom.strip(), body.quantity > BULK_OVER
    name, email = (user or {}).get("name", ""), body.email
    # In words, for the email, the workspace and the shopper's notifications
    made = body.kind == "custom"
    wants = "\n".join(filter(None, [
        product, f"Quantity: {body.quantity}" + (" (bulk order)" if bulk else ""),
        body.needed_by and f"Needed by: {body.needed_by:%d %b %Y}", body.budget and f"Budget: Rs {body.budget:,} for each piece",
        custom and f"{'Design' if made else 'Custom request'}: {custom}",
        made and "Ready to order the minimum quantity and pay an advance", body.discuss and "Would like to discuss the design first",
    ])) if product else body.message.strip()
    if not wants:
        raise HTTPException(422, "Tell us what you're looking for.")
    if made and not custom:
        raise HTTPException(422, "Describe the design you have in mind.")
    if not email or not body.phone:
        raise HTTPException(422, "Enter your mobile number and email address, so we can reach you.")
    if made and not body.advance:
        raise HTTPException(422, "Custom work needs a minimum quantity and an advance payment. Please confirm you're ready for that.")
    # It may already be tomorrow where the shopper is, or still yesterday
    if body.needed_by and body.needed_by < datetime.now(timezone.utc).date() - timedelta(days=1):
        raise HTTPException(422, "Choose a date that hasn't passed.")
    await count_message(client_ip(request), REQUEST_LIMITS, "request:")
    rid = str(uuid.uuid4())
    await keep_photos(body.photos, rid)
    shelf = next((path for path, cid in (await category_paths()).items() if cid == body.category), "")
    state = (await find_state(body.state) or {}).get("name", "")
    doc = {"id": rid, "kind": body.kind, "at": now_iso(), "message": wants, "photos": body.photos, "product": product, "needed_by": body.needed_by.isoformat() if body.needed_by else "", "budget": body.budget, "quantity": body.quantity, "bulk": bulk, "custom": custom, "name": name, "email": email, "phone": body.phone,
           "user_id": (user or {}).get("id"), "category": shelf, "state": state, "done": False, "emailed": False, "replies": []}
    await db.requests.insert_one(dict(doc))
    await email_request(doc)
    # The id is a long random secret. A guest's browser keeps it, to be shown the reply
    return {"ok": True, "id": doc["id"], "message": assistant.SENT}


async def email_request(r: dict):
    """Sends a special request to the support team, straight away. One that can't be sent is marked as not
    emailed in the workspace, and tried again (see send_unsent_requests)."""
    b, base, made = await get_brand(), os.environ.get("FRONTEND_URL", "").strip().rstrip("/"), r.get("kind") == "custom"
    text = "\n\n".join(filter(None, [
        f"A shopper on {b['name']} would like something made to their own design." if made else f"A shopper on {b['name']} has placed a special request.", f"What they need\n{r['message']}",
        r.get("photos") and "Photos\n" + "\n".join(base + u for u in r["photos"]),
        "\n".join(filter(None, [r["category"] and f"Category: {r['category']}", r["state"] and f"State: {r['state']}"])),
        "From\n" + "\n".join(filter(None, [r["name"], f"Email: {r['email']}", f"Mobile: {r['phone']}"])),
        "Answer them in your workspace, under Customer chat > Special requests. Your reply appears in their notifications on the shop." + (f"\n{base}/admin?view=support&tab=requests" if base else "")])) + "\n"
    subject = ("Custom order: " if made else "Bulk request: " if r.get("bulk") else "Request: ") + (r["category"].split(" > ")[-1] or r["state"] or "from the shop")
    try:
        if not mail_ready():
            raise RuntimeError("SMTP_HOST is not set")
        await asyncio.to_thread(send_mail, support_desk(), subject, text, r["email"], formataddr((b["name"], support_desk())))
    except Exception:  # the team still finds it in the workspace, marked as not emailed
        logger.exception("could not email a shopper's request")
        return
    await db.requests.update_one({"id": r["id"]}, {"$set": {"emailed": True}})


async def send_unsent_requests():
    """Another try for requests of the last week whose email didn't go. Any from the last few minutes may
    still be on its way, and ones already answered need no email."""
    if not mail_ready():
        return
    async for r in db.requests.find({"emailed": False, "done": False, "at": {"$gt": ago(timedelta(days=7)), "$lt": ago(timedelta(minutes=5))}}, NO_ID).sort("at", 1):
        await email_request(r)


class MyRequestsIn(BaseModel):
    request_ids: Annotated[List[Annotated[str, Field(max_length=60)]], Field(max_length=50)] = []


def own_requests(ids: List[str], user: Optional[dict]) -> dict:
    """Which requests are this person's: a customer's are their account's, and a guest's are those their
    browser kept the ids of, as with notifications."""
    if user and user["role"] == "customer":
        return {"user_id": user["id"]}
    return {"id": {"$in": ids}, "user_id": None}


def request_view(r: dict) -> dict:
    said = [{"id": f"{r['id']}-asked", "role": "customer", "text": r["message"], "photos": r.get("photos", []), "at": r["at"]}]
    said += [{"id": m["id"], "role": m.get("role", "owner"), "text": m["text"], "photos": m.get("photos", []), "at": m["at"]} for m in r.get("replies", [])]
    return {"id": r["id"], "kind": r.get("kind", "item"), "title": r.get("product") or r["message"].split("\n")[0][:200], "at": r["at"], "messages": said}


@api.post("/requests/mine")
async def my_requests(body: MyRequestsIn, user=Depends(optional_user)):
    return [request_view(r) for r in await db.requests.find(own_requests(body.request_ids, user), NO_ID).sort("at", -1).to_list(50)]


class RequestMessageIn(BaseModel):
    text: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)]
    photos: Photos = []


TALK_LIMITS = (30, 300)


@api.post("/requests/{rid}/messages")
async def say_about_request(rid: str, body: RequestMessageIn, request: Request, user=Depends(optional_user)):
    """The shopper's side of the discussion. The request waits for the team again, who are emailed."""
    mine = {"$and": [{"id": rid}, own_requests([rid], user)]}
    if not await db.requests.find_one(mine, {"_id": 1}):
        raise HTTPException(404, "Request not found")
    await count_message(client_ip(request), TALK_LIMITS, "talk:")
    await keep_photos(body.photos, rid)
    line = {"id": str(uuid.uuid4()), "role": "customer", "text": body.text, "photos": body.photos, "at": now_iso()}
    r = await db.requests.find_one_and_update(mine, {"$push": {"replies": line}, "$set": {"done": False}}, NO_ID, return_document=True)
    later(email_about_request(r, line))
    return request_view(r)


async def email_about_request(r: dict, line: dict):
    if not mail_ready():
        logger.warning("SMTP_HOST is not set, so the support team was not emailed about a request")
        return
    b, base = await get_brand(), os.environ.get("FRONTEND_URL", "").strip().rstrip("/")
    text = "\n\n".join(filter(None, [
        f"{r['name'] or 'A guest'} wrote again about their request on {b['name']}.", line["text"],
        line["photos"] and "Photos\n" + "\n".join(base + u for u in line["photos"]), f"What they asked for\n{r['message']}",
        "Answer them in your workspace." + (f"\n{base}/admin?view=support&tab=requests" if base else "")])) + "\n"
    try:
        await asyncio.to_thread(send_mail, support_desk(), "About a request: " + request_view(r)["title"], text, r["email"], formataddr((b["name"], support_desk())))
    except Exception:
        logger.exception("could not email the support team about a request")


async def with_contacts(docs: List[dict]) -> List[dict]:
    """Chats and requests for the workspace, with how to reach whoever has an account: its email address
    and the phone number on their latest order, unless they gave others when they wrote."""
    ids = list({d["user_id"] for d in docs if d.get("user_id")})
    known = {i: {} for i in ids}
    if ids:
        async for u in db.users.find({"id": {"$in": ids}}, {"_id": 0, "id": 1, "email": 1}):
            known[u["id"]]["email"] = u["email"]
        async for o in db.orders.find({"user_id": {"$in": ids}}, {"_id": 0, "user_id": 1, "customer.phone": 1}).sort("created_at", 1):
            known[o["user_id"]]["phone"] = o["customer"].get("phone", "")
    for d in docs:
        theirs_on_file, box = known.get(d.get("user_id"), {}), d["contact"] if "contact" in d else d
        box.update({k: v for k, v in theirs_on_file.items() if not box.get(k)})
    return docs


@api.get("/admin/support/requests")
async def list_requests(_=Depends(admin_only)):
    """What shoppers have asked for and who they are, those still to be answered first."""
    return await with_contacts(await db.requests.find({}, NO_ID).sort([("done", 1), ("at", -1)]).to_list(500))


class RequestDone(BaseModel):
    done: bool


@api.patch("/admin/support/requests/{rid}")
async def finish_request(rid: str, body: RequestDone, _=Depends(admin_only)):
    r = await db.requests.find_one_and_update({"id": rid}, {"$set": {"done": body.done}}, NO_ID, return_document=True)
    if not r:
        raise HTTPException(404, "Request not found")
    return r


class ReplyIn(BaseModel):
    text: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)]


class RequestReplyIn(ReplyIn):
    photos: Photos = []  # sent with /upload, such as a sketch of the design


@api.post("/admin/support/requests/{rid}/reply")
async def reply_request(rid: str, body: RequestReplyIn, user=Depends(admin_only)):
    """Answers a shopper's request. They read it in their notifications on the shop."""
    r = await db.requests.find_one_and_update({"id": rid}, {"$push": {"replies": {"id": str(uuid.uuid4()), "text": body.text, "photos": body.photos, "at": now_iso(), "by": user["name"]}}, "$set": {"done": True}}, NO_ID, return_document=True)
    if not r:
        raise HTTPException(404, "Request not found")
    return r


# ---------- notifications ----------
# The support team's replies, shown to whoever asked and nobody else, and for admins the orders placed
# as well. A customer who is signed in sees
# the replies to what they asked from their account, on any device, and nothing a guest asked in the same
# browser. A guest sees those to what they asked in this browser, which kept the ids; knowing an id isn't
# enough for something asked from an account. (The team asks as guests do when they try the shop.)
Ids = Annotated[List[Annotated[str, Field(max_length=60)]], Field(max_length=50)]
NOTICES_MAX = 50


class MineIn(BaseModel):
    chat_ids: Ids = []
    request_ids: Ids = []


class SeenIn(MineIn):
    upto: str = Field(max_length=40)  # when the newest thing they were shown was written
    orders: bool = False  # an admin was shown the orders placed too


def theirs(ids: List[str], user) -> dict:
    return {"id": {"$in": ids}, "user_id": {"$in": [None, user["id"]] if user else [None]}}


async def orders_placed(admin: dict) -> List[dict]:
    """The newest orders, for an admin's notifications: who ordered what, and for how much. One is read
    once this admin has been shown it here, or any of them has opened it in the workspace."""
    out = []
    async for o in db.orders.find(dict(PAID_FILTER), NO_ID).sort("created_at", -1).limit(NOTICES_MAX):
        # One paid online counts as placed when the payment came through, which is its first step
        at = o["timeline"][0]["at"] if o.get("timeline") else o["created_at"]
        out.append({"id": o["id"], "kind": "order", "source": o["id"], "about": o["order_number"], "who": o["customer"]["name"], "total": o["total"],
                    "text": ", ".join(f"{i['name']} × {i['qty']}" for i in o["items"]), "at": at,
                    "read": not o.get("unread_admin") or at <= admin.get("orders_seen_at", "")})
    return out


@api.post("/notifications")
async def notifications(body: MineIn, user=Depends(optional_user)):
    out = await orders_placed(user) if user and user["role"] == "admin" else []
    for kind, table, ids in (("chat", db.chats, body.chat_ids), ("request", db.requests, body.request_ids)):
        if user and user["role"] == "customer":
            ids = []
        async for d in table.find({"$or": [theirs(ids, user), *([{"user_id": user["id"]}] if user else [])]}, NO_ID):
            about = d.get("message", "")
            for m in d["messages"] if kind == "chat" else d.get("replies", []):
                if m.get("role") == "customer":
                    about = m["text"]
                elif m.get("role", "owner") == "owner":
                    out.append({"id": m["id"], "kind": kind, "source": d["id"], "about": about[:200], "text": m["text"], "at": m["at"], "read": m["at"] <= d.get("seen_at", "")})
    return sorted(out, key=lambda n: n["at"], reverse=True)[:NOTICES_MAX]


@api.post("/notifications/read")
async def notifications_read(body: SeenIn, user=Depends(optional_user)):
    for table, ids in ((db.chats, body.chat_ids), (db.requests, body.request_ids)):
        await table.update_many(theirs(ids, user), {"$max": {"seen_at": body.upto}})
    if body.orders and user and user["role"] == "admin":
        await db.users.update_one({"id": user["id"]}, {"$max": {"orders_seen_at": body.upto}})
    return {"ok": True}


@api.delete("/admin/support/requests/{rid}")
async def delete_request(rid: str, _=Depends(admin_only)):
    await db.requests.delete_one({"id": rid})
    await db.uploads.delete_many({"shopper": True, "request": rid})
    return {"ok": True}


@api.post("/orders")
async def place_order(body: OrderIn, tasks: BackgroundTasks, user=Depends(optional_user)):
    """One order per admin whose items are in the bag, each paid straight to that admin."""
    # Nobody needs an account to order, but without one, emails are how they hear about it
    if not user and not body.email:
        raise HTTPException(422, "Enter your email address, so we can keep you posted about your order")
    docs, out = [], []
    groups = await split_cart(body.items)
    for g in groups:
        cod = body.method == "cod"
        method = "cod" if cod else g["route"]["method"]
        online = not cod and method == "razorpay"
        note = "Cash on delivery" if cod else {"later": "Payment on confirmation", "bank": "Waiting for a bank transfer", "upi": "Waiting for a UPI payment"}.get(method)
        order = {
            "id": str(uuid.uuid4()), "order_number": f"AO-{random.randint(100000, 999999)}", "created_at": now_iso(),
            "customer": {"name": body.name, "phone": body.phone, "email": body.email, "address": body.address},
            "user_id": user["id"] if user else None,
            "items": g["items"], "total": g["total"], "status": "Awaiting payment" if online else NEW_ORDER,
            "public_status": "Awaiting payment" if online else NEW_ORDER,
            "payee_id": g["payee_id"], "payee_name": g["payee_name"], "payment_method": method,
            "payment_status": "cod" if cod else {"razorpay": "pending", "later": "pay_later"}.get(method, "awaiting_transfer"),
            "timeline": [] if online else [tl("customer", body.name, NEW_ORDER, note)],
            "unread_admin": not online,
        }
        res = {"order_id": order["id"], "order_number": order["order_number"], "total": g["total"], "product_ids": [i["product_id"] for i in g["items"]],
               "payment": "pay_later" if method == "later" else method, "pay_to": await pay_to(order)}
        if online:
            try:
                ro = await asyncio.to_thread(g["route"]["rzp"].order.create, {"amount": int(round(g["total"] * 100)), "currency": "INR", "receipt": order["order_number"], "payment_capture": 1,
                                                                              "notes": {"order": order["order_number"], "paid to": g["payee_name"] or ""}})
            except Exception as e:
                # An uncaught error here becomes a bare 500 without CORS headers, which the browser reports as "Network Error".
                logger.exception("Razorpay order creation failed")
                msg = "Online payment is unavailable right now. Please try again shortly."
                if isinstance(e, razorpay.errors.BadRequestError) and "auth" in str(e).lower():
                    msg = "Online payment is misconfigured (Razorpay rejected the store's API keys)."
                raise HTTPException(502, msg)
            order.update({"razorpay_order_id": ro["id"], "razorpay_key_id": g["route"]["key_id"]})
            res.update({"razorpay_order_id": ro["id"], "key_id": g["route"]["key_id"], "amount": ro["amount"]})
        docs.append(order)
        out.append(res)
    for g in groups:
        await double_check(g)
    # Only once every part of the bag can be paid for, so a failure never leaves half an order behind
    await db.orders.insert_many(docs)
    for o in docs:
        for entry in o["timeline"]:  # one waiting for an online payment has none, and is written about once it's paid
            tasks.add_task(email_step, o["id"], entry)
    # The first order's own fields sit at the top as well, for pages opened before orders could be split
    return {**out[0], "orders": out, "emails": mail_ready()}


class VerifyIn(BaseModel):
    order_id: str
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str


@api.post("/payments/verify")
async def verify_payment(body: VerifyIn, tasks: BackgroundTasks):
    o = await db.orders.find_one({"id": body.order_id, "razorpay_order_id": body.razorpay_order_id}, NO_ID)
    if not o:
        raise HTTPException(404, "Order not found")
    if o["payment_status"] == "paid":
        return {"order_number": o["order_number"], "total": o["total"]}
    rzp = await order_rzp(o)
    if not rzp:
        raise HTTPException(400, "Online payments not enabled")
    try:
        rzp.utility.verify_payment_signature({"razorpay_order_id": body.razorpay_order_id, "razorpay_payment_id": body.razorpay_payment_id, "razorpay_signature": body.razorpay_signature})
    except razorpay.errors.SignatureVerificationError:
        raise HTTPException(400, "Payment verification failed")
    except Exception:
        logger.exception("Razorpay signature check failed")
        raise HTTPException(502, "Could not verify the payment. If money was taken, contact us with your order number.")
    entry = tl("customer", o["customer"]["name"], NEW_ORDER, f"Paid online via Razorpay ({body.razorpay_payment_id})")
    await db.orders.update_one({"id": o["id"]}, {"$set": {"payment_status": "paid", "razorpay_payment_id": body.razorpay_payment_id, "status": NEW_ORDER, "public_status": NEW_ORDER, "unread_admin": True}, "$push": {"timeline": entry}})
    tasks.add_task(email_step, o["id"], entry)
    return {"order_number": o["order_number"], "total": o["total"]}


@api.post("/orders/{oid}/paid")
async def mark_paid(oid: str, tasks: BackgroundTasks, user=Depends(admin_only)):
    """The admin being paid confirms the money has reached them. The customer is emailed."""
    o = await get_order(oid)
    people = await admins_by_id()
    if payee_of(o, people) != user["id"]:
        raise HTTPException(403, f"Only {people[payee_of(o, people)]['name']}, who is paid for this order, can confirm the payment")
    if o["payment_status"] not in ("awaiting_transfer", "pay_later", "cod"):
        raise HTTPException(400, "This order isn't waiting for a payment")
    entry = tl("admin", user["name"], "Payment received")
    await db.orders.update_one({"id": oid}, {"$set": {"payment_status": "paid"}, "$push": {"timeline": entry}})
    tasks.add_task(email_step, oid, entry)
    return await db.orders.find_one({"id": oid}, NO_ID)


async def get_order(oid: str) -> dict:
    o = await db.orders.find_one({"id": oid}, NO_ID)
    if not o:
        raise HTTPException(404, "Order not found")
    return o


@api.get("/orders")
async def list_orders(_=Depends(admin_only)):
    return await db.orders.find(dict(PAID_FILTER), NO_ID).sort("created_at", -1).to_list(1000)


@api.get("/activity")
async def activity(_=Depends(admin_only)):
    pipe = [{"$match": dict(PAID_FILTER)}, {"$unwind": "$timeline"}, {"$sort": {"timeline.at": -1}}, {"$limit": 15},
            {"$project": {"_id": 0, "order_id": "$id", "order_number": 1, "entry": "$timeline"}}]
    return await db.orders.aggregate(pipe).to_list(15)


@api.get("/orders/unread")
async def unread(_=Depends(admin_only)):
    return {"count": await db.orders.count_documents({"unread_admin": True})}


@api.post("/orders/{oid}/read")
async def mark_read(oid: str, _=Depends(admin_only)):
    await get_order(oid)
    await db.orders.update_one({"id": oid}, {"$set": {"unread_admin": False}})
    return {"ok": True}


class UpdateIn(BaseModel):
    status: str
    note: str = ""
    tracking_number: str = Field("", max_length=60)


@api.post("/orders/{oid}/updates")
async def post_update(oid: str, body: UpdateIn, tasks: BackgroundTasks, user=Depends(admin_only)):
    """Moves an order along. The customer sees the new status straight away, and is emailed."""
    await get_order(oid)
    if body.status not in ORDER_STATUSES:
        raise HTTPException(400, "Invalid status")
    new, note = {"status": body.status, "public_status": body.status}, body.note
    if body.status == WITH_COURIER:
        new["tracking_number"] = body.tracking_number.strip()
        if not new["tracking_number"]:
            raise HTTPException(400, "Add the courier's tracking number")
        note = f"Courier tracking number {new['tracking_number']}" + (f". {note}" if note else "")
    entry = tl("admin", user["name"], body.status, note)
    await db.orders.update_one({"id": oid}, {"$set": new, "$push": {"timeline": entry}})
    tasks.add_task(email_step, oid, entry)
    return await db.orders.find_one({"id": oid}, NO_ID)


def public_order(o: dict) -> dict:
    """What a customer may see of their order: no notes, and none of the internal steps older orders carry."""
    steps = [{"status": e["status"], "at": e["at"]} for e in o["timeline"] if e["confirmed"] and e["status"] not in ("Declined", "Assigned", "Unassigned")]
    return {"order_number": o["order_number"], "public_status": o["public_status"], "payment_status": o.get("payment_status"), "total": o["total"],
            "items": o["items"], "created_at": o["created_at"], "steps": steps}


@api.get("/my/orders")
async def my_orders(user=Depends(current_user)):
    orders = await db.orders.find({"user_id": user["id"]}, NO_ID).sort("created_at", -1).to_list(200)
    said = {}
    async for r in db.reviews.find({"user_id": user["id"]}, NO_ID):
        said.setdefault(r["order_number"], []).append(r["product_id"])
    return [{**public_order(o), "tracking_number": o.get("tracking_number", ""), "pay_to": await pay_to(o), "reviewed": said.get(o["order_number"], [])} for o in orders]


# ---------- reviews ----------
# Only somebody whose order was delivered can review what was in it, once for each item, so every
# review the shop shows is from a customer. An admin can take one down.
class ReviewIn(BaseModel):
    product_id: str
    stars: int = Field(ge=1, le=5)
    text: str = Field(min_length=1, max_length=1000)


@api.post("/my/orders/{order_number}/reviews")
async def write_review(order_number: str, body: ReviewIn, user=Depends(current_user)):
    o = await db.orders.find_one({"order_number": order_number, "user_id": user["id"]}, NO_ID)
    item = next((i for i in o["items"] if i["product_id"] == body.product_id), None) if o else None
    if not item:
        raise HTTPException(404, "That item isn't in one of your orders")
    if o["public_status"] != "Delivered":
        raise HTTPException(400, "You can review an item once it has been delivered")
    text = body.text.strip()
    if not text:
        raise HTTPException(422, "Write a few words about it")
    # One id for each item of an order, so that sending it twice can't leave two
    rid = f"{order_number}-{body.product_id}"
    if await db.reviews.find_one({"id": rid}, {"_id": 1}):
        raise HTTPException(409, "You've already reviewed this item")
    doc = {"id": rid, "order_number": order_number, "user_id": user["id"], "product_id": body.product_id, "product_name": item["name"],
           "name": (user["name"].split() or ["A customer"])[0], "stars": body.stars, "text": text, "at": now_iso()}
    await db.reviews.update_one({"id": rid}, {"$setOnInsert": doc}, upsert=True)
    return review_view(doc)


def review_view(r: dict) -> dict:
    """What everyone may see of a review: a first name, and neither the order nor the account."""
    return {"id": hashlib.sha256(r["id"].encode()).hexdigest()[:24], **{k: r[k] for k in ("name", "stars", "text", "at", "product_id", "product_name")}}


async def ratings(pid: str = "") -> dict:
    """What customers gave each item, for beside its price. One nobody has reviewed isn't there."""
    stars = {}
    async for r in db.reviews.find({"product_id": pid} if pid else {}, {"_id": 0, "product_id": 1, "stars": 1}):
        stars.setdefault(r["product_id"], []).append(r["stars"])
    return {k: {"rating": {"average": round(sum(v) / len(v), 1), "count": len(v)}} for k, v in stars.items()}


@api.get("/reviews")
async def list_reviews(product: str = ""):
    found = await db.reviews.find({"product_id": product} if product else {}, NO_ID).sort("at", -1).to_list(200)
    return [review_view(r) for r in found]


@api.delete("/admin/reviews/{rid}")
async def remove_review(rid: str, _=Depends(admin_only)):
    async for r in db.reviews.find({}, NO_ID):
        if review_view(r)["id"] == rid:
            await db.reviews.delete_one({"id": r["id"]})
            return {"ok": True}
    raise HTTPException(404, "Review not found")


@api.get("/track/{order_number}")
async def track(order_number: str, user=Depends(optional_user)):
    o = await db.orders.find_one({"order_number": order_number.upper()}, NO_ID)
    if not o:
        raise HTTPException(404, "Order not found")
    # An order number is easily guessed, so only the person who ordered is given the courier's number
    mine = bool(user) and o.get("user_id") == user["id"]
    return {**public_order(o), **({"tracking_number": o.get("tracking_number", "")} if mine else {})}


# ---------- the assistant ----------
# Customers chat with it on the shop. It answers from the knowledge base and the collection (see
# assistant.py). What it can't settle goes to the support team by email, with how to reach the
# customer, and waits in the workspace too. A guest is asked for an email address and a phone number
# first; an account already has an address.
SUPPORT_ID = "support"
KNOWLEDGE_MARK = "knowledge_2026_12_22"
OWNER_WAIT = 5 * 60                    # how long an owner who's already in a chat has to answer before the email goes
OWNER_TALKING = timedelta(minutes=10)  # after the owner writes, the assistant leaves the conversation to them
CHAT_LIMITS = (30, 600)                # messages an hour from one address, and a day from everyone
CATALOGUE_MAX = 500
CHAT_LIFE = timedelta(days=1)          # a chat is deleted this long after its last message, unless the owner keeps it
_later = set()


def later(coro):
    """Runs something after the response, keeping hold of it so it isn't dropped halfway."""
    task = asyncio.create_task(coro)
    _later.add(task)
    task.add_done_callback(_later.discard)


def ago(d: timedelta) -> str:
    return (datetime.now(timezone.utc) - d).isoformat()


async def support_settings() -> dict:
    return {"enabled": True, "notify_email": "", "api_key": "", **(await db.meta.find_one({"_id": SUPPORT_ID}, NO_ID) or {})}


async def seed_knowledge_once():
    res = await db.meta.update_one({"_id": KNOWLEDGE_MARK}, {"$setOnInsert": {"at": now_iso()}}, upsert=True)
    if res.upserted_id is not None:
        await db.knowledge.insert_many([{"id": str(uuid.uuid4()), "question": q, "answer": a, "created_at": now_iso(), "position": n} for n, (q, a) in enumerate(assistant.STARTER)])


CHAT_MAIL_MARK = "chat_mail_to_support_2026_12_22"


async def chat_mail_to_support_once():
    """Chat emails now go to the support team, so an address saved before that is cleared, once."""
    if (await db.meta.update_one({"_id": CHAT_MAIL_MARK}, {"$setOnInsert": {"at": now_iso()}}, upsert=True)).upserted_id is not None:
        await db.meta.update_one({"_id": SUPPORT_ID}, {"$unset": {"notify_email": ""}})


async def knowledge_list() -> List[dict]:
    return await db.knowledge.find({}, NO_ID).sort([("created_at", 1), ("position", 1)]).to_list(1000)


async def count_message(who: str, limits=None, kind: str = ""):
    """Keeps one visitor, or a flood of them, from running up the bill or filling an inbox."""
    now, limits = datetime.now(timezone.utc), limits or CHAT_LIMITS
    for key, most in ((f"{kind}{hashlib.sha256(who.encode()).hexdigest()[:24]}:{now:%Y-%m-%dT%H}", limits[0]), (f"{kind}all:{now:%Y-%m-%d}", limits[1])):
        n = await db.chat_usage.find_one_and_update({"_id": key}, {"$inc": {"n": 1}, "$setOnInsert": {"at": now}}, upsert=True, return_document=True)
        if n["n"] > most:
            raise HTTPException(429, "That's a lot of messages. Please try again in a while.")


async def for_sale() -> List[dict]:
    names = {cid: path for path, cid in (await category_paths()).items()}
    found = await db.products.find(dict(LIVE), {"_id": 0, "id": 1, "name": 1, "category_id": 1, "origin": 1, "price": 1, "sale_price": 1, "in_stock": 1, "real": 1, "image_url": 1}).sort("id", 1).to_list(10000)
    return [{"n": n, "id": p["id"], "name": p["name"], "category": names.get(p.get("category_id"), ""), "origin": p.get("origin") or "",
             "price": price_of(p), "in_stock": p.get("in_stock", True), "for_sale": bool(p.get("real")), "image_url": p.get("image_url") or ""} for n, p in enumerate(found, 1)]


def find_contact(text: str) -> dict:
    email, phone = assistant.EMAIL.search(text), assistant.PHONE.search(text)
    return {**({"email": email.group()} if email else {}), **({"phone": phone.group()} if phone else {})}


def chat_line(role: str, text: str, **extra) -> dict:
    return {"id": str(uuid.uuid4()), "role": role, "text": text, "at": now_iso(), **extra}


def owner_talking(chat: dict) -> bool:
    return any(m["role"] == "owner" and m["at"] > ago(OWNER_TALKING) for m in chat["messages"])


async def work_out_answer(chat: dict, user: Optional[dict]) -> tuple:
    """What to say next, and the pieces to show with it."""
    knowledge, items, s, b = await knowledge_list(), await for_sale(), await support_settings(), await get_brand()
    said = " ".join(m["text"] for m in chat["messages"][-6:] if m["role"] == "customer")
    partial = len(items) > CATALOGUE_MAX
    shown = assistant.matching(items, said)[:60] if partial else items
    contact = " or ".join(chat["contact"].values())
    ans, (ai, key) = None, support_ai(s)
    if key:
        about = [f"Name: {(chat['name'] if ai == 'claude' else '') or 'not known'}", f"How the support team can reach them: {contact or 'not known yet'}", f"Already passed to the support team: {chat['summary'] if chat['waiting'] else 'no'}"]
        if user:
            orders = await db.orders.find({"user_id": user["id"], **PAID_FILTER}, NO_ID).sort("created_at", -1).to_list(5)
            about += [f"Order {o['order_number']}: {o.get('public_status', NEW_ORDER)}, Rs {o['total']:g}, {', '.join(i['name'] for i in o['items'])}" for o in orders] or ["No orders yet"]
        else:
            about.append("Not signed in, so their orders can't be looked up here. If they ordered with an account, they can sign in and open Orders in the menu. If they ordered without one, each step is emailed to the address they gave")
        history = [{"role": "user", "content": m["text"]} if m["role"] == "customer" else
                   {"role": "assistant", "content": ("[The owner wrote] " if m["role"] == "owner" else "") + m["text"]} for m in chat["messages"][-40:]]
        while history[0]["role"] != "user":
            history.pop(0)
        ans = await assistant.ask(ai, key, assistant.shop_text(b["name"], ", ".join(filter(None, (b["email"], b["phone"], b["address"]))), knowledge, shown, partial), "\n".join(about), history)
    if not ans:
        wrote = [m["text"] for m in chat["messages"] if m["role"] == "customer"]
        ans = assistant.basic(wrote[-1], knowledge, items, chat["waiting"])
        if ans.owner_request:  # nothing here can summarise, so the owner gets all of it
            ans.owner_request = "The customer wrote:\n" + "\n".join(wrote[-20:])
    by_n = {i["n"]: i for i in items}
    cards = [{k: by_n[n][k] for k in ("id", "name", "price", "image_url")} for n in dict.fromkeys(ans.items) if n in by_n][:4]
    return ans, cards


def missing_contact(chat: dict) -> List[str]:
    """What the support team still needs to get back to this customer: an email address and a phone
    number, or nothing more from someone with an account."""
    return [] if chat["user_id"] else [k for k in ("email", "phone") if not chat["contact"].get(k)]


async def tell_support(cid: str, wait: float = 0):
    """Emails the support team what a customer asked and how to reach them. Once per question, however often it's tried."""
    await asyncio.sleep(wait)
    if not mail_ready():
        logger.warning("SMTP_HOST is not set, so the support team was not emailed about a chat")
        return
    chat = await db.chats.find_one({"id": cid}, NO_ID)
    # Without contact details it stays in the workspace, unless the owner is already talking to them there
    if not chat or (missing_contact(chat) and not any(m["role"] == "owner" for m in chat["messages"])):
        return
    chat = await db.chats.find_one_and_update({"id": cid, "waiting": True, "emailed": False}, {"$set": {"emailed": True}}, NO_ID)
    if not chat:
        return
    b, s = await get_brand(), await support_settings()
    base = os.environ.get("FRONTEND_URL", "").strip().rstrip("/")
    who = chat["name"] or "A customer"
    talk = "\n".join(f"{ {'customer': who, 'owner': m.get('by', 'You'), 'assistant': 'Assistant'}[m['role']] }: {m['text']}" for m in chat["messages"][-30:])
    reach = "\n".join(f"{label}: {chat['contact'][k]}" for label, k in (("Email", "email"), ("Phone", "phone")) if chat["contact"].get(k))
    text = (f"{who} asked a question in the chat on {b['name']}.\n\nSummary\n{chat['summary']}\n\nHow to reach them\n"
            f"{reach or 'They have not left an email address or phone number.'}\n\n"
            + (f"Reply in your workspace\n{base}/admin?view=support&chat={cid}\n\n" if base else "") + f"The conversation\n{talk}\n")
    try:
        await asyncio.to_thread(send_mail, s["notify_email"] or support_desk(), f"Chat question from {who}", text, chat["contact"].get("email", ""), formataddr((b["name"], support_desk())))
    except Exception:
        logger.exception("could not email the support team about a chat")
        await db.chats.update_one({"id": cid}, {"$set": {"emailed": False}})


def chat_view(chat: dict) -> dict:
    return {"id": chat["id"], "waiting": chat["waiting"], "needs": missing_contact(chat) if chat["waiting"] else [], "messages": [{k: m[k] for k in ("id", "role", "text", "at", "items") if k in m} for m in chat["messages"]]}


class ChatIn(BaseModel):
    chat_id: Optional[str] = Field(None, max_length=60)
    message: str = Field(min_length=1, max_length=1000)


@api.get("/support")
async def support_on():
    s = await support_settings()
    return {"enabled": s["enabled"], "ai": assistant.NAMES.get(support_ai(s)[0], "")}


def same_email(chat: dict, user: dict) -> bool:
    return (chat.get("contact") or {}).get("email", "").strip().lower() == user["email"].strip().lower()


async def own_chat(cid: Optional[str], user: Optional[dict]) -> Optional[dict]:
    """The chat, if it is this person's. One from an account opens only to that account, since people
    share browsers. A guest's opens to whoever holds its id, a long random secret kept by the browser,
    but not to an account with a different email address from the one the guest left."""
    chat = await db.chats.find_one({"id": cid}, NO_ID) if cid else None
    if not chat:
        return None
    if chat.get("user_id"):
        return chat if user and user["id"] == chat["user_id"] else None
    left = (chat.get("contact") or {}).get("email")
    return None if left and user and user["role"] == "customer" and not same_email(chat, user) else chat


@api.get("/support/chat/{cid}")
async def read_chat(cid: str, user=Depends(optional_user)):
    chat = await own_chat(cid, user)
    if not chat:
        raise HTTPException(404, "Chat not found")
    return chat_view(chat)


class MyChatsIn(BaseModel):
    chat_ids: Ids = []


@api.post("/support/mine")
async def my_chats(body: MyChatsIn, user=Depends(current_user)):
    """Called on signing in. A chat this browser had as a guest joins the account if the guest left the
    account's own email address. Returns the account's latest chat, to carry on with."""
    if user["role"] != "customer":
        return {"chat_id": None}
    async for chat in db.chats.find({"id": {"$in": body.chat_ids}, "user_id": None}, NO_ID):
        if same_email(chat, user):
            await db.chats.update_one({"id": chat["id"], "user_id": None}, {"$set": {"user_id": user["id"], "name": chat.get("name") or user["name"]}})
    latest = await db.chats.find_one({"user_id": user["id"]}, NO_ID, sort=[("updated_at", -1)])
    return {"chat_id": latest["id"] if latest else None}


@api.post("/support/chat")
async def send_chat(body: ChatIn, request: Request):
    if not (await support_settings())["enabled"]:
        raise HTTPException(403, "The chat is closed at the moment.")
    text = body.message.strip()
    if not text:
        raise HTTPException(422, "Write a message first")
    await count_message(request.client.host if request.client else "")
    user = await optional_user(request)
    user = user if user and user["role"] == "customer" else None
    chat = await own_chat(body.chat_id, user)
    if not chat:
        chat = {"id": secrets.token_urlsafe(24), "user_id": None, "name": "", "contact": {}, "messages": [], "waiting": False, "unread": True, "emailed": False, "summary": "", "created_at": now_iso()}
        await db.chats.insert_one(dict(chat))
    new = {"unread": True, "updated_at": now_iso(), "contact": {**({"email": user["email"]} if user else {}), **chat["contact"], **find_contact(text)}}
    if user:
        new.update({"user_id": user["id"], "name": chat["name"] or user["name"]})
    was_missing = missing_contact(chat)
    chat = await db.chats.find_one_and_update({"id": chat["id"]}, {"$set": new, "$push": {"messages": chat_line("customer", text)}}, NO_ID, return_document=True)
    if owner_talking(chat):
        chat = await db.chats.find_one_and_update({"id": chat["id"]}, {"$set": {"waiting": True, "emailed": False, "summary": chat["summary"] or text}}, NO_ID, return_document=True)
        later(tell_support(chat["id"], OWNER_WAIT))
        return chat_view(chat)
    ans, cards = await work_out_answer(chat, user)
    upd, reply, missing = {"name": chat["name"] or ans.customer_name.strip()[:100]}, ans.reply.strip(), missing_contact(chat)
    asks = bool(ans.owner_request.strip())
    if asks:
        upd.update({"waiting": True, "emailed": False, "summary": ans.owner_request.strip()[:3000]})
    # Off it goes, now or once a guest has said how to reach them
    going = not missing and (asks or (chat["waiting"] and bool(was_missing)))
    if going:
        upd["emailed"] = False
        reply, cards = assistant.SENT, []
    elif asks:
        reply, cards = assistant.ASK_CONTACT, []
    chat = await db.chats.find_one_and_update({"id": chat["id"]}, {"$set": upd, "$push": {"messages": chat_line("assistant", reply, items=cards)}}, NO_ID, return_document=True)
    if ans.unanswered.strip():
        q = ans.unanswered.strip()[:300]
        await db.questions.update_one({"key": " ".join(sorted(assistant.words(q))) or q.lower()}, {"$setOnInsert": {"id": str(uuid.uuid4()), "question": q}, "$inc": {"count": 1}, "$set": {"at": now_iso()}}, upsert=True)
    if going:
        later(tell_support(chat["id"]))
    return chat_view(chat)


class ContactIn(BaseModel):
    email: str = Field("", max_length=200, pattern=r"^$|^[^@\s]+@[^@\s]+\.[^@\s]+$")
    phone: Phone = ""


@api.post("/support/chat/{cid}/contact")
async def leave_contact(cid: str, body: ContactIn, request: Request, user=Depends(optional_user)):
    """How to reach a guest, from the form in the chat. Their question goes to the support team with it."""
    await count_message(request.client.host if request.client else "")
    chat = await own_chat(cid, user)
    if not chat:
        raise HTTPException(404, "Chat not found")
    was_missing = missing_contact(chat)
    chat["contact"] = {**chat["contact"], **{k: v for k, v in body.model_dump().items() if v}}
    if missing_contact(chat):
        raise HTTPException(422, "Enter your email address and phone number, so our support team can get back to you.")
    change = {"$set": {"contact": chat["contact"]}}
    if going := chat["waiting"] and bool(was_missing):
        change["$set"].update({"emailed": False, "unread": True, "updated_at": now_iso()})
        change["$push"] = {"messages": chat_line("assistant", assistant.SENT)}
    chat = await db.chats.find_one_and_update({"id": cid}, change, NO_ID, return_document=True)
    if going:
        later(tell_support(cid))
    return chat_view(chat)


@api.get("/admin/support/chats")
async def list_chats(_=Depends(admin_only)):
    await forget_old_chats()
    return await with_contacts(await db.chats.find({"messages.0": {"$exists": True}}, NO_ID).sort([("waiting", -1), ("updated_at", -1)]).to_list(300))


async def forget_old_chats():
    """Deletes every chat that nobody has written in for a day, answered or not, except those kept."""
    old = {"$lt": ago(CHAT_LIFE)}
    gone = await db.chats.delete_many({"keep": {"$ne": True}, "$or": [{"updated_at": old}, {"updated_at": {"$exists": False}, "created_at": old}]})
    if gone.deleted_count:
        logger.info("deleted %d chats more than a day old", gone.deleted_count)


TIDY_EVERY = 10 * 60


async def keep_tidy():
    """Runs for as long as the server does: the holiday sale ends on time, old chats go, and
    requests whose email failed are sent again."""
    while True:
        for job in (end_holiday_sale, forget_old_chats, send_unsent_requests):
            try:
                await job()
            except Exception:  # the database may be away for a moment; the next round does it
                logger.exception("%s didn't finish", job.__name__)
        await asyncio.sleep(TIDY_EVERY)


async def change_chat(cid: str, change: dict) -> dict:
    chat = await db.chats.find_one_and_update({"id": cid}, change, NO_ID, return_document=True)
    if not chat:
        raise HTTPException(404, "Chat not found")
    return (await with_contacts([chat]))[0]


async def email_customer_reply(chat: dict, text: str):
    """Emails the customer the team's reply the moment it's posted, so they needn't come back to the shop
    to read it. Runs after the response. Needs their email address and a mail server; without either the
    reply still waits for them in the chat and under the notifications bell. A reply to the email reaches
    the support desk."""
    to = (chat.get("contact") or {}).get("email", "").strip()
    if not to:
        return
    if not mail_ready():
        logger.warning("SMTP_HOST is not set, so a customer was not emailed their support reply")
        return
    b, base = await get_brand(), os.environ.get("FRONTEND_URL", "").strip().rstrip("/")
    back = f"You can carry on the conversation in the chat on our shop:\n{base}" if base else "You can carry on the conversation in the chat on our shop."
    out = "\n\n".join([
        f"Namaste {chat['name']}," if chat.get("name") else "Namaste,",
        f"Our support team has replied to your message on {b['name']}:",
        text, back, f"— {b['name']} support"]) + "\n"
    try:
        await asyncio.to_thread(send_mail, to, f"Reply from {b['name']} support", out, support_desk(), formataddr((f"{b['name']} support", support_desk())))
    except Exception:
        logger.exception("could not email a customer their support reply")


@api.post("/admin/support/chats/{cid}/reply")
async def reply_chat(cid: str, body: ReplyIn, user=Depends(admin_only)):
    """Anyone with a workspace account can answer; the workspace shows the team which of them did. The
    customer is emailed the reply straight away, so they don't have to return to the shop to read it."""
    chat = await change_chat(cid, {"$push": {"messages": chat_line("owner", body.text, by=user["name"])}, "$set": {"waiting": False, "emailed": False, "unread": False, "updated_at": now_iso()}})
    later(email_customer_reply(chat, body.text))
    return chat


@api.post("/admin/support/chats/{cid}/read")
async def mark_chat_read(cid: str, _=Depends(admin_only)):
    return await change_chat(cid, {"$set": {"unread": False}})


@api.post("/admin/support/chats/{cid}/done")
async def finish_chat(cid: str, _=Depends(admin_only)):
    return await change_chat(cid, {"$set": {"waiting": False, "emailed": False, "unread": False}})


class KeepIn(BaseModel):
    keep: bool


@api.post("/admin/support/chats/{cid}/keep")
async def keep_chat(cid: str, body: KeepIn, _=Depends(admin_only)):
    """A kept chat stays until someone deletes it, or stops keeping it."""
    return await change_chat(cid, {"$set": {"keep": body.keep}})


@api.delete("/admin/support/chats/{cid}")
async def delete_chat(cid: str, _=Depends(admin_only)):
    await db.chats.delete_one({"id": cid})
    return {"ok": True}


@api.get("/admin/support/questions")
async def open_questions(_=Depends(admin_only)):
    return await db.questions.find({}, {"_id": 0, "key": 0}).sort([("count", -1), ("at", -1)]).to_list(200)


@api.delete("/admin/support/questions/{qid}")
async def drop_question(qid: str, _=Depends(admin_only)):
    await db.questions.delete_one({"id": qid})
    return {"ok": True}


class KnowledgeIn(BaseModel):
    question: str = Field(min_length=3, max_length=300)
    answer: str = Field(min_length=1, max_length=3000)
    question_id: Optional[str] = None  # the customer question this answers


@api.get("/admin/knowledge")
async def get_knowledge(_=Depends(admin_only)):
    return await knowledge_list()


@api.post("/admin/knowledge")
async def add_knowledge(body: KnowledgeIn, _=Depends(admin_only)):
    doc = {"id": str(uuid.uuid4()), "question": body.question.strip(), "answer": body.answer.strip(), "created_at": now_iso(), "position": 0}
    await db.knowledge.insert_one(dict(doc))
    if body.question_id:
        await db.questions.delete_one({"id": body.question_id})
    return doc


@api.patch("/admin/knowledge/{kid}")
async def edit_knowledge(kid: str, body: KnowledgeIn, _=Depends(admin_only)):
    doc = await db.knowledge.find_one_and_update({"id": kid}, {"$set": {"question": body.question.strip(), "answer": body.answer.strip()}}, NO_ID, return_document=True)
    if not doc:
        raise HTTPException(404, "That entry no longer exists")
    return doc


@api.delete("/admin/knowledge/{kid}")
async def delete_knowledge(kid: str, _=Depends(admin_only)):
    await db.knowledge.delete_one({"id": kid})
    return {"ok": True}


def server_ai() -> tuple:
    """The AI set on the server itself, as (whose, key). It takes precedence over a pasted key."""
    for ai, name in (("claude", "ANTHROPIC_API_KEY"), ("gemini", "GEMINI_API_KEY")):
        key = os.environ.get(name, "").strip()
        if key:
            return ai, key
    return "", ""


def support_ai(s: dict) -> tuple:
    """Who answers the chat, as (whose, key), or two empty strings if no AI is set up."""
    ai, key = server_ai()
    if not key:
        key = unseal(s["api_key"])
        ai = assistant.provider(key) if key else ""
    return ai, key


async def settings_view() -> dict:
    s = await support_settings()
    ai, key = support_ai(s)
    return {"enabled": s["enabled"], "notify_email": s["notify_email"], "default_email": support_desk(), "ai": bool(key), "ai_name": assistant.NAMES.get(ai, ""), "key_last4": key[-4:],
            "key_from_server": bool(server_ai()[1]), "email_ready": mail_ready()}


class SupportIn(BaseModel):
    enabled: bool
    notify_email: str = Field("", max_length=200, pattern=r"^$|^[^@\s]+@[^@\s]+\.[^@\s]+$")
    api_key: str = Field("", max_length=300)  # empty keeps the saved one
    remove_key: bool = False


@api.get("/admin/support/settings")
async def get_support_settings(_=Depends(admin_only)):
    return await settings_view()


@api.put("/admin/support/settings")
async def save_support_settings(body: SupportIn, _=Depends(main_admin_only)):
    new, key = {"enabled": body.enabled, "notify_email": body.notify_email}, body.api_key.strip()
    if key:
        if await assistant.key_works(key) is False:
            raise HTTPException(422, "Claude didn't accept that API key. Copy it again from the Claude Console." if assistant.provider(key) == "claude" else
                                "Google didn't accept that key. Copy it again from Google AI Studio. A new key can take a minute to start working.")
        new["api_key"] = seal(key)
    elif body.remove_key:
        new["api_key"] = ""
    await db.meta.update_one({"_id": SUPPORT_ID}, {"$set": new}, upsert=True)
    return await settings_view()


@api.get("/admin/stats")
async def stats(_=Depends(admin_only)):
    return {
        "new_orders": await db.orders.count_documents({"status": NEW_ORDER}),
        "out_of_stock": await db.products.count_documents({**LIVE, "in_stock": False}),
        "live_products": await db.products.count_documents(LIVE),
        "unread": await db.orders.count_documents({"unread_admin": True}),
    }


# ---------- demo catalogue ----------
# Twelve sample pieces with photographs served by the frontend from /demo. They are flagged
# demo: True so the owner can clear them in one go from the admin portal (Inventory).
DEMO_MARK = "demo_2026_12_21"
DEMO = [
    ("AO-1001", "Banarasi Silk Saree", "Handloom/Textiles > Sarees > Banaras > Banaras silk", "Banaras", 6950, 4170, "banarasi-silk-saree", "Crimson katan silk with gold zari peacocks along the pallu and a dense buti field. Six metres, with an unstitched blouse piece."),
    ("AO-1002", "Gulab Jhumkas", "Jewellery > Earrings", "Jaipur", 1250, 750, "gulab-jhumkas", "Oxidised silver jhumkas with a rose-cut stud, a dome of birds and a fringe of tiny bells."),
    ("AO-1003", "Neel Floral Vase", "Blue Art Pottery", "Jaipur", 1850, 1110, "neel-floral-vase", "Cobalt petals and curling leaves follow the curve of this ivory vase. The narrow neck holds a few dried stems upright."),
    ("AO-1004", "Mayur Brass Diya", "Metalcrafts", "Moradabad", 1490, 894, "mayur-brass-diya", "A hand-cast brass peacock fans its tail behind a single oil lamp. Lovely lit at dusk."),
    ("AO-1005", "Block Print Razai", "Home Décor/Linen > Jaipuri Razai", "Jaipur", 3200, 1920, "block-print-razai", "A hand-quilted cotton razai, block printed in madder red, indigo and teal, with tasselled corners."),
    ("AO-1006", "Floral Saddle Bag", "Leather Works > Bags & Purses", "Jodhpur", 2750, 1650, "floral-saddle-bag", "Vegetable-tanned leather, hand-tooled with a vine of flowers. Brass buckle and an adjustable strap."),
    ("AO-1007", "Jamdani Cotton Saree", "Handloom/Textiles > Sarees > Jamdani", "Bishnupur", 3950, 2370, "jamdani-cotton-saree", "Teal muslin with ivory jamdani motifs woven in on the loom, finished with a hand-knotted tassel border."),
    ("AO-1008", "Peacock Cuff", "Jewellery > Bracelets", "Jaipur", 1590, 954, "peacock-cuff", "A wide sterling cuff chased with two peacocks facing a lotus. Opens slightly to fit most wrists."),
    ("AO-1009", "Neel Mug Set", "Blue Art Pottery", "Jaipur", 990, 590, "neel-mug-set", "Two blue pottery mugs, hand-painted in cobalt and turquoise. Glazed inside and out."),
    ("AO-1010", "Marigold Brass Urli", "Metalcrafts", "Moradabad", 2290, 1370, "marigold-brass-urli", "An engraved brass urli on three feet, made to float flowers and candles at the doorway."),
    ("AO-1011", "Madder Cushion Cover", "Home Décor/Linen", "Jaipur", 790, 470, "madder-cushion-cover", "Hand block-printed cotton in madder red and ivory. 16 by 16 inches, with a hidden zip."),
    ("AO-1012", "Embossed Journal", "Leather Works", "Jodhpur", 1150, 690, "embossed-journal", "A tooled leather journal with a wrap tie and 200 pages of handmade cotton paper."),
]

# The short messages on each sample, all of them true of its description
DEMO_HIGHLIGHTS = {
    "AO-1001": ["Handwoven", "Katan silk", "Blouse piece included"], "AO-1002": ["Handmade", "Oxidised silver", "Ready to gift"],
    "AO-1003": ["Hand-painted", "Jaipur blue pottery", "Ivory and cobalt"], "AO-1004": ["Hand-cast brass", "Made for festivals", "Ready to gift"],
    "AO-1005": ["Hand-quilted", "Block printed by hand", "Cotton"], "AO-1006": ["Hand-tooled", "Vegetable-tanned leather", "Adjustable strap"],
    "AO-1007": ["Handwoven", "Jamdani cotton", "Hand-knotted tassels"], "AO-1008": ["Handmade", "Sterling silver", "Fits most wrists"],
    "AO-1009": ["Hand-painted", "Set of two", "Glazed inside and out"], "AO-1010": ["Engraved brass", "For flowers and candles", "Ready to gift"],
    "AO-1011": ["Block printed by hand", "Cotton", "Hidden zip"], "AO-1012": ["Hand-tooled leather", "Handmade paper", "200 pages"],
}


async def describe_demo_items():
    """Samples added before items had messages get theirs. One the owner has set messages on, even to none, is left alone."""
    for sku, says in DEMO_HIGHLIGHTS.items():
        await db.products.update_many({"demo": True, "sku": sku, "highlights": {"$exists": False}}, {"$set": {"highlights": says}})


def demo_doc(row, i, ids):
    sku, name, path, origin, price, cost, img_name, desc = row
    return {
        "id": str(uuid.uuid4()), "sku": sku, "name": name, "category_id": ids.get(path), "origin": origin, "state": ORIGIN_STATE.get(origin, ""),
        "price": price, "sale_price": None, "cost_price": cost, "description": desc, "highlights": DEMO_HIGHLIGHTS[sku],
        "image_url": f"/demo/{img_name}.jpg", "is_new": i < 4, "in_stock": True, "status": "approved",
        # Staggered so "newest first" keeps the mockup's order
        "created_at": (datetime.now(timezone.utc) - timedelta(minutes=i)).isoformat(),
        "created_by": "demo", "created_by_name": "Demo catalogue", "demo": True,
    }


async def add_demo_items() -> int:
    have = set(await db.products.distinct("sku", {"demo": True}))
    rows = [(i, r) for i, r in enumerate(DEMO) if r[0] not in have]
    # The samples bring the categories and states they are filed under
    for _i, r in rows:
        await ensure_category(r[2].split(" > "))
        if not await find_state(ORIGIN_STATE[r[3]]):
            await db.states.insert_one({"id": str(uuid.uuid4()), "name": ORIGIN_STATE[r[3]], "created_at": now_iso()})
    ids = await category_paths()
    docs = [demo_doc(r, i, ids) for i, r in rows]
    if docs:
        await db.products.insert_many(docs)
    return len(docs)


async def seed_demo_once():
    res = await db.meta.update_one({"_id": DEMO_MARK}, {"$setOnInsert": {"at": now_iso()}}, upsert=True)
    if res.upserted_id is not None:
        n = await add_demo_items()
        logger.info("demo catalogue: added %d sample pieces", n)


@api.post("/admin/demo")
async def demo_add(_=Depends(admin_only)):
    return {"added": await add_demo_items()}


@api.delete("/admin/demo")
async def demo_remove(_=Depends(admin_only)):
    # One marked real is no longer a sample
    res = await db.products.delete_many({"demo": True, "real": {"$ne": True}})
    return {"removed": res.deleted_count}


# ---------- the pieces added since ----------
# What fills the menu beside the owner's first choice (added_items.py), with placeholder: True, and a drawn
# picture for every piece until there is a photograph.
ADDED_MARK = "hot_items_2026_12_23"  # as the live shop has it, from when they were added for a shelf since taken away
OURS = ["research", "placeholder"]  # who added the pieces with codes: never one of the owner's own


def piece(code: str, name: str, path: str, about: str, price: Optional[float] = None, says: tuple = (), check: str = "") -> dict:
    """A piece to add, by its code. `check` is what to ask its maker first, which only admins see."""
    return {"code": code, "path": path, "set": {"name": name, "description": about, "price": price and float(price), "highlights": list(says),
                                                **({"research": {"check": check}} if check else {})}}


def pieces() -> List[dict]:
    return [*(piece(*row) for row in [*added_items.MORE, *added_items.ASKED]),
            *(piece(code, name, path, about, price, says, check) for code, (name, path, price, about, says, check) in [*textile_items.PIECES.items(), *gap_items.PIECES.items()])]


async def add_items(only: Optional[List[str]] = None) -> int:
    # Every piece of ours with no picture gets the one drawn for it, never over a photograph of the owner's
    for code in added_items.PICTURED:
        await db.products.update_many({"sku": code, "created_by": {"$in": OURS}, "image_url": {"$in": ["", None]}}, {"$set": with_photos({"image_url": added_items.picture(code)})})
    here = set(await db.products.distinct("sku", {"placeholder": True}))
    states = set(await db.states.distinct("name"))
    docs, now, order = [], datetime.now(timezone.utc), [*added_items.BY_SCORE, *textile_items.PIECES, *gap_items.PIECES]
    for p in pieces():
        code, home = p["code"], item_states.STATE_OF[p["code"]]
        if code in here or (only is not None and code not in only):
            continue
        category = await ensure_category(p["path"].split(" > "))
        docs.append(with_photos({
            "id": str(uuid.uuid4()), "sku": code, "category_id": category["id"], "origin": "", "state": home if home in states else "",
            "sale_price": None, "cost_price": None, **p["set"], "image_url": added_items.picture(code), "video_url": "",
            "is_new": False, "is_best": False, "is_deal": False, "in_stock": True, "status": "approved",
            # Staggered so "newest first" puts the higher score first, and then the order of the menu
            "created_at": (now - timedelta(minutes=order.index(code) if code in order else 0)).isoformat(),
            "created_by": "placeholder", "created_by_name": "Research", "placeholder": True,
        }))
    if docs:
        await db.products.insert_many(docs)
    return len(docs)


async def add_items_once():
    if await db.meta.find_one({"_id": ADDED_MARK}):
        return
    added = await add_items()
    # Marked last: the step above can safely be done twice
    await db.meta.update_one({"_id": ADDED_MARK}, {"$setOnInsert": {"at": now_iso()}}, upsert=True)
    logger.info("added items: %d pieces", added)


# The owner had the "Hot right now" shelf taken away on 23 December 2026. Every piece stays, in its category.
async def forget_hot():
    await db.products.update_many({"$or": [{"is_hot": {"$exists": True}}, {"hot_rank": {"$exists": True}}]}, {"$unset": {"is_hot": "", "hot_rank": ""}})
    await db.products.update_many({"created_by_name": "Hot picks"}, {"$set": {"created_by_name": "Research"}})


# The owner asked for a price on everything (23 December 2026). Once: whatever they haven't priced takes ours
PRICED_MARK = "first_prices_2026_12_23"


async def first_prices_once():
    if await db.meta.find_one({"_id": PRICED_MARK}):
        return
    given = await give_first_prices()
    # Marked last: the step above can safely be done twice
    await db.meta.update_one({"_id": PRICED_MARK}, {"$setOnInsert": {"at": now_iso()}}, upsert=True)
    logger.info("first prices: %d pieces priced", given)


async def give_first_prices() -> int:
    given = 0
    for code, price in shop_prices.PRICES.items():
        given += (await db.products.update_many({"sku": code, "created_by": {"$in": OURS}, "price": None}, {"$set": {"price": float(price)}})).modified_count
    return given


# The holiday sale the owner asked for (23 December 2026): 40% off every piece until the end of 6 January, India
# time, when the full prices come back by themselves. The home page's banners (HolidayBanners.jsx) end with it.
SALE_MARK = "holiday_sale_2026_12_23"
SALE_ENDS = datetime.fromisoformat("2027-01-07T00:00:00+05:30")


def sale_over() -> bool:
    return datetime.now(timezone.utc) >= SALE_ENDS


async def holiday_sale_once():
    if sale_over() or await db.meta.find_one({"_id": SALE_MARK}):
        return
    cut = await reduce_for_sale(LIVE)
    # Marked last: a piece already reduced is passed over the second time
    await db.meta.update_one({"_id": SALE_MARK}, {"$setOnInsert": {"at": now_iso()}}, upsert=True)
    logger.info("holiday sale: %d pieces reduced", cut)


async def reduce_for_sale(which: dict) -> int:
    cut = 0
    # A piece the owner has already reduced keeps the owner's own sale price
    for p in await db.products.find({**which, "price": {"$gte": 2}, "sale_price": None}, {"_id": 0, "id": 1, "price": 1}).to_list(None):
        now = float(p["price"] * 60 // 100)  # whole rupees, and never less than 40% off
        cut += (await db.products.update_one({**p, "sale_price": None}, {"$set": {"sale_price": now, "holiday_sale": now}})).modified_count
    return cut


# The Godawan plate reached the live shop after everything above had run there. Once: if the owner takes it out,
# it stays out
PLATE_MARK = "godawan_plate_2026_12_23"


async def godawan_plate_once():
    if await db.meta.find_one({"_id": PLATE_MARK}):
        return
    added = await add_items([added_items.PLATE])
    ours = {"sku": added_items.PLATE, "created_by": {"$in": OURS}}
    await db.products.update_many({**ours, "price": None}, {"$set": {"price": float(shop_prices.PRICES[added_items.PLATE])}})
    if not sale_over():  # the sale is on every piece
        await reduce_for_sale({**LIVE, **ours})
    # Marked last: the steps above can safely be done twice
    await db.meta.update_one({"_id": PLATE_MARK}, {"$setOnInsert": {"at": now_iso()}}, upsert=True)
    logger.info("godawan plate: %d added", added)


# The owner then set the plate's own prices (23 December 2026): 2,300, selling at 2,000. Once: what they set in
# Inventory afterwards stays. It is their sale price and not the holiday sale's, so it doesn't end with that
PLATE_PRICED_MARK = "godawan_plate_price_2026_12_23"
PLATE_PRICES = {"price": 2300.0, "sale_price": 2000.0}


async def price_godawan_plate_once():
    if await db.meta.find_one({"_id": PLATE_PRICED_MARK}):
        return
    await db.products.update_many({"sku": added_items.PLATE, "created_by": {"$in": OURS}}, {"$set": PLATE_PRICES, "$unset": {"holiday_sale": ""}})
    # Marked last: the step above can safely be done twice
    await db.meta.update_one({"_id": PLATE_PRICED_MARK}, {"$setOnInsert": {"at": now_iso()}}, upsert=True)


# The owner asked for a full listing in every title under Handloom/Textiles, not only a picture beside its name
# (23 December 2026). Once: the pieces in textile_items.py join the shop, in the sale while it lasts, and the
# textile pieces that were there get their details. What the owner has written or priced stays as it is.
TEXTILES_MARK = "textile_pieces_2026_12_23"


async def textile_pieces_once():
    if await db.meta.find_one({"_id": TEXTILES_MARK}):
        return
    codes = list(textile_items.PIECES)
    added = await add_items(codes)
    for code, _, _, _, _, _, about in shop_items.ITEMS:
        if code not in textile_items.DETAILS:
            continue
        *facts, says = textile_items.DETAILS[code]
        ours = {"sku": code, "created_by": {"$in": OURS}}
        await db.products.update_many({**ours, "description": about}, {"$set": {"description": textile_items.written(shop_items.MENU[code], about, *facts)}})
        await db.products.update_many({**ours, "highlights.0": {"$exists": False}}, {"$set": {"highlights": says}})
    if not sale_over():  # the sale is on every piece
        await reduce_for_sale({**LIVE, "sku": {"$in": codes}, "created_by": {"$in": OURS}})
    # Marked last: every step above can safely be done twice
    await db.meta.update_one({"_id": TEXTILES_MARK}, {"$setOnInsert": {"at": now_iso()}}, upsert=True)
    logger.info("textile pieces: %d added", added)


# And everything by state as well (23 December 2026). Once: each piece of ours that is under no state goes under
# the one its craft is known for (item_states.py)
FILED_MARK = "filed_by_state_2026_12_23"


async def file_by_state_once():
    if await db.meta.find_one({"_id": FILED_MARK}):
        return
    states, filed = set(await db.states.distinct("name")), 0
    for code, home in item_states.STATE_OF.items():
        if home in states:  # one the owner has removed stays removed
            filed += (await db.products.update_many({"sku": code, "created_by": {"$in": OURS}, "state": {"$in": ["", None]}}, {"$set": {"state": home}})).modified_count
    # Marked last: the step above can safely be done twice
    await db.meta.update_one({"_id": FILED_MARK}, {"$setOnInsert": {"at": now_iso()}}, upsert=True)
    logger.info("by state: %d pieces filed", filed)


# The owner wants a price on everything (24 December 2026), and S01, still hidden, was the one of ours without.
# Once; one the owner has priced keeps theirs
ALL_PRICED_MARK = "all_priced_2026_12_24"


async def price_the_rest_once():
    if await db.meta.find_one({"_id": ALL_PRICED_MARK}):
        return
    given = await give_first_prices()
    # Marked last: the step above can safely be done twice
    await db.meta.update_one({"_id": ALL_PRICED_MARK}, {"$setOnInsert": {"at": now_iso()}}, upsert=True)
    logger.info("prices for the rest: %d pieces", given)


# The owner found titles in the menu with nothing in them and asked for a piece in each (24 December 2026). Once: the
# pieces in gap_items.py join the shop, in the sale while it lasts, and S01, which waited hidden under KSIC Mysore
# Silk, is shown there. All are on trial: nobody can buy one until an admin marks it real
GAPS_MARK = "gap_pieces_2026_12_24"


async def gap_pieces_once():
    if await db.meta.find_one({"_id": GAPS_MARK}):
        return
    added, ours = await add_items(list(gap_items.PIECES)), {"created_by": {"$in": OURS}}
    await db.products.update_many({**ours, "sku": "S01", "status": "pending", "real": {"$ne": True}}, {"$set": {"status": "approved"}})
    if not sale_over():  # the sale is on every piece
        await reduce_for_sale({**LIVE, **ours, "sku": {"$in": ["S01", *gap_items.PIECES]}})
    # Marked last: every step above can safely be done twice
    await db.meta.update_one({"_id": GAPS_MARK}, {"$setOnInsert": {"at": now_iso()}}, upsert=True)
    logger.info("gap pieces: %d added", added)


async def end_holiday_sale():
    """Once it is over, every piece goes back to its full price. A sale price the owner has set since stays."""
    if not sale_over():
        return
    for p in await db.products.find({"holiday_sale": {"$exists": True}}, {"_id": 0, "id": 1, "holiday_sale": 1}).to_list(None):
        await db.products.update_one({**p, "sale_price": p["holiday_sale"]}, {"$set": {"sale_price": None}})
        await db.products.update_one({"id": p["id"]}, {"$unset": {"holiday_sale": ""}})


@api.post("/admin/added-items")
async def added_items_add(_=Depends(admin_only)):
    return {"added": await add_items()}


@api.delete("/admin/added-items")
async def added_items_remove(_=Depends(admin_only)):
    """Takes away the pieces that were added, and the drawn pictures. A piece the owner has priced, photographed or marked real is theirs, and stays."""
    removed = 0
    sampled = {"images": {"$regex": f"^{added_items.PICTURES}"}}
    priced = lambda p: p.get("price") not in (None, shop_prices.PRICES.get(p.get("sku")))  # by the owner, not by us
    for p in await db.products.find(sampled, {"_id": 0, "id": 1, "sku": 1, "images": 1, "price": 1, "placeholder": 1, "real": 1}).to_list(1000):
        own = [u for u in p["images"] if not u.startswith(added_items.PICTURES)]
        if p.get("placeholder") and not own and not priced(p) and not p.get("real"):
            removed += (await db.products.delete_one({"id": p["id"]})).deleted_count
        else:
            await db.products.update_one({"id": p["id"]}, {"$set": with_photos({"images": own})})
    return {"removed": removed}


# ---------- reports ----------
COUNTED_OUT = ["Cancelled", "Awaiting payment"]


@api.get("/admin/reports")
async def reports(start: str = "", end: str = "", _=Depends(admin_only)):
    """Sales and gross profit for orders placed between start and end (ISO dates, end exclusive).
    Profit uses each item's current cost price; items with no cost recorded are counted in sales
    but left out of profit, and reported as uncosted so the figure is never silently overstated."""
    q = {**PAID_FILTER, "status": {"$nin": COUNTED_OUT}}
    if start or end:
        q["created_at"] = {k: v for k, v in (("$gte", start), ("$lt", end)) if v}
    orders = await db.orders.find(q, NO_ID).to_list(5000)
    ids = {i["product_id"] for o in orders for i in o["items"]}
    costs = {p["id"]: p.get("cost_price") async for p in db.products.find({"id": {"$in": list(ids)}}, {"_id": 0, "id": 1, "cost_price": 1})}

    def bucket():
        return {"orders": 0, "units": 0, "sales": 0.0, "profit": 0.0, "uncosted": 0}

    total, by_admin, by_cust = bucket(), {}, {}
    owner = (await main_admin())["name"]  # orders from before each admin was paid separately
    for o in orders:
        c = o["customer"]
        rows = [total, by_admin.setdefault(o.get("payee_name") or owner, bucket()),
                by_cust.setdefault(c.get("email") or c.get("phone") or c["name"], {**bucket(), "name": c["name"]})]
        for b in rows:
            b["orders"] += 1
        for it in o["items"]:
            line = it["price"] * it["qty"]
            cost = costs.get(it["product_id"])
            for b in rows:
                b["units"] += it["qty"]
                b["sales"] += line
                if cost is None:
                    b["uncosted"] += it["qty"]
                else:
                    b["profit"] += line - cost * it["qty"]

    def rank(d):
        return sorted(({**v, "key": k, "name": v.get("name", k)} for k, v in d.items()), key=lambda r: -r["sales"])

    return {"total": total, "by_admin": rank(by_admin), "by_customer": rank(by_cust)}


# ---------- starting category tree ----------
# The owner's list, seeded once (flagged in db.meta) and edited from the admin portal after that.
# Each entry is a name, or (name, [children]).
SAREE_TYPES = [
    "Timeless crafts", "Shaped by time",
    ("Kanjeevaram", ["All Kanjeevaram", "Pure Zari", "Printed Kanjeevaram", "Blockprint Kanjeevaram", "Kanjeevaram Ikat", "Kanjeevaram Organza",
                     "Kanjeevaram Shibori", "Kanjeevaram Twil", "Embroided Kanjeevaram", "Kanjeevaram pattu pettu (no zari)", "Khadi Kanjeevaram"]),
    ("Banaras", ["Banaras silk", "Printed Banaras Silk", "Crèpe Banaras", "Banaras Tussar", "Banaras Georgètte", "Banaras Tussar Georgètte"]),
    ("Tussar", ["Tussar Embroidery", "Printed Tussar", "Semi Tussar", "Shibori Tussar"]),
    ("Organza", ["Organza Silk", "Organza Embroidery"]),
    ("Ikat", ["Ikat silk"]), "Gadwal", "Eco-print", "Jamdani", "Mashru",
    ("Mysore Silk", ["KSIC Mysore Silk", "Mysore Silk", "Printed Mysore Silk"]),
    "Patola Silk", "Patan Patola", "Chanderi Silk", "Chaniya Silk", "Printed Chiffon",
    ("Cotton", ["Silk Cotton"]),
    "Bandhini", "Kota Silk", "Kalamkari Silk", "Kora", "Linen", "Munga Silk", "Paithani",
    ("Crèpe", ["Printed Crèpe", "Crèpe embroidery"]),
    ("Georgètte", ["Georgètte embroidery", "Printed Georgètte"]),
    "Printed Silk", "Raw Silk", "Satin Silk", "Semi Kota", "Soft Silk",
    ("Rajasthani", ["Bagru", "Dhabu", "Modal", "Maheshwari", "Bandhini Gottapatti Border", "Kota Duriya"]),
]
CATEGORY_TREE = [
    "Wooden handicrafts",
    "Perfumery and Agarbathi",
    "Bidriware",
    ("Handloom/Textiles", [
        ("Sarees", SAREE_TYPES),
        ("Pavadai", ["Adult Pavadai", "Kids Pavadai"]),
        ("Dhoti", ["Silk Dhoti", "Silk Dhoti & Vastram", "Silk shirt material"]),
        ("Dupatta", ["Bandhini Dupatta", "Kanjeevaram Dupatta"]),
        ("Salwar Material", ["All Salwar material", "Banaras Silk Salwar Material", "Bandhini Salwar Material", "Chanderi Salwar Material",
                             "Cotton Salwar Material", "Kota Salwar Material", "Linen Salwar Material"]),
        ("Blouse Material", ["Kanjeevaram Silk", "Banaras Silk", "Bandhini", "Chanderi Silk", "Ikat Silk", "Mashru Silk", "Raw Silk", "Tussar Silk"]),
    ]),
    "Metalcrafts",
    ("Handcrafted Jackets", ["Afreen", "Sujani", "Patchwork"]),
    ("Lehengas", ["Rajasthani Lehengas"]),
    "Other Wood handicrafts",
    ("Handicraft Toys", ["Kinhal Toys", "Board Games"]),
    "Channapatna Lacquerware",
    "Blue Art Pottery",
    ("Home Décor/Linen", ["Bathroom", "Beddings", "Floor & rugs", "Food & drink", "Coffee & tea makers", "Kitchenware", "Key holders and Wall Hangings",
                          "Flower vases", "Patchwork Table runners", "Glasswork table runners", "Patchwork wall hangings", "Jaipuri Razai"]),
    "Stone and Marble",
    ("Jewellery", ["Body Jewellery", "Bracelets", "Brooches", "Pins & clips", "Earrings", "Cuff links & tie clips", "Necklaces", "Bangles"]),
    ("Leather Works", ["Bags & Purses", "Banjara bags", "Boho bags", "Wallets", "Travel", "Passport", "Potli bags", "Belts", "Waist Pouches"]),
    "Meenakari Arts & Crafts",
]
CATEGORY_MARK = "categories_2026_12_21"


def default_paths() -> List[List[str]]:
    """Every category in CATEGORY_TREE as its path from the top, parents before their children."""
    out = []

    def walk(nodes, above):
        for n in nodes:
            name, kids = (n, []) if isinstance(n, str) else n
            out.append([*above, name])
            walk(kids, [*above, name])
    walk(CATEGORY_TREE, [])
    return out


# Where products filed under the old fixed list go
LEGACY_CATEGORY = {"saree": "Handloom/Textiles > Sarees", "jewellery": "Jewellery", "pottery": "Blue Art Pottery",
                   "decor": "Home Décor/Linen", "textiles": "Handloom/Textiles", "leather": "Leather Works"}


async def category_paths() -> dict:
    """Every node by its full path, e.g. "Handloom/Textiles > Sarees" -> id."""
    cats = {c["id"]: c for c in await db.categories.find({}, NO_ID).to_list(5000)}

    def path(c):
        parts = []
        while c:
            parts.append(c["name"])
            c = cats.get(c.get("parent_id"))
        return " > ".join(reversed(parts))
    return {path(c): c["id"] for c in cats.values()}


async def seed_categories_once():
    res = await db.meta.update_one({"_id": CATEGORY_MARK}, {"$setOnInsert": {"at": now_iso()}}, upsert=True)
    if res.upserted_id is None:
        return
    docs = []

    def walk(nodes, parent):
        for i, n in enumerate(nodes):
            name, kids = (n, []) if isinstance(n, str) else n
            cid = str(uuid.uuid4())
            docs.append({"id": cid, "name": name, "parent_id": parent, "position": i, "created_at": now_iso()})
            walk(kids, cid)
    walk(CATEGORY_TREE, None)
    await db.categories.insert_many(docs)
    # File what's already in the store: demo pieces by their place in the mockups, the rest by their old category
    ids = await category_paths()
    demo = {r[0]: r[2] for r in DEMO}
    async for p in db.products.find({"category_id": {"$exists": False}}, {"_id": 0, "id": 1, "sku": 1, "demo": 1, "category": 1}):
        path = demo.get(p.get("sku")) if p.get("demo") else LEGACY_CATEGORY.get(p.get("category"))
        await db.products.update_one({"id": p["id"]}, {"$set": {"category_id": ids.get(path)}, "$unset": {"category": ""}})
    logger.info("category tree: seeded %d categories", len(docs))


# For part of 22 December 2026 the starting categories and states with no pieces in them were cleared
# away. The menu shows all of them again, so this puts back, once, whichever are missing. Whatever the
# owner added stays, after the starting ones; what they delete from now on stays deleted.
RESTORE_MARK = "restore_defaults_2026_12_22"


async def restore_defaults_once():
    # Claimed first, so that two workers starting together can't both add the same categories
    res = await db.meta.update_one({"_id": RESTORE_MARK}, {"$setOnInsert": {"at": now_iso()}}, upsert=True)
    if res.upserted_id is None:
        return
    try:
        kids, docs = {}, []
        for c in await db.categories.find({}, NO_ID).sort("position", 1).to_list(5000):
            kids.setdefault(c.get("parent_id"), []).append(c)

        def walk(nodes, parent):
            there, order = kids.get(parent, []), []
            for n in nodes:
                name, below = (n, []) if isinstance(n, str) else n
                c = next((x for x in there if x["name"].lower() == name.lower()), None)
                if not c:
                    c = {"id": str(uuid.uuid4()), "name": name, "parent_id": parent, "created_at": now_iso()}
                    docs.append(c)
                order.append(c)
                walk(below, c["id"])
            order += [c for c in there if c not in order]
            for i, c in enumerate(order):
                c["was"], c["position"] = c.get("position"), i
        walk(CATEGORY_TREE, None)
        moved = [c for level in kids.values() for c in level if "was" in c and c["was"] != c["position"]]
        if docs:
            await db.categories.insert_many([{k: v for k, v in c.items() if k != "was"} for c in docs])
        for c in moved:
            await db.categories.update_one({"id": c["id"]}, {"$set": {"position": c["position"]}})
        have = {n.lower() for n in await db.states.distinct("name")}
        states = [{"id": str(uuid.uuid4()), "name": n, "created_at": now_iso()} for n in STATES if n.lower() not in have]
        if states:
            await db.states.insert_many(states)
    except Exception:
        await db.meta.delete_one({"_id": RESTORE_MARK})  # tried again at the next start
        raise
    logger.info("starting lists: put back %d categories and %d states", len(docs), len(states))


# "Ikat - ikat silk" on the owner's list is two levels written on one line: Ikat, and Ikat silk under it.
# Split once, from 23 December 2026. The category keeps its id, so what is filed there stays there.
IKAT_MARK = "split_ikat_2026_12_23"


async def split_ikat_once():
    if await db.meta.find_one({"_id": IKAT_MARK}):
        return
    async for c in db.categories.find({"name": "Ikat - ikat silk"}, NO_ID):
        # Its place under it first, so that stopping halfway is finished at the next start
        await db.categories.update_one({"parent_id": c["id"], "name": "Ikat silk"},
                                       {"$setOnInsert": {"id": str(uuid.uuid4()), "position": 0, "created_at": now_iso()}}, upsert=True)
        await db.categories.update_one({"id": c["id"]}, {"$set": {"name": "Ikat"}})
    await db.meta.update_one({"_id": IKAT_MARK}, {"$setOnInsert": {"at": now_iso()}}, upsert=True)


# On 23 December 2026 the owner had the shop reduced to what their research chose (shop_items.py). Once:
# every item then in the shop is hidden and every category moves to the saved ones, so all of it can be
# put back, and the chosen categories and items take their place.
SHOP_ITEMS_MARK = "shop_items_2026_12_23"


def fixed_id(what: str) -> str:
    """The same id every time, so that starting again after a failure adds nothing twice."""
    return str(uuid.uuid5(uuid.NAMESPACE_URL, f"ancient-origins/shop-items/{what}"))


async def shop_items_once():
    if await db.meta.find_one({"_id": SHOP_ITEMS_MARK}):
        return
    ids = {" > ".join(p): fixed_id(" > ".join(p)) for p in shop_items.paths()}
    chosen = {fixed_id(r[0]) for r in shop_items.ITEMS}
    hidden = await db.products.update_many({"id": {"$nin": list(chosen)}, **LIVE}, {"$set": {"status": "rejected"}})
    old = await db.categories.find({"id": {"$nin": list(ids.values())}}, NO_ID).to_list(5000)
    for c in old:  # kept before it is taken out, so nothing is ever in neither place
        await db.saved_categories.update_one({"id": c["id"]}, {"$set": c}, upsert=True)
    await db.categories.delete_many({"id": {"$in": [c["id"] for c in old]}})
    for n, path in enumerate(shop_items.paths()):
        cid = ids[" > ".join(path)]
        await db.categories.update_one({"id": cid}, {"$setOnInsert": {"name": path[-1], "parent_id": ids.get(path[0]) if path[1:] else None, "position": n, "created_at": now_iso()}}, upsert=True)
    now = datetime.now(timezone.utc)
    for n, (code, name, path, decision, points, check, about) in enumerate(shop_items.ITEMS):
        await db.products.update_one({"id": fixed_id(code)}, {"$setOnInsert": {
            "sku": code, "name": name, "category_id": ids[path], "origin": "", "state": "", "price": None, "sale_price": None, "cost_price": None,
            "description": about, "highlights": [], "image_url": "", "images": [], "video_url": "", "is_new": False, "is_best": False, "is_deal": False, "in_stock": True,
            "status": "pending" if decision == shop_items.HOLD else "approved", "research": {"decision": decision, "points": points, "check": check},
            # Staggered so "newest first" keeps the order of the research
            "created_at": (now - timedelta(minutes=n)).isoformat(), "created_by": "research", "created_by_name": "Research"}}, upsert=True)
    # Marked last: every step above can safely be done twice
    await db.meta.update_one({"_id": SHOP_ITEMS_MARK}, {"$setOnInsert": {"at": now_iso()}}, upsert=True)
    logger.info("shop items: %d items hidden, %d categories saved, %d items added", hidden.modified_count, len(old), len(shop_items.ITEMS))


# The owner then asked for their own menu back, the whole of CATEGORY_TREE in its order. Once: those
# categories return from the saved ones, with their pictures and what was filed in them; the research's
# collections are saved in their place, and what was in them is filed in the owner's.
MENU_MARK = "owners_menu_2026_12_23"


async def owners_menu_once():
    if await db.meta.find_one({"_id": MENU_MARK}):
        return
    ids, filled = {}, {}
    for path in default_paths():
        c = await ensure_category(path)
        ids[" > ".join(path)] = c["id"]
        filled.setdefault(c["parent_id"], []).append(c["id"])
        await db.categories.update_one({"id": c["id"]}, {"$set": {"position": len(filled[c["parent_id"]]) - 1}})
    chosen = {fixed_id(code): ids[path] for code, path in shop_items.MENU.items()}
    collections = {fixed_id(" > ".join(p)): ids[shop_items.nearest(" > ".join(p))] for p in shop_items.paths()}
    async for p in db.products.find({"category_id": {"$in": list(collections)}}, {"_id": 0, "id": 1, "category_id": 1}):
        await db.products.update_one({"id": p["id"]}, {"$set": {"category_id": chosen.get(p["id"]) or collections[p["category_id"]]}})
    for c in await db.categories.find({"id": {"$nin": list(ids.values())}}, NO_ID).sort("position", 1).to_list(5000):
        if c["id"] in collections:
            await db.saved_categories.update_one({"id": c["id"]}, {"$set": c}, upsert=True)
            await db.categories.delete_one({"id": c["id"]})
            continue
        # One the owner added themselves stays, after the ones on the list
        up = collections.get(c["parent_id"], c["parent_id"])
        filled.setdefault(up, []).append(c["id"])
        await db.categories.update_one({"id": c["id"]}, {"$set": {"parent_id": up, "position": len(filled[up]) - 1}})
    # Marked last: every step above can safely be done twice
    await db.meta.update_one({"_id": MENU_MARK}, {"$setOnInsert": {"at": now_iso()}}, upsert=True)
    logger.info("the owner's menu is back: %d categories", len(ids))


# ---------- first run ----------
# The demo catalogue and the env-seeded accounts are gone. This runs once, flagged in db.meta,
# so the store empties itself on the next restart and never refills behind the owner's back.
RESET_MARK = "reset_2026_10_21"


async def one_time_reset():
    # Claiming the marker first, atomically: startup runs once per worker, and only the worker
    # that actually inserts it does the wiping, so a second one can't delete the fresh admin.
    res = await db.meta.update_one({"_id": RESET_MARK}, {"$setOnInsert": {"at": now_iso()}}, upsert=True)
    if res.upserted_id is None:
        return
    await db.products.delete_many({})
    await db.users.delete_many({"role": "admin"})
    logger.info("one-time reset: catalogue emptied and staff accounts cleared")


async def retire_makers():
    """The store no longer has maker accounts. Anyone who had one keeps their login as an ordinary
    customer, and orders that were with a maker come back to the admins as newly placed."""
    await db.users.update_many({"role": "manufacturer"}, {"$set": {"role": "customer"}})
    await db.orders.update_many({"status": {"$in": ["Assigned", "Declined"]}}, {"$set": {"status": NEW_ORDER, "unread_admin": True}})


async def rename_order_steps():
    """Orders from before the steps were renamed move to the step that matches. "Weaving" stays in
    their history as it was written, because the step before it already became the same one."""
    history = {k: v for k, v in OLD_STATUSES.items() if k != "Weaving"}
    old = {"$in": list(OLD_STATUSES)}
    async for o in db.orders.find({"$or": [{"status": old}, {"public_status": old}, {"timeline.status": {"$in": list(history)}}]}, NO_ID):
        new = {k: OLD_STATUSES[o[k]] for k in ("status", "public_status") if o.get(k) in OLD_STATUSES}
        new.update({f"timeline.{n}.status": history[e["status"]] for n, e in enumerate(o.get("timeline", [])) if e["status"] in history})
        await db.orders.update_one({"id": o["id"]}, {"$set": new})
    # The chat's own answers that no longer hold, unless the owner has put them in their words
    for was, now in assistant.REWORDED.items():
        await db.knowledge.update_many({"answer": was}, {"$set": {"answer": now}})


async def seed():
    await db.users.create_index("email", unique=True)
    await db.login_attempts.create_index("identifier")
    await db.password_resets.create_index("token_hash")
    await db.uploads.create_index("name", unique=True)
    await db.reviews.create_index("id", unique=True)
    await one_time_reset()
    await retire_makers()
    await seed_categories_once()
    await seed_states_once()
    await restore_defaults_once()
    await split_ikat_once()
    await seed_demo_once()
    await describe_demo_items()
    await shop_items_once()
    await owners_menu_once()
    await add_items_once()
    await forget_hot()
    await first_prices_once()
    await holiday_sale_once()
    await godawan_plate_once()
    await price_godawan_plate_once()
    await textile_pieces_once()
    await file_by_state_once()
    await price_the_rest_once()
    await gap_pieces_once()
    await seed_knowledge_once()
    await chat_mail_to_support_once()
    await rename_order_steps()
    await db.chats.create_index("id", unique=True)
    await db.chat_usage.create_index("at", expireAfterSeconds=2 * 24 * 3600)
    # A restart loses whatever hadn't been emailed yet
    async for c in db.chats.find({"waiting": True, "emailed": False}, {"_id": 0, "id": 1}):
        later(tell_support(c["id"], OWNER_WAIT))
    # Older items may predate the status field; without it they'd never reach the store
    async for p in db.products.find({}, {"_id": 0, "id": 1, "status": 1, "origin": 1, "state": 1, "created_at": 1}):
        fix = {}
        if p.get("status") not in ("approved", "pending", "rejected"):
            fix["status"] = "approved"
        if clean_origin(p.get("origin")) != (p.get("origin") or ""):
            fix["origin"] = clean_origin(p.get("origin"))
        # Only a state still on the owner's list: one they removed stays removed
        home = ORIGIN_STATE.get(clean_origin(p.get("origin")))
        if not p.get("state") and home and await find_state(home):
            fix["state"] = home
        if not p.get("created_at"):
            fix["created_at"] = now_iso()
        if fix:
            await db.products.update_one({"id": p["id"]}, {"$set": fix})


def live_version() -> str:
    """The commit that is live, as the deploy noted it. Empty anywhere but on the server."""
    try:
        return (ROOT_DIR / ".deployed" / "commit").read_text().strip()
    except OSError:
        return ""


@api.get("/health")
async def health():
    """Liveness for the container healthcheck and any uptime monitor, and which version is live."""
    try:
        await client.admin.command("ping")
        return {"ok": True, "db": "up", "version": live_version()}
    except Exception as e:
        logger.warning("health check: database unreachable: %s", e)
        return JSONResponse({"ok": False, "db": "down", "version": live_version()}, status_code=503)


async def seed_with_retry():
    # A redeploy can outrun the database: a cold Atlas cluster, an IP allow-list that hasn't
    # caught up, or a Mongo container still booting. seed() only creates indexes and backfills
    # fields, so retrying is safe.
    for attempt in range(1, 6):
        try:
            await seed()
            logger.info("database ready: indexes and migrations applied")
            return
        except Exception as e:
            logger.warning("startup seed attempt %d/5 failed: %s", attempt, e)
            if attempt < 5:
                await asyncio.sleep(min(2 ** attempt, 15))
    logger.error("gave up preparing the database; indexes not applied, restart once it is reachable")


@app.on_event("startup")
async def startup():
    # Kept off the critical path: raising here would kill the process and put the container in
    # a restart loop, and simply awaiting the retries would leave the port dead for over a
    # minute. Held briefly so a healthy database finishes first and the unique indexes are in
    # place before the first request, then handed to the background either way.
    app.state.seed_task = asyncio.create_task(seed_with_retry())
    app.state.tidy_task = asyncio.create_task(keep_tidy())
    done, _ = await asyncio.wait({app.state.seed_task}, timeout=15)
    if not done:
        logger.warning("database slow to answer; serving now and finishing setup in the background")


@app.on_event("shutdown")
async def shutdown():
    app.state.tidy_task.cancel()
    client.close()


@app.exception_handler(PyMongoError)
async def database_unavailable(request: Request, exc: PyMongoError):
    # A database blip would otherwise surface as a bare 500 with no body and no CORS headers,
    # which the browser reports as "Network Error" and the user reads as the site being broken.
    logger.error("database error on %s %s: %s", request.method, request.url.path, exc)
    return JSONResponse(
        {"detail": "The store is briefly unavailable. Please try again in a moment."},
        status_code=503,
    )


app.include_router(api)
# Browsers send Origin with no trailing slash, so "https://site.com/" or " https://site.com" would never match.
CORS_ORIGINS = [o.strip().rstrip('/') for o in os.environ.get('CORS_ORIGINS', '*').split(',') if o.strip()] or ['*']
logger.info("CORS allowed origins: %s", CORS_ORIGINS)
app.add_middleware(CORSMiddleware, allow_credentials=False, allow_origins=CORS_ORIGINS, allow_methods=["*"], allow_headers=["*"])
