# BATTLEWORLD — v1.0.0 (First Public Release)

An interactive 3D planet atlas, playable lore chronicle, and citizen experience for **Earth-15513 (Battleworld)** — packaged cleanly as a zero-build, 100% free static web app ready for **Cloudflare Pages**.

---

## Production Deploy Package (`deploy/`)

Everything needed to run or host live is inside [`deploy/`](file:///d:/The%20Battle%20World/deploy):
- `index.html` — Production app (`394,043` bytes, `4,493` lines)
- `og-preview.png` — `1200×630` clean planet hero preview for WhatsApp / Discord / X / Reddit
- `manifest.json` & `icon.svg` — PWA install support (*Add to Home Screen* on iOS & Android)
- `sw.js` — Lightweight offline shell service worker (registered on HTTPS production only)
- `_headers` — Security & caching headers for Cloudflare Pages

---

## Quick Local Test (Windows 11)

Double-click [`START_LOCAL.bat`](file:///d:/The%20Battle%20World/START_LOCAL.bat) to open:
```text
http://127.0.0.1:8000/deploy/index.html
```

---

## Features in v1.0.0

- **Vivid 3D Globe & 4 Themes:** Twin-Earth collision & explosion intro, real 4K satellite-stitched biomes, dual-layer parallax clouds, tight ocean sun glint, selective `UnrealBloomPass`, `InstancedMesh` megacities & canopies, 420 zero-allocation particle currents, orbiting Thor Corps / Quinjet / Bifrost patrols, **44 lore-accurate 3D landmarks**, and **4 switchable themes** (*Photoreal Vivid*, *Doom Emerald*, *Gold Atlas*, *Stark Holo*).
- **Compact Patch Peek Card:** Floating `322×375px` bottom-right card (compact ~40% peek sheet on mobile) with **`⤢ Expand`** for full lore, Earth Twin, Sector Radio, personal notes, and patch Wiki link.
- **Playable Lore Chronicle (`Story`):** 8 chronological chapters with comic/series citations (*Secret Wars #1–#12 (1984)*, *Secret Wars #1–#9 (2015)*, *Thors #1–#4*, *Siege #1–#4*, *Loki S2 → 2026–27*), live 3D canon character arcs, pulsing battle rings, Faction POV choices, and timed audio cues.
- **All-Ages Daily Play Loops:** **Find My City**, **Daily Mystery Realm (Globle)** with spoiler-free emoji share grid, **Lore Quiz** (20 Qs) & **World Atlas** (15 Qs) with combo multipliers/`50/50`/`Hint`/`15s` timer/**Spot It on the Globe**, **Daily 15-Sec Dilemma**, **12-Card Canon Binder**, **Road to Secret Wars Reward Track**, **Daily 3-Stop Expedition**, **Relic Radar + Artifact Decode**, **30s Tour**, and **Interactive Era Scrubber**.
- **Unified `Name#Number` Passport & Live Census:** Protects all **136 Canon `#1`** citizens, renders `1200×700` ID & `1080×1920` Story PNG cards (with Hometown, Mystery stats, & 8 trophy seals), Census Directory, Compare, Faction Tug-of-War, and **Reset Test Data** inside `⚙ Edit`.
- **Launch Polish:** Open Graph / Twitter Card metadata, PWA manifest & service worker, `prefers-reduced-motion` support, `document.hidden` timer pause, and unofficial fan-project disclaimer.

## Documentation
- [`QA_REPORT.md`](file:///d:/The%20Battle%20World/QA_REPORT.md) — Complete v1.0.0 static, unit, and Playwright E2E test results (`0` errors, `0` 404s).
- [`SECURITY_ARCHITECTURE.md`](file:///d:/The%20Battle%20World/SECURITY_ARCHITECTURE.md) — Optional future multi-user Firebase backend plan.

---

> Unofficial fan-made interactive atlas. Not affiliated with Marvel Entertainment or The Walt Disney Company.
