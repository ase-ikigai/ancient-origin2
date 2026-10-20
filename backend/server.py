from dotenv import load_dotenv, dotenv_values
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')
SECRETS_FILE = ROOT_DIR / '.secrets.env'

import os
import asyncio
import uuid
import logging
import random
import re
import hashlib
import secrets
import smtplib
from email.message import EmailMessage
from datetime import datetime, timezone, timedelta
from typing import List, Optional

import bcrypt
import httpx
import razorpay
import jwt
from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, UploadFile, File
from fastapi.responses import FileResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field

MONGO_URL = os.environ['MONGO_URL']
client = AsyncIOMotorClient(MONGO_URL)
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


PAID_FILTER = {"payment_status": {"$ne": "pending"}}
MFR_STATUSES = ["Accepted", "Declined", "Weaving", "Ready", "Dispatched"]
ORDER_STATUSES = ["Placed", "Assigned", "Accepted", "Declined", "Weaving", "Ready", "Dispatched", "Delivered", "Cancelled"]


def now_iso():
    return datetime.now(timezone.utc).isoformat()


# ---------- auth ----------
def client_ip(request: Request) -> str:
    return request.headers.get("x-forwarded-for", request.client.host if request.client else "x").split(",")[0].strip()


def hash_password(p: str) -> str:
    return bcrypt.hashpw(p.encode(), bcrypt.gensalt()).decode()


def verify_password(p: str, h: str) -> bool:
    return bcrypt.checkpw(p.encode(), h.encode())


def make_token(user: dict) -> str:
    payload = {"sub": user["id"], "role": user["role"], "type": "access", "exp": datetime.now(timezone.utc) + timedelta(days=30)}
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
    act_as = request.headers.get("X-Act-As-Manufacturer")
    if act_as and user["role"] == "admin":
        m = await db.users.find_one({"id": act_as, "role": "manufacturer"}, {"_id": 0, "password_hash": 0})
        if not m:
            raise HTTPException(404, "Manufacturer not found")
        await db.audit.insert_one({"at": now_iso(), "admin_id": user["id"], "act_as": act_as, "path": request.url.path, "method": request.method})
        return {**m, "acting_admin": user["name"]}
    return user


async def admin_only(user=Depends(current_user)):
    if user["role"] != "admin":
        raise HTTPException(403, "Admin only")
    return user


async def staff_only(user=Depends(current_user)):
    if user["role"] not in ("admin", "manufacturer"):
        raise HTTPException(403, "Portal access only")
    return user


class LoginIn(BaseModel):
    email: str
    password: str
    role: str


def check_password(p: str):
    if len(p) < 8 or not re.search(r"\d", p):
        raise HTTPException(422, "Use at least 8 characters, including a number.")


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
        raise HTTPException(409, "An account with this email already exists")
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
    if not user or not user.get("password_hash") or not verify_password(body.password, user["password_hash"]) or user["role"] != body.role:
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
    if user and user["role"] != "customer":
        raise HTTPException(403, "Staff accounts sign in through the portal")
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


def send_reset_email(to: str, name: str, link: str):
    host = os.environ.get("SMTP_HOST", "").strip()
    if not host:
        logger.warning("SMTP_HOST is not set, so the password reset email was not sent")
        return
    msg = EmailMessage()
    msg["Subject"] = "Reset your Ancient Origin password"
    msg["From"] = os.environ.get("MAIL_FROM") or os.environ.get("SMTP_USER", "")
    msg["To"] = to
    msg.set_content(f"Namaste {name},\n\nUse this link to choose a new password. It works once and expires in 30 minutes:\n\n{link}\n\nIf you didn't ask for this, you can ignore this email.\n\nAncient Origin")
    port = int(os.environ.get("SMTP_PORT", "587"))
    with (smtplib.SMTP_SSL(host, port, timeout=20) if port == 465 else smtplib.SMTP(host, port, timeout=20)) as s:
        if port != 465:
            s.starttls()
        if os.environ.get("SMTP_USER"):
            s.login(os.environ["SMTP_USER"], os.environ.get("SMTP_PASSWORD", ""))
        s.send_message(msg)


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
                await asyncio.to_thread(send_reset_email, email, user["name"], f"{base}/reset-password?token={raw}")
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


# ---------- uploads ----------
@api.post("/upload")
async def upload_image(file: UploadFile = File(...), _=Depends(staff_only)):
    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_EXT:
        raise HTTPException(400, f"File type {ext} not allowed. Use jpg, png, webp or gif.")
    data = await file.read()
    if len(data) > MAX_SIZE:
        raise HTTPException(400, "File too large. Max 5 MB.")
    name = f"{uuid.uuid4().hex}{ext}"
    (UPLOAD_DIR / name).write_bytes(data)
    return {"url": f"/api/uploads/{name}"}


@api.get("/uploads/{name}")
async def serve_upload(name: str):
    path = UPLOAD_DIR / name
    if not path.exists() or not path.is_file():
        raise HTTPException(404, "File not found")
    return FileResponse(path)


# ---------- products ----------
class ProductIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    description: str = ""
    origin: str = ""
    category: str = Field("saree", pattern="^(saree|apparel)$")
    price: float = Field(gt=0)
    sale_price: Optional[float] = Field(None, gt=0)
    image_url: str = ""
    is_new: bool = False
    in_stock: bool = True


class ProductPatch(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    origin: Optional[str] = None
    category: Optional[str] = None
    price: Optional[float] = None
    sale_price: Optional[float] = None
    clear_sale: Optional[bool] = None
    image_url: Optional[str] = None
    is_new: Optional[bool] = None
    in_stock: Optional[bool] = None


def fresh_cutoff():
    return (datetime.now(timezone.utc) - timedelta(days=30)).isoformat()


@api.get("/products")
async def list_products(section: str = "all", origin: str = "", sort: str = "newest"):
    q = {"status": "approved"}
    if section == "other":
        q["category"] = "apparel"
    else:
        q["category"] = "saree"
        if section == "fresh":
            q["in_stock"] = True
            q["$or"] = [{"is_new": True}, {"created_at": {"$gte": fresh_cutoff()}}]
        elif section == "clearance":
            q["sale_price"] = {"$ne": None}
            q["in_stock"] = True
        elif section == "out":
            q["in_stock"] = False
    if origin:
        q["origin"] = origin
    items = await db.products.find(q, NO_ID).to_list(1000)
    eff = lambda p: p.get("sale_price") or p["price"]
    if sort == "price_desc":
        items.sort(key=eff, reverse=True)
    elif sort == "price_asc":
        items.sort(key=eff)
    else:
        items.sort(key=lambda p: p["created_at"], reverse=True)
    return items


@api.get("/origins")
async def origins():
    return sorted([o for o in await db.products.distinct("origin", {"status": "approved", "category": "saree"}) if o])


@api.get("/products/{pid}")
async def get_product(pid: str):
    p = await db.products.find_one({"id": pid, "status": "approved"}, NO_ID)
    if not p:
        raise HTTPException(404, "Not found")
    return p


@api.get("/portal/products")
async def portal_products(user=Depends(staff_only)):
    q = {} if user["role"] == "admin" else {"created_by": user["id"]}
    return await db.products.find(q, NO_ID).sort("created_at", -1).to_list(1000)


@api.post("/portal/products")
async def create_product(body: ProductIn, user=Depends(staff_only)):
    doc = body.model_dump()
    doc.update({
        "id": str(uuid.uuid4()), "created_at": now_iso(), "created_by": user["id"], "created_by_name": user["name"],
        "status": "approved" if user["role"] == "admin" else "pending",
    })
    await db.products.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.patch("/portal/products/{pid}")
async def update_product(pid: str, body: ProductPatch, user=Depends(staff_only)):
    p = await db.products.find_one({"id": pid}, NO_ID)
    if not p:
        raise HTTPException(404, "Not found")
    data = body.model_dump(exclude_none=True)
    if data.get("price") is not None and data["price"] <= 0:
        raise HTTPException(400, "Price must be positive")
    if user["role"] != "admin":
        if p["created_by"] != user["id"]:
            raise HTTPException(403, "Not your item")
        data = {k: v for k, v in data.items() if k == "in_stock"}
    if data.pop("clear_sale", None):
        data["sale_price"] = None
    if data:
        await db.products.update_one({"id": pid}, {"$set": data})
    return await db.products.find_one({"id": pid}, NO_ID)


@api.delete("/portal/products/{pid}")
async def delete_product(pid: str, user=Depends(staff_only)):
    p = await db.products.find_one({"id": pid}, NO_ID)
    if not p:
        raise HTTPException(404, "Not found")
    if user["role"] == "admin":
        await db.products.delete_one({"id": pid})
        return {"deleted": True}
    if p["created_by"] != user["id"]:
        raise HTTPException(403, "Not your item")
    await db.products.update_one({"id": pid}, {"$set": {"in_stock": False}})
    return {"deleted": False, "in_stock": False}


class ApproveIn(BaseModel):
    approve: bool


@api.post("/admin/products/{pid}/approve")
async def approve_product(pid: str, body: ApproveIn, _=Depends(admin_only)):
    r = await db.products.update_one({"id": pid}, {"$set": {"status": "approved" if body.approve else "rejected", "created_at": now_iso()}})
    if not r.matched_count:
        raise HTTPException(404, "Not found")
    return {"ok": True}


# ---------- manufacturers ----------
class ManufacturerIn(BaseModel):
    name: str
    email: str
    password: str = Field(min_length=6)
    region: str = ""


@api.get("/admin/manufacturers")
async def list_manufacturers(_=Depends(admin_only)):
    return await db.users.find({"role": "manufacturer"}, {"_id": 0, "password_hash": 0}).to_list(500)


@api.post("/admin/manufacturers")
async def create_manufacturer(body: ManufacturerIn, _=Depends(admin_only)):
    email = body.email.strip().lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(400, "Email already exists")
    doc = {"id": str(uuid.uuid4()), "email": email, "name": body.name, "region": body.region, "role": "manufacturer", "password_hash": hash_password(body.password), "created_at": now_iso()}
    await db.users.insert_one(doc)
    return {k: v for k, v in doc.items() if k not in ("_id", "password_hash")}


@api.delete("/admin/manufacturers/{uid}")
async def delete_manufacturer(uid: str, user=Depends(admin_only)):
    await db.users.delete_one({"id": uid, "role": "manufacturer"})
    entry = tl("admin", user["name"], "Unassigned", "Manufacturer removed - order needs reassignment", True)
    await db.orders.update_many({"manufacturer_id": uid, "status": {"$nin": ["Delivered", "Cancelled"]}},
                                {"$set": {"manufacturer_id": None, "manufacturer_name": None, "status": "Placed", "unread_admin": True}, "$push": {"timeline": entry}})
    return {"ok": True}


# ---------- orders ----------
class CartItem(BaseModel):
    product_id: str
    qty: int = Field(ge=1, le=20)


class OrderIn(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    phone: str = Field(min_length=6, max_length=20)
    email: str = Field("", pattern=r"^$|^[^@\s]+@[^@\s]+\.[^@\s]+$")
    address: str = Field(min_length=5, max_length=500)
    items: List[CartItem]


def tl(user_role, name, status, note="", confirmed=False):
    return {"id": str(uuid.uuid4()), "at": now_iso(), "by_role": user_role, "by_name": name, "status": status, "note": note, "confirmed": confirmed}


@api.post("/orders")
async def place_order(body: OrderIn):
    if not body.items:
        raise HTTPException(400, "Cart is empty")
    items, total = [], 0
    for it in body.items:
        p = await db.products.find_one({"id": it.product_id, "status": "approved"}, NO_ID)
        if not p or not p.get("in_stock"):
            raise HTTPException(400, f"Item unavailable: {p['name'] if p else it.product_id}")
        price = p.get("sale_price") or p["price"]
        items.append({"product_id": p["id"], "name": p["name"], "price": price, "qty": it.qty, "image_url": p.get("image_url", ""), "origin": p.get("origin", "")})
        total += price * it.qty
    online = get_rzp()[0] is not None
    rzp, rzp_id = get_rzp()
    order = {
        "id": str(uuid.uuid4()), "order_number": f"AO-{random.randint(100000, 999999)}", "created_at": now_iso(),
        "customer": {"name": body.name, "phone": body.phone, "email": body.email, "address": body.address},
        "items": items, "total": total, "status": "Awaiting payment" if online else "Placed",
        "public_status": "Awaiting payment" if online else "Placed",
        "payment_status": "pending" if online else "pay_later",
        "manufacturer_id": None, "manufacturer_name": None,
        "timeline": [] if online else [tl("customer", body.name, "Placed", "Order placed - payment on confirmation", True)],
        "unread_admin": not online, "unread_manufacturer": False,
    }
    res = {"order_id": order["id"], "order_number": order["order_number"], "total": total, "payment": "razorpay" if online else "pay_later"}
    if online:
        ro = await asyncio.to_thread(rzp.order.create, {"amount": int(round(total * 100)), "currency": "INR", "receipt": order["order_number"], "payment_capture": 1})
        order["razorpay_order_id"] = ro["id"]
        res.update({"razorpay_order_id": ro["id"], "key_id": rzp_id, "amount": ro["amount"]})
    await db.orders.insert_one(order)
    return res


@api.get("/payments/config")
async def payments_config():
    rzp, rzp_id = get_rzp()
    return {"enabled": rzp is not None, "key_id": rzp_id}


class VerifyIn(BaseModel):
    order_id: str
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str


@api.post("/payments/verify")
async def verify_payment(body: VerifyIn):
    rzp, _ = get_rzp()
    if not rzp:
        raise HTTPException(400, "Online payments not enabled")
    o = await db.orders.find_one({"id": body.order_id, "razorpay_order_id": body.razorpay_order_id}, NO_ID)
    if not o:
        raise HTTPException(404, "Order not found")
    if o["payment_status"] == "paid":
        return {"order_number": o["order_number"], "total": o["total"]}
    try:
        rzp.utility.verify_payment_signature({"razorpay_order_id": body.razorpay_order_id, "razorpay_payment_id": body.razorpay_payment_id, "razorpay_signature": body.razorpay_signature})
    except razorpay.errors.SignatureVerificationError:
        raise HTTPException(400, "Payment verification failed")
    entry = tl("customer", o["customer"]["name"], "Placed", f"Paid online via Razorpay ({body.razorpay_payment_id})", True)
    await db.orders.update_one({"id": o["id"]}, {"$set": {"payment_status": "paid", "razorpay_payment_id": body.razorpay_payment_id, "status": "Placed", "public_status": "Placed", "unread_admin": True}, "$push": {"timeline": entry}})
    return {"order_number": o["order_number"], "total": o["total"]}


async def get_order_for(oid: str, user: dict) -> dict:
    o = await db.orders.find_one({"id": oid}, NO_ID)
    if not o or (user["role"] == "manufacturer" and o.get("manufacturer_id") != user["id"]):
        raise HTTPException(404, "Order not found")
    return o


@api.get("/orders")
async def list_orders(user=Depends(staff_only)):
    q = dict(PAID_FILTER) if user["role"] == "admin" else {"manufacturer_id": user["id"]}
    return await db.orders.find(q, NO_ID).sort("created_at", -1).to_list(1000)


@api.get("/activity")
async def activity(user=Depends(staff_only)):
    match = dict(PAID_FILTER) if user["role"] == "admin" else {"manufacturer_id": user["id"]}
    pipe = [{"$match": match}, {"$unwind": "$timeline"}, {"$sort": {"timeline.at": -1}}, {"$limit": 15},
            {"$project": {"_id": 0, "order_id": "$id", "order_number": 1, "entry": "$timeline"}}]
    return await db.orders.aggregate(pipe).to_list(15)


@api.get("/orders/unread")
async def unread(user=Depends(staff_only)):
    if user["role"] == "admin":
        n = await db.orders.count_documents({"unread_admin": True})
    else:
        n = await db.orders.count_documents({"manufacturer_id": user["id"], "unread_manufacturer": True})
    return {"count": n}


@api.post("/orders/{oid}/read")
async def mark_read(oid: str, user=Depends(staff_only)):
    await get_order_for(oid, user)
    await db.orders.update_one({"id": oid}, {"$set": {"unread_admin" if user["role"] == "admin" else "unread_manufacturer": False}})
    return {"ok": True}


class AssignIn(BaseModel):
    manufacturer_id: str
    note: str = ""


@api.post("/orders/{oid}/assign")
async def assign_order(oid: str, body: AssignIn, user=Depends(admin_only)):
    await get_order_for(oid, user)
    m = await db.users.find_one({"id": body.manufacturer_id, "role": "manufacturer"}, NO_ID)
    if not m:
        raise HTTPException(404, "Manufacturer not found")
    entry = tl("admin", user["name"], "Assigned", body.note or f"Assigned to {m['name']}", True)
    await db.orders.update_one({"id": oid}, {"$set": {"manufacturer_id": m["id"], "manufacturer_name": m["name"], "status": "Assigned", "unread_manufacturer": True}, "$push": {"timeline": entry}})
    return await db.orders.find_one({"id": oid}, NO_ID)


class UpdateIn(BaseModel):
    status: str
    note: str = ""


@api.post("/orders/{oid}/updates")
async def post_update(oid: str, body: UpdateIn, user=Depends(staff_only)):
    o = await get_order_for(oid, user)
    is_admin = user["role"] == "admin"
    allowed = ORDER_STATUSES if is_admin else MFR_STATUSES
    if body.status not in allowed:
        raise HTTPException(400, "Invalid status")
    if not is_admin and (o["status"] == "Assigned") != (body.status in ("Accepted", "Declined")):
        raise HTTPException(400, "Accept or decline the order first" if o["status"] == "Assigned" else "Order already responded")
    entry = tl(user["role"], user["name"], body.status, body.note, confirmed=is_admin)
    upd = {"status": body.status}
    if is_admin:
        upd["public_status"] = body.status
        upd["unread_manufacturer"] = bool(o.get("manufacturer_id"))
    else:
        upd["unread_admin"] = True
    if not is_admin and body.status == "Declined":
        upd.update({"manufacturer_id": None, "manufacturer_name": None, "status": "Declined"})
    await db.orders.update_one({"id": oid}, {"$set": upd, "$push": {"timeline": entry}})
    return await db.orders.find_one({"id": oid}, NO_ID)


@api.post("/orders/{oid}/confirm/{eid}")
async def confirm_update(oid: str, eid: str, user=Depends(admin_only)):
    o = await get_order_for(oid, user)
    idx = next((i for i, e in enumerate(o["timeline"]) if e["id"] == eid), None)
    if idx is None:
        raise HTTPException(404, "Update not found")
    tlist = o["timeline"]
    for e in tlist[: idx + 1]:
        e["confirmed"] = True
    upd = {"timeline": tlist, "unread_manufacturer": bool(o.get("manufacturer_id"))}
    if tlist[idx]["status"] != "Declined" and not any(e["confirmed"] and e["by_role"] != "customer" for e in tlist[idx + 1:]):
        upd["public_status"] = tlist[idx]["status"]
    await db.orders.update_one({"id": oid}, {"$set": upd})
    return await db.orders.find_one({"id": oid}, NO_ID)


@api.get("/track/{order_number}")
async def track(order_number: str):
    o = await db.orders.find_one({"order_number": order_number.upper()}, NO_ID)
    if not o:
        raise HTTPException(404, "Order not found")
    steps = [{"status": e["status"], "at": e["at"]} for e in o["timeline"] if e["confirmed"] and e["status"] not in ("Declined", "Assigned", "Unassigned")]
    return {"order_number": o["order_number"], "public_status": o["public_status"], "payment_status": o.get("payment_status"), "total": o["total"], "items": o["items"], "created_at": o["created_at"], "steps": steps}


@api.get("/admin/stats")
async def stats(_=Depends(admin_only)):
    return {
        "new_orders": await db.orders.count_documents({"status": {"$in": ["Placed", "Declined"]}}),
        "pending_approvals": await db.products.count_documents({"status": "pending"}),
        "out_of_stock": await db.products.count_documents({"status": "approved", "in_stock": False}),
        "live_products": await db.products.count_documents({"status": "approved"}),
        "unread": await db.orders.count_documents({"unread_admin": True}),
    }


# ---------- seed ----------
IMG = "https://static.prod-images.emergentagent.com/jobs/55e8a073-484f-45a0-9ce0-724193ee87a9/images/"
SEED = [
    ("Emerald Mysore Crepe Silk", "Mysore", 18500, None, True, True, "0dce0d2fb9734988389c078574fe1290216110c699e21dbda12a7d711d19b78f.jpeg", "Pure Mysore crepe silk in deep emerald with a fine gold zari border. Light, fluid and quietly regal - woven in the tradition of the Wodeyar looms."),
    ("Crimson Banarasi Brocade", "Banaras", 42000, 35900, False, True, "1ce0404c91c3e6df389cebfd516af16a111b0c8e44e597764487d3f14d34ea9f.jpeg", "A Banarasi katan silk in crimson, scattered with gold brocade butis and a floral jaal pallu. The bride's saree of Varanasi."),
    ("Mustard Kanjeevaram Temple Border", "Kanchipuram", 56000, None, True, True, "dabcce0a80c1d3568f7a1a5d33fa8dc03213dd36f478d74a789b81e85f9680ce.jpeg", "Heavy mulberry silk Kanjeevaram in mustard with a contrasting magenta korvai temple border, woven with pure zari."),
    ("Peacock Paithani", "Paithan", 48500, 41000, True, True, "2e698f8fbc956c68b5c9b055dd5534ffee4870ebaad97f0b0476791a7bc7a0c5.jpeg", "Hand-woven Paithani in peacock blue, its pallu alive with the iconic woven muniya and peacock motifs."),
    ("Rust Baluchari Epic", "Bishnupur", 32000, None, False, False, "7a421613856a290dd64868c65af7422c5c1549d63478232c407ead17cd0b2e06.jpeg", "A Baluchari from Bishnupur in rust, its pallu narrating scenes from the epics in woven silk panels."),
    ("Ivory Kasavu Handloom", "Kerala", 9800, 7900, False, True, "3d81d06734a58350ca14e16934c90d3957d28eb2d7d2ae266b890f973a85527f.jpeg", "Kerala kasavu in unbleached ivory with a broad gold border - the saree of Onam mornings and temple visits."),
]
SEED_APPAREL = [
    ("Gopuram Line Tee - Black", 1499, "1b33af02a4859f3100ad9ead1682ec844749d4d5260fa590192d7e83b9e901d8.jpeg", "Organic cotton tee with a minimal gold line-art temple gopuram."),
    ("Peacock Feather Tee - Maroon", 1499, "c1962fa2d9b541bfea19959be3f24d62fa974deca92280b734127f7273ab0aae.jpeg", "Organic cotton tee in maroon with an ivory peacock feather line print."),
]


async def seed():
    await db.users.create_index("email", unique=True)
    await db.login_attempts.create_index("identifier")
    await db.password_resets.create_index("token_hash")
    email, pw = os.environ["ADMIN_EMAIL"].lower(), os.environ["ADMIN_PASSWORD"]
    existing = await db.users.find_one({"email": email})
    if not existing:
        await db.users.insert_one({"id": str(uuid.uuid4()), "email": email, "name": "Admin", "role": "admin", "password_hash": hash_password(pw), "created_at": now_iso()})
    elif not verify_password(pw, existing["password_hash"]):
        await db.users.update_one({"email": email}, {"$set": {"password_hash": hash_password(pw)}})
    if await db.products.count_documents({}) == 0:
        admin = await db.users.find_one({"email": email})
        base = {"status": "approved", "created_by": admin["id"], "created_by_name": "Admin"}
        docs = []
        for i, (n, o, pr, sp, new, stock, img, d) in enumerate(SEED):
            docs.append({**base, "id": str(uuid.uuid4()), "name": n, "origin": o, "category": "saree", "price": pr, "sale_price": sp, "is_new": new, "in_stock": stock, "image_url": IMG + img, "description": d,
                         "created_at": (datetime.now(timezone.utc) - timedelta(days=60 + i)).isoformat()})
        for n, pr, img, d in SEED_APPAREL:
            docs.append({**base, "id": str(uuid.uuid4()), "name": n, "origin": "", "category": "apparel", "price": pr, "sale_price": None, "is_new": False, "in_stock": True, "image_url": IMG + img, "description": d, "created_at": now_iso()})
        await db.products.insert_many(docs)


@app.on_event("startup")
async def startup():
    await seed()


@app.on_event("shutdown")
async def shutdown():
    client.close()


app.include_router(api)
app.add_middleware(CORSMiddleware, allow_credentials=False, allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','), allow_methods=["*"], allow_headers=["*"])
