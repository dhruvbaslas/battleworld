# BATTLEWORLD — Brutally Honest Deep-Dive Audit, External Research & Re-Plan (v2.3)

**Scope:** Full architectural, gameplay, retention, UX, multiplayer, and security audit of `d:\The Battle World\deploy\` (currently `v2.2.0`), `migrations/`, `war-worker/`, and `tests/`, paired with external game-design research and an actionable redesign that keeps the **zero-build native ES module + Cloudflare Pages `_worker.js` + D1 (`battleworld-db`)** architecture and **100% backwards compatibility with the 14 live D1 citizens across 10 cities (including `blank#1`)**.

---

## Part 1: Brutally Honest Deep-Dive Audit (Grounded in Actual Code)

### 1. Why the Site Feels Like a One-Time Showcase With No Daily Return Hook
The 3D planet rendering (`deploy/engine/app.js`, `deploy/engine/globe.js`), procedural lore (`deploy/data/domains.js`, `deploy/data/story.js`), and Watch Order guide (`deploy/data/guide.js`) create a strong first-session impression—and then the retention loop collapses:

1. **Broken Economy Wiring (`deploy/engine/app.js` vs `deploy/ui/play.js` vs `deploy/_worker.js`):**
   - `deploy/ui/play.js` promises Iso-8 War Currency across all four primary cards: `Daily Mystery (+100 Iso-8)`, `Trivia Hub (+20 / streak)`, `Daily Dilemma (+50 Iso-8)`, and `Relic Hunt (+150 Iso-8)`.
   - Yet a trace of `claimIso8Server()` in `deploy/engine/app.js` (`lines 4332, 4415, 4772`) reveals it is **only called for `relic_hunt` and `invSheet` `mystery`!**
   - `openDilemmaModal()` (`app.js:3501–3525`) **never calls `claimIso8Server('dilemma')`**. Even worse, it ignores the 21-item `DAILY_DILEMMAS` imported from `deploy/data/quizzes.js:1368` (`app.js:8`) and reads a dead 5-item `DILEMMA_BANK` (`app.js:71–77`). Players earn `0 Iso-8` from Daily Dilemma.
   - `advanceQuiz()` (`app.js:698`) and `renderQuizBody()` (`app.js:3164`) **never call `claimIso8Server('trivia_cap')`**, even though `_worker.js:1039–1053` already implements server-side `trivia_cap` payouts (`+20 Iso-8`, `120/day` cap).
   - `openQuizModal('mystery')` (`app.js:3168`, still reachable from Passport's `"Today's 3-Min Loop"` at `app.js:3104`, Command Palette at `app.js:3731`, and `?view=mystery` at `app.js:3898`) is a duplicate legacy UI that also never awards Iso-8.
   - `Hero-dle` (`app.js:5177`), `Connections 4×4` (`app.js:5233`), and `Incursion Interceptor` (`app.js:5416`) only mutate local `Registry.state.xp`, granting **zero server-authoritative Iso-8** and zero daily order progress.
2. **Streaks Are Invisible, Unrewarded, and Punishing (`app.js:615–619`):**
   - `Registry.touchStreak()` only updates a local counter (`state.streak`) without any daily login supply drop, any Streak Freeze safety net, or any surfaced streak HUD in the top bar or Play Hub.
   - If a player misses one day, `streak` silently resets to `1` (`state.lastActiveDay === prevUtcDayKey(day) ? state.streak + 1 : 1`), triggering the "what-the-hell effect" where players stop returning.
3. **Hollow Progression Track (`domains.js` `REWARD_TRACK`, `play.js:24–51`):**
   - The "Road to Secret Wars" bar only displays static text unlocks (`Unlocks: ...`) at XP thresholds. Reaching a milestone grants **no mechanical perk** (no extra Armory discount, no bonus Siege AP/Shield, no daily Iso-8 stipend).
4. **Static Content Exhaustion:**
   - Once a player reads the 8 Story chapters (`story.js`) and clicks through their Watch Order (`guide.js`), those pillars offer zero reason to open them again tomorrow.

---

### 2. Why Core Games Feel Like Button-Clicking, Luck, or Have Unclear Win Conditions

#### A. Battleworld Siege (`deploy/ui/siegeArena.js` + `deploy/_worker.js:607–966`)
1. **Identical 5-Turn Scripted Bosses (`_worker.js:103–109`):**
   - `pickBossIntent(round, bossHp, bossMaxHp)` is hardcoded regardless of which of the 44 Barons you fight: Round 1 is always `'quick'`, Round 2 is always `'heavy'`, Round 3 is `'shield'` only if `< 65%` HP (else `'quick'`), Round 4 is `'heavy'`, Round 5 is `'quick'`. Fighting Doctor Doom feels mechanically identical to fighting Kid Iron Man.
2. **Zero Resource Economy / Repetitive Reflex Bar (`siegeArena.js:82–125`):**
   - There are no Action Points (AP), tactical positioning, or risk-reward trade-offs. `Strike` is free forever; `Guard & Charge` heals `+18 HP`, deals `22+ DMG`, charges `+35%`, AND halves incoming damage; `Overcharge` interrupts combat with a 1-shot trivia popup (`5s`–`7.5s`).
   - Every single round forces the player onto a **1.25s Timing Parry Bar** (`#sg-parry-track`, `siegeArena.js:82–103`), where the client computes `timing = 'perfect'|'block'|'miss'` and sends that string to `/api/siege/parry` (`_worker.js:918`). That is both **client-trusted** (cheatable) and **tedious twitch-tapping** unrelated to Battleworld strategy; if the user hesitates `3.2s`, it auto-submits `'miss'`.
3. **Punishing Loss State:**
   - Losing in Round 4 or 5 awards `0 Iso-8` and `0%` liberation progress (`finalizeSiege`, `_worker.js:688`), wasting a solo player's 3-minute session.

#### B. Live 1v1 War Arena (`deploy/ui/warArena.js` + `deploy/_worker.js:1098–1240` + `war-worker/index.js`)
- **Two Conflicting War Systems:** `app.js:4815–4852` still boots `warArena.init()` (which polls `/api/war/live`) alongside `siegeArena.init()`. `warArena` uses `territory_blueprints` (8 of 9 hidden in `warRoom.js`), whereas `siegeArena` uses `personal_armory` and `sector_liberation`. Meanwhile `finalizeSiege` never writes to `faction_war_events` (`_worker.js:688`), so Siege battles don't even move the Faction Standings bar in War Room unless you separately play Incursion/Relic Hunt!
- Live 1v1 PvP fails when only 1–2 players are online concurrently: declaring war either hits an empty city or gets locked out by the global `live_wars` single-war lock (`_worker.js:1138`).

#### C. Relic Hunt (`app.js:4247–4350`, `deploy/data/relics.js`, `deploy/ui/play.js:167–286`)
1. **Only 5 Relics + Spoiler Sorting Leak:**
   - `app.js:4280` sets `anchorProvider` on Stop 1 (before any scan) to `activeStop` itself! Combined with `sortMode: 'nearest'`, the `investigationSheet.js` list literally sorts the hidden Stop 1 target near the top before the player makes a single guess.
2. **Decode Puzzle Gives Away Answers (`ui/play.js:176–264`):**
   - `openRelicDecodePuzzle()` keeps `correctOrigin = dc.origin[0]`, and if the player guesses wrong (`play.js:252`), it sets `hintUsed = true` and **highlights all 3 correct cards in amber** (`play.js:228`). There is no real deduction.
3. **Duplicate Legacy Relic Decode (`app.js:2342`):**
   - Clicking a 3D relic mesh on the globe still opens the old `#decode-modal` frequency slider (`openDecodeModal`) instead of the unified Relic Hunt experience.

#### D. Daily Mystery (`app.js:4354–4390` & `app.js:581–598`)
- Both `play.js:64` and `app.js:4364` state *"Guess today's hidden realm in 6 tries"*, yet `Registry.submitMysteryGuess()` (`app.js:581`) **never enforces a 6-guess cap**! Players can click cities indefinitely until they win (`m.won = true`).
- And `openQuizModal('mystery')` (`app.js:3168`) duplicates `openDailyMysterySheet()` with a worse `<select>` UI and zero Iso-8 payout.

#### E. Trivia / Quizzes (`deploy/data/quizzes.js`, `app.js:3159–3330`)
- **Procedural Repetition:** `generateProceduralAtlasBank()` (`quizzes.js:1166–1255`) generates **294 fill-in-the-blank templates** across the same 44 realms (`"Which country hosts X?"`, `"Who rules #N Y?"`, `"What primary biome covers #N Y?"`, `"Y rules over which Battleworld realm?"`). Playing more than 1–2 rounds of World Atlas feels robotic and repetitive.
- **No Gameplay Integration & Broken Payout:** `Trivia Hub` neither awards its advertised `+20 Iso-8` (`claimIso8Server('trivia_cap')` missing) nor grants any combat/war advantage for lore mastery.

#### F. Incursion Interceptor 3D (`app.js:5324–5440`), Hero-dle (`app.js:5061`), Connections (`app.js:5218`)
- **Incursion Interceptor** spawns identical crimson spheres at random coordinates (`spawnInterceptorRift`) with zero target prioritization, zero risk/reward choices, and zero Iso-8 payout.
- **Hero-dle** includes all 136 obscure canon characters (`Beak#1`, `MiriamSharpe#1`) with no hint lifeline or mainstream filter, and **Connections** cycles through only 12 static grids (`seed % 12`) with zero Iso-8 payout.

---

### 3. Why Solo Play vs. Multi-Player City Coordination Breaks Down
- **Population Fragmentation (14 Citizens Across 44 Cities):**
  - Live D1 holds **14 citizens across 10 cities** (`QA_REPORT.md:7`). **34 of 44 cities have 0 residents**, and populated cities average **1–2 players**.
  - Yet `migrations/003_v22_siege_quizzes.sql:54` keys `sector_liberation` by `(season_key, target_domain_id, attacking_domain_id)`. Two players in `arachnia` and `manhattan` attacking `doomstadt` **do not even share liberation progress**!
  - Meanwhile `revenge_alerts` (`_worker.js:704`) only notifies `victim_domain_id`, which usually has 0 live players.
- **Missing City & Faction Coordination Primitives:**
  - Players cannot see **who else lives in their city** inside War Room, cannot post or follow a **City Rally Directive** (target + tactical stance), cannot summon an **Allied Citymate Assist** in Siege, and have **no shared Global/Faction Major Order** uniting all 14+ citizens toward one dramatic multi-day objective.

---

### 4. Why Navigation & Onboarding Overwhelm or Fail to Hook Players
- **Duplicate DOM Chrome (`deploy/index.html` + `deploy/styles/main.css:202`):**
  - `index.html` still ships the entire legacy HUD (`#top-dock`, `#quick-chips`, `#bottom-left-hud`, `#bottom-right-hud`, `#era-scrubber-bar`) hidden only via `display: none !important` in `main.css:202`, alongside the v2 shell (`#app-topbar`, `#app-bottom-nav`, `#app-right-fabs`, `#app-incursion-chip`).
  - Additionally, `ui/onboarding.js:4` reads `bw_onboard_tour_done_v1` while older E2E scripts wrote `bw_onboard_done_v2`.
- **Popup Fatigue Before Any Fun:**
  - A new user hits: `Loading Overlay` → `Incursion Explosion` (`startIncursion`) → `Welcome Modal` (`#welcome-modal`) → `6-Step Spotlight Tour` (`#onboard-tour`) → `3-Step Passport Minting + 5-Question Faction Quiz` → `Auto-Dispatch Modal` (`updates.js:235`) → `Web Push Soft Prompt` (`updates.js:295`).
  - There is **zero instant-play hook** (no "Play Today's 60-Second Mission" CTA right away without registering first) and **no Today's Briefing** showing Streak, Daily Orders, and Active Major Order at a glance.

---

### 5. Why `/admin` Returns 401 Without Cloudflare Zero Trust Access
- In `deploy/_worker.js:1521–1525`:
  ```js
  if (url.pathname === '/admin' || url.pathname === '/admin.html') {
    const adm = await verifyAdminAccess(request, env);
    if (!adm.ok) return json({ ok: false, error: 'Admin access denied — Cloudflare Access sign-in required.' }, adm.status);
    return env.ASSETS.fetch(new URL('/admin.html', request.url));
  }
  ```
- `verifyAdminAccess` (`_worker.js:560–591`) checks `Cf-Access-Jwt-Assertion` (only injected when Cloudflare Zero Trust Access protects `/admin*`) or `LOCAL_DEV_ADMIN_BYPASS === '1'` on `127.0.0.1` with `X-Dev-Admin-Token`.
- Consequently, opening `/admin` in a normal browser locally or on Cloudflare Pages without Zero Trust Access configured returns a dead `401` JSON error instead of serving `admin.html` with a secure login form!

---

## Part 2: External Research & Proven Mechanics Applied to Battleworld

| Source / Reference | Proven Mechanic & Why It Works | Direct Application to Battleworld v2.3 |
|---|---|---|
| **Helldivers 2 — Galactic War & Major Orders** ([GamesRadar](https://www.gamesradar.com/games/third-person-shooter/helldivers-2s-galactic-war-explained/), [Helldivers 2 Companion](https://helldiverscompanion.com/)) | **Asynchronous Collective Campaigns:** Every solo or small-squad mission contributes to a single shared Major Order bar with a clear deadline, narrative stakes, and collective Medal/currency payouts—making small player counts feel like a united army. | **Battleworld Major Orders (`major_orders` table):** A 72h/weekly shared campaign across ALL 44 cities (e.g., *"Hold The Shield: 25 collective Siege wins / Incursions"*). Every citizen's wins push one shared progress bar and unlock `+250 Iso-8` + `+1 Conquest Medal` for all contributors. |
| **Clash of Clans — Clan Capital & Raid Weekend** ([Supercell Support](https://support.clashofclans.com/en/articles/9609581), [Clan Capital Overview](https://supercell.com/en/games/clashofclans/blog/news/welcome-to-the-clan-capital/)) | **Shared Progression + Persistent Tag-Team Damage:** Players contribute Capital Gold into shared upgrades, and if Attack 1 damages a district without clearing it, Attack 2 picks up where they left off. | **Shared City Forge & Persistent Sector Liberation:** `sector_liberation` aggregates across `(season_key, target_domain_id)` regardless of attacker home city, and even a high-damage Siege loss (`>= 50%` boss HP dealt) banks `+5%`–`+10%` persistent liberation + Effort Salvage so solo effort is never wasted. |
| **Into the Breach & Slay the Spire — Telegraphed Intent & Block Math** ([Subset Games Design](https://www.youtube.com/watch?v=s3d2i6M9k_Q), [Telegraphed Intent Analysis](https://www.gamedeveloper.com/design/designing-into-the-breach)) | **Perfect Information & Deterministic Mitigation:** Enemies telegraph exact next-turn attacks and damage; players spend limited Action Points (AP) to **Break/Interrupt**, **Block**, or **Counter** with 100% transparent math instead of blind RNG or twitch bars. | **Tactical Command 5-Round Siege:** Replace the client-trusted 1.25s Timing Parry Bar with a **3 AP/Turn Tactical Command** system. Bosses have unique city-archetype move sets and telegraph exact incoming damage + exposed affinity (`Tech/Mystic/Cosmic`). Players spend AP on **Strike**, **Aegis Block** (deterministic shield + thorns), **Focus/Purge**, **Armory Gear**, and **Allied Assist**. |
| **Duolingo & NYT Games — Streaks, Streak Freeze & Daily Seeded Puzzles** ([Duolingo Streak Research](https://blog.duolingo.com/how-streaks-work/), [Habit Retention & Loss Aversion](https://dev.to/search?q=duolingo+streak+freeze)) | **Loss Aversion With a Safety Net:** Daily seeded puzzles create a shared 3-minute ritual; streak counters build investment; **Streak Freezes** prevent total abandonment when a player misses a day. | **Daily Supply Drop + Streak Freeze + 3 Daily Tactical Orders:** Escalating 7-day login supply bonus (`40 → 200 Iso-8 + Freeze`), server-tracked `streak` + auto-applied `streak_freezes` (max 2), and 3 bite-sized Daily Orders that reward a Commander Chest (`+100 Iso-8`). |
| **Marvel Snap — Fast Micro-Sessions & Rotating Modifiers** ([Marvel Snap Design](https://www.marvelsnap.com/), [GameRefinery Analysis](https://www.gamerefinery.com/)) | **3-Minute Sessions & Anti-Stalemate Modifiers:** Keep battles brisk (under 3 min), allow tactical retreating/partial stakes, and rotate modifiers so top veterans don't lock the map forever. | **Daily Sector Modifiers + Siege Buff Integration:** Daily Dilemma choices and 4/5+ Trivia runs grant real **today-only Siege buffs** (`+15 Shield`, `+15% Strike DMG`), linking Play Hub directly to War Room outcomes. |
| **Open-Source Daily Puzzle Patterns (`the-abe-train/globle`, `PuzzleForge`)** ([GitHub Globle](https://github.com/the-abe-train/globle), [PuzzleForge](https://github.com/hoangsonww/PuzzleForge-Game-Hub)) | **Deterministic UTC Seeding + Hard Guess Caps + Spoiler-Free Share Grids:** Bounded guesses (`6/6`) create tension; deterministic UTC seeding ensures every player solves the same daily puzzle. | **True 6-Guess Daily Mystery + Deterministic Relic Decode:** Enforce 6-guess limit on Daily Mystery, remove the Stop-1 `activeStop` sorting leak in Relic Hunt, and fix Decode so hints eliminate wrong cards instead of highlighting the answers. |

---

## Part 3: The Cohesive Redesign Plan (v2.3)

### 1. Daily Return & Retention Loop ("Today's Command Briefing")
- **Daily Supply Drop (1-Tap Login Bonus):** Escalating 7-day reward cycle (`40, 55, 75, 90, 110, 130, 200 Iso-8 + 1 Streak Freeze`) tracked in D1 (`POST /api/economy/daily-bonus`).
- **Streak + Streak Freeze:** Server-tracked in `citizens` (`streak`, `streak_freezes`, `last_login_bonus_date`). Missing exactly 1 day auto-consumes 1 Streak Freeze instead of resetting streak to 1. Additional freezes can be bought for `120 Iso-8` in the Armory/Briefing.
- **3 Daily Tactical Orders (`daily_orders` table):** Seeded daily per UTC date (`Combat`, `Deduction`, `Lore/Intel`). Each completion grants `+50 Iso-8 / +75 XP`, and finishing all 3 unlocks the **Commander Chest (`+100 Iso-8`, `+150 XP`)**.
- **Weekly / 72h Global Major Order (`major_orders` table):** Unites all citizens across all 44 cities on one shared campaign bar (`+250 Iso-8`, `+1 Conquest Medal` upon completion).

### 2. Tactical Skill-Based Combat ("Tactical Command Siege")
- **One Unified War Mode:** Clicking `⚔ Attack` on any city on the 3D globe or in War Room launches **Battleworld Siege** directly (`siegeArena.js`). Retire legacy `warArena.js` auto-polling so there are no competing war UIs.
- **3 AP / Turn + Telegraphed Intent (*Into the Breach* / *Slay the Spire*):**
  - Each Baron belongs to one of **4 tactical combat profiles** (e.g., *Armored Juggernaut*, *Arcane Ritualist*, *Blitz Assassin*, *Swarm Commander*) rather than one identical 5-turn script.
  - Each turn, the Boss telegraphs **Exact Attack Type, Exact Incoming Damage, and Exposed Weakness/Interrupt Condition** (e.g., `Cosmic Overload · 58 DMG · Expose: TECH Break cancels`).
  - Player spends **3 AP/Round** across:
    - `Strike (1 AP)`: `36 × Affinity (1.5×/1.0×/0.85×) × Momentum`. Matching exposed weakness during a Heavy charge triggers **BREAK!** (`boss_stunned = 1`, cancels 100% of enemy attack on `End Turn`, and starts next round at `4 AP`!).
    - `Aegis Brace (1 AP)`: Gain deterministic **Block Shield** (`38 + Equipped Shield Bonus`, stackable) that absorbs incoming damage cleanly and reflects `50%` of blocked damage against Quick/Multi-hits.
    - `Tactical Focus (1 AP)`: Gain `+40%` next attack & purge enemy shield (`-35` boss shield) or convert `+1` Momentum.
    - `Armory Weapon (2 AP, 2 charges)` & `Armory Special (2 AP, 1 charge, Pierces Shield / Stuns)`.
    - `Allied Assist (0 AP, 1×/Siege)`: Calls a real resident citizen (or Canon #1 hero) from your `homeDomain` for `+48` Affinity Strike + `+25` Aegis Block!
    - `End Turn (0 AP)`: Available even at `0 AP`; resolves the Baron's telegraphed attack against `player_block` and advances to the next round.
    - `Overcharge Gambit (1 AP, optional 1×/Siege)`: Answer 1 shuffled lore prompt (`10s` window) for `2× Crit + 1 AP refund`—optional tactical upside, never a mandatory reflex blocker!
- **Clear Win / Partial Hold / Persistent Co-op:**
  - Win = Boss HP `0` within 5 rounds (`+100%` reward + `+20%` shared liberation).
  - Tactical Hold = Survive 5 rounds with `>= 50%` boss damage dealt (`+40%` Iso-8 salvage + `+10%` persistent liberation, capped 2×/day) so solo players never lose 100% of their effort.

### 3. Fixing Every Play Hub Mode + Connecting Quizzes to Real Strategy
- **All Modes Pay Real Server Iso-8:** Wire `claimIso8Server()` for `mystery (+100)`, `dilemma (+50)`, `trivia_cap (+20/round, 120/day)`, `relic_hunt (+150)`, `interceptor (+75)`, `herodle (+75)`, `connections (+75)` (server-guarded in `daily_claims` + `game_config`).
- **Daily Mystery:** True **6-guess limit** (`won` or `lost`), remove duplicate `openQuizModal('mystery')`, keep spoiler-free nearest sort.
- **Relic Hunt:** Fix Stop-1 sorting leak (`anchorProvider` never reads `activeStop` before first scan); shuffle `decodeChoices` properly and make `Show Hint` eliminate 1 wrong option per row instead of glowing the exact answers; unify globe relic clicks with the hunt/vault.
- **Daily Dilemma:** Switch from dead 5-item `DILEMMA_BANK` to 21-item `DAILY_DILEMMAS`; choice grants a **real today-only Siege buff** (`Loyal: +20 Starting Siege Block` vs `Rebel: +15% Strike Damage`) plus community split feedback.
- **Trivia Hub:** Prioritize the 122 curated Lore questions + curated Atlas questions; earning `>= 4/5` activates **Intel Insight (`+15%` next Siege damage)**, turning trivia mastery into a combat edge!
- **Incursion Interceptor 3D:** Add 3 distinct 3D rift types (`Scout`, `Armored Shield-Wall Gate [2 taps]`, and `Gold Stabilizer Beacon [+1 Heart / Shockwave]`) + daily clear reward (`>= 250 pts`).
- **Hero-dle & Connections:** Add a 2-guess-unlockable Clue button + `"Mainstream / All 136"` filter in Hero-dle; add procedural attribute-based Connections grids beyond the 12 static puzzles so grids don't repeat every 12 days.

### 4. Multi-Player City HQ & Coordination
- **City HQ Card in War Room (`GET /api/city/hq`):** Displays real resident citizens + Canon #1 defenders in your city, lets residents set/view a **City Rally Directive** (target realm + attack/defend stance + short motto), and links directly to the Siege target.
- **Live Earth-15513 Activity Feed (`GET /api/war/feed`):** Shows recent Siege wins, city captures, Major Order progress, and Relic decodes across all citizens.

### 5. Streamlined Navigation & Zero-Friction Onboarding
- **Instant-Play First Load:** Replace multi-modal popup stacking (`Welcome` + `6-Step Tour` + `Auto-Dispatch` + `Push Prompt`) with a single non-blocking **"Today's Crisis"** floating launcher pill (`#todays-crisis-pill` rendered dynamically); let players try Daily Mystery, Trivia, or Interceptor immediately and prompt Passport creation/sign-in smoothly when claiming Iso-8 or entering Siege.
- **Remove Dead Chrome:** Delete unused `#top-dock`, `#quick-chips`, `#bottom-left-hud`, `#bottom-right-hud`, `#era-scrubber-bar` (reparenting `#controls-drawer` directly under `<body>`), `<button data-qtrack="mystery">` inside `#quiz-modal`, `#legacyRenderPlayHubUnused`, duplicate `DILEMMA_BANK`, and duplicate `openQuizModal('mystery')` path.

### 6. `/admin` Auth Fix (Cloudflare Access + Passcode Session Fallback)
- Always serve `deploy/admin.html` on `GET /admin` and `GET /admin.html`.
- Keep all `/api/admin/*` endpoints strictly `401/403` without valid auth, accepting **either**:
  1. Valid `Cf-Access-Jwt-Assertion` JWT (when Cloudflare Zero Trust Access is configured), OR
  2. Valid `bw_admin_session` HMAC-SHA256 signed `HttpOnly; SameSite=Strict; Path=/` cookie (`; Secure` on HTTPS) issued by rate-limited `POST /api/admin/login` (SHA-256 constant-time check against `env.ADMIN_PASSCODE`, failing closed with `503` if unconfigured).
- Upgrade `deploy/admin.html` to check `GET /api/admin/session` on boot, show the Admin Sign-In view whenever unauthenticated (including any `401`/`403` across all 5 tabs), and add Major Order & Economy controls.
