# Edache John Ekoja — 3D Portfolio

Interactive 3D developer portfolio built on the dark-theme editorial design specification (`Syne`, `DM Sans`, `JetBrains Mono`, Tailwind CSS, and Three.js with an automatic 3D canvas projection fallback).

## Features

- **Ambient 3D WebGL Backdrop** — Full-viewport wireframe icosahedron, orbital ring, and depth particle field reacting to pointer movement and scroll.
- **Interactive 3D Hero Stage** — Pointer-tilted portrait card with `translateZ` depth layers.
- **Primary 3D Stack Cards** — Dedicated spatial cards highlighting **Go**, **Python**, **JavaScript**, and **MongoDB**.
- **3D Tilt Project & Engagement Cards** — Perspective tilt (`[data-tilt-3d]`), Z-depth elevation layers, dynamic cursor spotlight, project category filters, expandable architecture notes, and `mailto:` inquiry brief builder.

## Files

- `index.html` — Responsive portfolio markup, Tailwind tokens, and Three.js CDN script
- `styles.css` — 3D perspective stages, pointer spotlight glare, floating depth keyframes, and reduced-motion/touch fallbacks
- `script.js` — Three.js WebGL scenes + software 3D fallback renderer, pointer tilt physics, project filtering, architecture accordions, scope chips, email copy, mobile navigation, and MongoDB-backed profile/inquiry loading
- `admin.html` + `admin.js` — Admin page: sign in, update profile picture, bio, identity fields, tech stack, and read project inquiries
- `backend/` — FastAPI + MongoDB Atlas API (serves the site, protects admin routes, stores content)
- `tailwind-config.js` — Shared Tailwind design tokens for both pages
- `README.md` — Project overview and local preview instructions

## Admin page

Run the backend (it serves the site *and* the API on one port):

```bash
cd Edache-John-Ekoja-portfolio
pip3 install -r backend/requirements.txt
python3 -m uvicorn backend.main:app --host 0.0.0.0 --port 8090
```

- Site: http://localhost:8090
- Admin: http://localhost:8090/admin

Admin credentials come from `.env` (`ADMIN_USERNAME` / `ADMIN_PASSWORD`, seeded into
MongoDB on first run — change them there and delete the `admins` collection entry to re-seed).
Content (bio, tech stack, picture, inquiries) lives in the MongoDB `portfolio` database,
so updates survive redeploys and restarts.

## Static preview (no database)

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser. The site falls back to the
hardcoded content in `index.html` when the API is unreachable.
