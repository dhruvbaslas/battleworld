# BATTLEWORLD — v2.3.0 (Tactical Command, Daily Retention & City HQ Release)

An interactive 3D planet atlas, playable lore chronicle, daily arcade hub, 3-AP Tactical Siege War Room, and citizen experience for **Earth-15513 (Battleworld)** — packaged as a **100% Zero-Build native ES module** web app deployed on **Cloudflare Pages** (`https://battle-world.pages.dev/`) with `_worker.js` and **Cloudflare D1** (`battleworld-db`).

---

## What's New in v2.3.0

- **Daily Retention Loop (`Today's Briefing` in Play Hub):**
  - **7-Day Escalating Supply Drop** (`POST /api/economy/daily-bonus`) + **Streak Freeze** safety net (`POST /api/economy/streak-freeze/buy`).
  - **3 Daily Orders + Commander Chest** (`GET /api/orders`, `POST /api/orders/claim`).
  - **Rolling 72h Global Major Order** shared across all citizens (`GET /api/major-order`).
  - **Server-Validated Iso-8 Payouts Across All 7 Activities** (`Daily Mystery`, `Trivia Hub`, `Daily Dilemma`, `Relic Hunt`, `Hero-dle`, `Connections`, and `Incursion Interceptor 3D`).
- **Tactical Command 5-Round Siege (`ui/siegeArena.js`):**
  - **4 distinct Baron AI archetypes**, deterministic telegraphed intents, **`BREAK!` weak-point** (`+4 AP` next round & cancels enemy turn), **`3 AP/Round`** tactical choices, optional **Overcharge Gambit**, and **Tactical Hold salvage** (≥50% boss damage at Round 5 still pays out).
  - **Shared Multi-Player City Liberation** (`0% → 100%`) so solo players and teams stack wins with zero lockouts.
- **My City HQ & Coordination (`ui/warRoom.js`):**
  - Resident roster, **Rally Directive** editor (`POST /api/city/directive`), Live Feed, Personal **3-Slot Armory** (uniform identical costs in every city + 1-tap refund for partial blueprints), and non-blocking `#todays-crisis-pill` startup.
- **Gameplay & Anti-Spoiler Polish:**
  - Enforced **6-guess cap** in Daily Mystery, fixed **Relic Hunt Stop-1 spoiler leak** & decode hint giveaway, expanded procedural **Connections to 24+ grids**, added **Hero-dle 2-guess clue + pool toggle**, upgraded **Incursion Interceptor 3D** to 3 rifts, and expanded zero-repeat quizzes (**122 Lore + 294 Atlas + 42 shuffled server Overcharge + 21 Dilemmas**) with cross-device D1 sync.
- **`/admin` Dual Auth (Cloudflare Access OR Passcode):**
  - `GET /admin` now renders a clean **Passcode Sign-In screen** (`POST /api/admin/login`, HMAC-SHA256 cookie) alongside Cloudflare Zero Trust JWT verification. Unauthenticated `/api/admin/*` stays fail-closed (`401`/`503`).

---

## Architecture & Directory Map (`deploy/`)

Zero Webpack / Vite / Rollup build step — Cloudflare Pages deploys straight from `deploy/` (mirrored to `dhruvbaslas/battleworld` `main`):

- `index.html` — Lean HTML shell, OG/Twitter meta tags, Three.js importmap, 4-Pillar Dock, root modals/sheets
- `styles/main.css` — Responsive glass HUD, 4-Pillar Dock, non-blocking 3-detent Investigation Sheet, Tactical Siege cards, Biometric Passport, mobile/tablet rules
- `core/` — `state.js`, `api.js`, `economy.js` (Armory catalog, Baron archetypes, uniform costs), `webPush.js`
- `data/` — `domains.js` (44 domains, 12 factions, 136 Canon `#1`), `story.js` (8 chapters), `guide.js` (35 titles), `relics.js`, `quizzes.js` (122 Lore, 294 Atlas, 21 Dilemmas, 24+ procedural Connections), `releases.json`
- `engine/` — `app.js`, `globe.js`, `fxPool.js`, `audio.js`
- `ui/` — `investigationSheet.js`, `play.js`, `siegeArena.js`, `warRoom.js`, `warArena.js`, `warVictoryCard.js`, `passport.js`, `explore.js`, `updates.js`, `onboarding.js`
- `admin.html` — 5-tab Admin Console (Citizens, War Overrides, Announcements/Major Orders, Config, Telemetry)
- `_worker.js` — Cloudflare Pages Advanced Mode API (D1 `DB` binding, session auth, retention/orders/siege/armory/admin/push)
- `sw.js` — Service worker (`battleworld-v2.3.0`) caching shell & ES modules while bypassing `/api/*`, `/ws/*`, `/admin*`
- `_headers`, `manifest.json`, `icon.svg`, `og-preview.png`

Database migrations live in `migrations/` (`002_v2_phase2.sql`, `003_v22_siege_quizzes.sql`, `004_v23_retention_tactical.sql`) — all strictly **additive** (zero data loss for existing citizens).

---

## Core Navigation (4-Pillar Dock)

1. **Explore** — Clean 3D globe, Search (`⌘K`), Story Chronicle, `⚙ Map` (4 themes, Era Scrubber, 30s Tour), Bell/Updates Inbox, Patch Peek Card, Feedback FAB, and non-blocking `#todays-crisis-pill`.
2. **Play** — **Today's Briefing** (Supply Drop, Streak Freeze, 3 Daily Orders + Commander Chest, Major Order) + **Daily Mystery** (6 tries), **Trivia Hub** (416 Qs zero-repeat), **Daily Dilemma** (21 rotating), **Relic Hunt**, **Incursion Interceptor 3D** (3 rifts), **Hero-dle**, **Connections 4×4**, **Watch & Read Order Guide**, **Friend Duels**.
3. **War Room** — Global **72h Major Order**, **My City HQ** (Resident Roster, Rally Directive, Live Feed), **Personal 3-Slot Armory** (uniform costs + Refund Partials), **Tactical Command 5-Round Siege**, **Daily Global Incursion**, Faction Standings & MVPs.
4. **Passport** — Unified high-DPI **Biometric Multiverse Passport** (`ID Card` + `Story 9:16`, 4 foil frames, MRZ strip), Visa Stamps (44 realms), **Relic Vault**, **12-Card Canon Binder**, Census Directory, and `⚙ Edit` (including Alerts & Notifications).

---

## Admin Portal Setup (`/admin`)

`/admin` loads at `https://battle-world.pages.dev/admin`. To unlock the 5 admin tabs:
- **Passcode Login (no Zero Trust needed):** Add a secret environment variable named **`ADMIN_PASSCODE`** (and optionally `ADMIN_SECRET`) in **Cloudflare Dashboard → Pages → `battle-world` → Settings → Variables and Secrets → Production**, then redeploy once.
- **Or Cloudflare Zero Trust:** Enable Access and set `CF_ACCESS_AUD` + `CF_ACCESS_TEAM_DOMAIN`.

---

## Local Verification & Testing

```powershell
# Unit & Worker integration suites (7 suites)
node "tests/unit/phase1.test.js"
node "tests/unit/phase2.test.js"
node "tests/unit/webpush.test.js"
node "tests/unit/phase3-war.test.js"
node "tests/unit/v22-siege-quiz.test.js"
node "tests/unit/v23-retention-tactical.test.js"
node "tests/unit/v23-challenger.test.js"

# Local Playwright E2E (127.0.0.1 + real _worker.js + in-memory SQLite D1)
node "tests/e2e/v23-full.spec.mjs"

# Read-only live production smoke test
node "tests/e2e/live-smoke.spec.mjs"
```

---

> Unofficial fan-made interactive atlas. Not affiliated with Marvel Entertainment or The Walt Disney Company.
