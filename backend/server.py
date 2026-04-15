from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, UploadFile, File, Form, Query, Depends
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from bson import ObjectId
import os
import logging
import uuid
import bcrypt
import jwt
import requests
from datetime import datetime, timezone, timedelta
from typing import List, Optional
from pydantic import BaseModel, Field, ConfigDict
import json
import secrets
from sendgrid import SendGridAPIClient
from sendgrid.helpers.mail import Mail, Email, To, Content

# ── SendGrid Config ──────────────────────────────────────────────────
SENDGRID_API_KEY = os.environ.get("SENDGRID_API_KEY")
SENDGRID_FROM_EMAIL = os.environ.get("SENDGRID_FROM_EMAIL")
CONTACT_NOTIFY_EMAIL = os.environ.get("CONTACT_NOTIFY_EMAIL")

# ── MongoDB ──────────────────────────────────────────────────────────
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# ── JWT Config ───────────────────────────────────────────────────────
JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALGORITHM = "HS256"

# ── Object Storage ───────────────────────────────────────────────────
STORAGE_URL = "https://integrations.emergentagent.com/objstore/api/v1/storage"
EMERGENT_KEY = os.environ.get("EMERGENT_LLM_KEY")
APP_NAME = "brad-macmichael"
storage_key = None

# ── Logging ──────────────────────────────────────────────────────────
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ── Auth Helpers ─────────────────────────────────────────────────────
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))

def create_access_token(user_id: str, email: str) -> str:
    payload = {"sub": user_id, "email": email, "exp": datetime.now(timezone.utc) + timedelta(hours=24), "type": "access"}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    payload = {"sub": user_id, "exp": datetime.now(timezone.utc) + timedelta(days=7), "type": "refresh"}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user["_id"] = str(user["_id"])
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def require_role(user: dict, allowed_roles: list):
    """Check if user has one of the allowed roles. Raises 403 if not."""
    role = user.get("role", "viewer")
    if role not in allowed_roles:
        raise HTTPException(status_code=403, detail="Insufficient permissions")
    return role

# ── Storage Helpers ──────────────────────────────────────────────────
def init_storage():
    global storage_key
    if storage_key:
        return storage_key
    resp = requests.post(f"{STORAGE_URL}/init", json={"emergent_key": EMERGENT_KEY}, timeout=30)
    resp.raise_for_status()
    storage_key = resp.json()["storage_key"]
    return storage_key

def put_object(path: str, data: bytes, content_type: str) -> dict:
    key = init_storage()
    resp = requests.put(f"{STORAGE_URL}/objects/{path}", headers={"X-Storage-Key": key, "Content-Type": content_type}, data=data, timeout=120)
    resp.raise_for_status()
    return resp.json()

def get_object(path: str):
    key = init_storage()
    resp = requests.get(f"{STORAGE_URL}/objects/{path}", headers={"X-Storage-Key": key}, timeout=60)
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")

# ── Email Helpers ────────────────────────────────────────────────────
def send_email(to_email: str, subject: str, html_content: str):
    """Send an email via SendGrid. Fails silently with logging."""
    if not SENDGRID_API_KEY or not SENDGRID_FROM_EMAIL:
        logger.warning("SendGrid not configured, skipping email send")
        return False
    try:
        message = Mail(
            from_email=Email(SENDGRID_FROM_EMAIL, "Brad MacMichael"),
            to_emails=To(to_email),
            subject=subject,
            html_content=Content("text/html", html_content)
        )
        sg = SendGridAPIClient(SENDGRID_API_KEY)
        response = sg.send(message)
        logger.info(f"Email sent to {to_email}, status: {response.status_code}")
        return response.status_code == 202
    except Exception as e:
        logger.error(f"Failed to send email to {to_email}: {e}")
        return False

# ── App & Router ─────────────────────────────────────────────────────
app = FastAPI()
api_router = APIRouter(prefix="/api")

# ── Pydantic Models ──────────────────────────────────────────────────
class LoginInput(BaseModel):
    email: str
    password: str

class CreateUserInput(BaseModel):
    email: str
    password: str
    name: str = ""
    role: str = "viewer"

class UpdateUserInput(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None
    email: Optional[str] = None
    password: Optional[str] = None

class ChangePasswordInput(BaseModel):
    current_password: str
    new_password: str

class ResetPasswordInput(BaseModel):
    token: str
    new_password: str

class ForgotPasswordInput(BaseModel):
    email: str

class BlogInput(BaseModel):
    title: str
    content: str = ""
    excerpt: str = ""
    tags: List[str] = []
    featured_image: Optional[str] = None
    gallery_id: Optional[str] = None
    published: bool = True

class EventInput(BaseModel):
    title: str
    date: str
    time: str = ""
    location: str = ""
    details: str = ""
    image_url: Optional[str] = None

class GalleryInput(BaseModel):
    title: str
    date: str = ""
    description: str = ""
    photo_ids: List[str] = []

class ResourceInput(BaseModel):
    title: str
    url: str
    description: str = ""
    thumbnail_photo_id: Optional[str] = None
    order: int = 0

class ContactInput(BaseModel):
    name: str
    phone: str = ""
    message: str

class SiteSettingsInput(BaseModel):
    hero_images: Optional[List[dict]] = None
    page_heroes: Optional[dict] = None
    about_content: Optional[str] = None
    about_image_url: Optional[str] = None
    events_intro: Optional[str] = None
    resources_intro: Optional[str] = None
    contact_text: Optional[str] = None
    contact_image_url: Optional[str] = None
    contact_phone: Optional[str] = None
    welcome_heading: Optional[str] = None
    welcome_content: Optional[str] = None
    welcome_image_url: Optional[str] = None
    welcome_button_text: Optional[str] = None
    welcome_button_link: Optional[str] = None

# ── Auth Endpoints ───────────────────────────────────────────────────
@api_router.post("/auth/login")
async def login(data: LoginInput, response: Response):
    email = data.email.strip().lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    user_id = str(user["_id"])
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    return {"id": user_id, "email": user["email"], "name": user.get("name", ""), "role": user.get("role", "admin"), "token": access_token}

@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return {"message": "Logged out"}

@api_router.get("/auth/me")
async def get_me(request: Request):
    user = await get_current_user(request)
    return user

@api_router.post("/auth/refresh")
async def refresh_token(request: Request, response: Response):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(status_code=401, detail="No refresh token")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        access_token = create_access_token(str(user["_id"]), user["email"])
        response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
        return {"token": access_token}
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

# ── User Management Endpoints (Admin only) ───────────────────────────
@api_router.get("/users")
async def list_users(request: Request):
    user = await get_current_user(request)
    require_role(user, ["admin"])
    users = await db.users.find({}, {"password_hash": 0}).to_list(200)
    for u in users:
        u["_id"] = str(u["_id"])
    return {"users": users}

@api_router.post("/users")
async def create_user(data: CreateUserInput, request: Request):
    user = await get_current_user(request)
    require_role(user, ["admin"])
    email = data.email.strip().lower()
    if data.role not in ["admin", "editor", "viewer"]:
        raise HTTPException(status_code=400, detail="Invalid role. Must be admin, editor, or viewer.")
    if len(data.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters.")
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="A user with this email already exists.")
    doc = {
        "email": email, "password_hash": hash_password(data.password),
        "name": data.name, "role": data.role,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    result = await db.users.insert_one(doc)
    return {"id": str(result.inserted_id), "email": email, "name": data.name, "role": data.role}

async def _validate_role_change(user_id: str, new_role: str):
    """Validate role change: ensure valid role and prevent removing the last admin."""
    if new_role not in ["admin", "editor", "viewer"]:
        raise HTTPException(status_code=400, detail="Invalid role.")
    if new_role != "admin":
        target = await db.users.find_one({"_id": ObjectId(user_id)})
        if target and target.get("role") == "admin":
            admin_count = await db.users.count_documents({"role": "admin"})
            if admin_count <= 1:
                raise HTTPException(status_code=400, detail="Cannot remove the last admin.")

async def _validate_email_unique(user_id: str, email: str):
    """Validate email uniqueness excluding the current user."""
    existing = await db.users.find_one({"email": email, "_id": {"$ne": ObjectId(user_id)}})
    if existing:
        raise HTTPException(status_code=400, detail="Email already in use.")

@api_router.put("/users/{user_id}")
async def update_user(user_id: str, data: UpdateUserInput, request: Request):
    current = await get_current_user(request)
    require_role(current, ["admin"])
    update = {}
    if data.name is not None:
        update["name"] = data.name
    if data.role is not None:
        await _validate_role_change(user_id, data.role)
        update["role"] = data.role
    if data.email is not None:
        email = data.email.strip().lower()
        await _validate_email_unique(user_id, email)
        update["email"] = email
    if data.password is not None:
        if len(data.password) < 6:
            raise HTTPException(status_code=400, detail="Password must be at least 6 characters.")
        update["password_hash"] = hash_password(data.password)
    if not update:
        raise HTTPException(status_code=400, detail="No fields to update.")
    result = await db.users.update_one({"_id": ObjectId(user_id)}, {"$set": update})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found.")
    updated = await db.users.find_one({"_id": ObjectId(user_id)}, {"password_hash": 0})
    updated["_id"] = str(updated["_id"])
    return updated

@api_router.delete("/users/{user_id}")
async def delete_user(user_id: str, request: Request):
    current = await get_current_user(request)
    require_role(current, ["admin"])
    if user_id == current.get("_id"):
        raise HTTPException(status_code=400, detail="Cannot delete yourself.")
    target = await db.users.find_one({"_id": ObjectId(user_id)})
    if not target:
        raise HTTPException(status_code=404, detail="User not found.")
    if target.get("role") == "admin":
        admin_count = await db.users.count_documents({"role": "admin"})
        if admin_count <= 1:
            raise HTTPException(status_code=400, detail="Cannot delete the last admin.")
    await db.users.delete_one({"_id": ObjectId(user_id)})
    return {"message": "User deleted."}

@api_router.post("/users/{user_id}/reset-password")
async def admin_reset_password(user_id: str, request: Request):
    current = await get_current_user(request)
    require_role(current, ["admin"])
    body = await request.json()
    new_password = body.get("password", "")
    if len(new_password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters.")
    result = await db.users.update_one({"_id": ObjectId(user_id)}, {"$set": {"password_hash": hash_password(new_password)}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found.")
    return {"message": "Password reset successfully."}

# ── Self-service Password ────────────────────────────────────────────
@api_router.put("/auth/change-password")
async def change_password(data: ChangePasswordInput, request: Request):
    user = await get_current_user(request)
    full_user = await db.users.find_one({"_id": ObjectId(user["_id"])})
    if not verify_password(data.current_password, full_user["password_hash"]):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")
    if len(data.new_password) < 6:
        raise HTTPException(status_code=400, detail="New password must be at least 6 characters.")
    await db.users.update_one({"_id": ObjectId(user["_id"])}, {"$set": {"password_hash": hash_password(data.new_password)}})
    return {"message": "Password changed successfully."}

# ── Forgot / Reset Password ──────────────────────────────────────────
@api_router.post("/auth/forgot-password")
async def forgot_password(data: ForgotPasswordInput):
    email = data.email.strip().lower()
    user = await db.users.find_one({"email": email})
    # Always return success to prevent email enumeration
    if user:
        token = secrets.token_urlsafe(32)
        await db.password_reset_tokens.insert_one({
            "token": token, "user_id": str(user["_id"]), "email": email,
            "expires_at": datetime.now(timezone.utc) + timedelta(hours=24),
            "used": False, "created_at": datetime.now(timezone.utc).isoformat()
        })
        logger.info(f"Password reset token generated for {email}")
        user_name = user.get("name") or email
        send_email(
            email,
            "Password Reset Request — Brad MacMichael CMS",
            f"""<div style="font-family: 'Outfit', Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 32px;">
              <h2 style="color: #2E2E33; font-family: 'Merriweather', Georgia, serif; margin-bottom: 16px;">Password Reset</h2>
              <p style="color: #5C5C66; font-size: 15px; line-height: 1.6;">Hi {user_name},</p>
              <p style="color: #5C5C66; font-size: 15px; line-height: 1.6;">You requested a password reset. Use the code below on the login page to set a new password:</p>
              <div style="background: #F5F5F7; border-radius: 12px; padding: 20px; text-align: center; margin: 24px 0;">
                <code style="font-size: 18px; letter-spacing: 1px; color: #996699; font-weight: bold;">{token}</code>
              </div>
              <p style="color: #5C5C66; font-size: 15px; line-height: 1.6;">This code expires in 24 hours. If you didn't request this, you can safely ignore this email.</p>
              <hr style="border: none; border-top: 1px solid #D1D1D6; margin: 24px 0;" />
              <p style="color: #9A9AA0; font-size: 12px;">Brad MacMichael — Geneva, Ohio</p>
            </div>"""
        )
    return {"message": "If an account exists with that email, a password reset code has been sent to your inbox."}

@api_router.post("/auth/reset-password")
async def reset_password(data: ResetPasswordInput):
    record = await db.password_reset_tokens.find_one({"token": data.token, "used": False})
    if not record:
        raise HTTPException(status_code=400, detail="Invalid or expired reset code.")
    if record["expires_at"] < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Reset code has expired.")
    if len(data.new_password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters.")
    await db.users.update_one({"_id": ObjectId(record["user_id"])}, {"$set": {"password_hash": hash_password(data.new_password)}})
    await db.password_reset_tokens.update_one({"_id": record["_id"]}, {"$set": {"used": True}})
    return {"message": "Password has been reset. You can now log in."}

@api_router.get("/auth/reset-requests")
async def list_reset_requests(request: Request):
    user = await get_current_user(request)
    require_role(user, ["admin"])
    requests_list = await db.password_reset_tokens.find({"used": False}, {"_id": 0}).sort("created_at", -1).to_list(50)
    # Filter out expired - handle both timezone-aware and naive datetimes
    now = datetime.now(timezone.utc)
    active = []
    for r in requests_list:
        expires_at = r.get("expires_at")
        if expires_at:
            # Make expires_at timezone-aware if it's naive
            if expires_at.tzinfo is None:
                expires_at = expires_at.replace(tzinfo=timezone.utc)
            if expires_at > now:
                active.append(r)
    return {"requests": active}

# ── Blog Endpoints ───────────────────────────────────────────────────
@api_router.get("/blogs")
async def list_blogs(tag: Optional[str] = None, limit: int = 50, skip: int = 0, published_only: bool = True):
    query = {}
    if published_only:
        query["published"] = True
    if tag:
        query["tags"] = tag
    blogs = await db.blogs.find(query, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    total = await db.blogs.count_documents(query)
    return {"blogs": blogs, "total": total}

@api_router.get("/blogs/{blog_id}")
async def get_blog(blog_id: str):
    blog = await db.blogs.find_one({"id": blog_id}, {"_id": 0})
    if not blog:
        raise HTTPException(status_code=404, detail="Blog not found")
    return blog

@api_router.post("/blogs")
async def create_blog(data: BlogInput, request: Request):
    user = await get_current_user(request)
    require_role(user, ["admin", "editor"])
    now = datetime.now(timezone.utc).isoformat()
    doc = {
        "id": str(uuid.uuid4()),
        "title": data.title,
        "content": data.content,
        "excerpt": data.excerpt or data.content[:200].replace('<', '').replace('>', '')[:150],
        "tags": data.tags,
        "featured_image": data.featured_image,
        "gallery_id": data.gallery_id,
        "published": data.published,
        "created_at": now,
        "updated_at": now
    }
    await db.blogs.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.put("/blogs/{blog_id}")
async def update_blog(blog_id: str, data: BlogInput, request: Request):
    user = await get_current_user(request)
    require_role(user, ["admin", "editor"])
    update = {
        "title": data.title,
        "content": data.content,
        "excerpt": data.excerpt or data.content[:200].replace('<', '').replace('>', '')[:150],
        "tags": data.tags,
        "featured_image": data.featured_image,
        "gallery_id": data.gallery_id,
        "published": data.published,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    result = await db.blogs.update_one({"id": blog_id}, {"$set": update})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Blog not found")
    blog = await db.blogs.find_one({"id": blog_id}, {"_id": 0})
    return blog

@api_router.delete("/blogs/{blog_id}")
async def delete_blog(blog_id: str, request: Request):
    user = await get_current_user(request)
    require_role(user, ["admin", "editor"])
    result = await db.blogs.delete_one({"id": blog_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Blog not found")
    return {"message": "Blog deleted"}

# ── Event Endpoints ──────────────────────────────────────────────────
@api_router.get("/events")
async def list_events(limit: int = 50, skip: int = 0):
    events = await db.events.find({}, {"_id": 0}).sort("date", 1).skip(skip).limit(limit).to_list(limit)
    total = await db.events.count_documents({})
    return {"events": events, "total": total}

@api_router.get("/events/{event_id}")
async def get_event(event_id: str):
    event = await db.events.find_one({"id": event_id}, {"_id": 0})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    return event

@api_router.post("/events")
async def create_event(data: EventInput, request: Request):
    user = await get_current_user(request)
    require_role(user, ["admin", "editor"])
    doc = {
        "id": str(uuid.uuid4()),
        "title": data.title,
        "date": data.date,
        "time": data.time,
        "location": data.location,
        "details": data.details,
        "image_url": data.image_url,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.events.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.put("/events/{event_id}")
async def update_event(event_id: str, data: EventInput, request: Request):
    user = await get_current_user(request)
    require_role(user, ["admin", "editor"])
    update = {
        "title": data.title, "date": data.date, "time": data.time,
        "location": data.location, "details": data.details, "image_url": data.image_url
    }
    result = await db.events.update_one({"id": event_id}, {"$set": update})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Event not found")
    event = await db.events.find_one({"id": event_id}, {"_id": 0})
    return event

@api_router.delete("/events/{event_id}")
async def delete_event(event_id: str, request: Request):
    user = await get_current_user(request)
    require_role(user, ["admin", "editor"])
    result = await db.events.delete_one({"id": event_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Event not found")
    return {"message": "Event deleted"}

# ── Gallery Endpoints ────────────────────────────────────────────────
@api_router.get("/galleries")
async def list_galleries():
    galleries = await db.galleries.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return {"galleries": galleries}

@api_router.get("/galleries/{gallery_id}")
async def get_gallery(gallery_id: str):
    gallery = await db.galleries.find_one({"id": gallery_id}, {"_id": 0})
    if not gallery:
        raise HTTPException(status_code=404, detail="Gallery not found")
    photos = []
    if gallery.get("photo_ids"):
        photos = await db.photos.find({"id": {"$in": gallery["photo_ids"]}, "is_deleted": False}, {"_id": 0}).to_list(200)
    gallery["photos"] = photos
    return gallery

@api_router.post("/galleries")
async def create_gallery(data: GalleryInput, request: Request):
    user = await get_current_user(request)
    require_role(user, ["admin", "editor"])
    doc = {
        "id": str(uuid.uuid4()),
        "title": data.title, "date": data.date,
        "description": data.description, "photo_ids": data.photo_ids,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.galleries.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.put("/galleries/{gallery_id}")
async def update_gallery(gallery_id: str, data: GalleryInput, request: Request):
    user = await get_current_user(request)
    require_role(user, ["admin", "editor"])
    update = {"title": data.title, "date": data.date, "description": data.description, "photo_ids": data.photo_ids}
    result = await db.galleries.update_one({"id": gallery_id}, {"$set": update})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Gallery not found")
    gallery = await db.galleries.find_one({"id": gallery_id}, {"_id": 0})
    return gallery

@api_router.delete("/galleries/{gallery_id}")
async def delete_gallery(gallery_id: str, request: Request):
    user = await get_current_user(request)
    require_role(user, ["admin", "editor"])
    result = await db.galleries.delete_one({"id": gallery_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Gallery not found")
    return {"message": "Gallery deleted"}

# ── Photo Tag Endpoints ───────────────────────────────────────────────
@api_router.get("/photo-tags")
async def list_photo_tags():
    tags = await db.photo_tags.find({}, {"_id": 0}).sort("name", 1).to_list(200)
    return {"tags": tags}

@api_router.post("/photo-tags")
async def create_photo_tag(request: Request):
    user = await get_current_user(request)
    require_role(user, ["admin", "editor"])
    body = await request.json()
    name = body.get("name", "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="Tag name is required.")
    existing = await db.photo_tags.find_one({"name": {"$regex": f"^{name}$", "$options": "i"}})
    if existing:
        raise HTTPException(status_code=400, detail="A tag with this name already exists.")
    doc = {"id": str(uuid.uuid4()), "name": name, "created_at": datetime.now(timezone.utc).isoformat()}
    await db.photo_tags.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.put("/photo-tags/{tag_id}")
async def update_photo_tag(tag_id: str, request: Request):
    user = await get_current_user(request)
    require_role(user, ["admin", "editor"])
    body = await request.json()
    name = body.get("name", "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="Tag name is required.")
    existing = await db.photo_tags.find_one({"name": {"$regex": f"^{name}$", "$options": "i"}, "id": {"$ne": tag_id}})
    if existing:
        raise HTTPException(status_code=400, detail="A tag with this name already exists.")
    old_tag = await db.photo_tags.find_one({"id": tag_id})
    if not old_tag:
        raise HTTPException(status_code=404, detail="Tag not found.")
    old_name = old_tag["name"]
    await db.photo_tags.update_one({"id": tag_id}, {"$set": {"name": name}})
    if old_name != name:
        await db.photos.update_many({"tags": old_name}, {"$set": {"tags.$[elem]": name}}, array_filters=[{"elem": old_name}])
    return {"id": tag_id, "name": name}

@api_router.delete("/photo-tags/{tag_id}")
async def delete_photo_tag(tag_id: str, request: Request):
    user = await get_current_user(request)
    require_role(user, ["admin", "editor"])
    tag = await db.photo_tags.find_one({"id": tag_id})
    if not tag:
        raise HTTPException(status_code=404, detail="Tag not found.")
    await db.photos.update_many({"tags": tag["name"]}, {"$pull": {"tags": tag["name"]}})
    await db.photo_tags.delete_one({"id": tag_id})
    return {"message": "Tag deleted."}

# ── Photo Endpoints ──────────────────────────────────────────────────
@api_router.get("/photos")
async def list_photos():
    photos = await db.photos.find({"is_deleted": False}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return {"photos": photos}

@api_router.post("/photos/upload")
async def upload_photo(
    request: Request,
    file: UploadFile = File(...),
    title: str = Form(""),
    description: str = Form(""),
    cutline: str = Form(""),
    alt_text: str = Form(""),
    tags: str = Form("")
):
    await get_current_user(request)
    ext = file.filename.split(".")[-1] if "." in file.filename else "bin"
    storage_path = f"{APP_NAME}/photos/{uuid.uuid4()}.{ext}"
    data = await file.read()
    result = put_object(storage_path, data, file.content_type or "application/octet-stream")
    photo_id = str(uuid.uuid4())
    tag_list = [t.strip() for t in tags.split(",") if t.strip()] if tags else []
    doc = {
        "id": photo_id,
        "storage_path": result["path"],
        "original_filename": file.filename,
        "content_type": file.content_type or "application/octet-stream",
        "title": title or file.filename,
        "description": description,
        "cutline": cutline,
        "alt_text": alt_text,
        "tags": tag_list,
        "size": result.get("size", len(data)),
        "is_deleted": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.photos.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.get("/photos/{photo_id}/file")
async def serve_photo(photo_id: str):
    record = await db.photos.find_one({"id": photo_id, "is_deleted": False}, {"_id": 0})
    if not record:
        raise HTTPException(status_code=404, detail="Photo not found")
    try:
        data, content_type = get_object(record["storage_path"])
        return Response(content=data, media_type=record.get("content_type", content_type), headers={"Cache-Control": "public, max-age=86400"})
    except Exception as e:
        logger.error(f"Error serving photo {photo_id}: {e}")
        raise HTTPException(status_code=500, detail="Error serving photo")

@api_router.put("/photos/{photo_id}")
async def update_photo(photo_id: str, request: Request):
    user = await get_current_user(request)
    require_role(user, ["admin", "editor"])
    body = await request.json()
    update = {}
    for field in ["title", "description", "cutline", "alt_text"]:
        if field in body:
            update[field] = body[field]
    if "tags" in body:
        update["tags"] = body["tags"] if isinstance(body["tags"], list) else []
    if not update:
        raise HTTPException(status_code=400, detail="No fields to update")
    result = await db.photos.update_one({"id": photo_id, "is_deleted": False}, {"$set": update})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Photo not found")
    photo = await db.photos.find_one({"id": photo_id}, {"_id": 0})
    return photo

@api_router.delete("/photos/{photo_id}")
async def delete_photo(photo_id: str, request: Request):
    user = await get_current_user(request)
    require_role(user, ["admin", "editor"])
    result = await db.photos.update_one({"id": photo_id}, {"$set": {"is_deleted": True}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Photo not found")
    return {"message": "Photo deleted"}

# ── Resource Endpoints ───────────────────────────────────────────────
@api_router.get("/resources")
async def list_resources():
    resources = await db.resources.find({}, {"_id": 0}).sort("order", 1).to_list(100)
    return {"resources": resources}

@api_router.post("/resources")
async def create_resource(data: ResourceInput, request: Request):
    user = await get_current_user(request)
    require_role(user, ["admin", "editor"])
    doc = {
        "id": str(uuid.uuid4()),
        "title": data.title, "url": data.url, "description": data.description,
        "thumbnail_photo_id": data.thumbnail_photo_id, "order": data.order,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.resources.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.put("/resources/{resource_id}")
async def update_resource(resource_id: str, data: ResourceInput, request: Request):
    user = await get_current_user(request)
    require_role(user, ["admin", "editor"])
    update = {"title": data.title, "url": data.url, "description": data.description,
              "thumbnail_photo_id": data.thumbnail_photo_id, "order": data.order}
    result = await db.resources.update_one({"id": resource_id}, {"$set": update})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Resource not found")
    resource = await db.resources.find_one({"id": resource_id}, {"_id": 0})
    return resource

@api_router.delete("/resources/{resource_id}")
async def delete_resource(resource_id: str, request: Request):
    user = await get_current_user(request)
    require_role(user, ["admin", "editor"])
    result = await db.resources.delete_one({"id": resource_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Resource not found")
    return {"message": "Resource deleted"}

# ── Contact Endpoints ────────────────────────────────────────────────
@api_router.post("/contacts")
async def submit_contact(data: ContactInput):
    doc = {
        "id": str(uuid.uuid4()),
        "name": data.name, "phone": data.phone, "message": data.message,
        "read": False, "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.contacts.insert_one(doc)
    doc.pop("_id", None)
    if CONTACT_NOTIFY_EMAIL:
        phone_line = f"<p style='color: #5C5C66; font-size: 14px;'><strong>Phone:</strong> {data.phone}</p>" if data.phone else ""
        send_email(
            CONTACT_NOTIFY_EMAIL,
            f"New Contact Message from {data.name}",
            f"""<div style="font-family: 'Outfit', Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 32px;">
              <h2 style="color: #2E2E33; font-family: 'Merriweather', Georgia, serif; margin-bottom: 16px;">New Contact Message</h2>
              <div style="background: #F5F5F7; border-radius: 12px; padding: 20px; margin-bottom: 20px;">
                <p style="color: #5C5C66; font-size: 14px; margin: 0 0 8px;"><strong>From:</strong> {data.name}</p>
                {phone_line}
                <p style="color: #5C5C66; font-size: 14px; margin: 0 0 8px;"><strong>Received:</strong> {datetime.now(timezone.utc).strftime('%B %d, %Y at %I:%M %p')} UTC</p>
              </div>
              <div style="background: white; border: 1px solid #D1D1D6; border-radius: 12px; padding: 20px;">
                <p style="color: #2E2E33; font-size: 15px; line-height: 1.6; white-space: pre-wrap;">{data.message}</p>
              </div>
              <hr style="border: none; border-top: 1px solid #D1D1D6; margin: 24px 0;" />
              <p style="color: #9A9AA0; font-size: 12px;">This message was submitted via the Contact Brad page on your website.</p>
            </div>"""
        )
    return {"message": "Message sent successfully", "id": doc["id"]}

@api_router.get("/contacts")
async def list_contacts(request: Request):
    await get_current_user(request)
    contacts = await db.contacts.find({}, {"_id": 0}).sort("created_at", -1).to_list(200)
    total = await db.contacts.count_documents({})
    unread = await db.contacts.count_documents({"read": False})
    return {"contacts": contacts, "total": total, "unread": unread}

@api_router.put("/contacts/{contact_id}/read")
async def mark_contact_read(contact_id: str, request: Request):
    await get_current_user(request)
    result = await db.contacts.update_one({"id": contact_id}, {"$set": {"read": True}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Contact not found")
    return {"message": "Marked as read"}

# ── Site Settings Endpoints ──────────────────────────────────────────
@api_router.get("/settings")
async def get_settings():
    settings = await db.site_settings.find_one({"id": "main"}, {"_id": 0})
    if not settings:
        return {}
    return settings

@api_router.put("/settings")
async def update_settings(data: SiteSettingsInput, request: Request):
    user = await get_current_user(request)
    require_role(user, ["admin", "editor"])
    update = {}
    for field, value in data.model_dump(exclude_none=True).items():
        update[field] = value
    update["updated_at"] = datetime.now(timezone.utc).isoformat()
    await db.site_settings.update_one({"id": "main"}, {"$set": update}, upsert=True)
    settings = await db.site_settings.find_one({"id": "main"}, {"_id": 0})
    return settings

# ── Tags Endpoint ────────────────────────────────────────────────────
BLOG_TAGS = ["City Events", "City Accomplishments", "What's Next", "Geneva Citizens", "Geneva Businesses", "General"]

@api_router.get("/tags")
async def get_tags():
    return {"tags": BLOG_TAGS}

# ── Dashboard Stats ──────────────────────────────────────────────────
@api_router.get("/admin/stats")
async def get_admin_stats(request: Request):
    await get_current_user(request)
    blogs = await db.blogs.count_documents({})
    events = await db.events.count_documents({})
    photos = await db.photos.count_documents({"is_deleted": False})
    contacts = await db.contacts.count_documents({})
    unread = await db.contacts.count_documents({"read": False})
    galleries = await db.galleries.count_documents({})
    resources = await db.resources.count_documents({})
    return {"blogs": blogs, "events": events, "photos": photos, "contacts": contacts, "unread_contacts": unread, "galleries": galleries, "resources": resources}

# ── Health Check ─────────────────────────────────────────────────────
@api_router.get("/")
async def root():
    return {"message": "Councilman Brad MacMichael API", "status": "ok"}

# ── Include Router & Middleware ──────────────────────────────────────
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Startup Helpers ───────────────────────────────────────────────────
async def create_indexes():
    """Create MongoDB indexes for all collections."""
    await db.users.create_index("email", unique=True)
    await db.blogs.create_index("id", unique=True)
    await db.events.create_index("id", unique=True)
    await db.galleries.create_index("id", unique=True)
    await db.photos.create_index("id", unique=True)
    await db.resources.create_index("id", unique=True)
    await db.contacts.create_index("id", unique=True)
    await db.password_reset_tokens.create_index("token", unique=True)

async def seed_admin():
    """Seed or update admin user from environment variables."""
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@example.com")
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing = await db.users.find_one({"email": admin_email})
    if existing is None:
        await db.users.insert_one({
            "email": admin_email, "password_hash": hash_password(admin_password),
            "name": "Admin", "role": "admin", "created_at": datetime.now(timezone.utc).isoformat()
        })
        logger.info(f"Admin user seeded: {admin_email}")
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one({"email": admin_email}, {"$set": {"password_hash": hash_password(admin_password)}})
        logger.info("Admin password updated")

async def seed_blogs():
    """Seed sample blog posts if collection is empty."""
    if await db.blogs.count_documents({}) > 0:
        return
    now = datetime.now(timezone.utc)
    blogs = [
        {
            "id": str(uuid.uuid4()), "title": "Welcome to Geneva: A Community Update",
            "content": "<p>Nose of ripe cherries and cedar, on the palate a full-bodied warmth of community spirit. Geneva continues to grow and thrive, much like a fine vintage reaching its peak. Our downtown has seen remarkable improvements this season, with new businesses opening their doors and long-standing establishments finding renewed energy.</p><p>The city council has been working diligently on infrastructure improvements that will benefit residents for years to come. From road repairs to park enhancements, every project is aimed at making Geneva the best place to call home.</p><p>I invite you to stay connected and share your thoughts on how we can continue to improve our beloved community.</p>",
            "excerpt": "Geneva continues to grow and thrive. Our downtown has seen remarkable improvements this season.",
            "tags": ["General"], "featured_image": None, "gallery_id": None, "published": True,
            "created_at": (now - timedelta(days=2)).isoformat(), "updated_at": (now - timedelta(days=2)).isoformat()
        },
        {
            "id": str(uuid.uuid4()), "title": "Downtown Revitalization: Phase One Complete",
            "content": "<p>Like a well-aged Bordeaux, good things take time. Phase one of our downtown revitalization project has reached completion, and the results speak for themselves. New sidewalks, updated lighting, and beautified storefronts are transforming the heart of Geneva.</p><p>The project, which began last spring, involved collaboration between city officials, local business owners, and community volunteers. The tannins of hard work have mellowed into something truly beautiful.</p><h2>What's Been Accomplished</h2><ul><li>12 blocks of new sidewalks installed</li><li>Energy-efficient LED street lighting throughout downtown</li><li>New planters and seating areas along Main Street</li><li>Restored historic facades on 8 buildings</li></ul>",
            "excerpt": "Phase one of our downtown revitalization project has reached completion with new sidewalks, lighting, and beautified storefronts.",
            "tags": ["City Accomplishments"], "featured_image": None, "gallery_id": None, "published": True,
            "created_at": (now - timedelta(days=5)).isoformat(), "updated_at": (now - timedelta(days=5)).isoformat()
        },
        {
            "id": str(uuid.uuid4()), "title": "Summer Events Coming to Geneva",
            "content": "<p>The bouquet of summer is in the air, and Geneva has a full calendar of events to celebrate. From community festivals to outdoor concerts, there is something for every palate this season.</p><h2>Upcoming Highlights</h2><p>The annual Geneva Grape Jamboree returns bigger and better than ever. This year features expanded food vendor areas, a new craft market, and entertainment that pairs perfectly with our community spirit.</p><p>Mark your calendars and bring your family. These events are the vintage moments that make Geneva special.</p>",
            "excerpt": "Geneva has a full calendar of summer events. From community festivals to outdoor concerts, something for everyone.",
            "tags": ["City Events", "What's Next"], "featured_image": None, "gallery_id": None, "published": True,
            "created_at": (now - timedelta(days=8)).isoformat(), "updated_at": (now - timedelta(days=8)).isoformat()
        }
    ]
    await db.blogs.insert_many(blogs)
    logger.info("Sample blogs seeded")

async def seed_events():
    """Seed sample events if collection is empty."""
    if await db.events.count_documents({}) > 0:
        return
    now = datetime.now(timezone.utc)
    events = [
        {"id": str(uuid.uuid4()), "title": "City Council Meeting", "date": (now + timedelta(days=7)).strftime("%Y-%m-%d"), "time": "7:00 PM", "location": "Geneva City Hall, 44 N. Forest St.", "details": "<p>Regular city council meeting. Open to the public. Agenda includes discussion on the parks improvement plan and budget review for Q3.</p>", "image_url": None, "created_at": now.isoformat()},
        {"id": str(uuid.uuid4()), "title": "Community Park Cleanup Day", "date": (now + timedelta(days=14)).strftime("%Y-%m-%d"), "time": "9:00 AM - 12:00 PM", "location": "Geneva Township Park", "details": "<p>Join your neighbors for a morning of park beautification. Gloves and bags provided. Light refreshments will be served. All ages welcome!</p>", "image_url": None, "created_at": now.isoformat()},
        {"id": str(uuid.uuid4()), "title": "Geneva Grape Jamboree", "date": (now + timedelta(days=30)).strftime("%Y-%m-%d"), "time": "10:00 AM - 9:00 PM", "location": "Downtown Geneva", "details": "<p>Annual celebration of Geneva's grape heritage. Featuring live music, food vendors, craft market, grape stomping, and family activities throughout the day.</p>", "image_url": None, "created_at": now.isoformat()},
    ]
    await db.events.insert_many(events)
    logger.info("Sample events seeded")

async def seed_resources():
    """Seed sample resources if collection is empty."""
    if await db.resources.count_documents({}) > 0:
        return
    now_iso = datetime.now(timezone.utc).isoformat()
    resources = [
        {"id": str(uuid.uuid4()), "title": "City of Geneva Official Website", "url": "https://www.genevaohio.gov", "description": "Official city government website with meeting agendas, ordinances, and municipal services.", "thumbnail_photo_id": None, "order": 1, "created_at": now_iso},
        {"id": str(uuid.uuid4()), "title": "Geneva Area Chamber of Commerce", "url": "https://www.genevachamber.org", "description": "Supporting local businesses and economic development in the Geneva area.", "thumbnail_photo_id": None, "order": 2, "created_at": now_iso},
        {"id": str(uuid.uuid4()), "title": "Ashtabula County", "url": "https://www.ashtabulacounty.us", "description": "Ashtabula County government services and information.", "thumbnail_photo_id": None, "order": 3, "created_at": now_iso},
    ]
    await db.resources.insert_many(resources)
    logger.info("Sample resources seeded")

def _default_hero_images():
    """Generate default hero images with IDs."""
    ids = [str(uuid.uuid4()) for _ in range(4)]
    images = [
        {"id": ids[0], "url": "https://images.unsplash.com/photo-1745928174599-8d3f6faf25c1?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMjh8MHwxfHNlYXJjaHwzfHxzbWFsbCUyMHRvd24lMjBvaGlvJTIwc3RyZWV0fGVufDB8fHx8MTc3NTg3ODg1NXww&ixlib=rb-4.1.0&q=85", "title": "Geneva Main Street"},
        {"id": ids[1], "url": "https://images.unsplash.com/photo-1641496281804-3d8c436d43e0?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMjh8MHwxfHNlYXJjaHw0fHxzbWFsbCUyMHRvd24lMjBvaGlvJTIwc3RyZWV0fGVufDB8fHx8MTc3NTg3ODg1NXww&ixlib=rb-4.1.0&q=85", "title": "Geneva Downtown"},
        {"id": ids[2], "url": "https://images.unsplash.com/photo-1654868537177-86c35bb6b226?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA4Mzl8MHwxfHNlYXJjaHwxfHxjb21tdW5pdHklMjBldmVudCUyMHBlb3BsZXxlbnwwfHx8fDE3NzU4Nzg4NTV8MA&ixlib=rb-4.1.0&q=85", "title": "Community Gathering"},
        {"id": ids[3], "url": "https://images.unsplash.com/photo-1761250027507-c0be614c0254?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA4Mzl8MHwxfHNlYXJjaHwzfHxjb21tdW5pdHklMjBldmVudCUyMHBlb3BsZXxlbnwwfHx8fDE3NzU4Nzg4NTV8MA&ixlib=rb-4.1.0&q=85", "title": "Town Hall Meeting"}
    ]
    heroes = {"home": ids[0], "about": ids[1], "blog": None, "events": ids[2], "resources": None, "photos": None, "contact": ids[3]}
    return images, heroes

def _default_page_content():
    """Return default CMS page content."""
    return {
        "about_content": "<p>Brad MacMichael has served the citizens of Geneva, Ohio as a City Councilman with dedication and a deep love for the community. Born and raised in Ashtabula County, Brad brings a genuine understanding of the values and needs that define small-town life.</p><p>With a background in community service and local governance, Brad focuses on practical solutions that improve everyday life for Geneva residents. From infrastructure improvements to supporting local businesses, his approach is rooted in listening, collaboration, and follow-through.</p><p>When not serving on the council, Brad enjoys exploring Geneva's beautiful parks, supporting local wineries, and spending time with family. He believes that the strength of a community lies in the connections between its people.</p>",
        "about_image_url": "https://images.unsplash.com/photo-1641496281804-3d8c436d43e0?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMjh8MHwxfHNlYXJjaHw0fHxzbWFsbCUyMHRvd24lMjBvaGlvJTIwc3RyZWV0fGVufDB8fHx8MTc3NTg3ODg1NXww&ixlib=rb-4.1.0&q=85",
        "events_intro": "<p>Stay informed about upcoming events in Geneva. From city council meetings to community celebrations, there is always something happening in our vibrant town.</p>",
        "resources_intro": "<p>A collection of useful links and resources for Geneva residents. These organizations and websites serve our community in various capacities.</p>",
        "contact_text": "<p>I want to hear from you. Whether you have a question, concern, or idea for our community, please do not hesitate to reach out. Your voice matters in shaping the future of Geneva.</p>",
        "contact_image_url": "https://images.unsplash.com/photo-1654868537177-86c35bb6b226?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA4Mzl8MHwxfHNlYXJjaHwxfHxjb21tdW5pdHklMjBldmVudCUyMHBlb3BsZXxlbnwwfHx8fDE3NzU4Nzg4NTV8MA&ixlib=rb-4.1.0&q=85",
        "contact_phone": "(440) 555-0100",
        "welcome_heading": "Welcome to Geneva",
        "welcome_content": "<p>Nestled in the heart of Ohio's wine country, Geneva is a community rich in heritage, natural beauty, and boundless potential. As your City Councilman, I'm committed to preserving what makes our town special while championing the growth that will carry us into the future.</p><p>From our world-class vineyards to our historic covered bridges, from our dedicated small business owners to the families who call Geneva home — this is a place worth fighting for. I invite you to explore this site, stay connected, and join me in building a stronger Geneva.</p>",
        "welcome_image_url": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?crop=entropy&cs=srgb&fm=jpg&q=85&w=600",
        "welcome_button_text": "Learn More About Brad",
        "welcome_button_link": "/about",
    }

async def seed_site_settings():
    """Seed default site settings if not present."""
    if await db.site_settings.find_one({"id": "main"}):
        return
    hero_images, page_heroes = _default_hero_images()
    doc = {"id": "main", "hero_images": hero_images, "page_heroes": page_heroes, "updated_at": datetime.now(timezone.utc).isoformat()}
    doc.update(_default_page_content())
    await db.site_settings.insert_one(doc)
    logger.info("Default site settings seeded")

def _ensure_hero_ids(hero_images: list):
    """Ensure all hero image entries have unique IDs."""
    for img in hero_images:
        if "id" not in img:
            img["id"] = str(uuid.uuid4())

def _add_stock_heroes(hero_images: list):
    """Add missing stock hero images to the list."""
    stock = {
        "https://images.unsplash.com/photo-1641496281804-3d8c436d43e0": "Geneva Downtown",
        "https://images.unsplash.com/photo-1654868537177-86c35bb6b226": "Community Gathering",
        "https://images.unsplash.com/photo-1761250027507-c0be614c0254": "Town Hall Meeting",
    }
    existing_urls = {img["url"][:60] for img in hero_images}
    for url_prefix, title in stock.items():
        if not any(url_prefix in eu for eu in existing_urls):
            hero_images.append({"id": str(uuid.uuid4()), "url": url_prefix + "?crop=entropy&cs=srgb&fm=jpg&q=85", "title": title})

def _build_page_hero_assignments(hero_ids: list) -> dict:
    """Build default page-to-hero assignments from available hero IDs."""
    return {
        "home": hero_ids[0] if hero_ids else None,
        "about": hero_ids[1] if len(hero_ids) > 1 else None,
        "blog": None,
        "events": hero_ids[2] if len(hero_ids) > 2 else None,
        "resources": None, "photos": None,
        "contact": hero_ids[3] if len(hero_ids) > 3 else None,
    }

async def migrate_hero_format():
    """Migrate existing settings to new hero image format if needed."""
    existing = await db.site_settings.find_one({"id": "main"})
    if not existing or "page_heroes" in existing:
        return
    hero_images = existing.get("hero_images", [])
    _ensure_hero_ids(hero_images)
    _add_stock_heroes(hero_images)
    page_heroes = _build_page_hero_assignments([img["id"] for img in hero_images])
    await db.site_settings.update_one({"id": "main"}, {"$set": {"hero_images": hero_images, "page_heroes": page_heroes}})
    logger.info("Migrated site settings to new hero image format")

async def migrate_welcome_widget():
    """Add welcome widget defaults if missing from existing settings."""
    existing = await db.site_settings.find_one({"id": "main"})
    if not existing or "welcome_heading" in existing:
        return
    defaults = {k: v for k, v in _default_page_content().items() if k.startswith("welcome_")}
    await db.site_settings.update_one({"id": "main"}, {"$set": defaults})
    logger.info("Migrated: added welcome widget defaults")

def init_object_storage():
    """Initialize Emergent Object Storage."""
    try:
        init_storage()
        logger.info("Object storage initialized")
    except Exception as e:
        logger.error(f"Object storage init failed: {e}")

def write_test_credentials():
    """Write admin credentials to file for testing agents."""
    try:
        os.makedirs("/app/memory", exist_ok=True)
        with open("/app/memory/test_credentials.md", "w") as f:
            f.write("# Test Credentials\n\n")
            f.write(f"## Admin\n- Email: {os.environ.get('ADMIN_EMAIL', 'admin@example.com')}\n")
            f.write(f"- Password: {os.environ.get('ADMIN_PASSWORD', 'admin123')}\n")
            f.write("- Role: admin\n\n")
            f.write("## Auth Endpoints\n- POST /api/auth/login\n- POST /api/auth/logout\n- GET /api/auth/me\n- POST /api/auth/refresh\n")
    except Exception as e:
        logger.error(f"Failed to write test credentials: {e}")

import re as re_module

_ABS_URL_PATTERN = re_module.compile(r'https?://[^/]+(/api/photos/[^"\s<>]+)')
_ABS_URL_HTML_PATTERN = re_module.compile(r'https?://[^/]+(/api/photos/[^"]+)')

def _relativize_hero_images(hero_images: list) -> bool:
    """Convert absolute hero image URLs to relative. Returns True if any changed."""
    changed = False
    for img in hero_images:
        m = _ABS_URL_PATTERN.match(img.get("url", ""))
        if m:
            img["url"] = m.group(1)
            changed = True
    return changed

def _relativize_url_field(value: str) -> str | None:
    """Convert an absolute URL field to relative. Returns new value or None if unchanged."""
    if not value:
        return None
    m = _ABS_URL_PATTERN.match(value)
    return m.group(1) if m else None

def _relativize_html_field(value: str) -> str | None:
    """Convert absolute URLs inside HTML content to relative. Returns new value or None if unchanged."""
    if not value or not _ABS_URL_HTML_PATTERN.search(value):
        return None
    return _ABS_URL_HTML_PATTERN.sub(r'\1', value)

async def migrate_absolute_urls_to_relative():
    """Convert absolute preview/production URLs to relative paths in site_settings."""
    existing = await db.site_settings.find_one({"id": "main"})
    if not existing:
        return
    update = {}
    hero_images = existing.get("hero_images", [])
    if _relativize_hero_images(hero_images):
        update["hero_images"] = hero_images
    for field in ["welcome_image_url", "contact_image_url", "about_image_url"]:
        new_val = _relativize_url_field(existing.get(field, ""))
        if new_val:
            update[field] = new_val
    for field in ["about_content", "contact_text", "events_intro", "resources_intro", "welcome_content"]:
        new_val = _relativize_html_field(existing.get(field, ""))
        if new_val:
            update[field] = new_val
    if update:
        await db.site_settings.update_one({"id": "main"}, {"$set": update})
        logger.info(f"Migrated {len(update)} fields from absolute to relative URLs")

# ── Startup ──────────────────────────────────────────────────────────
@app.on_event("startup")
async def startup():
    await create_indexes()
    await seed_admin()
    await seed_blogs()
    await seed_events()
    await seed_resources()
    await seed_site_settings()
    await migrate_hero_format()
    await migrate_welcome_widget()
    await migrate_absolute_urls_to_relative()
    init_object_storage()
    write_test_credentials()

@app.on_event("shutdown")
async def shutdown():
    client.close()
