# BATTLEWORLD — v2.1.0 (Live 1v1 War Arena & Minimal UI Release)

An interactive 3D planet atlas, playable lore chronicle, daily arcade hub, Iso-8 War Room, and citizen experience for **Earth-15513 (Battleworld)** — packaged as a **100% Zero-Build native ES module** web app deployed on **Cloudflare Pages** (`https://battle-world.pages.dev/`) with `_worker.js` and **Cloudflare D1** (`battleworld-db`).

---

## Architecture & Directory Map (`deploy/`)

Zero Webpack / Vite / Rollup build step — Cloudflare Pages deploys straight from `deploy/` (mirrored to `dhruvbaslas/battleworld` `main`):

- `index.html` — Lean HTML shell, OG/Twitter meta tags, Three.js importmap, 4-Pillar Dock, root modals/sheets
- `styles/main.css` — Responsive glass HUD, 4-Pillar Dock, non-blocking 3-detent Investigation Sheet, Biometric Passport styles, mobile/tablet rules
- `core/`
  - `state.js` — Leaf reactive store (`appStore`, `bus`), safe `localStorage` helpers, `escapeHTML`, `utcDayKey`
  - `api.js` — Leaf centralized `fetch()` wrapper (timeouts, retries on GET, Bearer token, structured errors)
- `data/`
  - `domains.js` — 44 Battleworld domains (coords, Baron, Threat, `regionBelt`, `affinity`, symmetric `neighbors[]`), 12 Factions, 136 Canon `#1` citizens, 12 Collectible Cards, 6 Reward Track milestones, Haversine helpers
  - `story.js` — 8 chronological Chronicle chapters with comic/series citations & Faction POVs
  - `guide.js` — 35-title Watch & Read Order directory (Fast Track, Full Saga, Comics)
  - `relics.js` — 5 Relics with 3-clue plain-English lore, 3-card decode templates, `SIGNAL_BANDS`, daily 3-stop hunt generator
  - `quizzes.js` — **60 Lore Qs**, **184 procedural World Atlas Qs**, **243 Overcharge Qs** (`<= 90` chars), 8 Connections 4×4 puzzles, Daily Dilemmas, Fisher-Yates `shuffleOptions()`, no-repeat queue, guaranteed `50/50`
  - `releases.json` — Versioned release manifest driving Bell/Updates Inbox (and Phase 2 auto-dispatch + Web Push)
- `engine/`
  - `app.js` — Modular runtime orchestrator wiring globe, UI sheets, quizzes, Relic Hunt, Passport, War Room, deep links (`?patch=`, `?war=`, `?relic=`, `?play=daily`, `?dispatch=`, `?duel=`)
  - `globe.js` — Safe anisotropy capping, `PerspectiveCamera.setViewOffset` mobile framing, 3D concentric signal rings
  - `fxPool.js` — Pre-allocated pool (24 reusable Bezier arcs, projectiles & shockwaves)
  - `audio.js` — Web Audio SFX synthesis with mute toggle & `document.hidden` pause
- `ui/`
  - `investigationSheet.js` — Non-blocking 3-detent bottom sheet (`Peek` / `Half` / `Expanded`), `A–Z | Nearest | Region` sort, anti-spoiler Mystery anchor, neighbor chips, two-way Globe↔List sync
  - `play.js` — 4-card Play Pillar + inline Road to Secret Wars strip + Arcade row + **3-Card Artifact Decode** mini-puzzle
  - `warRoom.js` — Daily Global Incursion, Leading Factions Tug-of-War, Active Battlefronts & MVP Citizens
  - `passport.js` — Relic Vault & 12-Card Canon Binder markup helpers with plain unlock hints
  - `explore.js` — Compare & Border Crossing shortest-path helpers
  - `updates.js` — Bell / Updates Inbox reading `data/releases.json`
  - `onboarding.js` — 6-step Spotlight Walkthrough helpers
- `_worker.js` — Cloudflare Pages Advanced Mode API (D1 `DB` binding, session auth, Origin/CORS check, sliding-window rate limits, Census, War, Incursion, Duels, Feedback)
- `sw.js` — Service worker (`battleworld-v2.0.0-p1`) caching app shell & ES modules while strictly bypassing `/api/*`, `/ws/*`, `/admin*`; includes `push` & `notificationclick` listeners
- `_headers` — Hardened CSP (`wss:`, Wikipedia API, CDNs) + `no-cache` for `index.html`, `sw.js`, `data/releases.json`
- `manifest.json`, `icon.svg`, `og-preview.png` — PWA install & rich link previews

---

## Core Navigation (4-Pillar Dock)

1. **Explore** — Clean 3D globe, Search (`⌘K`), Story Chronicle, `⚙ Map` (4 themes, Era Scrubber, 30s Tour), Bell/Updates Inbox, Patch Peek Card (`⤢ Expand`, Lore, Earth Twin, Notes, Radio, Route), Feedback FAB.
2. **Play** — Inline Road to Secret Wars strip + **Daily Mystery**, **Trivia Hub** (Lore + Atlas + `50/50` + `Hint` + `Spot It`), **Daily Dilemma**, **Unified Relic Hunt** (3-Stop Expedition + 3D Signal Rings + 3-Card Decode), **Incursion Interceptor 3D**, **Hero-dle**, **Connections 4×4**, **Watch & Read Order Guide**, **Friend Duels**.
3. **War Room** — Daily Global Incursion, Leading Factions Tug-of-War, Active Battlefronts, MVP Citizens *(Crowdfunded Blueprints & Live 1v1 WebSocket Wars land in Phases 2–3)*.
4. **Passport** — Single unified high-DPI **Biometric Multiverse Passport** (`ID Card` + `Story 9:16`, 4 foil frames, MRZ strip), Visa Stamps (44 realms), **Relic Vault**, **12-Card Canon Binder**, Census Directory, and `⚙ Edit`.

---

## Running Tests & Local Preview

Double-click [`START_LOCAL.bat`](file:///d:/The%20Battle%20World/START_LOCAL.bat) for local static preview, or run the Phase 1 automated suites:

```powershell
# ES module syntax check across all 20 JS files
# Unit & statistical integrity tests (shuffle spread, 50/50, no-repeat queue, zero circular imports)
node "tests/unit/phase1.test.js"

# Multi-device Playwright E2E (1440x900, 390x844, 360x800)
node "tests/e2e/phase1-local.spec.mjs"
```

---

## Release Status
- **v2.0.1 (Live):** Unified auth token (`bw_auth_token_v1`) fixing War Room blueprint funding, Iso-8 & XP wallet strips across Passport/Play/War Room, plain-English Relic Hunt Stop 3 + direct **Open Decode Puzzle** button, and instant notification diagnostics with on-device Test Alert feedback.
- **Phase 2 (Live):** Additive D1 migrations (19 tables, all live citizens preserved), Iso-8 dual-currency economy, crowdfunded Tier 1–3 blueprints, zero-touch auto-bootstrapped VAPID Web Push & Dispatch pop-ups, `/admin` portal (Zero Trust).
- **Phase 3 (`war-worker/` Ready to Bind):** `WarRoomDO` WebSocket Hibernation API, live 1v1 territory wars (Active Intercept, Affinity `1.5×`, 5s Overcharge `2×`), scheduled Cron nudges & weekly recaps.
- **Tests:** Run `node tests/unit/phase1.test.js`, `node tests/unit/phase2.test.js`, `node tests/unit/webpush.test.js`, `node tests/unit/phase3-war.test.js`, `node tests/e2e/verify-4-fixes.spec.mjs`, and `node tests/e2e/live-smoke.spec.mjs`.

---

> Unofficial fan-made interactive atlas. Not affiliated with Marvel Entertainment or The Walt Disney Company.
