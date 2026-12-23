<div align="center">

<img src="redukt-client/src/assets/redukt-mark.svg" width="72" alt="Redukt logo">

# Redukt

**Turn any cooking reel or recipe website into a recipe you can actually cook.**

Paste a link → get a clean, editable recipe → plan your week, shop for it, cook it step by step.

![React 19](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![Vite 8](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Tailwind 4](https://img.shields.io/badge/Tailwind-4-38bdf8?logo=tailwindcss&logoColor=white)
![Express 5](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_9-47a248?logo=mongodb&logoColor=white)
![Gemini](https://img.shields.io/badge/AI-Gemini-8e75b2?logo=googlegemini&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-installable-5a0fc8?logo=pwa&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-ghcr.io-2496ed?logo=docker&logoColor=white)

<img src="docs/screenshots/desktop-landing.png" alt="Redukt landing page">

</div>

Paste an **Instagram, TikTok, Facebook or YouTube** link (or a recipe site like Chefkoch). Redukt pulls the caption or the page's recipe data, has Gemini parse it into `{ title, ingredients[], steps[] }` and hands you an **editable preview**. Nothing is saved until you confirm, so the database never fills up with AI guesses.

Saved recipes live in your library: favorite them, give them a photo, plan them into your week, send them to an aisle-sorted shopping list, cook them in a full-screen cook mode, and share them with the community, where others can rate them. A chat assistant like Claude can read and write your library over **MCP**.

> Brand & design system: see [BRAND.md](BRAND.md) (Nachtküche dark design system, logo assets, DACH voice). The UI is in German.

---

## Contents

- [Features](#features)
- [Why it exists](#why-it-exists)
- [Architecture](#architecture)
- [Running it locally](#running-it-locally)
- [Self-hosting](#self-hosting)
- [Production hardening](#production-hardening)
- [Case study notes (STAR)](#case-study-notes-star)

---

## Features

### 🔗 Paste a link, get a recipe

One input, two paths: **video hosts** (Instagram, TikTok, Facebook, YouTube) via their caption with yt-dlp, and **any recipe website** via its schema.org JSON-LD. Gemini turns the text into a structured recipe with ingredients, steps, category, cook time and servings.

The result is an **editable draft**: fix amounts, add or remove rows, then save. Ingredients the AI couldn't put a number on are highlighted (_„Menge nicht erkannt — bitte ergänzen“_). The link field is one tap away on every page: on mobile it opens from the raised **+** button in the middle of the floating dock, on desktop from the **Rezept** button in the top nav. On Android the installed PWA appears in the **share sheet**, so you can share a reel straight into Redukt.

<table>
  <tr>
    <td width="62%"><img src="docs/screenshots/desktop-extract-preview.png" alt="Editable recipe preview after extraction"></td>
    <td><img src="docs/screenshots/desktop-nav-extract.png" alt="Link field in the top nav"><br><sub>The link field grows out of the <b>Rezept</b> button in the top nav.</sub></td>
  </tr>
</table>

### 📚 Your library

All saved recipes in one place: search by name or category, filter with category tabs, star favorites and switch to a favorites-only view.

<table>
  <tr>
    <td><img src="docs/screenshots/desktop-library.png" alt="Library on desktop"></td>
    <td width="24%"><img src="docs/screenshots/mobile-library.png" alt="Library on mobile"></td>
  </tr>
</table>

### 🍝 Recipe detail

Read-only by default; the pencil switches into edit mode. Upload a photo (Cloudinary), plan the recipe into a day, push all ingredients to the shopping list, or publish it to the community. On mobile, ingredients and steps sit in tabs.

<table>
  <tr>
    <td><img src="docs/screenshots/desktop-recipe-detail.png" alt="Recipe detail on desktop"></td>
    <td width="24%"><img src="docs/screenshots/mobile-recipe-detail.png" alt="Recipe detail on mobile"></td>
  </tr>
</table>

### 👩‍🍳 Cook mode

Full screen, one step at a time, with a segmented progress bar, big **Zurück / Weiter** buttons and **swipe navigation**. Each step lists **only the ingredients it uses** (matched from the step text), and the **screen stays on** via the Wake Lock API.

<table>
  <tr>
    <td><img src="docs/screenshots/desktop-cook-mode.png" alt="Cook mode on desktop"></td>
    <td width="24%"><img src="docs/screenshots/mobile-cook-mode.png" alt="Cook mode on mobile"></td>
  </tr>
</table>

### 📅 Meal planner

Week and month views. Add recipes to any day, adjust servings per entry (− / +), and send the whole week (or month) to the shopping list in one click, with quantities **scaled to the planned servings**.

<table>
  <tr>
    <td><img src="docs/screenshots/desktop-planner.png" alt="Meal planner on desktop"></td>
    <td width="24%"><img src="docs/screenshots/mobile-planner.png" alt="Meal planner on mobile"></td>
  </tr>
</table>

### 🛒 Shopping list

Adding the same ingredient twice **merges quantities**. Two views: **your own order** with drag & drop (dnd-kit), or **grouped by supermarket aisle** (Obst & Gemüse, Fleisch & Fisch, Milchprodukte & Eier, Vorrat, …). Aisles are guessed by a multilingual keyword heuristic and can be corrected per item. Add items by hand, and undo a deletion from the toast.

<table>
  <tr>
    <td><img src="docs/screenshots/desktop-cart.png" alt="Shopping list in your own order"></td>
    <td><img src="docs/screenshots/desktop-cart-aisles.png" alt="Shopping list grouped by aisle"></td>
    <td width="20%"><img src="docs/screenshots/mobile-cart.png" alt="Shopping list on mobile"></td>
  </tr>
</table>

### 🌍 Community

Publish recipes to a shared feed. Logged-in users can browse and search it, and copy a recipe into their own library as an independent snapshot.

Recipes can be **rated 1–5 stars** on three axes: **Geschmack**, **Schwierigkeit** and **Nährwert**. Each axis is rated on its own, one rating per user (you can change it, but not rate your own recipes). Cards show the taste average, the number of ratings and the cook time.

<table>
  <tr>
    <td><img src="docs/screenshots/desktop-community.png" alt="Community feed on desktop"></td>
    <td width="24%"><img src="docs/screenshots/mobile-community.png" alt="Community feed on mobile"></td>
  </tr>
</table>

### ⚙️ Settings & chat assistant

Under **Einstellungen** (footer link) you can change your email and password, pick one of five **accent colors** (Lime, Cyan, Orange, Pink, Violett, all ≥ 9:1 contrast, stored per device) and create a personal **MCP token**. With it, Claude or another chat assistant can list, read, create and edit recipes in your library, e.g. _„Leg mir ein Rezept für das Curry an, das wir gerade besprochen haben.“_ See [Connecting a chat model](#connecting-a-chat-model-mcp).

### 📱 Mobile-first & installable

Responsive "Nachtküche" dark design with a floating bottom dock on mobile (the recipe button sits raised in the middle), a 3D hero on the landing page (three.js), page-shaped loading skeletons and Sonner toasts. Installable as a **PWA** (vite-plugin-pwa, auto-update, share target). Impressum, Datenschutz and Kontakt pages are included.

<p align="center">
  <img src="docs/screenshots/mobile-landing.png" width="200" alt="Landing page on mobile">
  <img src="docs/screenshots/mobile-library.png" width="200" alt="Library on mobile">
  <img src="docs/screenshots/mobile-recipe-detail.png" width="200" alt="Recipe detail on mobile">
  <img src="docs/screenshots/mobile-cook-mode.png" width="200" alt="Cook mode on mobile">
</p>

---

## Why it exists

Recipe reels are everywhere, but the actual recipe is trapped in a caption you have to scroll, screenshot and retype. The goal: **one URL in, one structured recipe out**, saved to your own library without hand-transcribing.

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

| Package          | Stack                                                                                       |
| ---------------- | ------------------------------------------------------------------------------------------- |
| `redukt-backend` | Express 5, Mongoose 9, Zod 4, `@google/genai`, TypeScript on native Node (`--conditions dev`) |
| `redukt-client`  | React 19, Vite 8, Tailwind 4, React Router 8, react-hook-form + Zod, dnd-kit, Sonner, three.js |

**Design principle: extract does _not_ persist.** `/extract` returns an ephemeral draft. The user edits it, then a separate save call writes it. That keeps the DB free of unconfirmed AI output.

### Backend layout (`src/`)

`routes/ → controllers/ → services/ + models/`, with `schemas/` (Zod) validating at the boundary and `middlewares/` for cross-cutting concerns. Path aliases (`#controllers`, `#services`, …) via `package.json` imports.

- **`services/scraper.ts`**: two paths. Video hosts (Instagram, Facebook, TikTok, YouTube) shell out to `yt-dlp --dump-json` for the caption/description, no browser needed; every other http(s) URL is fetched and its schema.org `Recipe` JSON-LD is flattened into text. URLs pointing at private/loopback/link-local hosts are rejected (SSRF guard). Whisper transcription and headless-browser fallbacks are documented for later, not built (deliberate scope).
- **`services/aiParser.ts`**: Gemini with `responseSchema` for structured output. `GEMINI_API_KEY` accepts a comma-separated list; on a quota error (429 / `RESOURCE_EXHAUSTED`) the next key is tried.
- **`services/cloudinary.ts`**: image upload + deletion. `public_id` is derived from the stored `secure_url` (not stored separately).
- **`services/extractCache.ts`**: `lru-cache` keyed on URL (1-day TTL); identical URLs skip yt-dlp + Gemini entirely.
- **`services/extractBudget.ts`**: daily extraction cap across all users (`EXTRACT_DAILY_LIMIT`, default 50).

### Auth & ownership

- **JWT**: short-lived access token (15 min) + rotating refresh token (7 days), stored as a SHA-256 hash in a `RefreshToken` collection and delivered as an HTTP-only cookie. Reuse detection on rotation; `sameOrigin` CSRF check on the cookie routes. bcrypt (cost 12) for passwords.
- `protect` sets `req.userId` / `req.role`; `adminOnly` gates admin routes.
- Every recipe is scoped to `req.userId`: reads, writes and deletes filter on ownership (404 instead of leaking existence).
- Sign-ups are **closed** unless `SIGNUPS_ENABLED=true`; then register at `/signup` (not linked in the UI).

### Routes (`/api/v1`)

| Method                        | Route                                     | Access                                                      |
| ----------------------------- | ----------------------------------------- | ----------------------------------------------------------- |
| `POST`                        | `/recipes/extract`                        | `protect`, rate-limited, daily cap (`EXTRACT_DAILY_LIMIT`)  |
| `GET`                         | `/recipes/community` · `/community/:id`   | `protect` (published recipes), list cached 60s              |
| `PUT`                         | `/recipes/community/:id/rating`           | `protect`, one rating per user, not on own recipes          |
| `POST` `GET` `PATCH` `DELETE` | `/recipes` · `/recipes/:id`               | `protect`, scoped to `userId`                               |
| `POST`                        | `/recipes/:id/image`                      | `protect` → formidable → Cloudinary                         |
| `POST`                        | `/mcp`                                    | MCP (Streamable HTTP, stateless), personal `rdk_` token     |
| `GET` `POST` `PUT`            | `/cart`                                   | `protect`, scoped to `userId` (add merges quantities)       |
| `GET` `POST` `PATCH` `DELETE` | `/mealplan` · `/mealplan/:id`             | `protect`, scoped to `userId`; `GET ?from=&to=` (ISO dates) |
| —                             | `/auth`, `/user`                          | register / login / refresh (rotating) / logout, email & password change, MCP token (`POST`/`DELETE /auth/mcp-token`), user management |

All responses use a consistent `{ data: … }` / `{ message: … }` envelope.

### Community & dedup

"Add to my library" creates an **independent snapshot** (its own document, `isPublished: false`), so editing your copy never touches the original. Recipe identity is the `sourceUrl`: the backend returns **409** if you already have that URL, or if publishing would collide with another published recipe's URL. Partial unique indexes back the app-level checks, so concurrent requests can't slip through.

Ratings are embedded in the recipe (`select: false`) and only the community endpoints load them; the API returns averages, a count and your own rating, never who rated what. A rating is merged atomically per axis, so a user can't end up with two entries.

### Client structure (`src/`)

`pages/` (Landing, Library, RecipeDetail, CookMode, Planner, Cart, Community, CommunityDetail, Settings, Login, Signup, Legal) composed from `components/`; every page except the landing page is lazy-loaded. `AuthContext` keeps the token in module state and auto-refreshes on 401. A single `utils/api` helper attaches the JWT and is the only thing `api/*.ts` talks to. `ProtectedRoute` gates everything behind login, including the full-screen `/library/:id/cook` route (rendered outside the app layout). The accent color is applied by a small inline script in `index.html` before the first paint (no lime flash), overriding `--color-primary`. Pure client logic lives in `utils/`: `aisles.ts` (ingredient → supermarket aisle) and `cook.ts` (ingredients used in a step).

---

## Running it locally

**Prerequisites:** Node, `yt-dlp` and `ffmpeg` on the host (`brew install yt-dlp ffmpeg`), a reachable MongoDB, a Gemini API key and a Cloudinary account.

**Backend**: create `.env` from `.env.example` (`MONGO_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CLIENT_URL`, `GEMINI_API_KEY`, `CLOUDINARY_NAME/KEY/SECRET`). `validateEnv()` checks these at boot and exits if any are missing.

```bash
cd redukt-backend && npm install && npm run dev   # node --watch, port 3000
```

**Client**: `.env` from `.env.example`. Leave `VITE_API_URL` empty in dev; Vite proxies `/api` → `localhost:3000`.

```bash
cd redukt-client && npm install && npm run dev    # http://localhost:5173
```

Behind a reverse proxy, set `TRUST_PROXY` (number of hops) so the rate limiters see the real client IP.

**Tests:** the backend uses the native Node test runner: `npm test` covers the Zod recipe schema, the Cloudinary URL → `public_id` parser, the scraper incl. JSON-LD extraction, cart quantity merging, and API integration tests against a throwaway `mongod` (incl. ownership, ratings, MCP tools and tokens) (skipped if `mongod` isn't installed). Client heuristics have assert-based self-checks: `node src/utils/aisles.check.ts` and `node src/utils/cook.check.ts`.

---

## Self-hosting

One Docker image serves both the API and the built client from a single origin (`STATIC_DIR`), so no CORS setup is needed. GitHub Actions builds it on every push to `main` and **rebuilds weekly**, because yt-dlp goes stale quickly:

```bash
docker run -d -p 3000:3000 --env-file redukt.env ghcr.io/jonas-fink/redukt:latest
```

`redukt.env` holds the same variables as `redukt-backend/.env.example` (leave out `NODE_ENV` and `PORT`, the image sets them). Set `CLIENT_URL` to the URL you open the app at. The image bundles `yt-dlp` and Node; MongoDB, Gemini and Cloudinary stay external. The instance is private by default: closed sign-ups, a login wall for extraction and the community feed, `noindex` headers and a `robots.txt`.

### Connecting a chat model (MCP)

`POST /api/v1/mcp` is an MCP server with the tools `list_recipes`, `get_recipe`, `create_recipe` and `update_recipe`, scoped to one user. Create a personal token under **Einstellungen → Chat-Assistent** (asks for your password, shown once, replaces the old one, can be revoked). Admins can also create one from the command line:

```bash
npm run mcp-token -- you@example.com                                  # local, in redukt-backend
docker exec <container> node dist/scripts/mcpToken.js you@example.com  # self-hosted
```

Then add `https://<your-instance>/api/v1/mcp` as a remote MCP server in your client, with the header `Authorization: Bearer rdk_…`.

---

## Production hardening

- In-memory caching on the two expensive routes (`/extract`, `/community`), with the Redis upgrade path marked by a `ponytail:` comment.
- Rate limiting everywhere: global (300 / 15 min / IP) on `/api`, plus extract, image-upload, auth and refresh limiters, and a daily extraction cap.
- Boot-time env validation (Zod), SSRF guard in the scraper, request-size limits and security headers.
- Unified `{ message }` error envelope; the central `errorHandler` maps Mongo `11000` → 409 and `CastError` → 400. Express 5's async forwarding let us delete ~16 `try/catch { next(err) }` blocks.

---

## Case study notes (STAR)

Raw material for a STAR write-up. Facts are pulled from the sections above.

- **Situation**: Recipe content lives in social-media reels; the actual recipe is buried in a caption that users screenshot and retype by hand. No tool turned a video URL into a saved, structured recipe you own.
- **Task**: Build a full-stack app that takes a reel URL and produces a clean, editable, persisted recipe with user accounts, images and optional community sharing, without polluting the DB with unconfirmed AI output, and hardened enough to deploy.
- **Action**
    - Chose a **caption-first scraping ladder** (yt-dlp `--dump-json`, no browser) covering ~80% of reels, plus schema.org JSON-LD for recipe sites; explicitly deferred Whisper/headless fallbacks to avoid over-building v1.
    - Fed captions to **Gemini with a `responseSchema`** and validated the result with **Zod** before it ever reached the client.
    - Enforced an **extract-does-not-persist** flow: ephemeral draft → user edits → separate authenticated save, keeping the DB clean.
    - Implemented **JWT auth with rotating refresh tokens + reuse detection**, bcrypt, and per-`userId` ownership scoping on every recipe operation.
    - Added **Cloudinary** image upload/cleanup (deriving `public_id` from the stored URL) and a **community feed** with independent snapshots and `sourceUrl`-based dedup.
    - **Hardened for deploy**: caching on expensive routes, full rate-limiter coverage, a daily extraction cap, boot-time env validation, a unified error envelope; shipped as a single self-hostable Docker image built in CI.
- **Result**: runs end-to-end: URL → yt-dlp / JSON-LD → Gemini → editable preview → MongoDB, with auth, per-user libraries, favorites, image uploads, a community feed with dedup, a meal planner with serving-scaled shopping lists, an aisle-grouped drag-and-drop shopping list, a wake-locked cook mode with swipe navigation, and an installable mobile-first PWA. Deliberately scoped to caption-based extraction with documented upgrade paths, so the codebase stays small enough to reason about.
