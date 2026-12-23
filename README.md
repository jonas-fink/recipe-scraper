# Redukt

Turn a social-media cooking video — or any recipe website — into a clean, structured, editable recipe you own, plan your week with it, shop for it, and cook it step by step.

Paste an Instagram, TikTok, Facebook or YouTube link (or a site like Chefkoch) → the app pulls the caption / recipe data, has an LLM parse it into `{ title, ingredients[], steps[] }`, and hands you an **editable preview**. Nothing is saved until you confirm, so the database never fills with AI guesses. Saved recipes live in your library, can be favorited, given a photo, planned into your week, sent to an aisle-sorted shopping list, cooked in a full-screen cook mode, and published to a community feed.

![Redukt landing page](docs/screenshots/desktop-landing.png)

> Brand & design system guidelines: see [BRAND.md](BRAND.md) (Nachtküche dark design system, logo assets, DACH voice).

---

## Features

### 1. Paste a link, get a recipe

One input, four sources: **Instagram, TikTok, Facebook, YouTube** (caption via yt-dlp) and **any recipe website** (schema.org JSON-LD). Gemini turns the text into a structured recipe with ingredients, steps, category, cook time and servings. The result is an **editable draft** — fix amounts, add or remove rows, then save. Once logged in, the extract field hides behind the **Rezept** button in the top nav so it doesn't eat screen space. On Android the installed PWA shows up in the **share sheet**, so you can share a reel straight into Redukt.

| Editable preview after extraction                                        | Extract from anywhere via the nav                                         |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| ![Editable recipe preview](docs/screenshots/desktop-extract-preview.png) | ![Extract field in the top nav](docs/screenshots/desktop-nav-extract.png) |

### 2. Your library

All saved recipes in one place — search by name or category, filter by category tabs, star favorites and toggle a favorites-only view.

| Desktop                                                  | Mobile                                                                           |
| -------------------------------------------------------- | -------------------------------------------------------------------------------- |
| ![Library desktop](docs/screenshots/desktop-library.png) | <img src="docs/screenshots/mobile-library.png" width="280" alt="Library mobile"> |

### 3. Recipe detail

Read-only by default; the pencil switches into edit mode (fields and delete become active). Upload a photo (Cloudinary), plan the recipe into a day, push all ingredients to the shopping list, or publish it to the community.

| Desktop                                                              | Mobile                                                                                       |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| ![Recipe detail desktop](docs/screenshots/desktop-recipe-detail.png) | <img src="docs/screenshots/mobile-recipe-detail.png" width="280" alt="Recipe detail mobile"> |

### 4. Cook mode

Full-screen, one step at a time with a progress bar and big Zurück / Weiter buttons. Each step lists **only the ingredients it uses** (matched heuristically from the step text), and the **screen stays on** via the Wake Lock API.

| Desktop                                                      | Mobile                                                                               |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| ![Cook mode desktop](docs/screenshots/desktop-cook-mode.png) | <img src="docs/screenshots/mobile-cook-mode.png" width="280" alt="Cook mode mobile"> |

### 5. Meal planner

Week and month views. Add recipes to any day, adjust servings per day (− / +), and send the whole week (or month) to the shopping list with one click — quantities are **scaled to the planned servings**.

| Desktop                                                       | Mobile                                                                                |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| ![Meal planner desktop](docs/screenshots/desktop-planner.png) | <img src="docs/screenshots/mobile-planner.png" width="280" alt="Meal planner mobile"> |

### 6. Shopping list

Adding the same ingredient twice **merges quantities** (when both are numeric). Two views: **own order** with drag & drop (dnd-kit), or **grouped by supermarket aisle** (Obst & Gemüse, Milchprodukte & Eier, Vorrat, …). Aisles are guessed by a multilingual keyword heuristic and can be corrected per item. Items can also be added manually.

| Drag & drop order                                   | Grouped by aisle                                                    | Mobile                                                                              |
| --------------------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| ![Shopping list](docs/screenshots/desktop-cart.png) | ![Shopping list by aisle](docs/screenshots/desktop-cart-aisles.png) | <img src="docs/screenshots/mobile-cart.png" width="240" alt="Shopping list mobile"> |

### 7. Community

Publish recipes to a shared feed. Logged-in users can browse and search it, and copy a recipe into their own library as an independent snapshot.

| Desktop                                                      | Mobile                                                                               |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| ![Community desktop](docs/screenshots/desktop-community.png) | <img src="docs/screenshots/mobile-community.png" width="280" alt="Community mobile"> |

### 8. Mobile-first & installable

Responsive "Nachtküche" dark design with a bottom tab bar on mobile. Installable as a **PWA** (vite-plugin-pwa, auto-update, share target). Impressum, Datenschutz and Kontakt pages are included.

<p>
<img src="docs/screenshots/mobile-landing.png" width="240" alt="Landing mobile">
<img src="docs/screenshots/mobile-library.png" width="240" alt="Library mobile">
<img src="docs/screenshots/mobile-cook-mode.png" width="240" alt="Cook mode mobile">
</p>

---

## Why it exists

Recipe reels are everywhere, but the actual recipe is trapped in a caption you have to scroll, screenshot, and retype. The goal: **one URL in, one structured recipe out**, saved to your own library — without hand-transcribing.

---

## Architecture

```
URL ─▶ Scraper service              ─▶ caption/description text
        ├ video hosts → yt-dlp --dump-json
        └ any other site → schema.org Recipe JSON-LD
                                          │
text ─▶ AI parser service (Gemini)   ─▶ structured recipe (JSON, Zod-validated)
                                          │
recipe ─▶ editable preview (client)  ─▶ POST /recipes (auth) ─▶ MongoDB (scoped to userId)
                                          │
                                       optional: image → Cloudinary, publish → community feed
```

Two packages, one repo:

| Package                  | Stack                                                                                     |
| ------------------------ | ----------------------------------------------------------------------------------------- |
| `redukt-backend` | Express 5, Mongoose 9, Zod 4, TypeScript on native Node (`node --watch --conditions dev`) |
| `redukt-client`  | React 19, Vite 8, Tailwind 4, React Router 8, react-hook-form + Zod                       |

**Design principle — extract does _not_ persist.** `/extract` returns an ephemeral draft. The user edits it, then a separate save call writes it. Keeps the DB free of unconfirmed AI output.

### Backend layout (`src/`)

`routes/ → controllers/ → services/ + models/`, with `schemas/` (Zod) validating at the boundary and `middlewares/` for cross-cutting concerns. Path aliases (`#controllers`, `#services`, …) via `package.json` imports.

- **`services/scraper.ts`** — two paths: video hosts (Instagram, Facebook, TikTok, YouTube) shell out to `yt-dlp --dump-json` for caption/description without a browser; every other http(s) URL is fetched and its schema.org `Recipe` JSON-LD is flattened into text. URLs pointing at private/loopback/link-local hosts are rejected (basic SSRF guard). (Whisper transcription and headless-browser fallbacks are documented for later, not built — deliberate scope.)
- **`services/aiParser.ts`** — Gemini (`@google/genai`) with `responseSchema` for structured output. `GEMINI_API_KEY` accepts a comma-separated list; on a quota error (429 / `RESOURCE_EXHAUSTED`) the next key is tried.
- **`services/cloudinary.ts`** — image upload + deletion. `public_id` is derived deterministically from the stored `secure_url` (we don't store it separately).
- **`services/extractCache.ts`** — `lru-cache` keyed on URL (1-day TTL); identical URLs skip yt-dlp + Gemini entirely.

### Auth & ownership

- **JWT**: short-lived access token (15 min) + rotating refresh token (7 days), stored as a SHA-256 hash in a `RefreshToken` collection, delivered as an HTTP-only cookie. Reuse detection on rotation. bcrypt (cost 12) for passwords.
- `protect` middleware sets `req.userId` / `req.role`; `adminOnly` gates admin routes.
- Every recipe is scoped to `req.userId` — reads, writes, and deletes filter on ownership (404 instead of leaking existence).

### Routes (`/api/v1`)

| Method                        | Route                         | Access                                                      |
| ----------------------------- | ----------------------------- | ----------------------------------------------------------- |
| `POST`                        | `/recipes/extract`            | `protect`, rate-limited, daily cap (`EXTRACT_DAILY_LIMIT`)  |
| `GET`                         | `/recipes/community`          | `protect` (published recipes), cached 60s                   |
| `POST` `GET` `PATCH` `DELETE` | `/recipes` · `/recipes/:id`   | `protect`, scoped to `userId`                               |
| `POST`                        | `/recipes/:id/image`          | `protect` → formidable → Cloudinary                         |
| `GET` `POST` `PUT`            | `/cart`                       | `protect`, scoped to `userId` (add merges quantities)       |
| `GET` `POST` `PATCH` `DELETE` | `/mealplan` · `/mealplan/:id` | `protect`, scoped to `userId`; `GET ?from=&to=` (ISO dates) |
| —                             | `/auth`, `/users`             | login / signup / refresh (rotating), user management        |

All responses use a consistent `{ data: … }` / `{ message: … }` envelope.

### Community & dedup

Published recipes appear in a feed for logged-in users. "Add to my library" creates an **independent snapshot** (its own document, `isPublished: false`) — editing your copy never touches the original. Recipe identity is the `sourceUrl`: the backend returns **409** if you already have that URL, or if publishing would collide with another published recipe's URL. Guards are app-level (no unique index → no migration risk on existing data).

### Client structure (`src/`)

`pages/` (Landing, Library, RecipeDetail, CookMode, Planner, Cart, Community, CommunityDetail, Login, Signup, Legal) composed from `components/`. `AuthContext` holds the token in module state and auto-refreshes on 401. A single `utils/api` helper attaches the JWT and is the only thing `api/*.ts` talks to. `ProtectedRoute` gates `/library`, `/planner`, `/cart` and the full-screen `/library/:id/cook` route (rendered outside the app layout). Pure client logic lives in `utils/`: `aisles.ts` (ingredient → supermarket aisle) and `cook.ts` (ingredients used in a step).

---

## Running it

**Prerequisites:** `yt-dlp` and `ffmpeg` on the host (`brew install yt-dlp ffmpeg`), a reachable MongoDB.

**Backend** — `.env` (see `.env.example`): `MONGO_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CLIENT_URL`, `GEMINI_API_KEY`, `CLOUDINARY_NAME/KEY/SECRET`. `validateEnv()` checks these at boot and `exit(1)`s if any are missing.

```bash
cd redukt-backend && npm install && npm run dev   # node --watch, port 3000
```

Sign-ups are closed unless `SIGNUPS_ENABLED=true`; then register at `/signup` (not linked in the UI).

**Client** — `.env` (see `.env.example`): `VITE_API_URL` (leave empty in dev; Vite proxies `/api` → `localhost:3000`).

```bash
cd redukt-client && npm install && npm run dev
```

Behind a reverse proxy, set `app.set('trust proxy', …)` so rate limiters see the real client IP.

**Tests:** backend uses the native Node test runner — `npm test` (covers the Zod recipe schema, the Cloudinary URL→public_id parser, the scraper incl. JSON-LD extraction, and cart quantity merging). Client heuristics have assert-based self-checks: `node src/utils/aisles.check.ts` and `node src/utils/cook.check.ts`.

---

## Production hardening (already in place)

- In-memory caching on the two expensive routes (`/extract`, `/community`) — Redis upgrade path marked with a `ponytail:` comment.
- Complete rate-limiter coverage: global (300/15min/IP) on `/api`, plus extract, image-upload, and refresh limiters.
- Boot-time env validation (Zod).
- Unified `{ message }` error envelope; central `errorHandler` maps Mongo `11000` → 409 and `CastError` → 400. Express 5's async auto-forwarding let us delete ~16 `try/catch { next(err) }` blocks.

---

## Case study notes (STAR)

Raw material for a STAR write-up. Facts are pulled from the sections above.

- **Situation** — Recipe content lives in social-media reels; the actual recipe is buried in a caption that users screenshot and retype by hand. No tool turned a video URL into a saved, structured recipe you own.
- **Task** — Build a full-stack app that takes a reel URL and produces a clean, editable, persisted recipe with user accounts, images, and optional community sharing — without polluting the DB with unconfirmed AI output, and hardened enough to deploy.
- **Action**
    - Chose a **caption-first scraping ladder** (yt-dlp `--dump-json`, no browser) covering ~80% of reels; explicitly deferred Whisper/headless fallbacks to avoid over-building v1.
    - Fed captions to **Gemini with a `responseSchema`** and validated the result with **Zod** before it ever reached the client.
    - Enforced an **extract-does-not-persist** flow: ephemeral draft → user edits → separate authenticated save, keeping the DB clean.
    - Implemented **JWT auth with rotating refresh tokens + reuse detection**, bcrypt, and per-`userId` ownership scoping on every recipe operation.
    - Added **Cloudinary** image upload/cleanup (deriving `public_id` from the stored URL) and a **community feed** with independent snapshots and `sourceUrl`-based dedup (app-level 409 guards, no risky unique index).
    - **Hardened for deploy**: LRU/module caching on expensive routes, full rate-limiter coverage, boot-time env validation, a unified error envelope, and removal of ~16 redundant try/catch blocks using Express 5 async forwarding.
- **Result** — runs end-to-end: URL → yt-dlp / JSON-LD → Gemini → editable preview → MongoDB, with auth, per-user libraries, favorites, image uploads, a public community feed with dedup, a meal planner with serving-scaled shopping lists, an aisle-grouped drag-and-drop shopping list, a wake-locked cook mode, and an installable mobile-first PWA. Deploy-hardened (caching, rate limits, env validation, ownership isolation). Deliberately scoped to caption-based extraction with documented upgrade paths, so the codebase stays small enough to reason about.
