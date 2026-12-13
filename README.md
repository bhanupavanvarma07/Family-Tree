# F@milyTree 🌳

> An interactive, collaborative online family tree maker and genealogy workspace with attached Couple Cards, bilingual English + Telugu relationship discovery, milestone reminders, and installable PWA support.

- **Live Production App:** [https://family-tree-mauve-beta.vercel.app/](https://family-tree-mauve-beta.vercel.app/)
- **Interactive Public Demo:** [https://family-tree-mauve-beta.vercel.app/demo](https://family-tree-mauve-beta.vercel.app/demo)
- **GitHub Repository:** [https://github.com/bhanupavanvarma07/Family-Tree](https://github.com/bhanupavanvarma07/Family-Tree)

---

## Architecture Overview

```mermaid
flowchart LR
  User["Browser / Installed PWA (React + Vite)"] -->|"Bearer Access Token (In-Memory) + HTTPS"| Vercel["Frontend Host (Vercel)"]
  User -->|"HTTPS + Credentials Cookie (Refresh) + X-Requested-With"| API["Express API Server (Render)"]
  API -->|"Mongoose ODM"| DB[("MongoDB Atlas / Local")]
  API -->|"Magic-Byte Validated Images"| Cloud["Cloudinary CDN"]
  API -->|"ID Token Verification"| Google["Google Identity Services"]
```

---

## Core Features

### Interactive Family Tree Canvas
- **Couple Cards & Centered Subtree Layout:** Attached couple nodes place children symmetrically beneath their parents, with horizontal (`LR`) and vertical (`TB`) layout switching and lazy-loaded ELK.js fallback for complex non-tree graphs.
- **Branch Collapsing, Focus Mode & Filters:** Fold branches on any union/single parent, or focus a member to filter **Near**, **Ancestors**, **Descendants**, or **Bloodline**.
- **Cloud-Synced Arranged Positions:** Drag cards to fine-tune placement, lock/fix layout across devices, or auto-align back cleanly.
- **`Cmd + K` / `Ctrl + K` Spotlight Search:** Search across names, occupations, locations, generation numbers, native villages, and heritage fields.

### Genealogy, Bilingual Kinship & Heritage
- **"How Are We Related?" Relationship Finder:** Weighted shortest-path graph traversal computing both **English** and **Romanized Telugu** (*Amma, Nanna, Mama, Atta, Babai, Pinni, Peddanna, Bava, Maridi*, etc.) relationships, including cousin degrees, removals, in-laws, and alternate blood connections.
- **Cultural Heritage & Storytelling:** Optional fields for *Gotra*, *Intiperu*, *Native Village*, native-script name, multi-photo **Memory Albums** (with client-side square face cropping & lightbox), and chronological **Life Timelines**.
- **Duplicate Prevention & Archive:** Smart fuzzy duplicate warnings during **Add / Link Existing** and soft-delete **Archive Trash** for safe restoration.

### Collaboration, Dates & Export
- **Role-Based Access Control (RBAC):** `owner`, `editor`, and `viewer` permissions enforced on every API route.
  - Joining by shared Family ID defaults to least-privilege **Viewer** access (`owner` can promote collaborators anytime).
  - **Suggest-an-Edit Queue:** View-only relatives can submit profile updates for owners/editors to approve or dismiss in one click.
  - **Living Member Privacy:** Backend redacts sensitive PII (`birth year`, `location`, `occupation`, `bio`, `gallery`, `lifeEvents`, heritage fields) on living members for viewers (except a viewer's own claimed profile).
- **Important Dates & Reminders:** Birthdays, wedding anniversaries, and remembrance days drawer with opt-in browser notifications, recurring `.ics` calendar exports, and 1-click WhatsApp wishes.
- **Exports & Backups:** Full-tree PNG posters (`2x` / `3x`), SVG vectors, print-ready PDF views, and **JSON / GEDCOM 5.5.1** backup export & restore.
- **Installable PWA:** Web app manifest + service worker with network-first HTML navigation to prevent stale JS chunk mismatches across deployments.

---

## Tech Stack

- **Frontend:** React 18, Vite 6, React Router 7, Tailwind CSS 3, `@xyflow/react`, `elkjs` (lazy-loaded), `framer-motion`, `three`, `html-to-image`, `lucide-react`
- **Backend:** Node.js, Express 4, Mongoose 8, `jsonwebtoken`, `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, `express-mongo-sanitize`, `multer`, `cloudinary`, `google-auth-library`
- **Testing:** Node built-in test runner (`node --test`) for unit, HTTP security, API concurrency, cycle validation, GEDCOM parsing, relationship resolution, and 250-node layout checks

---

## Project Structure

```text
Family-Tree/
├── client/
│   ├── public/                 # manifest.webmanifest, sw.js, icon.svg, robots.txt, sitemap.xml
│   ├── src/
│   │   ├── components/         # tree/, members/, unions/, collaboration/, landing/, ui/, auth/
│   │   ├── context/            # AuthContext (in-memory access token), ThemeContext
│   │   ├── pages/              # LandingPage, LoginPage, SignupPage, ResetPasswordPage, AcceptInvitePage
│   │   ├── services/           # api.js (single-flight 401 refresh + safe non-JSON error handling)
│   │   └── utils/              # layoutEngine.js, relationshipFinder.js, exportTree.js, gedcom.js, notifications.js, imageUtils.js
│   ├── tests/                  # Automated frontend logic, API client, and layout tests
│   ├── .env.example
│   ├── vercel.json
│   └── package.json
├── server/
│   ├── config/                 # authConfig.js (fail-fast production secrets), db.js, cloudinary.js
│   ├── controllers/            # Auth, Families, Members, Unions, Relationships, Invitations, Activities, Suggestions
│   ├── middleware/             # auth.js, checkRole.js, errorHandler.js, rateLimiter.js
│   ├── models/                 # 9 Mongoose models
│   ├── routes/                 # Express routers (including magic-byte checked uploadRoutes)
│   ├── tests/                  # Automated backend security, cycle validator & isolated DB E2E tests
│   ├── utils/                  # sanitizer.js, logger.js, seedData.js
│   ├── validators/             # cycleValidator.js (DFS/BFS ancestry loop prevention)
│   ├── .env.example
│   └── server.js
├── render.yaml
└── README.md
```

---

## Security & Privacy Highlights

- **In-Memory Access Tokens + Rotating HTTP-Only Cookies:** Frontend stores the short-lived (`15m`) JWT access token strictly in JavaScript memory (`never localStorage`), restoring sessions silently on reload via `POST /api/auth/refresh` backed by a SHA-256 hashed `httpOnly`, `secure`, `SameSite` refresh cookie with rotation and reuse invalidation.
- **Single-Flight Concurrency Control:** Simultaneous `401` responses share one `/api/auth/refresh` flight and retry once cleanly without refresh loops.
- **CSRF & CORS Defense:** Cookie-backed `/refresh` and `/logout` require `X-Requested-With: XMLHttpRequest` (enforcing CORS preflight against exact `CLIENT_URL` origins). Production fails fast if `JWT_SECRET`, `JWT_REFRESH_SECRET`, or `MONGO_URI` is missing or insecure.
- **Input, Injection & Upload Defense:** Strict Content Security Policy (via Helmet and Vercel headers with external `/theme-init.js` so `script-src` avoids `'unsafe-inline'`), payload size limits (`1mb`), Mongo operator sanitization (`express-mongo-sanitize`), script/event-handler sanitization, image magic-byte buffer verification (`JPEG`/`PNG`/`WEBP`/`GIF`), guarded seed script (`seedData.js` blocked in production/Atlas), and tiered endpoint rate limits.

---

## Local Development

### Prerequisites
- **Node.js 22 LTS** (`.nvmrc` pinned to `22`)
- MongoDB running locally or a separate development MongoDB URI

### 1. Configure Environment Variables
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```
Update `server/.env` with your local `MONGO_URI` and random development secrets, and ensure `CLIENT_URL=http://localhost:3000`.

### 2. Start Backend & Frontend
```bash
# Terminal 1 — Backend API (http://localhost:5001)
cd server
npm install
npm run dev

# Terminal 2 — Frontend Client (http://localhost:3000)
cd client
npm install
npm run dev
```

---

## Running Tests & Production Builds

> **Important:** Automated database tests run only when `TEST_MONGO_URI` is explicitly set to a dedicated local/test database (`mongodb+srv://` production URIs are automatically skipped/refused).

```bash
# Backend unit & HTTP security tests
cd server
npm test

# Optional: run isolated DB integration test suite against a local test DB
TEST_MONGO_URI=mongodb://127.0.0.1:27017/familytree_test npm test

# Frontend API, GEDCOM, kinship & 250-member layout tests
cd client
npm test

# Frontend production build check (auto-generates 1200x630 public/og-image.png + Vite dist/)
npm run build

# Playwright end-to-end tests (against isolated TEST_MONGO_URI)
npx --prefix client playwright install --with-deps chromium
TEST_MONGO_URI=mongodb://127.0.0.1:27017/familytree_e2e_test npm --prefix client run test:e2e
```

---

## Database Migrations

Schema backfills are intentionally separated from application startup (`server/scripts/`):
- **Legacy `familyCode` Backfill:**
  ```bash
  # Dry run first
  DRY_RUN=true node server/scripts/backfillFamilyCodes.js
  # Apply safely
  node server/scripts/backfillFamilyCodes.js
  ```
- **Destructive Demo Seeder (`server/utils/seedData.js`):** Blocked automatically in `NODE_ENV=production` or against `mongodb+srv://` Atlas URIs. Requires explicit `ALLOW_DESTRUCTIVE_SEED=true` on local development databases only.

---

## Deployment Guide (Render + Vercel)

### Backend on Render (`render.yaml`)
- **Root Directory:** `server`
- **Build Command:** `npm install`
- **Start Command:** `node server.js`
- **Health Check Path:** `/api/health`
- **Required Environment Variables:**
  - `NODE_ENV=production`
  - `MONGO_URI` (MongoDB Atlas URI)
  - `CLIENT_URL` (Exact deployed frontend origin, e.g. `https://your-app.vercel.app`)
  - `JWT_SECRET` (Strong 32+ char random secret)
  - `JWT_REFRESH_SECRET` (Second strong 32+ char random secret)
  - `COOKIE_SAMESITE=none` (Required when frontend and backend live on different domains so credentialed cross-origin cookies work over HTTPS)
  - Optional: `GOOGLE_CLIENT_ID`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

### Frontend on Vercel (`client/vercel.json`)
- **Root Directory:** `client`
- **Framework Preset:** Vite (`npm run build` -> `dist`)
- **Required Environment Variables:**
  - `VITE_API_URL` (`https://your-render-service.onrender.com/api`)
  - Optional: `VITE_GOOGLE_CLIENT_ID`

### Google Search Console Checklist
1. Once your production domain is finalized, update `<link rel="canonical" href="https://your-domain.com/" />` and Open Graph URLs in `client/index.html`, plus `client/public/robots.txt` and `client/public/sitemap.xml` with your live `https://` domain.
2. Verify ownership in [Google Search Console](https://search.google.com/search-console) via DNS TXT record or HTML tag.
3. Submit `https://your-domain.com/sitemap.xml` and confirm `/tree`, `/login`, `/signup`, and `/invite/*` remain excluded via `robots.txt` and `noindex`.
