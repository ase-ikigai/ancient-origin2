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
from datetime import datetime, timezone, timedelta
from typing import List, Optional

import bcrypt
import razorpay
import jwt
import requests
from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, UploadFile, File
from fastapi.responses import Response, StreamingResponse
import json
from emergentintegrations.llm.chat import LlmChat, UserMessage, TextDelta, StreamDone
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field

client = AsyncIOMotorClient(os.environ['MONGO_URL'])
db = client[os.environ['DB_NAME']]

app = FastAPI()
api = APIRouter(prefix="/api")
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

JWT_ALG = "HS256"
APP_NAME = os.environ["APP_NAME"]
STORAGE_BASE = (os.environ.get("INTEGRATION_PROXY_URL") or "").strip() or "https://integrations.emergentagent.com"
STORAGE_URL = STORAGE_BASE.rstrip("/") + "/objstore/api/v1/storage"
storage_key = None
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


PAID_FILTER = {"payment_status": {"$ne": "pending"}}
# The admin is the only account; it moves every order through these statuses.
ORDER_STATUSES = ["Placed", "Confirmed", "Making", "Dispatched", "Delivered", "Cancelled"]


def now_iso():
    return datetime.now(timezone.utc).isoformat()


# ---------- storage ----------
def init_storage(force: bool = False):
    global storage_key
    if storage_key and not force:
        return storage_key
    resp = requests.post(f"{STORAGE_URL}/init", json={"emergent_key": os.environ["EMERGENT_LLM_KEY"]}, timeout=30)
    resp.raise_for_status()
    storage_key = resp.json()["storage_key"]
    return storage_key


def put_object(path: str, data: bytes, content_type: str) -> dict:
    resp = requests.put(f"{STORAGE_URL}/objects/{path}", headers={"X-Storage-Key": init_storage(), "Content-Type": content_type}, data=data, timeout=120)
    resp.raise_for_status()
    return resp.json()


def get_object(path: str):
    resp = requests.get(f"{STORAGE_URL}/objects/{path}", headers={"X-Storage-Key": init_storage()}, timeout=60)
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")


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
    # Only the single admin account set by ADMIN_EMAIL / ADMIN_PASSWORD can use the portal.
    if not user or user.get("role") != "admin" or user.get("email") != admin_email():
        raise HTTPException(401, "User not found")
    return user


# Every portal route is admin-only now; kept as an alias so routes read clearly.
admin_only = current_user


def admin_email() -> str:
    return os.environ["ADMIN_EMAIL"].strip().lower()


class LoginIn(BaseModel):
    email: str
    password: str


@api.post("/auth/login")
async def login(body: LoginIn, request: Request):
    email = body.email.strip().lower()
    ident = f"{client_ip(request)}:{email}"
    att = await db.login_attempts.find_one({"identifier": ident})
    if att and att.get("count", 0) >= 5 and att.get("locked_until", "") > now_iso():
        raise HTTPException(429, "Too many attempts. Try again in 15 minutes.")
    user = await db.users.find_one({"email": email}, NO_ID)
    if email != admin_email() or not user or user.get("role") != "admin" or not verify_password(body.password, user["password_hash"]):
        count = (att or {}).get("count", 0) + 1
        await db.login_attempts.update_one({"identifier": ident}, {"$set": {"count": count, "locked_until": (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat()}}, upsert=True)
        raise HTTPException(401, "Invalid email or password")
    await db.login_attempts.delete_one({"identifier": ident})
    user.pop("password_hash")
    return {"token": make_token(user), "user": user}


@api.get("/auth/me")
async def me(user=Depends(current_user)):
    return user


# ---------- crafts ----------
CRAFT_SLUGS = ["saree", "handloom", "leather", "jacket", "blue-pottery"]
CATEGORY_PATTERN = "^(" + "|".join(CRAFT_SLUGS + ["apparel"]) + ")$"
# Default story for each craft. The admin can edit any of these fields; edits are stored in db.categories.
CRAFTS = [
    {"slug": "saree", "name": "Sarees", "tagline": "Six yards of a living tradition",
     "region": "Varanasi, Kanchipuram, Mysore, Paithan",
     "intro": "Handwoven silk sarees from India's great weaving towns, each carrying the motifs and techniques of the place it was born.",
     "steps": ["Silk is reeled, twisted and dyed by hand", "The design is set on the loom, often with punched cards for the jacquard", "Weavers work the body, border and pallu, sometimes for weeks", "The finished saree is washed, inspected and folded"],
     "motifs": "Temple borders of Kanchipuram, the woven peacocks of Paithan, the gold brocade butis of Banaras.",
     "care": "Dry clean the first few times. Store folded in muslin and refold every few months so the zari does not crease."},
    {"slug": "handloom", "name": "Handlooms", "tagline": "Cloth woven one thread at a time",
     "region": "Pochampally, Odisha, Gujarat, Assam",
     "intro": "Ikat, khadi and handwoven cottons and silks for stoles, dupattas and the home, made on looms worked by hand and foot.",
     "steps": ["Yarn is hand-spun or sourced from local mills", "For ikat, threads are tied and dyed before weaving so the pattern is in the yarn", "The warp is set on a pit or frame loom", "Each row is woven by hand, leaving the slight irregularity that marks real handloom"],
     "motifs": "The blurred diamonds and parrots of ikat, the plain dignity of khadi, the golden muga silk of Assam.",
     "care": "Hand wash cold with mild soap and dry in the shade. Natural dyes soften with each wash."},
    {"slug": "leather", "name": "Leather goods", "tagline": "Stitched, tooled and made to last",
     "region": "Kolhapur, Jaipur, Jodhpur, Punjab",
     "intro": "Kolhapuri chappals, mojaris, juttis and leather bags, cut, stitched and finished by hand.",
     "steps": ["Hides are tanned, often with vegetable tannins", "Pieces are cut by hand from paper patterns", "Soles and uppers are hand-stitched with leather thread", "Embroidery, braiding or punched patterns are added and the piece is polished"],
     "motifs": "The braided toe strap of the Kolhapuri, the zari and thread embroidery of Rajasthani mojaris, the curled toe of the Punjabi jutti.",
     "care": "Keep dry, wipe with a soft cloth and condition the leather now and then. New footwear softens to the foot within a few wears."},
    {"slug": "jacket", "name": "Jackets", "tagline": "Heritage, tailored",
     "region": "Across India; kantha from Bengal",
     "intro": "Nehru and bandhgala jackets, kantha-stitched layers and jackets cut from handwoven ikat and khadi.",
     "steps": ["Handwoven or hand-printed fabric is chosen", "For kantha, layers are joined with fine running stitches by hand", "The jacket is cut and tailored to a classic Indian silhouette", "Buttons, lining and finishing are added by hand"],
     "motifs": "The mandarin collar of the bandhgala, the rippling running stitch of kantha, the woven geometry of ikat.",
     "care": "Dry clean or hand wash cold depending on the fabric. Hang on a broad hanger to keep the shoulders."},
    {"slug": "blue-pottery", "name": "Blue pottery", "tagline": "The blue of Jaipur",
     "region": "Jaipur",
     "intro": "Jaipur's blue pottery: tableware, tiles and vases hand-painted in cobalt and turquoise.",
     "steps": ["A paste of quartz powder, glass and gum is pressed into moulds", "Pieces are dried and smoothed by hand", "Designs are painted freehand with cobalt and copper oxides", "A clear glaze is applied and the piece is fired at a low temperature"],
     "motifs": "Persian and Mughal florals, birds and arabesques in cobalt blue and turquoise.",
     "care": "Wash gently by hand. Avoid sudden heat; blue pottery is for serving and display, not the oven or microwave."},
]
STORY_FIELDS = ["name", "tagline", "region", "intro", "steps", "motifs", "care", "hero_image"]


async def get_crafts():
    saved = {c["slug"]: c async for c in db.categories.find({}, NO_ID)}
    return [{**c, "hero_image": "", **saved.get(c["slug"], {})} for c in CRAFTS]


@api.get("/categories")
async def list_categories():
    return await get_crafts()


@api.get("/categories/{slug}")
async def get_category(slug: str):
    c = next((c for c in await get_crafts() if c["slug"] == slug), None)
    if not c:
        raise HTTPException(404, "Not found")
    return c


class CategoryPatch(BaseModel):
    name: Optional[str] = None
    tagline: Optional[str] = None
    region: Optional[str] = None
    intro: Optional[str] = None
    steps: Optional[List[str]] = None
    motifs: Optional[str] = None
    care: Optional[str] = None
    hero_image: Optional[str] = None


@api.patch("/admin/categories/{slug}")
async def update_category(slug: str, body: CategoryPatch, _=Depends(admin_only)):
    if slug not in CRAFT_SLUGS:
        raise HTTPException(404, "Not found")
    data = body.model_dump(exclude_none=True)
    if data:
        await db.categories.update_one({"slug": slug}, {"$set": {**data, "slug": slug}}, upsert=True)
    return await get_category(slug)


# ---------- products ----------
class ProductIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    description: str = ""
    origin: str = ""
    category: str = Field("saree", pattern=CATEGORY_PATTERN)
    materials: str = ""
    size: str = ""
    care: str = ""
    price: float = Field(gt=0)
    sale_price: Optional[float] = Field(None, gt=0)
    image_url: str = ""
    is_new: bool = False
    in_stock: bool = True


class ProductPatch(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    origin: Optional[str] = None
    category: Optional[str] = Field(None, pattern=CATEGORY_PATTERN)
    materials: Optional[str] = None
    size: Optional[str] = None
    care: Optional[str] = None
    price: Optional[float] = None
    sale_price: Optional[float] = None
    clear_sale: Optional[bool] = None
    image_url: Optional[str] = None
    is_new: Optional[bool] = None
    in_stock: Optional[bool] = None


def fresh_cutoff():
    return (datetime.now(timezone.utc) - timedelta(days=30)).isoformat()


@api.get("/products")
async def list_products(section: str = "all", origin: str = "", sort: str = "newest", category: str = ""):
    q = {"status": "approved"}
    if section == "other":
        q["category"] = "apparel"
    else:
        q["category"] = category if category in CRAFT_SLUGS else {"$in": CRAFT_SLUGS}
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
async def origins(category: str = ""):
    cat = category if category in CRAFT_SLUGS else {"$in": CRAFT_SLUGS}
    return sorted([o for o in await db.products.distinct("origin", {"status": "approved", "category": cat}) if o])


@api.get("/products/{pid}")
async def get_product(pid: str):
    p = await db.products.find_one({"id": pid, "status": "approved"}, NO_ID)
    if not p:
        raise HTTPException(404, "Not found")
    return p


@api.get("/portal/products")
async def portal_products(_=Depends(admin_only)):
    return await db.products.find({}, NO_ID).sort("created_at", -1).to_list(1000)


@api.post("/portal/products")
async def create_product(body: ProductIn, user=Depends(admin_only)):
    doc = body.model_dump()
    doc.update({"id": str(uuid.uuid4()), "created_at": now_iso(), "created_by": user["id"], "created_by_name": user["name"], "status": "approved"})
    await db.products.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.patch("/portal/products/{pid}")
async def update_product(pid: str, body: ProductPatch, _=Depends(admin_only)):
    p = await db.products.find_one({"id": pid}, NO_ID)
    if not p:
        raise HTTPException(404, "Not found")
    data = body.model_dump(exclude_none=True)
    if data.get("price") is not None and data["price"] <= 0:
        raise HTTPException(400, "Price must be positive")
    if data.pop("clear_sale", None):
        data["sale_price"] = None
    # Items a manufacturer once submitted are published when the admin edits them.
    if p.get("status") != "approved":
        data["status"] = "approved"
    if data:
        await db.products.update_one({"id": pid}, {"$set": data})
    return await db.products.find_one({"id": pid}, NO_ID)


@api.delete("/portal/products/{pid}")
async def delete_product(pid: str, _=Depends(admin_only)):
    r = await db.products.delete_one({"id": pid})
    if not r.deleted_count:
        raise HTTPException(404, "Not found")
    return {"deleted": True}


# ---------- uploads ----------
@api.post("/upload")
async def upload(file: UploadFile = File(...), user=Depends(admin_only)):
    if not (file.content_type or "").startswith("image/"):
        raise HTTPException(400, "Only images allowed")
    data = await file.read()
    if len(data) > 8 * 1024 * 1024:
        raise HTTPException(400, "Image too large (max 8MB)")
    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else "jpg"
    result = await asyncio.to_thread(put_object, f"{APP_NAME}/uploads/{user['id']}/{uuid.uuid4()}.{ext}", data, file.content_type)
    await db.files.insert_one({"id": str(uuid.uuid4()), "storage_path": result["path"], "content_type": file.content_type, "is_deleted": False, "created_at": now_iso()})
    return {"url": f"/api/files/{result['path']}"}


@api.get("/files/{path:path}")
async def serve_file(path: str):
    rec = await db.files.find_one({"storage_path": path, "is_deleted": False}, NO_ID)
    if not rec:
        raise HTTPException(404, "File not found")
    data, ct = await asyncio.to_thread(get_object, path)
    return Response(content=data, media_type=rec.get("content_type", ct), headers={"Cache-Control": "public, max-age=86400"})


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
    rzp, rzp_id = get_rzp()
    online = rzp is not None
    order = {
        "id": str(uuid.uuid4()), "order_number": f"AO-{random.randint(100000, 999999)}", "created_at": now_iso(),
        "customer": {"name": body.name, "phone": body.phone, "email": body.email, "address": body.address},
        "items": items, "total": total, "status": "Awaiting payment" if online else "Placed",
        "public_status": "Awaiting payment" if online else "Placed",
        "payment_status": "pending" if online else "pay_later",
        "timeline": [] if online else [tl("customer", body.name, "Placed", "Order placed - payment on confirmation", True)],
        "unread_admin": not online,
    }
    res = {"order_id": order["id"], "order_number": order["order_number"], "total": total, "payment": "razorpay" if online else "pay_later"}
    if online:
        try:
            ro = await asyncio.to_thread(rzp.order.create, {"amount": int(round(total * 100)), "currency": "INR", "receipt": order["order_number"], "payment_capture": 1})
        except Exception as e:
            # An uncaught error here becomes a bare 500 without CORS headers, which the browser reports as "Network Error".
            logger.exception("Razorpay order creation failed")
            msg = "Online payment is unavailable right now. Please try again shortly."
            if isinstance(e, razorpay.errors.BadRequestError) and "auth" in str(e).lower():
                msg = "Online payment is misconfigured (Razorpay rejected the store's API keys)."
            raise HTTPException(502, msg)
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
    except Exception:
        logger.exception("Razorpay signature check failed")
        raise HTTPException(502, "Could not verify the payment. If money was taken, contact us with your order number.")
    entry = tl("customer", o["customer"]["name"], "Placed", f"Paid online via Razorpay ({body.razorpay_payment_id})", True)
    await db.orders.update_one({"id": o["id"]}, {"$set": {"payment_status": "paid", "razorpay_payment_id": body.razorpay_payment_id, "status": "Placed", "public_status": "Placed", "unread_admin": True}, "$push": {"timeline": entry}})
    return {"order_number": o["order_number"], "total": o["total"]}


async def get_order_for(oid: str) -> dict:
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
    await get_order_for(oid)
    await db.orders.update_one({"id": oid}, {"$set": {"unread_admin": False}})
    return {"ok": True}


class UpdateIn(BaseModel):
    status: str
    note: str = ""


@api.post("/orders/{oid}/updates")
async def post_update(oid: str, body: UpdateIn, user=Depends(admin_only)):
    await get_order_for(oid)
    if body.status not in ORDER_STATUSES:
        raise HTTPException(400, "Invalid status")
    entry = tl("admin", user["name"], body.status, body.note, confirmed=True)
    await db.orders.update_one({"id": oid}, {"$set": {"status": body.status, "public_status": body.status}, "$push": {"timeline": entry}})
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
        "new_orders": await db.orders.count_documents({**PAID_FILTER, "status": "Placed"}),
        "out_of_stock": await db.products.count_documents({"status": "approved", "in_stock": False}),
        "live_products": await db.products.count_documents({"status": "approved"}),
        "unread": await db.orders.count_documents({"unread_admin": True}),
    }


# ---------- AI (ChatGPT) ----------
AI_MODEL = "gpt-5.4-mini"
AI_DAILY_LIMIT = 30


def ai_chat(session_id: str, system: str):
    return LlmChat(api_key=os.environ["EMERGENT_LLM_KEY"], session_id=session_id, system_message=system).with_model("openai", AI_MODEL)


def sse(gen):
    return StreamingResponse(gen, media_type="text/event-stream", headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


class StylistIn(BaseModel):
    session_id: str = Field(min_length=8, max_length=64)
    message: str = Field(min_length=1, max_length=600)


@api.get("/ai/stylist/{session_id}")
async def stylist_history(session_id: str):
    return await db.ai_chats.find({"session_id": session_id}, {"_id": 0, "ip": 0}).sort("at", 1).to_list(100)


@api.post("/ai/stylist")
async def stylist(body: StylistIn, request: Request):
    ip = client_ip(request)
    since = (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()
    if await db.ai_chats.count_documents({"ip": ip, "role": "user", "at": {"$gte": since}}) >= AI_DAILY_LIMIT:
        raise HTTPException(429, "Our stylist is resting for today. Please come back tomorrow.")
    items = await db.products.find({"status": "approved"}, NO_ID).to_list(300)
    catalogue = "\n".join(
        f"- id={p['id']} | {p['name']} | {p.get('category', 'saree')} | {p.get('origin') or '-'} | Rs {p.get('sale_price') or p['price']}{' (on sale)' if p.get('sale_price') else ''} | {'in stock' if p.get('in_stock') else 'OUT OF STOCK'} | {p.get('description', '')[:140]}"
        for p in items)
    system = ("You are the stylist of Ancient Origin, an Indian heritage store selling sarees, handlooms, leather goods, jackets and Jaipur blue pottery. Be warm, concise (max 120 words) and elegant. "
              "Recommend ONLY items from this catalogue, prefer in-stock items, mention name, origin and price in Rs. "
              "When you recommend an item, add its link as [Name](/product/<id>). Politely decline unrelated topics.\nCatalogue:\n" + catalogue)
    past = await db.ai_chats.find({"session_id": body.session_id}, NO_ID).sort("at", -1).to_list(8)
    transcript = "\n".join(f"{m['role']}: {m['text']}" for m in reversed(past))
    prompt = (f"Conversation so far:\n{transcript}\n\n" if transcript else "") + f"user: {body.message}"
    await db.ai_chats.insert_one({"session_id": body.session_id, "ip": ip, "role": "user", "text": body.message, "at": now_iso()})

    async def gen():
        out = []
        try:
            async for ev in ai_chat(f"stylist-{body.session_id}-{uuid.uuid4()}", system).stream_message(UserMessage(text=prompt)):
                if isinstance(ev, TextDelta):
                    out.append(ev.content)
                    yield f"data: {json.dumps({'t': ev.content})}\n\n"
                elif isinstance(ev, StreamDone):
                    break
        except Exception as e:
            logger.error(f"stylist error: {e}")
            yield f"data: {json.dumps({'error': 'The stylist is unavailable right now.'})}\n\n"
        if out:
            await db.ai_chats.insert_one({"session_id": body.session_id, "ip": ip, "role": "assistant", "text": "".join(out), "at": now_iso()})
        yield "data: [DONE]\n\n"
    return sse(gen())


class DescribeIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    origin: str = ""
    category: str = "saree"
    notes: str = Field("", max_length=500)


@api.post("/ai/describe")
async def describe(body: DescribeIn, user=Depends(admin_only)):
    system = ("You write product descriptions for Ancient Origin, a luxury Indian heritage craft store. "
              "Write 2 short paragraphs (max 90 words total): evocative but factual, mention the craft tradition of the origin. "
              "Do not invent certifications, prices or specific weaver names. Plain text only.")
    prompt = f"Item: {body.name}\nType: {body.category}\nOrigin: {body.origin or 'not specified'}\nNotes: {body.notes or 'none'}"

    async def gen():
        try:
            async for ev in ai_chat(f"describe-{user['id']}-{uuid.uuid4()}", system).stream_message(UserMessage(text=prompt)):
                if isinstance(ev, TextDelta):
                    yield f"data: {json.dumps({'t': ev.content})}\n\n"
                elif isinstance(ev, StreamDone):
                    break
        except Exception as e:
            logger.error(f"describe error: {e}")
            yield f"data: {json.dumps({'error': 'AI writer is unavailable right now.'})}\n\n"
        yield "data: [DONE]\n\n"
    return sse(gen())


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
    await db.ai_chats.create_index([("session_id", 1), ("at", 1)])
    email, pw = admin_email(), os.environ["ADMIN_PASSWORD"]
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
    try:
        init_storage()
    except Exception as e:
        logger.error(f"Storage init failed: {e}")


@app.on_event("shutdown")
async def shutdown():
    client.close()


app.include_router(api)
# Browsers send Origin with no trailing slash, so "https://site.com/" or " https://site.com" would never match.
CORS_ORIGINS = [o.strip().rstrip('/') for o in os.environ.get('CORS_ORIGINS', '*').split(',') if o.strip()] or ['*']
logger.info("CORS allowed origins: %s", CORS_ORIGINS)
app.add_middleware(CORSMiddleware, allow_credentials=False, allow_origins=CORS_ORIGINS, allow_methods=["*"], allow_headers=["*"])
