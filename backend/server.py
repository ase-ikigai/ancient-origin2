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
from fastapi.responses import FileResponse, Response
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
# The admin is the only staff account; it moves every order through these statuses.
ORDER_STATUSES = ["Placed", "Confirmed", "Making", "Dispatched", "Delivered", "Cancelled"]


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
    return user


def admin_email() -> str:
    return os.environ.get("ADMIN_EMAIL", "").strip().lower()


def admin_password() -> str:
    # Trailing spaces or a newline pasted into the hosting dashboard would otherwise make the right password fail
    return os.environ.get("ADMIN_PASSWORD", "").strip()


def is_admin(user: dict) -> bool:
    # Only the one account named by ADMIN_EMAIL can use the portal
    return bool(admin_email()) and user.get("role") == "admin" and user.get("email") == admin_email()


async def admin_only(user=Depends(current_user)):
    if not is_admin(user):
        raise HTTPException(403, "Admin only")
    return user


class LoginIn(BaseModel):
    email: str
    password: str
    # The portal login sends role "admin"; the shop's log-in leaves it out and accepts any account
    role: Optional[str] = None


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
    wants_portal = bool(body.role and body.role != "customer")
    if not user or not user.get("password_hash") or not verify_password(body.password, user["password_hash"]) or (wants_portal and not is_admin(user)):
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


# ---------- admin account ----------
# The admin is the account named by ADMIN_EMAIL / ADMIN_PASSWORD on the server, kept in step at every start.
async def sync_admin():
    email, pw = admin_email(), admin_password()
    if not email or not pw:
        logger.error("ADMIN_EMAIL or ADMIN_PASSWORD is not set, so nobody can sign in to the admin portal")
        return
    # Anyone else who was made admin (for example by the old "Claim this store" page) becomes a normal shopper
    await db.users.update_many({"role": {"$in": ["admin", "manufacturer"]}, "email": {"$ne": email}}, {"$set": {"role": "customer"}})
    existing = await db.users.find_one({"email": email}, NO_ID)
    if not existing:
        await db.users.insert_one({"id": str(uuid.uuid4()), "email": email, "name": "Admin", "role": "admin", "password_hash": hash_password(pw), "created_at": now_iso()})
        logger.info("admin account created from ADMIN_EMAIL")
        return
    fix = {}
    if existing.get("role") != "admin":
        fix["role"] = "admin"
    if not existing.get("password_hash") or not verify_password(pw, existing["password_hash"]):
        fix["password_hash"] = hash_password(pw)
    if fix:
        await db.users.update_one({"email": email}, {"$set": fix})
    # A fresh password should not stay blocked by earlier failed attempts
    await db.login_attempts.delete_many({"identifier": {"$regex": f":{re.escape(email)}$"}})


# ---------- crafts ----------
CRAFT_SLUGS = ["saree", "handloom", "leather", "jacket", "blue-pottery"]
CATEGORIES = CRAFT_SLUGS + ["apparel"]
CATEGORY_PATTERN = "^(" + "|".join(CATEGORIES) + ")$"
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


# ---------- uploads ----------
# Stored in Mongo, not on disk: the app's filesystem is wiped on every restart/redeploy,
# which is what left already-saved products showing a blank image.
CONTENT_TYPES = {".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif"}


@api.post("/upload")
async def upload_image(file: UploadFile = File(...), _=Depends(admin_only)):
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_EXT:
        raise HTTPException(400, f"File type {ext} not allowed. Use jpg, png, webp or gif.")
    data = await file.read()
    if not data:
        raise HTTPException(400, "That file is empty.")
    if len(data) > MAX_SIZE:
        raise HTTPException(400, "File too large. Max 5 MB.")
    name = f"{uuid.uuid4().hex}{ext}"
    await db.uploads.insert_one({"name": name, "data": data, "content_type": CONTENT_TYPES[ext], "at": now_iso()})
    return {"url": f"/api/uploads/{name}"}


@api.get("/uploads/{name}")
async def serve_upload(name: str):
    doc = await db.uploads.find_one({"name": name})
    if doc:
        return Response(content=doc["data"], media_type=doc.get("content_type", "application/octet-stream"),
                        headers={"Cache-Control": "public, max-age=31536000, immutable"})
    # Anything uploaded before images moved into Mongo may still be on disk
    path = UPLOAD_DIR / name
    if path.is_file() and path.parent == UPLOAD_DIR:
        return FileResponse(path)
    raise HTTPException(404, "File not found")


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


# Anything the admin hasn't held back (pending) or turned down (rejected) is live; older items may lack a status or category
LIVE = {"status": {"$nin": ["pending", "rejected"]}}


DEFAULT_ORIGINS = ["Banaras", "Bishnupur", "Chanderi", "Jaipur", "Jodhpur", "Kanchipuram", "Kerala", "Kolhapur", "Mysore", "Paithan", "Pochampally", "Punjab"]


def clean_origin(o) -> str:
    # " mysore " and "MYSORE" are the same region
    return " ".join(str(o or "").split()).title()


def check_saree_origin(category: str, origin: str):
    if category != "apparel" and not origin:
        raise HTTPException(422, "Choose a region for this piece, or add a new one")


@api.get("/products")
async def list_products(section: str = "all", origin: str = "", sort: str = "newest", category: str = ""):
    q = dict(LIVE)
    if section == "other":
        q["category"] = "apparel"
    else:
        q["category"] = category if category in CRAFT_SLUGS else {"$ne": "apparel"}
        if section == "fresh":
            q["in_stock"] = True
            q["$or"] = [{"is_new": True}, {"created_at": {"$gte": fresh_cutoff()}}]
        elif section == "clearance":
            q["sale_price"] = {"$ne": None}
            q["in_stock"] = True
        elif section == "out":
            q["in_stock"] = False
    if origin.strip():
        q["origin"] = {"$regex": rf"^\s*{re.escape(origin.strip())}\s*$", "$options": "i"}
    items = await db.products.find(q, NO_ID).to_list(1000)
    eff = lambda p: p.get("sale_price") or p.get("price") or 0
    if sort == "price_desc":
        items.sort(key=eff, reverse=True)
    elif sort == "price_asc":
        items.sort(key=eff)
    else:
        items.sort(key=lambda p: p.get("created_at") or "", reverse=True)
    return items


@api.get("/origins")
async def origins(category: str = ""):
    found = await db.products.distinct("origin", {**LIVE, "category": category if category in CRAFT_SLUGS else {"$ne": "apparel"}})
    return sorted({clean_origin(o) for o in found if clean_origin(o)})


@api.get("/portal/origins")
async def portal_origins(_=Depends(admin_only)):
    # Every region in use plus the usual weaving towns, for the product form's region picker
    found = await db.products.distinct("origin", {"category": {"$ne": "apparel"}})
    return sorted({clean_origin(o) for o in [*found, *DEFAULT_ORIGINS] if clean_origin(o)})


@api.get("/products/{pid}")
async def get_product(pid: str):
    p = await db.products.find_one({"id": pid, **LIVE}, NO_ID)
    if not p:
        raise HTTPException(404, "Not found")
    return p


@api.get("/portal/products")
async def portal_products(_=Depends(admin_only)):
    return await db.products.find({}, NO_ID).sort("created_at", -1).to_list(1000)


@api.post("/portal/products")
async def create_product(body: ProductIn, user=Depends(admin_only)):
    doc = body.model_dump()
    doc["origin"] = clean_origin(doc["origin"]) if doc["category"] != "apparel" else ""
    check_saree_origin(doc["category"], doc["origin"])
    doc.update({
        "id": str(uuid.uuid4()), "created_at": now_iso(), "created_by": user["id"], "created_by_name": user["name"], "status": "approved",
    })
    await db.products.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.patch("/portal/products/{pid}")
async def update_product(pid: str, body: ProductPatch, user=Depends(admin_only)):
    p = await db.products.find_one({"id": pid}, NO_ID)
    if not p:
        raise HTTPException(404, "Not found")
    data = body.model_dump(exclude_none=True)
    if data.get("price") is not None and data["price"] <= 0:
        raise HTTPException(400, "Price must be positive")
    if data.pop("clear_sale", None):
        data["sale_price"] = None
    # Items a manufacturer once submitted go live when the admin saves them
    if p.get("status") in ("pending", "rejected"):
        data["status"] = "approved"
    if "origin" in data:
        data["origin"] = clean_origin(data["origin"])
    if "origin" in data or "category" in data:
        category = data.get("category", p.get("category", "saree"))
        if category == "apparel":
            data["origin"] = ""
        else:
            check_saree_origin(category, data.get("origin", clean_origin(p.get("origin"))))
    if data:
        await db.products.update_one({"id": pid}, {"$set": data})
    return await db.products.find_one({"id": pid}, NO_ID)


@api.delete("/portal/products/{pid}")
async def delete_product(pid: str, _=Depends(admin_only)):
    r = await db.products.delete_one({"id": pid})
    if not r.deleted_count:
        raise HTTPException(404, "Not found")
    return {"deleted": True}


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
        p = await db.products.find_one({"id": it.product_id, **LIVE}, NO_ID)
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
        "out_of_stock": await db.products.count_documents({**LIVE, "in_stock": False}),
        "live_products": await db.products.count_documents(LIVE),
        "unread": await db.orders.count_documents({"unread_admin": True}),
    }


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
    await db.users.delete_many({"role": {"$in": ["admin", "manufacturer"]}})
    logger.info("one-time reset: catalogue emptied and staff accounts cleared")


async def seed():
    await db.users.create_index("email", unique=True)
    await db.login_attempts.create_index("identifier")
    await db.password_resets.create_index("token_hash")
    await db.uploads.create_index("name", unique=True)
    await one_time_reset()
    await sync_admin()
    # Older items may predate the status/category fields; without them they'd never reach the store
    async for p in db.products.find({}, {"_id": 0, "id": 1, "status": 1, "category": 1, "origin": 1, "created_at": 1}):
        fix = {}
        if p.get("status") not in ("approved", "pending", "rejected"):
            fix["status"] = "approved"
        if p.get("category") not in CATEGORIES:
            fix["category"] = "saree"
        if clean_origin(p.get("origin")) != (p.get("origin") or ""):
            fix["origin"] = clean_origin(p.get("origin"))
        if not p.get("created_at"):
            fix["created_at"] = now_iso()
        if fix:
            await db.products.update_one({"id": p["id"]}, {"$set": fix})


@app.on_event("startup")
async def startup():
    await seed()


@app.on_event("shutdown")
async def shutdown():
    client.close()


app.include_router(api)
# Browsers send Origin with no trailing slash, so "https://site.com/" or " https://site.com" would never match.
CORS_ORIGINS = [o.strip().rstrip('/') for o in os.environ.get('CORS_ORIGINS', '*').split(',') if o.strip()] or ['*']
logger.info("CORS allowed origins: %s", CORS_ORIGINS)
app.add_middleware(CORSMiddleware, allow_credentials=False, allow_origins=CORS_ORIGINS, allow_methods=["*"], allow_headers=["*"])
