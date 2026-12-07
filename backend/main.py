#!/usr/bin/env python3
"""Portfolio API — FastAPI backend for the Edache John Ekoja 3D portfolio.

Serves the static site and a small REST API backed by MongoDB Atlas:

  Public:
    GET  /                      — the portfolio site
    GET  /admin                 — the admin page
    GET  /api/profile           — bio, tech stack, picture URL, etc.
    GET  /api/profile/picture   — the uploaded profile picture bytes
    POST /api/inquiries         — save a contact form submission

  Admin (session cookie after POST /api/admin/login):
    POST /api/admin/login       — sign in
    POST /api/admin/logout      — sign out
    GET  /api/admin/me          — current session check
    PUT  /api/profile           — update bio / tech stack / identity fields
    POST /api/profile/picture   — upload a new profile picture
    GET  /api/inquiries         — read contact submissions

Environment (loaded from ../.env):
    MONGO_URI / MONGO_DB    — Atlas connection string and database name
    ADMIN_USERNAME          — admin login username (default "edache")
    ADMIN_PASSWORD          — admin login password (seeded on first run)
"""

import base64
import os
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import FastAPI, File, Form, HTTPException, Request, Response, UploadFile
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles


try:
    from . import auth
    from .db import admins, db, inquiries, profile, projects, sessions
except ImportError:  # direct run: python3 backend/main.py
    import sys

    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import auth
    from db import admins, db, inquiries, profile, projects, sessions

WEB_ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SESSION_COOKIE = "portfolio_session"
UPLOAD_LIMIT = 5 << 20  # 5 MiB
ALLOWED_IMAGE_TYPES = {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp"}

app = FastAPI(title="Portfolio API")

@app.get("/api/health")
def health_check():
    return {
        "status": "success",
        "message": "Portfolio backend is running"
    }
DEFAULT_PROFILE = {
    "name": "Edache John Ekoja",
    "location": "Nigeria · Abuja",
    "availability": "Available for Q1 freelance & contract work",
    "bio": (
        "I'm Edache John Ekoja, an independent full-stack engineer specializing in "
        "HTML, CSS, JavaScript, Python, Go, MongoDB, MySQL, Docker, and AI automation "
        "with n8n. I partner with founders and product teams to ship solo MVPs, build "
        "intelligent workflow automations, and scale multi-engineer production systems."
    ),
    "tech_stack": [
        {"icon": "HTML", "name": "HTML & CSS", "description": "Semantic, accessible markup, responsive CSS layouts, design systems, and 3D transforms."},
        {"icon": "JS", "name": "JavaScript", "description": "Interactive web apps, React & Node.js platforms, and spatial browser UIs."},
        {"icon": "Py", "name": "Python", "description": "FastAPI services, data pipelines, automation tooling, and backend integrations."},
        {"icon": "Go", "name": "Go", "description": "High-throughput concurrent APIs, workers, and zero-dependency CLI runners."},
        {"icon": "NoSQL", "name": "MongoDB", "description": "Flexible document schemas, aggregation pipelines, and indexed high-volume stores."},
        {"icon": "SQL", "name": "MySQL", "description": "Relational schema design, ACID transactions, indexing, and query optimization."},
        {"icon": "Ops", "name": "Docker", "description": "Containerized services, multi-stage builds, Compose stacks, and reproducible deploys."},
        {"icon": "n8n", "name": "AI Automation (n8n)", "description": "Agentic workflows, webhook orchestrations, and AI-powered business automations."},
    ],
}


DEFAULT_PROJECTS = [
    {
        "id": "girly",
        "category": "solo",
        "badge": "SOLO BUILD",
        "stack": "Python 3.12 · JavaScript · CSS · REST API",
        "title": "Girly — Cycle & Health Companion",
        "description": (
            "A private, reassuring menstrual cycle tracking and health education web app "
            "featuring adaptive Tracker Mode (prediction windows & ovulation estimates) and Learn Mode."
        ),
        "stats": [
            {"value": "2 Modes", "label": "Tracker & Learn flows"},
            {"value": "Python 3.12", "label": "Session REST backend"},
            {"value": "Dual Theme", "label": "Lavender & Plum Dark"},
        ],
        "link": "https://girly-jo6y.onrender.com/",
        "link_label": "Visit Live App",
        "image": "/assets/girly-preview.svg",
        "image_alt": "Girly cycle tracking and health companion web app preview",
        "arch_note": (
            "Python 3.12 origin server with cookie-session authentication (/api/me), paired with a "
            "modular vanilla JavaScript client, custom SVG emblem, and Warm Lavender & Rose CSS "
            "tokens deployed on Render."
        ),
        "order": 1,
    },
    {
        "id": "medbridge",
        "category": "team",
        "badge": "TEAM PROJECT · 5 ENGINEERS",
        "stack": "Python · JavaScript · MongoDB",
        "title": "MedBridge Patient Portal",
        "description": (
            "Multi-clinic telehealth scheduling and EHR sync platform. My role: Backend & API Lead — "
            "owned the real-time slot locking engine, FHIR webhook pipeline, and zero-downtime data migrations."
        ),
        "stats": [
            {"value": "18,400", "label": "Weekly bookings"},
            {"value": "38%", "label": "Faster patient intake"},
            {"value": "5-person", "label": "Cross-functional squad"},
        ],
        "link": "",
        "link_label": "",
        "image": "",
        "image_alt": "MedBridge Patient Portal scheduling interface",
        "arch_note": (
            "Collaborated with 2 frontend engineers, 1 designer, and 1 PM. Authored OpenAPI contracts "
            "in Python/FastAPI, MongoDB slot locks, and CI preview environments."
        ),
        "order": 2,
    },
    {
        "id": "pulseci",
        "category": "solo",
        "badge": "SOLO BUILD",
        "stack": "Go · Python · JavaScript · MongoDB",
        "title": "PulseCI Runner",
        "description": (
            "Lightweight self-hosted CI orchestrator packaged as a single 12MB binary, giving small "
            "engineering teams predictable build times without SaaS runner markups."
        ),
        "stats": [],
        "link": "",
        "link_label": "Ask About Similar Tooling",
        "image": "",
        "image_alt": "PulseCI Runner",
        "arch_note": "",
        "order": 3,
    },
]


def now_rfc3339():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


# ---- seed on first run ----

def seed():
    db.client.admin.command("ping")

    if profile.count_documents({}) == 0:
        DEFAULT_PROFILE["updated_at"] = now_rfc3339()
        profile.insert_one(dict(DEFAULT_PROFILE))

    if projects.count_documents({}) == 0:
        docs = [dict(p) for p in DEFAULT_PROJECTS]
        projects.insert_many(docs)

    if admins.count_documents({}) == 0:
        username = os.environ.get("ADMIN_USERNAME", "edache").strip() or "edache"
        password = os.environ.get("ADMIN_PASSWORD", "changeme-admin")
        salt = auth.random_token(16)
        admins.insert_one(
            {
                "username": username,
                "salt": salt,
                "password_hash": auth.hash_password(password, salt),
                "created_at": now_rfc3339(),
            }
        )

    profile.create_index("updated_at")
    projects.create_index("id", unique=True)
    projects.create_index("order")
    sessions.create_index("token", unique=True)
    # MongoDB TTL index — expired sessions are removed automatically
    sessions.create_index("expires_at", expireAfterSeconds=0)
    inquiries.create_index("created_at")


try:
    seed()
except Exception as err:
    # Don't crash the whole app if Atlas is unreachable (e.g. IP not yet
    # whitelisted, cluster paused). The site still serves; DB-backed
    # endpoints will retry and work once connectivity is restored.
    print("[portfolio] database unavailable at startup:", err)


# ---- helpers ----

def public_profile():
    doc = profile.find_one({}, {"_id": 0}) or dict(DEFAULT_PROFILE)
    doc["picture_url"] = "/api/profile/picture"
    return doc


def admin_for_request(request: Request):
    token = request.cookies.get(SESSION_COOKIE)
    if not token:
        return None
    sess = sessions.find_one({"token": token})
    if not sess:
        return None
    expires = sess.get("expires_at")
    if not isinstance(expires, datetime):
        # legacy session without expiry — sign it out
        sessions.delete_one({"_id": sess["_id"]})
        return None
    if expires < datetime.now(timezone.utc):
        sessions.delete_one({"_id": sess["_id"]})
        return None
    return admins.find_one({"username": sess.get("username")}, {"_id": 0})


def require_admin(request: Request):
    admin = admin_for_request(request)
    if not admin:
        raise HTTPException(status_code=401, detail="not signed in")
    return admin


# ---- public API ----

@app.get("/admin")
def admin_page():
    return FileResponse(os.path.join(WEB_ROOT, "admin.html"))


@app.get("/api/profile")
def api_profile():
    return public_profile()


@app.get("/api/profile/picture")
def api_profile_picture():
    doc = profile.find_one({}, {"picture_data": 1, "picture_type": 1})
    if not doc or not doc.get("picture_data"):
        # fall back to the bundled photo
        path = os.path.join(WEB_ROOT, "assets", "profile.jpg")
        if not os.path.isfile(path):
            # serverless bundles may flatten the directory layout
            path = os.path.join(
                os.path.dirname(os.path.abspath(__file__)), "assets", "profile.jpg"
            )
        if os.path.isfile(path):
            return FileResponse(path, media_type="image/jpeg")
        raise HTTPException(status_code=404, detail="no picture")
    data = base64.b64decode(doc["picture_data"])
    return Response(
        content=data,
        media_type=doc.get("picture_type", "image/jpeg"),
        headers={"Cache-Control": "no-cache"},
    )


@app.post("/api/inquiries")
async def api_inquiries_create(request: Request):
    try:
        body = await request.json()
    except Exception:
        raise HTTPException(status_code=400, detail="invalid JSON body")
    if not isinstance(body, dict):
        raise HTTPException(status_code=400, detail="invalid JSON body")
    name = (body.get("name") or "").strip()[:120]
    email = (body.get("email") or "").strip()[:200]
    scope = (body.get("scope") or "").strip()[:300]
    summary = (body.get("summary") or "").strip()[:5000]
    if not name or not email or "@" not in email:
        raise HTTPException(status_code=400, detail="name and a valid email are required")
    inquiries.insert_one(
        {
            "name": name,
            "email": email,
            "scope": scope or "General Inquiry",
            "summary": summary,
            "created_at": now_rfc3339(),
        }
    )
    return {"ok": True, "message": "Brief received — I'll reply within 24h."}


# ---- admin auth ----

@app.post("/api/admin/login")
async def api_admin_login(request: Request):
    body = await request.json()
    username = (body.get("username") or "").strip().lower()
    password = body.get("password") or ""
    admin = admins.find_one({"username": username})
    if not admin or not auth.verify_password(password, admin.get("salt", ""), admin.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="incorrect username or password")
    token = auth.random_token(32)
    expires_at = datetime.now(timezone.utc) + timedelta(days=14)
    sessions.insert_one(
        {"token": token, "username": admin["username"], "created_at": now_rfc3339(), "expires_at": expires_at}
    )
    response = JSONResponse({"ok": True, "username": admin["username"]})
    response.set_cookie(
        SESSION_COOKIE,
        token,
        httponly=True,
        samesite="lax",
        max_age=60 * 60 * 24 * 14,
    )
    return response


@app.post("/api/admin/logout")
def api_admin_logout(request: Request, response: Response):
    token = request.cookies.get(SESSION_COOKIE)
    if token:
        sessions.delete_one({"token": token})
    response.delete_cookie(SESSION_COOKIE)
    return {"ok": True}


@app.get("/api/admin/me")
def api_admin_me(request: Request):
    admin = admin_for_request(request)
    if not admin:
        raise HTTPException(status_code=401, detail="not signed in")
    return {"ok": True, "username": admin.get("username")}


# ---- admin content management ----

PROFILE_EDITABLE_FIELDS = ("name", "location", "availability", "bio", "tech_stack")


@app.put("/api/profile")
async def api_profile_update(request: Request):
    require_admin(request)
    body = await request.json()
    update = {k: body[k] for k in PROFILE_EDITABLE_FIELDS if k in body}

    if "bio" in update and (not isinstance(update["bio"], str) or len(update["bio"]) > 5000):
        raise HTTPException(status_code=400, detail="bio must be text under 5000 characters")
    if "tech_stack" in update:
        stack = update["tech_stack"]
        if not isinstance(stack, list) or not all(
            isinstance(t, dict) and t.get("name") for t in stack
        ):
            raise HTTPException(status_code=400, detail="tech_stack must be a list of {name, icon?, description?}")
    if "name" in update and not update["name"]:
        raise HTTPException(status_code=400, detail="name cannot be empty")

    if not update:
        raise HTTPException(status_code=400, detail="nothing to update")

    update["updated_at"] = now_rfc3339()
    doc = profile.find_one({})
    if doc:
        profile.update_one({"_id": doc["_id"]}, {"$set": update})
    else:
        profile.insert_one({**dict(DEFAULT_PROFILE), **update})
    return public_profile()


@app.post("/api/profile/picture")
async def api_profile_picture_upload(
    request: Request,
    file: UploadFile = File(...),
):
    require_admin(request)
    content_type = file.content_type or ""
    if content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=400, detail="picture must be a JPG, PNG, or WebP image")
    data = await file.read()
    if len(data) > UPLOAD_LIMIT:
        raise HTTPException(status_code=400, detail="picture must be under 5 MB")
    if not data:
        raise HTTPException(status_code=400, detail="empty file")

    doc = profile.find_one({})
    update = {
        "picture_data": base64.b64encode(data).decode("ascii"),
        "picture_type": content_type,
        "updated_at": now_rfc3339(),
    }
    if doc:
        profile.update_one({"_id": doc["_id"]}, {"$set": update})
    else:
        profile.insert_one({**dict(DEFAULT_PROFILE), **update})
    return {"ok": True, "picture_url": "/api/profile/picture"}


@app.get("/api/inquiries")
def api_inquiries_list(request: Request):
    require_admin(request)
    docs = list(inquiries.find({}, {"_id": 0}).sort("created_at", -1).limit(200))
    return {"inquiries": docs, "count": len(docs)}


# ---- projects management ----

PROJECT_FIELDS = (
    "category", "badge", "stack", "title", "description", "stats",
    "link", "link_label", "image", "image_alt", "arch_note", "order",
)


def validate_project(body, partial=False):
    update = {k: body[k] for k in PROJECT_FIELDS if k in body}
    if "title" in update and not str(update["title"] or "").strip():
        raise HTTPException(status_code=400, detail="title cannot be empty")
    if "category" in update and update["category"] not in ("solo", "team"):
        raise HTTPException(status_code=400, detail="category must be 'solo' or 'team'")
    if "description" in update and len(str(update["description"] or "")) > 5000:
        raise HTTPException(status_code=400, detail="description too long (max 5000 chars)")
    if "stats" in update:
        stats = update["stats"] or []
        if not isinstance(stats, list) or not all(
            isinstance(s, dict) and s.get("value") and s.get("label") for s in stats
        ):
            raise HTTPException(status_code=400, detail="stats must be a list of {value, label}")
        update["stats"] = stats[:3]
    if "link" in update:
        link = str(update["link"] or "").strip()
        if link and not link.startswith(("http://", "https://", "#", "mailto:")):
            raise HTTPException(status_code=400, detail="link must start with http(s)://, # or mailto:")
        update["link"] = link
    if not update and not partial:
        raise HTTPException(status_code=400, detail="nothing to update")
    return update


@app.get("/api/projects")
def api_projects_list():
    docs = list(projects.find({}, {"_id": 0}).sort("order", 1))
    return {"projects": docs, "count": len(docs)}


@app.post("/api/projects")
async def api_projects_create(request: Request):
    require_admin(request)
    body = await request.json()
    update = validate_project(body)
    if "title" not in update or "category" not in update:
        raise HTTPException(status_code=400, detail="title and category are required")
    # unique slug id from the title
    base = "".join(
        c if c.isalnum() else "-" for c in str(body["title"]).lower()
    ).strip("-") or "project"
    doc_id = base
    n = 2
    while projects.find_one({"id": doc_id}):
        doc_id = f"{base}-{n}"
        n += 1
    if "order" not in update:
        last = projects.find_one({}, {"order": 1}, sort=[("order", -1)])
        update["order"] = (last["order"] + 1) if last and "order" in last else 1
    update["id"] = doc_id
    update["updated_at"] = now_rfc3339()
    projects.insert_one(update)
    return projects.find_one({"id": doc_id}, {"_id": 0})


@app.put("/api/projects/{project_id}")
async def api_projects_update(project_id: str, request: Request):
    require_admin(request)
    body = await request.json()
    update = validate_project(body, partial=True)
    if not update:
        raise HTTPException(status_code=400, detail="nothing to update")
    update["updated_at"] = now_rfc3339()
    res = projects.update_one({"id": project_id}, {"$set": update})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="project not found")
    return projects.find_one({"id": project_id}, {"_id": 0})


@app.delete("/api/projects/{project_id}")
def api_projects_delete(project_id: str, request: Request):
    require_admin(request)
    res = projects.delete_one({"id": project_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="project not found")
    return {"ok": True, "deleted": project_id}


# ---- static site ----

class SiteStaticFiles(StaticFiles):
    """Static file server that never exposes server-side files.

    The web root is the repository root, so without this the mount would
    happily serve .env (MongoDB credentials, admin password), the backend
    source, and VCS metadata to anyone who asked.
    """

    BLOCKED_SEGMENTS = {"backend", ".git", ".vercel", "venv", ".venv", "__pycache__"}
    BLOCKED_FILES = {".env", ".gitignore", "pyproject.toml", "requirements.txt"}

    def get_response(self, path: str, scope):
        # Starlette normalizes the mount root "/" to "." — exclude it from
        # the hidden-file check or the site's own root gets blocked.
        parts = [p for p in path.split("/") if p and p != "."]
        if any(p in self.BLOCKED_SEGMENTS or p.startswith(".") for p in parts):
            raise HTTPException(status_code=404, detail="not found")
        if len(parts) == 1 and parts[0] in self.BLOCKED_FILES:
            raise HTTPException(status_code=404, detail="not found")
        return super().get_response(path, scope)


app.mount("/", SiteStaticFiles(directory=WEB_ROOT, html=True), name="site")


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8090)
