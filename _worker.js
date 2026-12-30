// BATTLEWORLD v1.1 — Cloudflare Pages Functions Backend (_worker.js)
// Same-origin API at /api/* backed by Cloudflare D1 (binding: env.DB)
// Auth: Name#Number + 4–8 digit PIN (PBKDF2-SHA256, 100k iterations, random salt, timing-safe check)

const CANON_KEYS = new Set(["godemperordoom#1","reedrichards#1","suestorm#1","bengrimm#1","johnnystorm#1","valeria#1","captainbritain#1","blackknight#1","meggan#1","steverogers#1","khonshu#1","bast#1","redhulk#1","devildinosaur#1","kazar#1","tonystark#1","howardstark#1","kirioshiro#1","redking#1","docgreen#1","caiera#1","maestro#1","rickjones#1","janisjones#1","apocalypse#1","angelarchangel#1","holocaust#1","sheriffrogers#1","natashabarnes#1","bullseye1872#1","spiderqueen#1","agentvenom#1","maydayparker#1","regent#1","spinneret#1","spiderling#1","kingjames#1","witchhunterangela#1","carlosjavier#1","morganlefay#1","arkon#1","crystalman#1","shangchi#1","zhengzu#1","ironfist#1","hyperion#1","nighthawk#1","warriorwoman#1","killraven#1","oldskull#1","mshulla#1","thorunworthy#1","betaraybill#1","ultimatethor#1","normanosborn#1","spidergwen#1","spidermanindia#1","kidironman#1","kidcap#1","kidcyclops#1","sheriffstrange#1","wong#1","clea#1","medusa#1","blackbolt#1","milesmorales#1","shiklah#1","themaker#1","korvac#1","jimhammond#1","presidentstark#1","generalamerica#1","miriamsharpe#1","howardthehuman#1","beverlyswitzler#1","wilsonduck#1","cleaeast#1","karlmordo#1","kazantsev#1","arnimzola#1","baronzemo#1","nomad#1","miguelohara#1","miguelstone#1","hercules2099#1","caroldanvers#1","jacquelinecochran#1","monicarambeau#1","magneto#1","scarletwitch#1","quicksilver#1","presidentkelly#1","mastermold#1","rachelsummers#1","oldmanlogan#1","clintbarton#1","redskull#1","cyclops#1","emmafrost#1","beak#1","professorx#1","jeangrey#1","rogue92#1","modok#1","bullseye#1","angela#1","shehulk#1","nicominoru#1","singularity#1","mistersinister#1","baronessex#1","sinisterclone#1","madelynepryor#1","magik#1","sym#1","zombiecap#1","zombiegiantman#1","elsabloodstone#1","lordultron#1","ultronprime#1","hankpym#1","annihilus#1","novaprime#1","gamora#1","abigailbrand#1","benthingwall#1","katebishop#1","thebeyonder#1","moleculeman#1","volcana#1","alioth#1","classicloki#1","deadpool#1","kang#1","ravonna#1","ironlad#1"]);
const VALID_DOMAINS = new Set(["doomstadt","higher-avalon","helios","savage-land","technopolis","greenland","dystopia","apocalypse","valley-of-doom","spider-island","regency","king-james","weirdworld","kun-lun","utopolis","new-mars","doomgard","arachnia","marville","eye-of-agamotto","manhattan","the-city","warzone","new-quack-city","far-east","hydra-empire","2099","hala-field","monarchy-of-m","sentinel-territories","wastelands","mutopia","westchester","killville","arcadia","bar-sinister","limbo","deadlands","perfection","new-xandar","the-shield","beyonder-1984","the-void","chronopolis"]);
const VALID_FACTIONS = new Set(["house-of-doom","thor-corps","shield-garrison","raft-resistance","the-cabal","carol-corps","arcane-circle","a-force","house-of-m","tribal-hulks","ultron-alchemax","exile-horde"]);
const RESERVED_NAMES = new Set(['admin','system','moderator','mod','official','root','support','battleworld','marvel','disney','null','undefined']);
const BAD_WORDS = ['fuck','shit','bitch','asshole','nigger','cunt','slut','whore','rape','nazi'];

const MAX_BODY_BYTES = 80 * 1024;
const PBKDF2_ITERS = 100000;
const SESSION_TTL_MS = 90 * 24 * 60 * 60 * 1000; // 90 days
const MAX_FAILS = 5;
const LOCK_MS = 5 * 60 * 1000; // 5 minutes
const RATE_BUCKETS = new Map();

function checkRateLimit(key, maxHits = 30, windowMs = 60000) {
  const now = Date.now();
  let b = RATE_BUCKETS.get(key);
  if (!b || now > b.resetAt) { b = { count: 0, resetAt: now + windowMs }; RATE_BUCKETS.set(key, b); }
  b.count++;
  if (RATE_BUCKETS.size > 5000) {
    for (const [k, v] of RATE_BUCKETS) if (now > v.resetAt) RATE_BUCKETS.delete(k);
  }
  return b.count <= maxHits;
}

function isAllowedOrigin(request, url) {
  const origin = request.headers.get('Origin');
  if (!origin) return true; // same-origin navigation / non-browser client
  try {
    const o = new URL(origin);
    if (o.origin === url.origin) return true;
    if (o.hostname === 'localhost' || o.hostname === '127.0.0.1') return true;
    if (o.hostname === 'battle-world.pages.dev' || o.hostname.endsWith('.battle-world.pages.dev')) return true;
    return false;
  } catch { return false; }
}

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });
}

function bytesToHex(buf) {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let out = '';
  for (let i = 0; i < bytes.length; i++) out += bytes[i].toString(16).padStart(2, '0');
  return out;
}

function hexToBytes(hex) {
  const clean = String(hex || '');
  const out = new Uint8Array(Math.floor(clean.length / 2));
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function timingSafeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function hashPin(pin, saltHex) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: hexToBytes(saltHex), iterations: PBKDF2_ITERS, hash: 'SHA-256' },
    key,
    256
  );
  return bytesToHex(bits);
}

async function sha256Hex(str) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return bytesToHex(digest);
}

function randomTokenHex(byteLen = 32) {
  const buf = new Uint8Array(byteLen);
  crypto.getRandomValues(buf);
  return bytesToHex(buf);
}

function validateHandle(raw) {
  const txt = String(raw || '').trim();
  const parts = txt.split('#');
  if (parts.length !== 2) return { ok: false, error: 'Use Name#Number format (e.g. Stark#7).' };
  const base = parts[0].trim().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 24);
  const numStr = parts[1].trim();
  if (base.length < 2 || base.length > 24) return { ok: false, error: 'Name must be 2–24 chars (A–Z, 0–9, _, -).' };
  const low = base.toLowerCase();
  if (RESERVED_NAMES.has(low)) return { ok: false, error: `"${base}" is reserved by the Registry.` };
  if (BAD_WORDS.some(w => low.includes(w))) return { ok: false, error: 'Name rejected by content filter.' };
  if (!/^\d+$/.test(numStr)) return { ok: false, error: 'Number after # must be digits (1–999999).' };
  const num = parseInt(numStr, 10);
  if (num < 1 || num > 999999) return { ok: false, error: 'Number must be between 1 and 999999.' };
  return { ok: true, base, num, display: `${base}#${num}`, key: `${low}#${num}` };
}

function validatePin(pin) {
  const s = String(pin ?? '').trim();
  if (!/^\d{4,8}$/.test(s)) return { ok: false, error: 'PIN must be 4 to 8 digits (0–9).' };
  return { ok: true, pin: s };
}

function cleanDisplayName(raw, fallback) {
  const s = String(raw || '').trim().replace(/[<>]/g, '').slice(0, 32);
  return s || fallback;
}

function clampInt(val, min, max, fallback = 0) {
  const n = Math.floor(Number(val));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeStateForCloud(raw, citizenRow) {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const out = {
    version: 5,
    onboarded: true,
    citizenId: citizenRow.citizen_id,
    citizenKey: citizenRow.citizen_key,
    displayName: citizenRow.display_name,
    ownedIds: [citizenRow.citizen_id],
    renameUsed: !!citizenRow.rename_used,
    anonymous: false,
    confirmedFaction: citizenRow.faction_id,
    homeDomain: citizenRow.home_domain,
    hometownCity: typeof src.hometownCity === 'string' ? src.hometownCity.slice(0, 64) : null,
    hometownDomain: typeof src.hometownDomain === 'string' && VALID_DOMAINS.has(src.hometownDomain) ? src.hometownDomain : null,
    xp: clampInt(src.xp, 0, 50000, citizenRow.xp || 0),
    streak: clampInt(src.streak, 0, 3650, citizenRow.streak || 0),
    lastActiveDay: typeof src.lastActiveDay === 'string' ? src.lastActiveDay.slice(0, 12) : null,
    mysteryStreak: clampInt(src.mysteryStreak, 0, 3650, 0),
    mysteryWins: clampInt(src.mysteryWins, 0, 3650, citizenRow.mystery_wins || 0),
    loyaltyScore: clampInt(src.loyaltyScore, 0, 50000, 0),
    chronicleChoices: src.chronicleChoices && typeof src.chronicleChoices === 'object' && !Array.isArray(src.chronicleChoices) ? src.chronicleChoices : {},
    collectedCards: Array.isArray(src.collectedCards) ? [...new Set(src.collectedCards.filter(x => typeof x === 'string'))].slice(0, 100) : [],
    factionSupport: src.factionSupport && typeof src.factionSupport === 'object' && !Array.isArray(src.factionSupport) ? src.factionSupport : {},
    achievements: Array.isArray(src.achievements) ? [...new Set(src.achievements.filter(x => typeof x === 'string').map(x => x.slice(0, 48)))].slice(0, 30) : [],
    relics: Array.isArray(src.relics) ? [...new Set(src.relics.filter(x => typeof x === 'string').map(x => x.slice(0, 48)))].slice(0, 5) : [],
    dailyAnomalies: Array.isArray(src.dailyAnomalies) ? [...new Set(src.dailyAnomalies.filter(x => typeof x === 'string').map(x => x.slice(0, 48)))].slice(0, 100) : [],
    passportStamps: Array.isArray(src.passportStamps) ? [...new Set(src.passportStamps.filter(x => typeof x === 'string' && VALID_DOMAINS.has(x)))].slice(0, 44) : [],
    readRealms: Array.isArray(src.readRealms) ? [...new Set(src.readRealms.filter(x => typeof x === 'string' && VALID_DOMAINS.has(x)))].slice(0, 44) : [],
    realmNotes: src.realmNotes && typeof src.realmNotes === 'object' && !Array.isArray(src.realmNotes) ? src.realmNotes : {},
    guideWatched: Array.isArray(src.guideWatched) ? [...new Set(src.guideWatched.filter(x => typeof x === 'string').map(x => x.slice(0, 48)))].slice(0, 120) : [],
    cardFrame: typeof src.cardFrame === 'string' && ['standard','doom-gold','void-violet','prism'].includes(src.cardFrame) ? src.cardFrame : 'standard',
    duelWins: clampInt(src.duelWins, 0, 9999, 0),
    tipsDismissed: true,
    rewardLedger: src.rewardLedger && typeof src.rewardLedger === 'object' && !Array.isArray(src.rewardLedger) ? src.rewardLedger : {},
    daily: src.daily && typeof src.daily === 'object' && !Array.isArray(src.daily) ? src.daily : {},
  };
  let s = JSON.stringify(out);
  if (s.length > 60000) {
    // Keep essential progress if daily archive ever grew large
    out.daily = {};
    s = JSON.stringify(out);
  }
  return { state: out, json: s };
}

function publicCitizen(row) {
  return {
    citizenId: row.citizen_id,
    displayName: row.display_name,
    factionId: row.faction_id,
    homeDomain: row.home_domain,
    xp: row.xp,
    relicsCount: row.relics_count,
    stampsCount: row.stamps_count,
    streak: row.streak,
    mysteryWins: row.mystery_wins,
    renameUsed: !!row.rename_used,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function readJsonBody(request) {
  const len = Number(request.headers.get('content-length') || 0);
  if (len > MAX_BODY_BYTES) return { ok: false, status: 413, error: 'Payload too large.' };
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return { ok: false, status: 413, error: 'Payload too large.' };
  if (!text) return { ok: true, data: {} };
  try {
    const data = JSON.parse(text);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return { ok: false, status: 400, error: 'Invalid JSON object.' };
    return { ok: true, data };
  } catch {
    return { ok: false, status: 400, error: 'Malformed JSON body.' };
  }
}

async function getSessionCitizen(request, env) {
  const auth = request.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ')) return null;
  const rawToken = auth.slice(7).trim();
  if (rawToken.length < 32 || rawToken.length > 128) return null;
  const tokenHash = await sha256Hex(rawToken);
  const now = Date.now();
  const row = await env.DB.prepare(
    `SELECT c.*, s.expires_at FROM sessions s
     JOIN citizens c ON c.citizen_key = s.citizen_key
     WHERE s.token_hash = ? AND s.expires_at > ?`
  ).bind(tokenHash, now).first();
  if (!row) return null;
  return { row, tokenHash };
}

async function issueSession(env, citizenKey, ctx) {
  const token = randomTokenHex(32);
  const tokenHash = await sha256Hex(token);
  const now = Date.now();
  await env.DB.prepare(
    `INSERT INTO sessions (token_hash, citizen_key, created_at, expires_at) VALUES (?, ?, ?, ?)`
  ).bind(tokenHash, citizenKey, now, now + SESSION_TTL_MS).run();
  ctx.waitUntil(
    env.DB.prepare(`DELETE FROM sessions WHERE expires_at <= ?`).bind(now).run().catch(() => {})
  );
  return token;
}

async function handleApi(request, env, ctx, url) {
  if (!env.DB) {
    console.error(JSON.stringify({ level: 'error', msg: 'missing_d1_binding', path: url.pathname }));
    return json({ ok: false, error: 'Database binding unavailable.' }, 503);
  }
  if (!isAllowedOrigin(request, url)) {
    return json({ ok: false, error: 'Origin not allowed.' }, 403);
  }
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  const mutating = request.method !== 'GET' && request.method !== 'HEAD';
  if (mutating && !checkRateLimit(`ip:${ip}:${url.pathname}`, url.pathname === '/api/feedback' ? 6 : 25, 60000)) {
    return json({ ok: false, error: 'Too many requests — slow down and try again shortly.' }, 429);
  }

  const p = url.pathname;
  const m = request.method;

  if (m === 'GET' && p === '/api/health') {
    const c = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM citizens').first();
    return json({ ok: true, db: true, liveCitizens: c?.cnt || 0 });
  }

  if (m === 'GET' && p === '/api/check') {
    const rawId = url.searchParams.get('id') || '';
    const v = validateHandle(rawId);
    if (!v.ok) return json({ ok: false, status: 'invalid', error: v.error }, 400);
    if (CANON_KEYS.has(v.key)) {
      let cand = 2;
      while (cand < 1000) {
        const ck = `${v.base.toLowerCase()}#${cand}`;
        const exists = CANON_KEYS.has(ck) || await env.DB.prepare('SELECT 1 FROM citizens WHERE citizen_key = ?').bind(ck).first();
        if (!exists) break;
        cand++;
      }
      return json({
        ok: true, status: 'reserved', display: v.display,
        error: `${v.display} is reserved by a Canon #1 Citizen.`,
        suggestion: `${v.base}#${cand}`,
      });
    }
    const existing = await env.DB.prepare('SELECT citizen_id FROM citizens WHERE citizen_key = ?').bind(v.key).first();
    if (existing) {
      let cand = v.num + 1;
      for (let i = 0; i < 50; i++) {
        const ck = `${v.base.toLowerCase()}#${cand}`;
        const taken = CANON_KEYS.has(ck) || await env.DB.prepare('SELECT 1 FROM citizens WHERE citizen_key = ?').bind(ck).first();
        if (!taken) break;
        cand++;
      }
      return json({
        ok: true, status: 'taken', display: existing.citizen_id,
        error: `${existing.citizen_id} is already claimed. Sign in with your PIN or pick another number.`,
        suggestion: `${v.base}#${cand}`,
      });
    }
    return json({ ok: true, status: 'available', display: v.display, key: v.key });
  }

  if (m === 'POST' && p === '/api/register') {
    const body = await readJsonBody(request);
    if (!body.ok) return json({ ok: false, error: body.error }, body.status);
    const v = validateHandle(body.data.citizenId);
    if (!v.ok) return json({ ok: false, error: v.error }, 400);
    if (CANON_KEYS.has(v.key)) return json({ ok: false, error: `${v.display} is permanently reserved by Canon #1.` }, 409);

    const pinChk = validatePin(body.data.pin);
    if (!pinChk.ok) return json({ ok: false, error: pinChk.error }, 400);

    const factionId = String(body.data.factionId || '').trim();
    const homeDomain = String(body.data.homeDomain || '').trim();
    if (!VALID_FACTIONS.has(factionId)) return json({ ok: false, error: 'Invalid faction selected.' }, 400);
    if (!VALID_DOMAINS.has(homeDomain)) return json({ ok: false, error: 'Invalid home realm selected.' }, 400);

    const existing = await env.DB.prepare('SELECT citizen_id FROM citizens WHERE citizen_key = ?').bind(v.key).first();
    if (existing) {
      return json({ ok: false, code: 'TAKEN', error: `${existing.citizen_id} is already claimed globally. Use Sign In with your PIN instead.` }, 409);
    }

    const saltHex = randomTokenHex(16);
    const pinHash = await hashPin(pinChk.pin, saltHex);
    const displayName = cleanDisplayName(body.data.displayName, v.base);
    const now = Date.now();
    const baseRow = {
      citizen_key: v.key, citizen_id: v.display, display_name: displayName,
      faction_id: factionId, home_domain: homeDomain, rename_used: 0,
      xp: 50, streak: 0, mystery_wins: 0,
    };
    const { state: cleanState, json: stateJson } = sanitizeStateForCloud(body.data.state, baseRow);
    // Ensure fresh registrations never fake huge XP from client payload
    cleanState.xp = Math.min(cleanState.xp, 1500);
    const finalJson = JSON.stringify(cleanState);

    try {
      await env.DB.prepare(
        `INSERT INTO citizens (
          citizen_key, citizen_id, display_name, pin_hash, pin_salt,
          faction_id, home_domain, xp, relics_count, stamps_count, streak, mystery_wins,
          rename_used, state_json, failed_attempts, locked_until, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 0, 0, ?, ?)`
      ).bind(
        v.key, v.display, displayName, pinHash, saltHex,
        factionId, homeDomain,
        cleanState.xp, cleanState.relics.length, cleanState.passportStamps.length,
        cleanState.streak, cleanState.mysteryWins, finalJson, now, now
      ).run();
    } catch (e) {
      const msg = String(e?.message || '');
      if (/UNIQUE|constraint/i.test(msg)) {
        return json({ ok: false, code: 'TAKEN', error: `${v.display} was just claimed. Please sign in or pick another number.` }, 409);
      }
      throw e;
    }

    const token = await issueSession(env, v.key, ctx);
    console.log(JSON.stringify({ level: 'info', event: 'register', key: v.key, factionId }));
    const saved = await env.DB.prepare('SELECT * FROM citizens WHERE citizen_key = ?').bind(v.key).first();
    return json({ ok: true, token, citizen: publicCitizen(saved), state: cleanState }, 201);
  }

  if (m === 'POST' && p === '/api/login') {
    const body = await readJsonBody(request);
    if (!body.ok) return json({ ok: false, error: body.error }, body.status);
    const v = validateHandle(body.data.citizenId);
    if (!v.ok) return json({ ok: false, error: v.error }, 400);
    const pinChk = validatePin(body.data.pin);
    if (!pinChk.ok) return json({ ok: false, error: pinChk.error }, 400);

    const row = await env.DB.prepare('SELECT * FROM citizens WHERE citizen_key = ?').bind(v.key).first();
    if (!row) return json({ ok: false, error: `No citizen found with ID ${v.display}.` }, 404);

    const now = Date.now();
    if (row.locked_until && row.locked_until > now) {
      const secs = Math.ceil((row.locked_until - now) / 1000);
      return json({ ok: false, error: `Too many wrong PINs. Try again in ${secs}s.` }, 429);
    }

    const computed = await hashPin(pinChk.pin, row.pin_salt);
    if (!timingSafeEqualHex(computed, row.pin_hash)) {
      const fails = (row.failed_attempts || 0) + 1;
      const lockedUntil = fails >= MAX_FAILS ? now + LOCK_MS : 0;
      await env.DB.prepare(
        'UPDATE citizens SET failed_attempts = ?, locked_until = ?, updated_at = ? WHERE citizen_key = ?'
      ).bind(fails >= MAX_FAILS ? 0 : fails, lockedUntil, now, row.citizen_key).run();
      console.log(JSON.stringify({ level: 'warn', event: 'login_failed', key: row.citizen_key, fails }));
      if (lockedUntil > 0) {
        return json({ ok: false, error: 'Too many wrong PINs. Account locked for 5 minutes.' }, 429);
      }
      const left = MAX_FAILS - fails;
      return json({ ok: false, error: `Incorrect PIN. ${left} attempt${left === 1 ? '' : 's'} remaining before 5-min lock.` }, 401);
    }

    await env.DB.prepare(
      'UPDATE citizens SET failed_attempts = 0, locked_until = 0 WHERE citizen_key = ?'
    ).bind(row.citizen_key).run();

    const token = await issueSession(env, row.citizen_key, ctx);
    let parsedState = {};
    try { parsedState = JSON.parse(row.state_json || '{}'); } catch { parsedState = {}; }
    console.log(JSON.stringify({ level: 'info', event: 'login_ok', key: row.citizen_key }));
    return json({ ok: true, token, citizen: publicCitizen(row), state: parsedState });
  }

  if (m === 'POST' && p === '/api/logout') {
    const sess = await getSessionCitizen(request, env);
    if (sess) {
      await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(sess.tokenHash).run();
    }
    return json({ ok: true });
  }

  if (m === 'GET' && p === '/api/me') {
    const sess = await getSessionCitizen(request, env);
    if (!sess) return json({ ok: false, error: 'Session expired or invalid. Please sign in with your PIN.' }, 401);
    let parsedState = {};
    try { parsedState = JSON.parse(sess.row.state_json || '{}'); } catch { parsedState = {}; }
    return json({ ok: true, citizen: publicCitizen(sess.row), state: parsedState });
  }

  if (m === 'PUT' && p === '/api/state') {
    const sess = await getSessionCitizen(request, env);
    if (!sess) return json({ ok: false, error: 'Session expired. Please sign in again.' }, 401);
    const body = await readJsonBody(request);
    if (!body.ok) return json({ ok: false, error: body.error }, body.status);

    const newDisplay = body.data.displayName ? cleanDisplayName(body.data.displayName, sess.row.display_name) : sess.row.display_name;
    const updatedRow = { ...sess.row, display_name: newDisplay };
    const { state: cleanState, json: stateJson } = sanitizeStateForCloud(body.data.state, updatedRow);
    const now = Date.now();

    await env.DB.prepare(
      `UPDATE citizens
       SET display_name = ?, xp = ?, relics_count = ?, stamps_count = ?, streak = ?, mystery_wins = ?, state_json = ?, updated_at = ?
       WHERE citizen_key = ?`
    ).bind(
      newDisplay, cleanState.xp, cleanState.relics.length, cleanState.passportStamps.length,
      cleanState.streak, cleanState.mysteryWins, stateJson, now, sess.row.citizen_key
    ).run();

    return json({ ok: true, updatedAt: now, citizen: publicCitizen({ ...updatedRow, xp: cleanState.xp, relics_count: cleanState.relics.length, stamps_count: cleanState.passportStamps.length, streak: cleanState.streak, mystery_wins: cleanState.mysteryWins, updated_at: now }) });
  }

  if (m === 'POST' && p === '/api/pin') {
    const sess = await getSessionCitizen(request, env);
    if (!sess) return json({ ok: false, error: 'Not signed in.' }, 401);
    const body = await readJsonBody(request);
    if (!body.ok) return json({ ok: false, error: body.error }, body.status);
    const curChk = validatePin(body.data.currentPin);
    const newChk = validatePin(body.data.newPin);
    if (!curChk.ok || !newChk.ok) return json({ ok: false, error: 'PINs must be 4–8 digits.' }, 400);

    const computed = await hashPin(curChk.pin, sess.row.pin_salt);
    if (!timingSafeEqualHex(computed, sess.row.pin_hash)) {
      return json({ ok: false, error: 'Current PIN is incorrect.' }, 401);
    }
    const newSalt = randomTokenHex(16);
    const newHash = await hashPin(newChk.pin, newSalt);
    await env.DB.prepare(
      'UPDATE citizens SET pin_hash = ?, pin_salt = ?, updated_at = ? WHERE citizen_key = ?'
    ).bind(newHash, newSalt, Date.now(), sess.row.citizen_key).run();
    // Revoke all other device sessions for security
    await env.DB.prepare(
      'DELETE FROM sessions WHERE citizen_key = ? AND token_hash != ?'
    ).bind(sess.row.citizen_key, sess.tokenHash).run();
    return json({ ok: true });
  }

  if (m === 'POST' && p === '/api/rename') {
    const sess = await getSessionCitizen(request, env);
    if (!sess) return json({ ok: false, error: 'Not signed in.' }, 401);
    if (sess.row.rename_used) return json({ ok: false, error: 'One-time rename was already used.' }, 409);
    const body = await readJsonBody(request);
    if (!body.ok) return json({ ok: false, error: body.error }, body.status);
    const v = validateHandle(body.data.newCitizenId);
    if (!v.ok) return json({ ok: false, error: v.error }, 400);
    if (CANON_KEYS.has(v.key)) return json({ ok: false, error: `${v.display} is reserved by Canon #1.` }, 409);
    if (v.key === sess.row.citizen_key) return json({ ok: false, error: 'That is already your ID.' }, 400);
    const taken = await env.DB.prepare('SELECT 1 FROM citizens WHERE citizen_key = ?').bind(v.key).first();
    if (taken) return json({ ok: false, error: `${v.display} is already taken.` }, 409);

    let parsedState = {};
    try { parsedState = JSON.parse(sess.row.state_json || '{}'); } catch { parsedState = {}; }
    parsedState.citizenId = v.display;
    parsedState.citizenKey = v.key;
    parsedState.ownedIds = [v.display];
    parsedState.renameUsed = true;
    const now = Date.now();

    await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO citizens (
          citizen_key, citizen_id, display_name, pin_hash, pin_salt,
          faction_id, home_domain, xp, relics_count, stamps_count, streak, mystery_wins,
          rename_used, state_json, failed_attempts, locked_until, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 0, 0, ?, ?)`
      ).bind(
        v.key, v.display, sess.row.display_name, sess.row.pin_hash, sess.row.pin_salt,
        sess.row.faction_id, sess.row.home_domain, sess.row.xp, sess.row.relics_count,
        sess.row.stamps_count, sess.row.streak, sess.row.mystery_wins,
        JSON.stringify(parsedState), sess.row.created_at, now
      ),
      env.DB.prepare('UPDATE sessions SET citizen_key = ? WHERE citizen_key = ?').bind(v.key, sess.row.citizen_key),
      env.DB.prepare('DELETE FROM citizens WHERE citizen_key = ?').bind(sess.row.citizen_key),
    ]);

    return json({ ok: true, citizen: publicCitizen({ ...sess.row, citizen_key: v.key, citizen_id: v.display, rename_used: 1, updated_at: now }), state: parsedState });
  }

  if (m === 'DELETE' && p === '/api/account') {
    const sess = await getSessionCitizen(request, env);
    if (!sess) return json({ ok: false, error: 'Not signed in.' }, 401);
    const body = await readJsonBody(request);
    if (!body.ok) return json({ ok: false, error: body.error }, body.status);
    const pinChk = validatePin(body.data.pin);
    if (!pinChk.ok) return json({ ok: false, error: 'Enter your PIN to confirm deletion.' }, 400);
    const computed = await hashPin(pinChk.pin, sess.row.pin_salt);
    if (!timingSafeEqualHex(computed, sess.row.pin_hash)) return json({ ok: false, error: 'Incorrect PIN.' }, 401);
    await env.DB.batch([
      env.DB.prepare('DELETE FROM sessions WHERE citizen_key = ?').bind(sess.row.citizen_key),
      env.DB.prepare('DELETE FROM citizens WHERE citizen_key = ?').bind(sess.row.citizen_key),
    ]);
    return json({ ok: true });
  }

  if (m === 'GET' && p === '/api/census') {
    const res = await env.DB.prepare(
      `SELECT citizen_key, citizen_id, display_name, faction_id, home_domain, xp, relics_count, stamps_count, streak, mystery_wins, created_at
       FROM citizens ORDER BY xp DESC, created_at ASC LIMIT 500`
    ).all();
    const list = (res.results || []).map(r => ({
      key: r.citizen_key,
      display: r.citizen_id,
      base: r.citizen_id.split('#')[0],
      num: Number(r.citizen_id.split('#')[1]) || 1,
      displayName: r.display_name,
      factionId: r.faction_id,
      domainId: r.home_domain,
      xp: r.xp,
      relicsCount: r.relics_count,
      stampsCount: r.stamps_count,
      streak: r.streak,
      mysteryWins: r.mystery_wins,
      isCanon: false,
      ts: r.created_at,
    }));
    const totalRes = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM citizens').first();
    return json({ ok: true, liveCount: totalRes?.cnt || list.length, citizens: list });
  }

  if (m === 'GET' && p === '/api/war') {
    const d = new Date();
    const dayNum = (d.getUTCDay() + 6) % 7;
    const thu = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dayNum + 3));
    const firstThu = new Date(Date.UTC(thu.getUTCFullYear(), 0, 4));
    const week = 1 + Math.round(((thu - firstThu) / 86400000 - 3 + ((firstThu.getUTCDay() + 6) % 7)) / 7);
    const seasonKey = `${thu.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
    const weekEnd = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dayNum + 7, 0, 0, 0);

    const [warRows, citRows, domRows] = await Promise.all([
      env.DB.prepare('SELECT faction_id, SUM(points) AS pts FROM faction_war_events WHERE season_key = ? GROUP BY faction_id').bind(seasonKey).all(),
      env.DB.prepare('SELECT faction_id, COUNT(*) AS members, SUM(xp) AS xp_sum FROM citizens GROUP BY faction_id').all(),
      env.DB.prepare('SELECT domain_id, faction_id, SUM(points) AS pts FROM faction_war_events WHERE season_key = ? GROUP BY domain_id, faction_id').bind(seasonKey).all(),
    ]);
    const standings = {};
    VALID_FACTIONS.forEach(fid => { standings[fid] = { factionId: fid, warPoints: 0, members: 0, totalScore: 0 }; });
    (citRows.results || []).forEach(r => {
      if (standings[r.faction_id]) { standings[r.faction_id].members = r.members || 0; standings[r.faction_id].totalScore += Math.round((r.xp_sum || 0) * 0.25); }
    });
    (warRows.results || []).forEach(r => {
      if (standings[r.faction_id]) { standings[r.faction_id].warPoints = r.pts || 0; standings[r.faction_id].totalScore += r.pts || 0; }
    });
    const domainLeaders = {};
    (domRows.results || []).forEach(r => {
      const cur = domainLeaders[r.domain_id];
      if (!cur || (r.pts || 0) > cur.points) domainLeaders[r.domain_id] = { factionId: r.faction_id, points: r.pts || 0 };
    });
    return json({
      ok: true, seasonKey, endsAt: weekEnd,
      standings: Object.values(standings).sort((a, b) => b.totalScore - a.totalScore),
      domainLeaders,
    });
  }

  if (m === 'POST' && p === '/api/war/contribute') {
    const sess = await getSessionCitizen(request, env);
    if (!sess) return json({ ok: false, error: 'Sign in with your PIN to contribute to the Faction War.' }, 401);
    const body = await readJsonBody(request);
    if (!body.ok) return json({ ok: false, error: body.error }, body.status);
    const domainId = VALID_DOMAINS.has(body.data.domainId) ? body.data.domainId : sess.row.home_domain;
    const points = clampInt(body.data.points, 5, 150, 25);
    const d = new Date();
    const dayNum = (d.getUTCDay() + 6) % 7;
    const thu = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dayNum + 3));
    const firstThu = new Date(Date.UTC(thu.getUTCFullYear(), 0, 4));
    const week = 1 + Math.round(((thu - firstThu) / 86400000 - 3 + ((firstThu.getUTCDay() + 6) % 7)) / 7);
    const seasonKey = `${thu.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
    await env.DB.prepare(
      'INSERT INTO faction_war_events (season_key, faction_id, domain_id, citizen_key, points, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).bind(seasonKey, sess.row.faction_id, domainId, sess.row.citizen_key, points, Date.now()).run();
    return json({ ok: true, seasonKey, factionId: sess.row.faction_id, domainId, points });
  }

  if (m === 'GET' && p === '/api/incursion') {
    const dayKey = new Date().toISOString().slice(0, 10);
    const seed = dayKey.split('-').reduce((a, b) => (a * 41 + parseInt(b, 10)) >>> 0, 19);
    const domArr = [...VALID_DOMAINS];
    const domainId = domArr[seed % domArr.length];
    const cntRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM incursion_solves WHERE day_key = ?').bind(dayKey).first();
    const solves = cntRow?.cnt || 0;
    const target = 25;
    let solvedByMe = false;
    const sess = await getSessionCitizen(request, env);
    if (sess) {
      const me = await env.DB.prepare('SELECT 1 FROM incursion_solves WHERE day_key = ? AND citizen_key = ?').bind(dayKey, sess.row.citizen_key).first();
      solvedByMe = !!me;
    }
    return json({ ok: true, dayKey, domainId, solves, target, pct: Math.min(100, Math.round((solves / target) * 100)), solvedByMe });
  }

  if (m === 'POST' && p === '/api/incursion/solve') {
    const sess = await getSessionCitizen(request, env);
    if (!sess) return json({ ok: false, error: 'Sign in with your PIN to stabilize today’s Incursion.' }, 401);
    const dayKey = new Date().toISOString().slice(0, 10);
    const seed = dayKey.split('-').reduce((a, b) => (a * 41 + parseInt(b, 10)) >>> 0, 19);
    const domArr = [...VALID_DOMAINS];
    const domainId = domArr[seed % domArr.length];
    const already = await env.DB.prepare('SELECT 1 FROM incursion_solves WHERE day_key = ? AND citizen_key = ?').bind(dayKey, sess.row.citizen_key).first();
    if (!already) {
      const d = new Date();
      const dayNum = (d.getUTCDay() + 6) % 7;
      const thu = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dayNum + 3));
      const firstThu = new Date(Date.UTC(thu.getUTCFullYear(), 0, 4));
      const week = 1 + Math.round(((thu - firstThu) / 86400000 - 3 + ((firstThu.getUTCDay() + 6) % 7)) / 7);
      const seasonKey = `${thu.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
      await env.DB.batch([
        env.DB.prepare('INSERT OR IGNORE INTO incursion_solves (day_key, citizen_key, domain_id, created_at) VALUES (?, ?, ?, ?)').bind(dayKey, sess.row.citizen_key, domainId, Date.now()),
        env.DB.prepare('INSERT INTO faction_war_events (season_key, faction_id, domain_id, citizen_key, points, created_at) VALUES (?, ?, ?, ?, 100, ?)').bind(seasonKey, sess.row.faction_id, domainId, sess.row.citizen_key, Date.now()),
      ]);
    }
    const cntRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM incursion_solves WHERE day_key = ?').bind(dayKey).first();
    return json({ ok: true, alreadySolved: !!already, dayKey, domainId, solves: cntRow?.cnt || 0, target: 25, pct: Math.min(100, Math.round(((cntRow?.cnt || 0) / 25) * 100)) });
  }

  if (m === 'POST' && p === '/api/duel') {
    const sess = await getSessionCitizen(request, env);
    if (!sess) return json({ ok: false, error: 'Sign in with your PIN to create a friend duel link.' }, 401);
    const body = await readJsonBody(request);
    if (!body.ok) return json({ ok: false, error: body.error }, body.status);
    const track = body.data.track === 'world' ? 'world' : 'marvel';
    const score = clampInt(body.data.score, 0, 2000, 0);
    const qids = Array.isArray(body.data.qids) ? body.data.qids.filter(x => typeof x === 'string').slice(0, 5) : [];
    if (qids.length < 3) return json({ ok: false, error: 'Play a quiz round first to challenge friends.' }, 400);
    const duelId = randomTokenHex(4).toUpperCase();
    await env.DB.prepare(
      'INSERT INTO duels (duel_id, creator_key, creator_id, creator_score, qids_json, track, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).bind(duelId, sess.row.citizen_key, sess.row.citizen_id, score, JSON.stringify(qids), track, Date.now()).run();
    return json({ ok: true, duelId, track, score }, 201);
  }

  if (m === 'GET' && p === '/api/duel') {
    const duelId = String(url.searchParams.get('id') || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{6,12}$/.test(duelId)) return json({ ok: false, error: 'Invalid duel code.' }, 400);
    const row = await env.DB.prepare('SELECT duel_id, creator_id, creator_score, qids_json, track, created_at FROM duels WHERE duel_id = ?').bind(duelId).first();
    if (!row) return json({ ok: false, error: 'Duel challenge not found.' }, 404);
    const att = await env.DB.prepare('SELECT challenger_id, score, created_at FROM duel_attempts WHERE duel_id = ? ORDER BY score DESC, created_at ASC LIMIT 20').bind(duelId).all();
    return json({
      ok: true,
      duel: {
        duelId: row.duel_id, creatorId: row.creator_id, creatorScore: row.creator_score,
        track: row.track, qids: JSON.parse(row.qids_json || '[]'), createdAt: row.created_at,
        attempts: (att.results || []).map(a => ({ challengerId: a.challenger_id, score: a.score, ts: a.created_at })),
      },
    });
  }

  if (m === 'POST' && p === '/api/duel/submit') {
    const body = await readJsonBody(request);
    if (!body.ok) return json({ ok: false, error: body.error }, body.status);
    const duelId = String(body.data.duelId || '').trim().toUpperCase();
    const row = await env.DB.prepare('SELECT duel_id, creator_id, creator_score FROM duels WHERE duel_id = ?').bind(duelId).first();
    if (!row) return json({ ok: false, error: 'Duel not found.' }, 404);
    const sess = await getSessionCitizen(request, env);
    const challengerId = sess ? sess.row.citizen_id : cleanDisplayName(body.data.challengerId, 'Challenger');
    const score = clampInt(body.data.score, 0, 2000, 0);
    await env.DB.prepare(
      'INSERT INTO duel_attempts (duel_id, challenger_id, score, created_at) VALUES (?, ?, ?, ?)'
    ).bind(duelId, challengerId, score, Date.now()).run();
    const won = score > row.creator_score;
    return json({ ok: true, duelId, challengerId, score, creatorId: row.creator_id, creatorScore: row.creator_score, won });
  }

  if (m === 'POST' && p === '/api/feedback') {
    const body = await readJsonBody(request);
    if (!body.ok) return json({ ok: false, error: body.error }, body.status);
    const rating = clampInt(body.data.rating, 1, 5, 0);
    if (rating < 1 || rating > 5) return json({ ok: false, error: 'Please pick a 1–5 star rating.' }, 400);
    const allowedCats = new Set(['general', 'idea', 'bug', 'game', 'ui']);
    const category = allowedCats.has(body.data.category) ? body.data.category : 'general';
    const message = String(body.data.message || '').replace(/[<>]/g, '').trim().slice(0, 600);
    if (message.length < 3) return json({ ok: false, error: 'Please write a short note (at least 3 characters).' }, 400);
    const sess = await getSessionCitizen(request, env);
    const citizenId = sess ? sess.row.citizen_id : 'Guest';
    const device = String(body.data.device || '').replace(/[<>]/g, '').trim().slice(0, 48) || 'unknown';
    const res = await env.DB.prepare(
      'INSERT INTO feedback (rating, category, message, citizen_id, device, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).bind(rating, category, message, citizenId, device, Date.now()).run();
    console.log(JSON.stringify({ level: 'info', event: 'feedback', rating, category, citizenId }));
    return json({ ok: true, id: res.meta?.last_row_id || null }, 201);
  }

  return json({ ok: false, error: 'API route not found.' }, 404);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      try {
        return await handleApi(request, env, ctx, url);
      } catch (err) {
        console.error(JSON.stringify({ level: 'error', path: url.pathname, msg: String(err?.message || err) }));
        return json({ ok: false, error: 'Internal server error.' }, 500);
      }
    }
    return env.ASSETS.fetch(request);
  },
};
