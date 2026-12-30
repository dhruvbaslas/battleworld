// BATTLEWORLD v2.0 Phase 2 — Cloudflare Pages Functions Backend (_worker.js)
// Self-contained ES module for Cloudflare Pages Direct Upload (binding: env.DB = battleworld-db).
// Optional bindings: env.WAR_ROOM (Phase 3 Durable Object), env.CF_ACCESS_AUD (Zero Trust /admin).
// ZERO manual VAPID CLI setup required: auto-bootstraps ECDSA P-256 keys atomically into `internal_keys`.

const CANON_KEYS = new Set(["godemperordoom#1","reedrichards#1","suestorm#1","bengrimm#1","johnnystorm#1","valeria#1","captainbritain#1","blackknight#1","meggan#1","steverogers#1","khonshu#1","bast#1","redhulk#1","devildinosaur#1","kazar#1","tonystark#1","howardstark#1","kirioshiro#1","redking#1","docgreen#1","caiera#1","maestro#1","rickjones#1","janisjones#1","apocalypse#1","angelarchangel#1","holocaust#1","sheriffrogers#1","natashabarnes#1","bullseye1872#1","spiderqueen#1","agentvenom#1","maydayparker#1","regent#1","spinneret#1","spiderling#1","kingjames#1","witchhunterangela#1","carlosjavier#1","morganlefay#1","arkon#1","crystalman#1","shangchi#1","zhengzu#1","ironfist#1","hyperion#1","nighthawk#1","warriorwoman#1","killraven#1","oldskull#1","mshulla#1","thorunworthy#1","betaraybill#1","ultimatethor#1","normanosborn#1","spidergwen#1","spidermanindia#1","kidironman#1","kidcap#1","kidcyclops#1","sheriffstrange#1","wong#1","clea#1","medusa#1","blackbolt#1","milesmorales#1","shiklah#1","themaker#1","korvac#1","jimhammond#1","presidentstark#1","generalamerica#1","miriamsharpe#1","howardthehuman#1","beverlyswitzler#1","wilsonduck#1","cleaeast#1","karlmordo#1","kazantsev#1","arnimzola#1","baronzemo#1","nomad#1","miguelohara#1","miguelstone#1","hercules2099#1","caroldanvers#1","jacquelinecochran#1","monicarambeau#1","magneto#1","scarletwitch#1","quicksilver#1","presidentkelly#1","mastermold#1","rachelsummers#1","oldmanlogan#1","clintbarton#1","redskull#1","cyclops#1","emmafrost#1","beak#1","professorx#1","jeangrey#1","rogue92#1","modok#1","bullseye#1","angela#1","shehulk#1","nicominoru#1","singularity#1","mistersinister#1","baronessex#1","sinisterclone#1","madelynepryor#1","magik#1","sym#1","zombiecap#1","zombiegiantman#1","elsabloodstone#1","lordultron#1","ultronprime#1","hankpym#1","annihilus#1","novaprime#1","gamora#1","abigailbrand#1","benthingwall#1","katebishop#1","thebeyonder#1","moleculeman#1","volcana#1","alioth#1","classicloki#1","deadpool#1","kang#1","ravonna#1","ironlad#1"]);
const VALID_DOMAINS = new Set(["doomstadt","higher-avalon","helios","savage-land","technopolis","greenland","dystopia","apocalypse","valley-of-doom","spider-island","regency","king-james","weirdworld","kun-lun","utopolis","new-mars","doomgard","arachnia","marville","eye-of-agamotto","manhattan","the-city","warzone","new-quack-city","far-east","hydra-empire","2099","hala-field","monarchy-of-m","sentinel-territories","wastelands","mutopia","westchester","killville","arcadia","bar-sinister","limbo","deadlands","perfection","new-xandar","the-shield","beyonder-1984","the-void","chronopolis"]);
const VALID_FACTIONS = new Set(["house-of-doom","thor-corps","shield-garrison","raft-resistance","the-cabal","carol-corps","arcane-circle","a-force","house-of-m","tribal-hulks","ultron-alchemax","exile-horde"]);
const RESERVED_NAMES = new Set(['admin','system','moderator','mod','official','root','support','battleworld','marvel','disney','null','undefined']);
const BAD_WORDS = ['fuck','shit','bitch','asshole','nigger','cunt','slut','whore','rape','nazi'];

const ISO8_REWARDS = {
  mystery: { iso8: 100, xp: 100 },
  dilemma: { iso8: 50, xp: 50 },
  relic_hunt: { iso8: 150, xp: 150 },
  trivia_cap: { iso8: 20, xp: 20, dailyCapIso8: 120 },
  incursion: { iso8: 75, xp: 120 },
};

const BLUEPRINT_TEMPLATES = [
  { key: 'patrol_drone', label: 'Iron Patrol Drone', category: 'offense', tier: 1, affinity: 'tech', cost: 100, power: 40, hpBonus: 0 },
  { key: 'hex_bolt', label: 'Darkhold Hex Bolt', category: 'offense', tier: 1, affinity: 'mystic', cost: 125, power: 48, hpBonus: 0 },
  { key: 'repulsor_barrage', label: 'Repulsor Barrage', category: 'offense', tier: 2, affinity: 'tech', cost: 400, power: 75, hpBonus: 0 },
  { key: 'bifrost_strike', label: 'Bifrost Orbital Strike', category: 'offense', tier: 2, affinity: 'mystic', cost: 450, power: 85, hpBonus: 0 },
  { key: 'helicarrier_volley', label: 'Helicarrier Volley', category: 'offense', tier: 3, affinity: 'tech', cost: 750, power: 130, hpBonus: 0 },
  { key: 'gamma_cataclysm', label: 'Gamma Cataclysm', category: 'offense', tier: 3, affinity: 'cosmic', cost: 800, power: 145, hpBonus: 0 },
  { key: 'dome_shield', label: 'Dome Shield Upgrade', category: 'defense', tier: 1, affinity: 'tech', cost: 150, power: 0, hpBonus: 220 },
  { key: 'canon_boost', label: 'Canon Defender Boost', category: 'defense', tier: 2, affinity: 'mystic', cost: 400, power: 0, hpBonus: 360 },
  { key: 'wall_repair', label: 'Wall Repair Kit', category: 'defense', tier: 1, affinity: 'cosmic', cost: 100, power: 0, hpBonus: 180 },
];
const AFFINITY_BEATS = { tech: 'mystic', mystic: 'cosmic', cosmic: 'tech' };
const DOMAIN_AFFINITY = { technopolis:'tech','2099':'tech','the-city':'tech','sentinel-territories':'tech','hydra-empire':'tech', doomstadt:'mystic','eye-of-agamotto':'mystic',limbo:'mystic',weirdworld:'mystic','kun-lun':'mystic', 'new-xandar':'cosmic','hala-field':'cosmic',greenland:'cosmic',dystopia:'cosmic','savage-land':'cosmic' };
const OC_QUESTIONS = [
  { id:'oc1', q:'Who rules Battleworld from Castle Doom?', opts:['God Emperor Doom','Thanos','Kang','Ultron'], ans:0 },
  { id:'oc2', q:'Which wall separates north from south?', opts:['The Shield','The Divide','The Rift','The Arc'], ans:0 },
  { id:'oc3', q:'What corps enforces Doom’s law?', opts:['Thor Corps','Nova Corps','X-Corps','Iron Guard'], ans:0 },
  { id:'oc4', q:'Who built Battleworld in 1984?', opts:['The Beyonder','Reed Richards','Loki','Galactus'], ans:0 },
  { id:'oc5', q:'Who anchors Battleworld’s power for Doom?', opts:['Molecule Man','Silver Surfer','Wanda','Vision'], ans:0 },
];

const MAX_BODY_BYTES = 80 * 1024;
const PBKDF2_ITERS = 100000;
const SESSION_TTL_MS = 90 * 24 * 60 * 60 * 1000;
const MAX_FAILS = 5;
const LOCK_MS = 5 * 60 * 1000;
const RATE_BUCKETS = new Map();
const enc = new TextEncoder();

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
  if (!origin) return true;
  try {
    const o = new URL(origin);
    return o.origin === url.origin || o.hostname === 'localhost' || o.hostname === '127.0.0.1' || o.hostname === 'battle-world.pages.dev' || o.hostname.endsWith('.battle-world.pages.dev');
  } catch { return false; }
}

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...extraHeaders },
  });
}

function b64urlEncode(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = '';
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(str) {
  const norm = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = norm.length % 4 === 0 ? '' : '='.repeat(4 - (norm.length % 4));
  const bin = atob(norm + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function concatBytes(...chunks) {
  let total = 0; for (const c of chunks) total += c.length;
  const out = new Uint8Array(total); let off = 0;
  for (const c of chunks) { out.set(c, off); off += c.length; }
  return out;
}
function ensureRawEcdsaSig(sigBuf) {
  const bytes = new Uint8Array(sigBuf);
  if (bytes.length === 64 || bytes[0] !== 0x30) return bytes;
  let off = 2; if (bytes[1] & 0x80) off = 2 + (bytes[1] & 0x7f);
  const rLen = bytes[off + 1], r = bytes.slice(off + 2, off + 2 + rLen);
  const sOff = off + 2 + rLen, sLen = bytes[sOff + 1], s = bytes.slice(sOff + 2, sOff + 2 + sLen);
  const out = new Uint8Array(64);
  const rt = r[0] === 0 && r.length > 32 ? r.slice(1) : r;
  const st = s[0] === 0 && s.length > 32 ? s.slice(1) : s;
  out.set(rt, 32 - rt.length); out.set(st, 64 - st.length);
  return out;
}

// Zero-Touch Auto-Bootstrapped VAPID Keys (RFC 8292) stored atomically in `internal_keys`
async function getOrCreateVapidKeys(env) {
  if (env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY) {
    return { publicKeyRaw: env.VAPID_PUBLIC_KEY, privateKeyJwk: env.VAPID_PRIVATE_KEY, subject: env.VAPID_SUBJECT || 'mailto:admin@battle-world.pages.dev' };
  }
  const existing = await env.DB.prepare("SELECT public_key_raw, private_key_jwk, subject FROM internal_keys WHERE key_name = 'vapid_default'").first();
  if (existing) return { publicKeyRaw: existing.public_key_raw, privateKeyJwk: existing.private_key_jwk, subject: existing.subject };

  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const pubRaw = b64urlEncode(new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey)));
  const privJwk = JSON.stringify(await crypto.subtle.exportKey('jwk', kp.privateKey));
  const subject = 'mailto:admin@battle-world.pages.dev';
  await env.DB.prepare("INSERT OR IGNORE INTO internal_keys (key_name, public_key_raw, private_key_jwk, subject, created_at) VALUES ('vapid_default', ?, ?, ?, ?)")
    .bind(pubRaw, privJwk, subject, new Date().toISOString()).run();
  const winner = await env.DB.prepare("SELECT public_key_raw, private_key_jwk, subject FROM internal_keys WHERE key_name = 'vapid_default'").first();
  return { publicKeyRaw: winner.public_key_raw, privateKeyJwk: winner.private_key_jwk, subject: winner.subject };
}

async function hkdfBits(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, len * 8));
}

async function sendWebPushRaw(sub, payloadObj, vapidKeys, { ttl = 86400, urgency = 'normal' } = {}) {
  let u; try { u = new URL(sub.endpoint); } catch { return { ok: false, status: 400, gone: false }; }
  if (u.protocol !== 'https:' && u.hostname !== '127.0.0.1' && u.hostname !== 'localhost') return { ok: false, status: 400, gone: false };

  const jwk = typeof vapidKeys.privateKeyJwk === 'string' ? JSON.parse(vapidKeys.privateKeyJwk) : vapidKeys.privateKeyJwk;
  const privKey = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const h = b64urlEncode(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const pl = b64urlEncode(enc.encode(JSON.stringify({ aud: u.origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: vapidKeys.subject })));
  const sig = ensureRawEcdsaSig(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, privKey, enc.encode(`${h}.${pl}`)));
  const authHdr = `vapid t=${h}.${pl}.${b64urlEncode(sig)}, k=${vapidKeys.publicKeyRaw}`;

  const uaPubBytes = b64urlDecode(sub.p256dh);
  const authSec = b64urlDecode(sub.auth);
  const asKp = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPubBytes = new Uint8Array(await crypto.subtle.exportKey('raw', asKp.publicKey));
  const uaPubKey = await crypto.subtle.importKey('raw', uaPubBytes, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaPubKey }, asKp.privateKey, 256));
  const ikm = await hkdfBits(authSec, shared, concatBytes(enc.encode('WebPush: info\0'), uaPubBytes, asPubBytes), 32);
  const salt = new Uint8Array(16); crypto.getRandomValues(salt);
  const cek = await hkdfBits(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdfBits(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const aesKey = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce, tagLength: 128 }, aesKey, concatBytes(enc.encode(JSON.stringify(payloadObj)), new Uint8Array([0x02]))));
  const rs = new Uint8Array(4); new DataView(rs.buffer).setUint32(0, 4096, false);
  const body = concatBytes(salt, rs, new Uint8Array([asPubBytes.length]), asPubBytes, ct);

  const res = await fetch(sub.endpoint, {
    method: 'POST',
    headers: { 'Authorization': authHdr, 'Content-Type': 'application/octet-stream', 'Content-Encoding': 'aes128gcm', 'TTL': String(ttl), 'Urgency': urgency },
    body,
  });
  return { ok: res.status >= 200 && res.status < 300, status: res.status, gone: res.status === 404 || res.status === 410 };
}

async function dispatchPushBatch(env, subs, payloadObj, { bypassCap = false } = {}) {
  const vapid = await getOrCreateVapidKeys(env);
  const now = Date.now();
  const capRow = await env.DB.prepare("SELECT config_value FROM game_config WHERE config_key = 'max_pushes_per_24h'").first();
  const cap = Number(capRow?.config_value || 2);
  let sent = 0, pruned = 0;
  for (const sub of subs) {
    let count = sub.pushes_24h_count || 0;
    let resetAt = sub.pushes_24h_reset_at || 0;
    if (now > resetAt) { count = 0; resetAt = now + 86400000; }
    if (!bypassCap && count >= cap) continue;
    try {
      const r = await sendWebPushRaw(sub, payloadObj, vapid);
      if (r.gone) {
        await env.DB.prepare('DELETE FROM push_subscriptions WHERE endpoint = ?').bind(sub.endpoint).run();
        pruned++;
      } else if (r.ok) {
        sent++;
        if (!bypassCap) {
          await env.DB.prepare('UPDATE push_subscriptions SET pushes_24h_count = ?, pushes_24h_reset_at = ?, updated_at = ? WHERE endpoint = ?').bind(count + 1, resetAt, now, sub.endpoint).run();
        }
      }
    } catch {}
  }
  return { sent, pruned };
}

async function ensureAutoReleaseDispatched(env, ctx, requestUrl) {
  try {
    let relJson = null;
    if (env.ASSETS) {
      const r = await env.ASSETS.fetch(new URL('/data/releases.json', requestUrl));
      if (r.ok) relJson = await r.json();
    }
    const latest = relJson?.releases?.[0];
    if (!latest?.version) return;
    const claim = await env.DB.prepare('INSERT OR IGNORE INTO dispatched_releases (version, dispatched_at) VALUES (?, ?)').bind(String(latest.version), new Date().toISOString()).run();
    if (!claim?.meta?.changes) return;

    const now = Date.now();
    const bodyPlain = (latest.bullets || []).map(b => `• ${b}`).join('\n');
    await env.DB.prepare("INSERT INTO announcements (source, title, body_md_plain, cta_label, cta_deep_link, audience, priority, publish_at, expires_at, is_active, created_at) VALUES ('auto_release', ?, ?, ?, ?, 'all', 'normal', ?, ?, 1, ?)")
      .bind(String(latest.title || `Battleworld v${latest.version}`).slice(0, 120), bodyPlain.slice(0, 1500), latest.ctaLabel || null, latest.ctaDeepLink || null, now, now + 30 * 86400000, now).run();
    await env.DB.prepare("INSERT INTO audit_logs (actor, action, target, detail, created_at) VALUES ('system', 'auto_release_dispatch', ?, ?, ?)")
      .bind(String(latest.version), String(latest.title || '').slice(0, 120), now).run();

    if (latest.sendPush !== false) {
      ctx.waitUntil((async () => {
        const subsRes = await env.DB.prepare('SELECT * FROM push_subscriptions WHERE pref_updates = 1 LIMIT 500').all();
        if (subsRes.results?.length) {
          await dispatchPushBatch(env, subsRes.results, {
            title: `Battleworld v${latest.version}`,
            body: String(latest.title || 'New update live on Battleworld!').slice(0, 140),
            url: latest.ctaDeepLink || '/',
            tag: `release_${latest.version}`,
          });
        }
      })().catch(() => {}));
    }
  } catch {}
}

function bytesToHex(buf) { const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf); let o = ''; for (let i = 0; i < b.length; i++) o += b[i].toString(16).padStart(2, '0'); return o; }
function hexToBytes(hex) { const c = String(hex || ''); const o = new Uint8Array(Math.floor(c.length / 2)); for (let i = 0; i < o.length; i++) o[i] = parseInt(c.slice(i * 2, i * 2 + 2), 16); return o; }
function timingSafeEqualHex(a, b) { if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
async function hashPin(pin, saltHex) { const k = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']); return bytesToHex(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: hexToBytes(saltHex), iterations: PBKDF2_ITERS, hash: 'SHA-256' }, k, 256)); }
async function sha256Hex(str) { return bytesToHex(await crypto.subtle.digest('SHA-256', enc.encode(str))); }
function randomTokenHex(n = 32) { const b = new Uint8Array(n); crypto.getRandomValues(b); return bytesToHex(b); }
function stripHtml(s, maxLen = 600) { return String(s || '').replace(/<[^>]*>/g, '').replace(/[<>]/g, '').trim().slice(0, maxLen); }
function clampInt(val, min, max, fb = 0) { const n = Math.floor(Number(val)); return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fb; }
function cleanDisplayName(raw, fb) { const s = stripHtml(raw, 32); return s || fb; }
function utcDayKey() { return new Date().toISOString().slice(0, 10); }
function seasonInfo() { const d = new Date(), dn = (d.getUTCDay() + 6) % 7, thu = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dn + 3)), fThu = new Date(Date.UTC(thu.getUTCFullYear(), 0, 4)), wk = 1 + Math.round(((thu - fThu) / 86400000 - 3 + ((fThu.getUTCDay() + 6) % 7)) / 7); return { seasonKey: `${thu.getUTCFullYear()}-W${String(wk).padStart(2, '0')}`, weekEnd: Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dn + 7, 0, 0, 0) }; }

function validateHandle(raw) {
  const parts = String(raw || '').trim().split('#');
  if (parts.length !== 2) return { ok: false, error: 'Use Name#Number format (e.g. Stark#7).' };
  const base = parts[0].trim().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 24);
  const numStr = parts[1].trim();
  if (base.length < 2 || base.length > 24) return { ok: false, error: 'Name must be 2–24 chars.' };
  const low = base.toLowerCase();
  if (RESERVED_NAMES.has(low)) return { ok: false, error: `${base} is reserved.` };
  if (BAD_WORDS.some(w => low.includes(w))) return { ok: false, error: 'Name rejected.' };
  if (!/^\d+$/.test(numStr)) return { ok: false, error: 'Number must be digits.' };
  const num = parseInt(numStr, 10);
  if (num < 1 || num > 999999) return { ok: false, error: 'Number must be 1–999999.' };
  return { ok: true, base, num, display: `${base}#${num}`, key: `${low}#${num}` };
}
function validatePin(pin) { const s = String(pin ?? '').trim(); return /^\d{4,8}$/.test(s) ? { ok: true, pin: s } : { ok: false, error: 'PIN must be 4–8 digits.' }; }

function sanitizeStateForCloud(raw, r) {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const out = {
    version: 5, onboarded: true, citizenId: r.citizen_id, citizenKey: r.citizen_key, displayName: r.display_name,
    ownedIds: [r.citizen_id], renameUsed: !!r.rename_used, anonymous: false, confirmedFaction: r.faction_id, homeDomain: r.home_domain,
    hometownCity: typeof src.hometownCity === 'string' ? src.hometownCity.slice(0, 64) : null,
    hometownDomain: typeof src.hometownDomain === 'string' && VALID_DOMAINS.has(src.hometownDomain) ? src.hometownDomain : null,
    xp: clampInt(src.xp, 0, 50000, r.xp || 0),
    iso8Balance: r.iso8_balance ?? 100,
    streak: clampInt(src.streak, 0, 3650, r.streak || 0),
    lastActiveDay: typeof src.lastActiveDay === 'string' ? src.lastActiveDay.slice(0, 12) : null,
    mysteryStreak: clampInt(src.mysteryStreak, 0, 3650, 0),
    mysteryWins: clampInt(src.mysteryWins, 0, 3650, r.mystery_wins || 0),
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
    duelWins: clampInt(src.duelWins, 0, 9999, 0), tipsDismissed: true,
    rewardLedger: src.rewardLedger && typeof src.rewardLedger === 'object' && !Array.isArray(src.rewardLedger) ? src.rewardLedger : {},
    daily: src.daily && typeof src.daily === 'object' && !Array.isArray(src.daily) ? src.daily : {},
  };
  let s = JSON.stringify(out);
  if (s.length > 60000) { out.daily = {}; s = JSON.stringify(out); }
  return { state: out, json: s };
}

function publicCitizen(r) {
  return {
    citizenId: r.citizen_id, displayName: r.display_name, factionId: r.faction_id, homeDomain: r.home_domain,
    xp: r.xp, iso8Balance: r.iso8_balance ?? 100, mvpScore: r.mvp_score ?? 0,
    relicsCount: r.relics_count, stampsCount: r.stamps_count, streak: r.streak, mysteryWins: r.mystery_wins,
    renameUsed: !!r.rename_used, isBanned: !!r.is_banned, createdAt: r.created_at, updatedAt: r.updated_at,
  };
}

async function readJsonBody(request) {
  const len = Number(request.headers.get('content-length') || 0);
  if (len > MAX_BODY_BYTES) return { ok: false, status: 413, error: 'Payload too large.' };
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return { ok: false, status: 413, error: 'Payload too large.' };
  if (!text) return { ok: true, data: {} };
  try {
    const d = JSON.parse(text);
    if (!d || typeof d !== 'object' || Array.isArray(d)) return { ok: false, status: 400, error: 'Invalid JSON.' };
    return { ok: true, data: d };
  } catch { return { ok: false, status: 400, error: 'Malformed JSON.' }; }
}

async function getSessionCitizen(request, env) {
  const auth = request.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ')) return null;
  const raw = auth.slice(7).trim();
  if (raw.length < 32 || raw.length > 128) return null;
  const h = await sha256Hex(raw);
  const row = await env.DB.prepare('SELECT c.*, s.expires_at FROM sessions s JOIN citizens c ON c.citizen_key = s.citizen_key WHERE s.token_hash = ? AND s.expires_at > ?').bind(h, Date.now()).first();
  if (!row || row.is_banned) return null;
  return { row, tokenHash: h };
}

async function issueSession(env, citizenKey, ctx) {
  const t = randomTokenHex(32), h = await sha256Hex(t), now = Date.now();
  await env.DB.prepare('INSERT INTO sessions (token_hash, citizen_key, created_at, expires_at) VALUES (?, ?, ?, ?)').bind(h, citizenKey, now, now + SESSION_TTL_MS).run();
  ctx.waitUntil(env.DB.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(now).run().catch(() => {}));
  return t;
}

// Cloudflare Access (Zero Trust) JWT Gate for /admin & /api/admin/*
async function verifyAdminAccess(request, env) {
  if (env.LOCAL_DEV_ADMIN_BYPASS === '1' && new URL(request.url).hostname === '127.0.0.1') {
    const mock = request.headers.get('X-Dev-Admin-Token');
    if (mock && mock === env.LOCAL_DEV_ADMIN_TOKEN) return { ok: true, actor: 'local-dev-admin' };
  }
  const jwt = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!jwt) return { ok: false, status: 401, error: 'Missing Cloudflare Access assertion.' };
  const parts = jwt.split('.');
  if (parts.length !== 3) return { ok: false, status: 401, error: 'Malformed Access JWT.' };
  try {
    const header = JSON.parse(new TextDecoder().decode(b64urlDecode(parts[0])));
    const payload = JSON.parse(new TextDecoder().decode(b64urlDecode(parts[1])));
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return { ok: false, status: 401, error: 'Access token expired.' };
    if (env.CF_ACCESS_AUD && payload.aud && !(Array.isArray(payload.aud) ? payload.aud.includes(env.CF_ACCESS_AUD) : payload.aud === env.CF_ACCESS_AUD)) {
      return { ok: false, status: 403, error: 'Access audience mismatch.' };
    }
    if (!env.CF_ACCESS_TEAM_DOMAIN) return { ok: false, status: 403, error: 'Access team domain not configured.' };
    const certsRes = await fetch(`https://${env.CF_ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`);
    if (!certsRes.ok) return { ok: false, status: 401, error: 'Unable to fetch Access certs.' };
    const jwks = await certsRes.json();
    const jwk = (jwks.keys || []).find(k => k.kid === header.kid);
    if (!jwk) return { ok: false, status: 401, error: 'Unknown signing key.' };
    const pub = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', pub, b64urlDecode(parts[2]), enc.encode(`${parts[0]}.${parts[1]}`));
    if (!ok) return { ok: false, status: 401, error: 'Invalid Access signature.' };
    return { ok: true, actor: payload.email || 'cf-access-admin' };
  } catch {
    return { ok: false, status: 401, error: 'Access verification failed.' };
  }
}

async function ensureTerritoryBlueprints(env, territoryId) {
  if (!VALID_DOMAINS.has(territoryId)) return [];
  const now = Date.now();
  await env.DB.prepare('INSERT OR IGNORE INTO territory_state (territory_id, updated_at) VALUES (?, ?)').bind(territoryId, now).run();
  for (const tpl of BLUEPRINT_TEMPLATES) {
    await env.DB.prepare('INSERT OR IGNORE INTO territory_blueprints (territory_id, blueprint_key, label, category, tier, affinity, cost_iso8, funded_iso8, status, hp_bonus, power, level, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 0, "funding", ?, ?, 1, ?)')
      .bind(territoryId, tpl.key, tpl.label, tpl.category, tpl.tier, tpl.affinity, tpl.cost, tpl.hpBonus, tpl.power, now).run();
  }
  const res = await env.DB.prepare('SELECT * FROM territory_blueprints WHERE territory_id = ? ORDER BY tier ASC, category DESC, cost_iso8 ASC').bind(territoryId).all();
  return res.results || [];
}

async function handleApi(request, env, ctx, url) {
  if (!env.DB) return json({ ok: false, error: 'Database binding unavailable.' }, 503);
  if (!isAllowedOrigin(request, url)) return json({ ok: false, error: 'Origin not allowed.' }, 403);
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  if (request.method !== 'GET' && request.method !== 'HEAD' && !checkRateLimit(`ip:${ip}:${url.pathname}`, url.pathname === '/api/feedback' ? 6 : 30, 60000)) {
    return json({ ok: false, error: 'Too many requests.' }, 429);
  }
  const p = url.pathname, m = request.method;

  // --- Admin Portal API (Cloudflare Access Protected) ---
  if (p.startsWith('/api/admin/')) {
    const adm = await verifyAdminAccess(request, env);
    if (!adm.ok) return json({ ok: false, error: adm.error }, adm.status);
    if (m === 'GET' && p === '/api/admin/citizens') {
      const res = await env.DB.prepare('SELECT citizen_key, citizen_id, display_name, faction_id, home_domain, xp, iso8_balance, mvp_score, is_banned, created_at FROM citizens ORDER BY xp DESC LIMIT 200').all();
      return json({ ok: true, citizens: res.results || [] });
    }
    if (m === 'POST' && p === '/api/admin/citizen/ban') {
      const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
      const ck = String(b.data.citizenKey || '').trim().toLowerCase();
      const banned = b.data.banned ? 1 : 0;
      await env.DB.prepare('UPDATE citizens SET is_banned = ?, updated_at = ? WHERE citizen_key = ?').bind(banned, Date.now(), ck).run();
      await env.DB.prepare("INSERT INTO audit_logs (actor, action, target, detail, created_at) VALUES (?, 'citizen_ban', ?, ?, ?)").bind(adm.actor, ck, banned ? 'banned' : 'unbanned', Date.now()).run();
      return json({ ok: true });
    }
    if (m === 'GET' && p === '/api/admin/config') {
      const res = await env.DB.prepare('SELECT * FROM game_config ORDER BY config_key ASC').all();
      return json({ ok: true, config: res.results || [] });
    }
    if (m === 'POST' && p === '/api/admin/config') {
      const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
      const key = String(b.data.key || '').replace(/[^a-z0-9_]/g, '');
      const val = stripHtml(String(b.data.value ?? ''), 64);
      if (!key) return json({ ok: false, error: 'Invalid config key.' }, 400);
      await env.DB.prepare('UPDATE game_config SET config_value = ?, updated_at = ? WHERE config_key = ?').bind(val, Date.now(), key).run();
      await env.DB.prepare("INSERT INTO audit_logs (actor, action, target, detail, created_at) VALUES (?, 'config_update', ?, ?, ?)").bind(adm.actor, key, val, Date.now()).run();
      return json({ ok: true });
    }
    if (m === 'POST' && p === '/api/admin/war/clear-shield') {
      const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
      const tid = String(b.data.territoryId || '').trim();
      if (tid && VALID_DOMAINS.has(tid)) {
        await env.DB.prepare('UPDATE territory_state SET peace_shield_until = 0, attack_cooldown_until = 0, updated_at = ? WHERE territory_id = ?').bind(Date.now(), tid).run();
      } else {
        await env.DB.prepare('UPDATE territory_state SET peace_shield_until = 0, attack_cooldown_until = 0, updated_at = ?').bind(Date.now()).run();
      }
      await env.DB.prepare("INSERT INTO audit_logs (actor, action, target, detail, created_at) VALUES (?, 'clear_shield', ?, 'admin override', ?)").bind(adm.actor, tid || 'all', Date.now()).run();
      return json({ ok: true });
    }
    if (m === 'GET' && p === '/api/admin/announcements') {
      const res = await env.DB.prepare('SELECT * FROM announcements ORDER BY created_at DESC LIMIT 50').all();
      return json({ ok: true, announcements: res.results || [] });
    }
    if (m === 'POST' && p === '/api/admin/announcements') {
      const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
      const title = stripHtml(b.data.title, 120);
      const body = stripHtml(b.data.body, 1500);
      if (!title || !body) return json({ ok: false, error: 'Title and body required.' }, 400);
      const ctaLabel = stripHtml(b.data.ctaLabel, 40) || null;
      const ctaLink = stripHtml(b.data.ctaDeepLink, 120) || null;
      const now = Date.now();
      await env.DB.prepare("INSERT INTO announcements (source, title, body_md_plain, cta_label, cta_deep_link, audience, priority, publish_at, expires_at, is_active, created_at) VALUES ('admin', ?, ?, ?, ?, 'all', 'normal', ?, ?, 1, ?)")
        .bind(title, body, ctaLabel, ctaLink, now, now + 30 * 86400000, now).run();
      await env.DB.prepare("INSERT INTO audit_logs (actor, action, target, detail, created_at) VALUES (?, 'announcement_create', ?, '', ?)").bind(adm.actor, title, now).run();
      return json({ ok: true }, 201);
    }
    if (m === 'GET' && p === '/api/admin/telemetry') {
      const [cit, subs, vapid, rels, claims, pooled, aud] = await Promise.all([
        env.DB.prepare('SELECT COUNT(*) AS cnt FROM citizens').first(),
        env.DB.prepare('SELECT COUNT(*) AS cnt FROM push_subscriptions').first(),
        env.DB.prepare("SELECT key_name FROM internal_keys WHERE key_name = 'vapid_default'").first(),
        env.DB.prepare('SELECT COUNT(*) AS cnt FROM dispatched_releases').first(),
        env.DB.prepare('SELECT COUNT(*) AS cnt FROM daily_claims WHERE utc_date = ?').bind(utcDayKey()).first(),
        env.DB.prepare('SELECT SUM(iso8_amount) AS s FROM blueprint_contributions').first(),
        env.DB.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 20').all(),
      ]);
      return json({ ok: true, citizens: cit?.cnt || 0, pushSubscribers: subs?.cnt || 0, vapidReady: !!vapid, dispatchedReleases: rels?.cnt || 0, claimsToday: claims?.cnt || 0, totalIso8Pooled: pooled?.s || 0, recentAudit: aud.results || [] });
    }
    return json({ ok: false, error: 'Admin route not found.' }, 404);
  }

  // --- Health ---
  if (m === 'GET' && p === '/api/health') {
    const c = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM citizens').first();
    return json({ ok: true, db: true, liveCitizens: c?.cnt || 0, phase: 2 });
  }

  // --- Zero-Touch Web Push Endpoints ---
  if (m === 'GET' && p === '/api/push/public-key') {
    const k = await getOrCreateVapidKeys(env);
    return json({ ok: true, enabled: true, publicKey: k.publicKeyRaw });
  }
  if (m === 'POST' && p === '/api/push/subscribe') {
    const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
    const endpoint = String(b.data.endpoint || '').trim().slice(0, 600);
    const p256dh = String(b.data.p256dh || '').trim().slice(0, 180);
    const auth = String(b.data.auth || '').trim().slice(0, 64);
    if (!endpoint || !p256dh || !auth) return json({ ok: false, error: 'Invalid subscription object.' }, 400);
    const sess = await getSessionCitizen(request, env);
    const now = Date.now();
    await env.DB.prepare(`INSERT INTO push_subscriptions (citizen_key, territory_id, faction_id, endpoint, p256dh, auth, pref_updates, pref_daily, pref_war_alerts, pushes_24h_count, pushes_24h_reset_at, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)
      ON CONFLICT(endpoint) DO UPDATE SET citizen_key=excluded.citizen_key, territory_id=excluded.territory_id, faction_id=excluded.faction_id, p256dh=excluded.p256dh, auth=excluded.auth, pref_updates=excluded.pref_updates, pref_daily=excluded.pref_daily, pref_war_alerts=excluded.pref_war_alerts, updated_at=excluded.updated_at`)
      .bind(sess?.row.citizen_key || null, sess?.row.home_domain || null, sess?.row.faction_id || null, endpoint, p256dh, auth, b.data.prefUpdates === 0 ? 0 : 1, b.data.prefDaily === 0 ? 0 : 1, b.data.prefWarAlerts === 0 ? 0 : 1, now + 86400000, now, now).run();
    return json({ ok: true }, 201);
  }
  if (m === 'PATCH' && p === '/api/push/prefs') {
    const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
    const endpoint = String(b.data.endpoint || '').trim();
    if (!endpoint) return json({ ok: false, error: 'Missing endpoint.' }, 400);
    await env.DB.prepare('UPDATE push_subscriptions SET pref_updates = ?, pref_daily = ?, pref_war_alerts = ?, updated_at = ? WHERE endpoint = ?')
      .bind(b.data.prefUpdates ? 1 : 0, b.data.prefDaily ? 1 : 0, b.data.prefWarAlerts ? 1 : 0, Date.now(), endpoint).run();
    return json({ ok: true });
  }
  if (m === 'DELETE' && p === '/api/push/subscribe') {
    const b = await readJsonBody(request);
    const endpoint = String(b.data?.endpoint || '').trim();
    if (endpoint) await env.DB.prepare('DELETE FROM push_subscriptions WHERE endpoint = ?').bind(endpoint).run();
    return json({ ok: true });
  }
  if (m === 'POST' && p === '/api/push/test') {
    const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
    const endpoint = String(b.data.endpoint || '').trim();
    const sub = await env.DB.prepare('SELECT * FROM push_subscriptions WHERE endpoint = ?').bind(endpoint).first();
    if (!sub) return json({ ok: false, error: 'Subscription not found.' }, 404);
    const res = await dispatchPushBatch(env, [sub], { title: 'Battleworld Test Alert', body: 'Alerts are working! You will get updates & war alerts automatically.', url: '/?play=daily', tag: 'bw_test' }, { bypassCap: true });
    return json({ ok: res.sent > 0, ...res });
  }

  // --- Announcements & Zero-Touch Release Auto-Dispatch ---
  if (m === 'GET' && p === '/api/announcements') {
    await ensureAutoReleaseDispatched(env, ctx, request.url);
    const sess = await getSessionCitizen(request, env);
    const now = Date.now();
    const res = await env.DB.prepare('SELECT * FROM announcements WHERE is_active = 1 AND publish_at <= ? AND (expires_at IS NULL OR expires_at > ?) ORDER BY publish_at DESC LIMIT 20').bind(now, now).all();
    let dismissed = new Set();
    if (sess?.row.dismissed_announcements_json) {
      try { dismissed = new Set(JSON.parse(sess.row.dismissed_announcements_json).map(String)); } catch {}
    }
    const list = (res.results || []).filter(a => {
      if (a.audience === 'citizens_only' && !sess) return false;
      if (a.audience === 'territory' && sess?.row.home_domain !== a.audience_value) return false;
      if (a.audience === 'faction' && sess?.row.faction_id !== a.audience_value) return false;
      return true;
    }).map(a => ({ ...a, seen: dismissed.has(String(a.id)) }));
    return json({ ok: true, announcements: list });
  }
  if (m === 'POST' && p === '/api/announcements/seen') {
    const sess = await getSessionCitizen(request, env);
    if (!sess) return json({ ok: true, localOnly: true });
    const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
    const ids = Array.isArray(b.data.ids) ? b.data.ids.map(String).slice(0, 50) : [];
    let dismissed = new Set();
    try { dismissed = new Set(JSON.parse(sess.row.dismissed_announcements_json || '[]').map(String)); } catch {}
    ids.forEach(id => dismissed.add(id));
    await env.DB.prepare('UPDATE citizens SET dismissed_announcements_json = ?, updated_at = ? WHERE citizen_key = ?').bind(JSON.stringify([...dismissed].slice(-200)), Date.now(), sess.row.citizen_key).run();
    return json({ ok: true });
  }

  // --- Silent Top-3 Population Balancing (Onboarding Assignment) ---
  if (m === 'POST' && p === '/api/onboarding/assign') {
    const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
    const raw = Array.isArray(b.data.candidates) ? b.data.candidates.filter(id => VALID_DOMAINS.has(id)) : [];
    const top3 = [...new Set(raw)].slice(0, 3);
    if (!top3.length) return json({ ok: false, error: 'Provide candidate territories.' }, 400);
    const rows = await env.DB.prepare('SELECT home_domain, COUNT(*) AS cnt FROM citizens WHERE is_banned = 0 GROUP BY home_domain').all();
    const counts = {};
    (rows.results || []).forEach(r => { counts[r.home_domain] = Number(r.cnt || 0); });
    const assigned = top3.map((id, idx) => ({ id, count: counts[id] || 0, idx })).sort((a, b) => a.count - b.count || a.idx - b.idx)[0].id;
    return json({ ok: true, territoryId: assigned, counts: Object.fromEntries(top3.map(id => [id, counts[id] || 0])) });
  }

  // --- Server-Authoritative Dual-Currency Claims (Iso-8 + XP) ---
  if (m === 'POST' && p === '/api/economy/claim') {
    const sess = await getSessionCitizen(request, env);
    if (!sess) return json({ ok: false, error: 'Sign in required to claim Iso-8.' }, 401);
    const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
    const activity = String(b.data.activity || '').trim();
    const cfg = ISO8_REWARDS[activity];
    if (!cfg) return json({ ok: false, error: 'Invalid activity type.' }, 400);
    const day = utcDayKey();
    const now = Date.now();

    if (activity === 'trivia_cap') {
      const capRow = await env.DB.prepare("SELECT config_value FROM game_config WHERE config_key = 'trivia_daily_iso8_cap'").first();
      const cap = Number(capRow?.config_value || 120);
      const used = await env.DB.prepare("SELECT SUM(iso8_awarded) AS s FROM daily_claims WHERE citizen_key = ? AND activity_type = 'trivia_cap' AND utc_date = ?").bind(sess.row.citizen_key, day).first();
      if ((used?.s || 0) >= cap) return json({ ok: true, alreadyClaimed: true, iso8Awarded: 0, iso8Balance: sess.row.iso8_balance ?? 100 });
      const award = Math.min(cfg.iso8, cap - (used?.s || 0));
      const claimKey = `trivia_cap_${now}`;
      await env.DB.batch([
        env.DB.prepare('INSERT INTO daily_claims (citizen_key, activity_type, utc_date, iso8_awarded, xp_awarded, created_at) VALUES (?, ?, ?, ?, ?, ?)').bind(sess.row.citizen_key, claimKey, day, award, cfg.xp, now),
        env.DB.prepare('UPDATE citizens SET iso8_balance = iso8_balance + ?, xp = xp + ?, last_active_date = ?, updated_at = ? WHERE citizen_key = ?').bind(award, cfg.xp, day, now, sess.row.citizen_key),
      ]);
      const fresh = await env.DB.prepare('SELECT iso8_balance, xp FROM citizens WHERE citizen_key = ?').bind(sess.row.citizen_key).first();
      return json({ ok: true, iso8Awarded: award, xpAwarded: cfg.xp, iso8Balance: fresh?.iso8_balance ?? 0, xp: fresh?.xp ?? 0 });
    }

    const ins = await env.DB.prepare('INSERT OR IGNORE INTO daily_claims (citizen_key, activity_type, utc_date, iso8_awarded, xp_awarded, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(sess.row.citizen_key, activity, day, cfg.iso8, cfg.xp, now).run();
    if (!ins?.meta?.changes) {
      return json({ ok: true, alreadyClaimed: true, iso8Awarded: 0, iso8Balance: sess.row.iso8_balance ?? 100, xp: sess.row.xp });
    }
    const stmts = [
      env.DB.prepare('UPDATE citizens SET iso8_balance = iso8_balance + ?, xp = xp + ?, last_active_date = ?, updated_at = ? WHERE citizen_key = ?').bind(cfg.iso8, cfg.xp, day, now, sess.row.citizen_key),
    ];
    if (activity === 'relic_hunt' && typeof b.data.relicId === 'string') {
      stmts.push(env.DB.prepare('INSERT OR IGNORE INTO unlocked_relics (citizen_key, relic_id, decoded_at) VALUES (?, ?, ?)').bind(sess.row.citizen_key, stripHtml(b.data.relicId, 48), now));
    }
    await env.DB.batch(stmts);
    const fresh = await env.DB.prepare('SELECT iso8_balance, xp FROM citizens WHERE citizen_key = ?').bind(sess.row.citizen_key).first();
    return json({ ok: true, alreadyClaimed: false, iso8Awarded: cfg.iso8, xpAwarded: cfg.xp, iso8Balance: fresh?.iso8_balance ?? 0, xp: fresh?.xp ?? 0 });
  }

  // --- Live 1v1 Territory War Arena (D1-backed, zero-DO required, same-origin!) ---
  async function settleLiveWarIfNeeded(w) {
    if (!w || w.status !== 'active') return w;
    const now = Date.now();
    if (w.attacker_hp > 0 && w.defender_hp > 0 && now < w.ends_at) return w;
    const winner = w.defender_hp <= 0 || w.attacker_hp > w.defender_hp ? w.attacker_id : w.defender_id;
    const loser = winner === w.attacker_id ? w.defender_id : w.attacker_id;
    let dmgMap = {}; try { dmgMap = JSON.parse(w.damage_json || '{}'); } catch {}
    const topMvp = Object.entries(dmgMap).sort((a, b) => b[1] - a[1])[0]?.[0] || w.declared_by;
    const salvage = winner === w.attacker_id ? '30% Iso-8 Salvage' : '25% Salvage + Streak';
    await env.DB.batch([
      env.DB.prepare("UPDATE live_wars SET status='ended', winner_id=?, salvage_summary=?, mvp_citizen_key=? WHERE id=? AND status='active'").bind(winner, salvage, topMvp, w.id),
      env.DB.prepare("INSERT OR IGNORE INTO war_history (idempotency_key, attacker_id, defender_id, winner_id, attacker_hp_end, defender_hp_end, damage_dealt, salvage_summary, mvp_citizen_key, started_at, ended_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
        .bind(w.id, w.attacker_id, w.defender_id, winner, w.attacker_hp, w.defender_hp, w.total_damage, salvage, topMvp, w.started_at, now),
      env.DB.prepare("INSERT INTO territory_state (territory_id, dominance_points, peace_shield_until, updated_at) VALUES (?,150,0,?) ON CONFLICT(territory_id) DO UPDATE SET dominance_points=dominance_points+150, updated_at=excluded.updated_at").bind(winner, now),
      env.DB.prepare("INSERT INTO territory_state (territory_id, peace_shield_until, damaged_until, updated_at) VALUES (?,?,?,?) ON CONFLICT(territory_id) DO UPDATE SET peace_shield_until=excluded.peace_shield_until, damaged_until=excluded.damaged_until, updated_at=excluded.updated_at").bind(loser, now + 3 * 3600000, now + 3600000, now),
      env.DB.prepare("UPDATE citizens SET mvp_score=mvp_score+100 WHERE citizen_key=?").bind(topMvp),
    ]);
    return { ...w, status: 'ended', winner_id: winner, loser_id: loser, salvage_summary: salvage, mvp_citizen_key: topMvp, attacker_hp_end: w.attacker_hp, defender_hp_end: w.defender_hp };
  }

  if (m === 'GET' && p === '/api/war/live') {
    let w = await env.DB.prepare("SELECT * FROM live_wars WHERE status='active' ORDER BY started_at DESC LIMIT 1").first();
    let lastEnded = null;
    if (w) {
      // Auto-resolve expired in-flight strikes
      const now = Date.now();
      const pending = await env.DB.prepare("SELECT * FROM live_war_strikes WHERE war_id=? AND resolved=0 AND impact_at<=?").bind(w.id, now).all();
      for (const st of pending.results || []) {
        const dmg = st.intercepted ? Math.max(1, Math.round(st.power * 0.55)) : st.power;
        const isToDef = st.to_id === w.defender_id;
        const canonDmg = isToDef ? 18 : 0;
        let dmgMap = {}; try { dmgMap = JSON.parse(w.damage_json || '{}'); } catch {}
        dmgMap[st.actor_key] = (dmgMap[st.actor_key] || 0) + dmg;
        w.total_damage = (w.total_damage || 0) + dmg;
        if (isToDef) { w.defender_hp = Math.max(0, w.defender_hp - dmg); w.attacker_hp = Math.max(0, w.attacker_hp - canonDmg); }
        else { w.attacker_hp = Math.max(0, w.attacker_hp - dmg); }
        w.damage_json = JSON.stringify(dmgMap);
        await env.DB.batch([
          env.DB.prepare("UPDATE live_war_strikes SET resolved=1, canon_counter=? WHERE id=?").bind(canonDmg, st.id),
          env.DB.prepare("UPDATE live_wars SET attacker_hp=?, defender_hp=?, damage_json=?, total_damage=? WHERE id=?").bind(w.attacker_hp, w.defender_hp, w.damage_json, w.total_damage, w.id),
        ]);
      }
      const checked = await settleLiveWarIfNeeded(w);
      if (checked.status === 'ended') { lastEnded = checked; w = null; } else w = checked;
    }
    const strikes = w ? ((await env.DB.prepare("SELECT * FROM live_war_strikes WHERE war_id=? ORDER BY fired_at DESC LIMIT 12").bind(w.id).all()).results || []) : [];
    const history = (await env.DB.prepare("SELECT * FROM war_history ORDER BY ended_at DESC LIMIT 8").all()).results || [];
    return json({ ok: true, war: w, strikes, history, lastEnded });
  }
  if (m === 'POST' && p === '/api/war/declare') {
    const s = await getSessionCitizen(request, env); if (!s) return json({ ok: false, error: 'Sign in required.' }, 401);
    const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
    const attacker = s.row.home_domain, defender = String(b.data.defenderId || '').trim();
    if (!VALID_DOMAINS.has(defender) || attacker === defender) return json({ ok: false, error: 'Pick a valid rival city.' }, 400);
    const existing = await env.DB.prepare("SELECT * FROM live_wars WHERE status='active' LIMIT 1").first();
    if (existing) {
      const checked = await settleLiveWarIfNeeded(existing);
      if (checked.status === 'active') return json({ ok: false, error: 'Another war is active right now!' }, 409);
    }
    const ts = await env.DB.prepare("SELECT peace_shield_until FROM territory_state WHERE territory_id=?").bind(defender).first();
    if (ts && ts.peace_shield_until > Date.now()) return json({ ok: false, error: `Peace Shield active — unlocks in ${Math.ceil((ts.peace_shield_until - Date.now()) / 60000)}m.` }, 409);
    const now = Date.now(), wid = `war_${now}`;
    const atkSt = await env.DB.prepare("SELECT max_defense_hp FROM territory_state WHERE territory_id=?").bind(attacker).first();
    const defSt = await env.DB.prepare("SELECT max_defense_hp FROM territory_state WHERE territory_id=?").bind(defender).first();
    const atkHp = Math.max(1000, atkSt?.max_defense_hp || 1000);
    const defHp = Math.max(1250, Math.round((defSt?.max_defense_hp || 1000) * 1.25));
    await env.DB.prepare("INSERT INTO live_wars (id, attacker_id, defender_id, declared_by, attacker_hp, attacker_max_hp, defender_hp, defender_max_hp, status, started_at, ends_at) VALUES (?,?,?,?,?,?,?,?,'active',?,?)")
      .bind(wid, attacker, defender, s.row.citizen_key, atkHp, atkHp, defHp, defHp, now, now + 240000).run();
    ctx.waitUntil((async () => {
      const sr = await env.DB.prepare("SELECT * FROM push_subscriptions WHERE territory_id=? AND pref_war_alerts=1 LIMIT 200").bind(defender).all();
      if (sr.results?.length) await dispatchPushBatch(env, sr.results, { title: `${defender} Under Attack!`, body: `${attacker} declared war on ${defender}! Tap to intercept.`, url: '/?war=live', tag: `war_${wid}` }, { bypassCap: true });
    })().catch(() => {}));
    const war = await env.DB.prepare("SELECT * FROM live_wars WHERE id=?").bind(wid).first();
    return json({ ok: true, war }, 201);
  }
  if (m === 'POST' && p === '/api/war/strike') {
    const s = await getSessionCitizen(request, env); if (!s) return json({ ok: false, error: 'Sign in required.' }, 401);
    const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
    const w = await env.DB.prepare("SELECT * FROM live_wars WHERE status='active' ORDER BY started_at DESC LIMIT 1").first();
    if (!w) return json({ ok: false, error: 'No active war.' }, 404);
    const now = Date.now();
    const last = await env.DB.prepare("SELECT fired_at FROM live_war_strikes WHERE war_id=? AND actor_key=? ORDER BY fired_at DESC LIMIT 1").bind(w.id, s.row.citizen_key).first();
    if (last && now - last.fired_at < 3000) return json({ ok: false, error: 'Weapon cooling down (3s).' }, 429);
    const fromId = s.row.home_domain === w.defender_id ? w.defender_id : w.attacker_id;
    const toId = fromId === w.attacker_id ? w.defender_id : w.attacker_id;
    const bpKey = String(b.data.blueprintKey || 'standard');
    let label = 'Standard Strike Volley', basePower = 35, atkAff = DOMAIN_AFFINITY[fromId] || 'tech';
    if (bpKey !== 'standard') {
      const bp = await env.DB.prepare("SELECT * FROM territory_blueprints WHERE territory_id=? AND blueprint_key=? AND status='armed'").bind(fromId, bpKey).first();
      if (bp) { label = bp.label; basePower = bp.power || 45; atkAff = bp.affinity || atkAff; }
    }
    const defAff = DOMAIN_AFFINITY[toId] || 'cosmic';
    const oc = await env.DB.prepare("SELECT * FROM live_war_overcharges WHERE war_id=? AND citizen_key=? AND won=1 AND used=0").bind(w.id, s.row.citizen_key).first();
    const overcharged = !!oc;
    if (overcharged) await env.DB.prepare("UPDATE live_war_overcharges SET used=1 WHERE war_id=? AND citizen_key=?").bind(w.id, s.row.citizen_key).run();
    const mult = (AFFINITY_BEATS[atkAff] === defAff ? 1.5 : 1.0) * (overcharged ? 2.0 : 1.0);
    const power = Math.max(10, Math.round(basePower * mult));
    const sid = `str_${now}_${Math.floor(Math.random() * 999)}`;
    await env.DB.prepare("INSERT INTO live_war_strikes (id, war_id, actor_key, from_id, to_id, weapon_label, affinity, power, overcharged, intercepted, resolved, fired_at, impact_at) VALUES (?,?,?,?,?,?,?,?,?,0,0,?,?)")
      .bind(sid, w.id, s.row.citizen_key, fromId, toId, label, atkAff, power, overcharged ? 1 : 0, now, now + 3500).run();
    await env.DB.prepare("UPDATE citizens SET mvp_score=mvp_score+? WHERE citizen_key=?").bind(Math.round(power * 0.5), s.row.citizen_key).run();
    return json({ ok: true, strike: { id: sid, from_id: fromId, to_id: toId, weapon_label: label, affinity: atkAff, power, overcharged, impact_at: now + 3500 } }, 201);
  }
  if (m === 'POST' && p === '/api/war/intercept') {
    const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
    const sid = String(b.data.strikeId || '');
    const st = await env.DB.prepare("SELECT * FROM live_war_strikes WHERE id=?").bind(sid).first();
    if (!st || st.resolved || st.intercepted || Date.now() > st.impact_at) return json({ ok: false, error: 'Too late to intercept.' }, 409);
    await env.DB.prepare("UPDATE live_war_strikes SET intercepted=1 WHERE id=?").bind(sid).run();
    return json({ ok: true, reductionPct: 45 });
  }
  if (m === 'POST' && p === '/api/war/overcharge/request') {
    const s = await getSessionCitizen(request, env); if (!s) return json({ ok: false, error: 'Sign in required.' }, 401);
    const w = await env.DB.prepare("SELECT id FROM live_wars WHERE status='active' LIMIT 1").first();
    if (!w) return json({ ok: false, error: 'No active war.' }, 404);
    const ex = await env.DB.prepare("SELECT * FROM live_war_overcharges WHERE war_id=? AND citizen_key=?").bind(w.id, s.row.citizen_key).first();
    if (ex) return json({ ok: false, error: 'Overcharge already used in this war.' }, 409);
    const q = OC_QUESTIONS[Math.floor(Math.random() * OC_QUESTIONS.length)];
    await env.DB.prepare("INSERT INTO live_war_overcharges (war_id, citizen_key, q_id, q_text, ans_idx, issued_at, used, won) VALUES (?,?,?,?,?,?,0,0)")
      .bind(w.id, s.row.citizen_key, q.id, q.q, q.ans, Date.now()).run();
    return json({ ok: true, prompt: { id: q.id, q: q.q, opts: q.opts } });
  }
  if (m === 'POST' && p === '/api/war/overcharge/answer') {
    const s = await getSessionCitizen(request, env); if (!s) return json({ ok: false, error: 'Sign in required.' }, 401);
    const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
    const w = await env.DB.prepare("SELECT id FROM live_wars WHERE status='active' LIMIT 1").first();
    if (!w) return json({ ok: false, error: 'No active war.' }, 404);
    const pr = await env.DB.prepare("SELECT * FROM live_war_overcharges WHERE war_id=? AND citizen_key=?").bind(w.id, s.row.citizen_key).first();
    if (!pr) return json({ ok: false, error: 'No active prompt.' }, 404);
    const inWindow = Date.now() - pr.issued_at <= 7000;
    const correct = inWindow && Number(b.data.choiceIdx) === pr.ans_idx;
    await env.DB.prepare("UPDATE live_war_overcharges SET won=? WHERE war_id=? AND citizen_key=?").bind(correct ? 1 : 0, w.id, s.row.citizen_key).run();
    return json({ ok: true, correct, inWindow });
  }
  if (m === 'POST' && p === '/api/war/settle') {
    const w = await env.DB.prepare("SELECT * FROM live_wars WHERE status='active' LIMIT 1").first();
    if (!w) return json({ ok: false, error: 'No active war.' }, 404);
    const settled = await settleLiveWarIfNeeded({ ...w, ends_at: 0 });
    return json({ ok: true, war: settled });
  }

  // --- Crowdfunded Blueprints & Atomic Funding ---
  if (m === 'GET' && p === '/api/territory/blueprints') {
    const sess = await getSessionCitizen(request, env);
    const tid = String(url.searchParams.get('territoryId') || sess?.row.home_domain || 'manhattan').trim();
    if (!VALID_DOMAINS.has(tid)) return json({ ok: false, error: 'Invalid territory.' }, 400);
    const blueprints = await ensureTerritoryBlueprints(env, tid);
    const tState = await env.DB.prepare('SELECT * FROM territory_state WHERE territory_id = ?').bind(tid).first();
    return json({ ok: true, territoryId: tid, blueprints, territoryState: tState });
  }
  if (m === 'POST' && p === '/api/territory/fund') {
    const sess = await getSessionCitizen(request, env);
    if (!sess) return json({ ok: false, error: 'Sign in required to fund blueprints.' }, 401);
    const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
    const tid = sess.row.home_domain;
    const bpKey = String(b.data.blueprintKey || '').trim();
    const reqAmt = clampInt(b.data.amount, 1, 200, 50);
    await ensureTerritoryBlueprints(env, tid);
    const bp = await env.DB.prepare('SELECT * FROM territory_blueprints WHERE territory_id = ? AND blueprint_key = ?').bind(tid, bpKey).first();
    if (!bp) return json({ ok: false, error: 'Blueprint not found.' }, 404);
    if (bp.status === 'armed' || bp.status === 'active') return json({ ok: false, error: 'Blueprint is already armed.' }, 409);

    const rem = Math.max(0, bp.cost_iso8 - bp.funded_iso8);
    const actualAmt = Math.min(reqAmt, rem);
    if (actualAmt <= 0) return json({ ok: false, error: 'Blueprint already fully funded.' }, 409);

    // Atomic debit preventing negative wallet / double-click race
    const debit = await env.DB.prepare('UPDATE citizens SET iso8_balance = iso8_balance - ?, mvp_score = mvp_score + ?, updated_at = ? WHERE citizen_key = ? AND iso8_balance >= ?')
      .bind(actualAmt, actualAmt, Date.now(), sess.row.citizen_key, actualAmt).run();
    if (!debit?.meta?.changes) return json({ ok: false, error: `Need ${actualAmt} Iso-8 — play Play Hub activities to earn more.` }, 409);

    const newFunded = Math.min(bp.cost_iso8, bp.funded_iso8 + actualAmt);
    const newlyArmed = newFunded >= bp.cost_iso8;
    const newStatus = newlyArmed ? (bp.category === 'defense' ? 'active' : 'armed') : 'funding';
    const now = Date.now();
    await env.DB.batch([
      env.DB.prepare('UPDATE territory_blueprints SET funded_iso8 = ?, status = ?, updated_at = ? WHERE id = ?').bind(newFunded, newStatus, now, bp.id),
      env.DB.prepare('INSERT INTO blueprint_contributions (territory_id, blueprint_key, citizen_key, iso8_amount, created_at) VALUES (?, ?, ?, ?, ?)').bind(tid, bpKey, sess.row.citizen_key, actualAmt, now),
    ]);
    if (newlyArmed && bp.category === 'defense' && bp.hp_bonus > 0) {
      await env.DB.prepare('UPDATE territory_state SET max_defense_hp = max_defense_hp + ?, defense_hp = MIN(max_defense_hp + ?, defense_hp + ?), defense_level = defense_level + 1, updated_at = ? WHERE territory_id = ?')
        .bind(bp.hp_bonus, bp.hp_bonus, bp.hp_bonus, now, tid).run();
    }
    if (newlyArmed) {
      ctx.waitUntil((async () => {
        const subs = await env.DB.prepare('SELECT * FROM push_subscriptions WHERE territory_id = ? AND pref_war_alerts = 1 LIMIT 200').bind(tid).all();
        if (subs.results?.length) {
          await dispatchPushBatch(env, subs.results, {
            title: `${bp.label} Armed!`,
            body: `Your territory ${tid} funded ${bp.label} to 100%. Tap to view War Room.`,
            url: '/?war=live',
            tag: `bp_armed_${tid}_${bpKey}`,
          });
        }
      })().catch(() => {}));
    }
    const freshCit = await env.DB.prepare('SELECT iso8_balance, mvp_score FROM citizens WHERE citizen_key = ?').bind(sess.row.citizen_key).first();
    const blueprints = await env.DB.prepare('SELECT * FROM territory_blueprints WHERE territory_id = ? ORDER BY tier ASC, category DESC, cost_iso8 ASC').bind(tid).all();
    return json({ ok: true, amountFunded: actualAmt, newlyArmed, iso8Balance: freshCit?.iso8_balance ?? 0, mvpScore: freshCit?.mvp_score ?? 0, blueprints: blueprints.results || [] });
  }

  // --- Rankings (Territories + Factions + MVPs) ---
  if (m === 'GET' && p === '/api/rankings') {
    const { seasonKey } = seasonInfo();
    const [terr, mvps, warRows, citRows] = await Promise.all([
      env.DB.prepare('SELECT * FROM territory_state ORDER BY dominance_points DESC, defense_hp DESC LIMIT 20').all(),
      env.DB.prepare('SELECT citizen_id, home_domain, faction_id, mvp_score, xp FROM citizens WHERE is_banned = 0 ORDER BY mvp_score DESC, xp DESC LIMIT 15').all(),
      env.DB.prepare('SELECT faction_id, SUM(points) AS pts FROM faction_war_events WHERE season_key = ? GROUP BY faction_id').bind(seasonKey).all(),
      env.DB.prepare('SELECT faction_id, COUNT(*) AS members, SUM(xp) AS xp_sum FROM citizens WHERE is_banned = 0 GROUP BY faction_id').all(),
    ]);
    const st = {};
    VALID_FACTIONS.forEach(fid => { st[fid] = { factionId: fid, warPoints: 0, members: 0, totalScore: 0 }; });
    (citRows.results || []).forEach(r => { if (st[r.faction_id]) { st[r.faction_id].members = r.members || 0; st[r.faction_id].totalScore += Math.round((r.xp_sum || 0) * 0.25); } });
    (warRows.results || []).forEach(r => { if (st[r.faction_id]) { st[r.faction_id].warPoints = r.pts || 0; st[r.faction_id].totalScore += r.pts || 0; } });
    return json({ ok: true, seasonKey, territories: terr.results || [], mvps: mvps.results || [], factions: Object.values(st).sort((a, b) => b.totalScore - a.totalScore) });
  }

  // --- Existing v1.x Citizen Auth, Census, War, Incursion, Duel & Feedback Routes ---
  if (m === 'GET' && p === '/api/check') {
    const v = validateHandle(url.searchParams.get('id') || '');
    if (!v.ok) return json({ ok: false, status: 'invalid', error: v.error }, 400);
    if (CANON_KEYS.has(v.key)) {
      let c = 2; while (c < 1000) { const ck = `${v.base.toLowerCase()}#${c}`; if (!CANON_KEYS.has(ck) && !(await env.DB.prepare('SELECT 1 FROM citizens WHERE citizen_key = ?').bind(ck).first())) break; c++; }
      return json({ ok: true, status: 'reserved', display: v.display, error: `${v.display} is reserved by Canon #1.`, suggestion: `${v.base}#${c}` });
    }
    const ex = await env.DB.prepare('SELECT citizen_id FROM citizens WHERE citizen_key = ?').bind(v.key).first();
    if (ex) {
      let c = v.num + 1; for (let i = 0; i < 50; i++) { const ck = `${v.base.toLowerCase()}#${c}`; if (!CANON_KEYS.has(ck) && !(await env.DB.prepare('SELECT 1 FROM citizens WHERE citizen_key = ?').bind(ck).first())) break; c++; }
      return json({ ok: true, status: 'taken', display: ex.citizen_id, error: `${ex.citizen_id} is already claimed.`, suggestion: `${v.base}#${c}` });
    }
    return json({ ok: true, status: 'available', display: v.display, key: v.key });
  }
  if (m === 'POST' && p === '/api/register') {
    const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
    const v = validateHandle(b.data.citizenId); if (!v.ok) return json({ ok: false, error: v.error }, 400);
    if (CANON_KEYS.has(v.key)) return json({ ok: false, error: `${v.display} is reserved.` }, 409);
    const pc = validatePin(b.data.pin); if (!pc.ok) return json({ ok: false, error: pc.error }, 400);
    const fid = String(b.data.factionId || '').trim(), hd = String(b.data.homeDomain || '').trim();
    if (!VALID_FACTIONS.has(fid) || !VALID_DOMAINS.has(hd)) return json({ ok: false, error: 'Invalid faction or realm.' }, 400);
    if (await env.DB.prepare('SELECT 1 FROM citizens WHERE citizen_key = ?').bind(v.key).first()) return json({ ok: false, code: 'TAKEN', error: `${v.display} is already claimed.` }, 409);
    const salt = randomTokenHex(16), ph = await hashPin(pc.pin, salt), dn = cleanDisplayName(b.data.displayName, v.base), now = Date.now();
    const { state: cs } = sanitizeStateForCloud(b.data.state, { citizen_key: v.key, citizen_id: v.display, display_name: dn, faction_id: fid, home_domain: hd, rename_used: 0, xp: 50, iso8_balance: 100, streak: 0, mystery_wins: 0 });
    cs.xp = Math.min(cs.xp, 1500);
    await env.DB.prepare('INSERT INTO citizens (citizen_key, citizen_id, display_name, pin_hash, pin_salt, faction_id, home_domain, xp, iso8_balance, relics_count, stamps_count, streak, mystery_wins, rename_used, state_json, failed_attempts, locked_until, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 100, ?, ?, ?, ?, 0, ?, 0, 0, ?, ?)')
      .bind(v.key, v.display, dn, ph, salt, fid, hd, cs.xp, cs.relics.length, cs.passportStamps.length, cs.streak, cs.mysteryWins, JSON.stringify(cs), now, now).run();
    const token = await issueSession(env, v.key, ctx);
    const saved = await env.DB.prepare('SELECT * FROM citizens WHERE citizen_key = ?').bind(v.key).first();
    return json({ ok: true, token, citizen: publicCitizen(saved), state: cs }, 201);
  }
  if (m === 'POST' && p === '/api/login') {
    const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
    const v = validateHandle(b.data.citizenId); if (!v.ok) return json({ ok: false, error: v.error }, 400);
    const pc = validatePin(b.data.pin); if (!pc.ok) return json({ ok: false, error: pc.error }, 400);
    const row = await env.DB.prepare('SELECT * FROM citizens WHERE citizen_key = ?').bind(v.key).first();
    if (!row) return json({ ok: false, error: 'Citizen not found.' }, 404);
    if (row.is_banned) return json({ ok: false, error: 'This account is suspended.' }, 403);
    const now = Date.now();
    if (row.locked_until && row.locked_until > now) return json({ ok: false, error: 'Account locked. Try again shortly.' }, 429);
    if (!timingSafeEqualHex(await hashPin(pc.pin, row.pin_salt), row.pin_hash)) {
      const f = (row.failed_attempts || 0) + 1, lu = f >= MAX_FAILS ? now + LOCK_MS : 0;
      await env.DB.prepare('UPDATE citizens SET failed_attempts = ?, locked_until = ?, updated_at = ? WHERE citizen_key = ?').bind(f >= MAX_FAILS ? 0 : f, lu, now, row.citizen_key).run();
      return json({ ok: false, error: lu ? 'Locked for 5 minutes.' : 'Incorrect PIN.' }, lu ? 429 : 401);
    }
    await env.DB.prepare('UPDATE citizens SET failed_attempts = 0, locked_until = 0 WHERE citizen_key = ?').bind(row.citizen_key).run();
    const token = await issueSession(env, row.citizen_key, ctx);
    let ps = {}; try { ps = JSON.parse(row.state_json || '{}'); } catch {}
    ps.iso8Balance = row.iso8_balance ?? 100;
    return json({ ok: true, token, citizen: publicCitizen(row), state: ps });
  }
  if (m === 'POST' && p === '/api/logout') {
    const s = await getSessionCitizen(request, env);
    if (s) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(s.tokenHash).run();
    return json({ ok: true });
  }
  if (m === 'GET' && p === '/api/me') {
    const s = await getSessionCitizen(request, env);
    if (!s) return json({ ok: false, error: 'Unauthorized.' }, 401);
    let ps = {}; try { ps = JSON.parse(s.row.state_json || '{}'); } catch {}
    ps.iso8Balance = s.row.iso8_balance ?? 100;
    return json({ ok: true, citizen: publicCitizen(s.row), state: ps });
  }
  if (m === 'PUT' && p === '/api/state') {
    const s = await getSessionCitizen(request, env);
    if (!s) return json({ ok: false, error: 'Unauthorized.' }, 401);
    const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
    const dn = b.data.displayName ? cleanDisplayName(b.data.displayName, s.row.display_name) : s.row.display_name;
    const ur = { ...s.row, display_name: dn };
    const { state: cs, json: sj } = sanitizeStateForCloud(b.data.state, ur);
    const now = Date.now();
    // Server never trusts client-supplied iso8Balance
    await env.DB.prepare('UPDATE citizens SET display_name = ?, xp = ?, relics_count = ?, stamps_count = ?, streak = ?, mystery_wins = ?, state_json = ?, updated_at = ? WHERE citizen_key = ?')
      .bind(dn, cs.xp, cs.relics.length, cs.passportStamps.length, cs.streak, cs.mysteryWins, sj, now, s.row.citizen_key).run();
    return json({ ok: true, updatedAt: now, citizen: publicCitizen({ ...ur, xp: cs.xp, relics_count: cs.relics.length, stamps_count: cs.passportStamps.length, streak: cs.streak, mystery_wins: cs.mysteryWins, updated_at: now }) });
  }
  if (m === 'POST' && p === '/api/pin') {
    const s = await getSessionCitizen(request, env); if (!s) return json({ ok: false, error: 'Unauthorized.' }, 401);
    const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
    const c = validatePin(b.data.currentPin), n = validatePin(b.data.newPin);
    if (!c.ok || !n.ok) return json({ ok: false, error: 'PINs must be 4–8 digits.' }, 400);
    if (!timingSafeEqualHex(await hashPin(c.pin, s.row.pin_salt), s.row.pin_hash)) return json({ ok: false, error: 'Current PIN incorrect.' }, 401);
    const ns = randomTokenHex(16), nh = await hashPin(n.pin, ns);
    await env.DB.prepare('UPDATE citizens SET pin_hash = ?, pin_salt = ?, updated_at = ? WHERE citizen_key = ?').bind(nh, ns, Date.now(), s.row.citizen_key).run();
    await env.DB.prepare('DELETE FROM sessions WHERE citizen_key = ? AND token_hash != ?').bind(s.row.citizen_key, s.tokenHash).run();
    return json({ ok: true });
  }
  if (m === 'POST' && p === '/api/rename') {
    const s = await getSessionCitizen(request, env); if (!s) return json({ ok: false, error: 'Unauthorized.' }, 401);
    if (s.row.rename_used) return json({ ok: false, error: 'Rename already used.' }, 409);
    const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
    const v = validateHandle(b.data.newCitizenId); if (!v.ok) return json({ ok: false, error: v.error }, 400);
    if (CANON_KEYS.has(v.key)) return json({ ok: false, error: 'Reserved.' }, 409);
    if (v.key === s.row.citizen_key) return json({ ok: false, error: 'Already your ID.' }, 400);
    if (await env.DB.prepare('SELECT 1 FROM citizens WHERE citizen_key = ?').bind(v.key).first()) return json({ ok: false, error: 'Taken.' }, 409);
    let ps = {}; try { ps = JSON.parse(s.row.state_json || '{}'); } catch {}
    ps.citizenId = v.display; ps.citizenKey = v.key; ps.ownedIds = [v.display]; ps.renameUsed = true;
    const now = Date.now();
    await env.DB.batch([
      env.DB.prepare('INSERT INTO citizens (citizen_key, citizen_id, display_name, pin_hash, pin_salt, faction_id, home_domain, xp, iso8_balance, mvp_score, relics_count, stamps_count, streak, mystery_wins, rename_used, state_json, failed_attempts, locked_until, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 0, 0, ?, ?)')
        .bind(v.key, v.display, s.row.display_name, s.row.pin_hash, s.row.pin_salt, s.row.faction_id, s.row.home_domain, s.row.xp, s.row.iso8_balance ?? 100, s.row.mvp_score ?? 0, s.row.relics_count, s.row.stamps_count, s.row.streak, s.row.mystery_wins, JSON.stringify(ps), s.row.created_at, now),
      env.DB.prepare('UPDATE sessions SET citizen_key = ? WHERE citizen_key = ?').bind(v.key, s.row.citizen_key),
      env.DB.prepare('UPDATE push_subscriptions SET citizen_key = ? WHERE citizen_key = ?').bind(v.key, s.row.citizen_key),
      env.DB.prepare('DELETE FROM citizens WHERE citizen_key = ?').bind(s.row.citizen_key),
    ]);
    return json({ ok: true, citizen: publicCitizen({ ...s.row, citizen_key: v.key, citizen_id: v.display, rename_used: 1, updated_at: now }), state: ps });
  }
  if (m === 'DELETE' && p === '/api/account') {
    const s = await getSessionCitizen(request, env); if (!s) return json({ ok: false, error: 'Unauthorized.' }, 401);
    const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
    const pc = validatePin(b.data.pin); if (!pc.ok) return json({ ok: false, error: 'Enter PIN.' }, 400);
    if (!timingSafeEqualHex(await hashPin(pc.pin, s.row.pin_salt), s.row.pin_hash)) return json({ ok: false, error: 'Incorrect PIN.' }, 401);
    await env.DB.batch([
      env.DB.prepare('DELETE FROM sessions WHERE citizen_key = ?').bind(s.row.citizen_key),
      env.DB.prepare('DELETE FROM push_subscriptions WHERE citizen_key = ?').bind(s.row.citizen_key),
      env.DB.prepare('DELETE FROM citizens WHERE citizen_key = ?').bind(s.row.citizen_key),
    ]);
    return json({ ok: true });
  }
  if (m === 'GET' && p === '/api/census') {
    const res = await env.DB.prepare('SELECT citizen_key, citizen_id, display_name, faction_id, home_domain, xp, iso8_balance, mvp_score, relics_count, stamps_count, streak, mystery_wins, created_at FROM citizens WHERE is_banned = 0 ORDER BY xp DESC, created_at ASC LIMIT 500').all();
    const list = (res.results || []).map(r => ({ key: r.citizen_key, display: r.citizen_id, base: r.citizen_id.split('#')[0], num: Number(r.citizen_id.split('#')[1]) || 1, displayName: r.display_name, factionId: r.faction_id, domainId: r.home_domain, xp: r.xp, iso8Balance: r.iso8_balance ?? 100, mvpScore: r.mvp_score ?? 0, relicsCount: r.relics_count, stampsCount: r.stamps_count, streak: r.streak, mysteryWins: r.mystery_wins, isCanon: false, ts: r.created_at }));
    const tot = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM citizens WHERE is_banned = 0').first();
    return json({ ok: true, liveCount: tot?.cnt || list.length, citizens: list });
  }
  if (m === 'GET' && p === '/api/war') {
    const { seasonKey, weekEnd } = seasonInfo();
    const [wr, cr, dr] = await Promise.all([
      env.DB.prepare('SELECT faction_id, SUM(points) AS pts FROM faction_war_events WHERE season_key = ? GROUP BY faction_id').bind(seasonKey).all(),
      env.DB.prepare('SELECT faction_id, COUNT(*) AS members, SUM(xp) AS xp_sum FROM citizens WHERE is_banned = 0 GROUP BY faction_id').all(),
      env.DB.prepare('SELECT domain_id, faction_id, SUM(points) AS pts FROM faction_war_events WHERE season_key = ? GROUP BY domain_id, faction_id').bind(seasonKey).all(),
    ]);
    const st = {}; VALID_FACTIONS.forEach(fid => { st[fid] = { factionId: fid, warPoints: 0, members: 0, totalScore: 0 }; });
    (cr.results || []).forEach(r => { if (st[r.faction_id]) { st[r.faction_id].members = r.members || 0; st[r.faction_id].totalScore += Math.round((r.xp_sum || 0) * 0.25); } });
    (wr.results || []).forEach(r => { if (st[r.faction_id]) { st[r.faction_id].warPoints = r.pts || 0; st[r.faction_id].totalScore += r.pts || 0; } });
    const dl = {}; (dr.results || []).forEach(r => { const cur = dl[r.domain_id]; if (!cur || (r.pts || 0) > cur.points) dl[r.domain_id] = { factionId: r.faction_id, points: r.pts || 0 }; });
    return json({ ok: true, seasonKey, endsAt: weekEnd, standings: Object.values(st).sort((a, b) => b.totalScore - a.totalScore), domainLeaders: dl });
  }
  if (m === 'POST' && p === '/api/war/contribute') {
    const s = await getSessionCitizen(request, env); if (!s) return json({ ok: false, error: 'Sign in required.' }, 401);
    const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
    const dom = VALID_DOMAINS.has(b.data.domainId) ? b.data.domainId : s.row.home_domain, pts = clampInt(b.data.points, 5, 150, 25), { seasonKey } = seasonInfo();
    await env.DB.prepare('INSERT INTO faction_war_events (season_key, faction_id, domain_id, citizen_key, points, created_at) VALUES (?, ?, ?, ?, ?, ?)').bind(seasonKey, s.row.faction_id, dom, s.row.citizen_key, pts, Date.now()).run();
    return json({ ok: true, seasonKey, factionId: s.row.faction_id, domainId: dom, points: pts });
  }
  if (m === 'GET' && p === '/api/incursion') {
    const dk = utcDayKey(), seed = dk.split('-').reduce((a, b) => (a * 41 + parseInt(b, 10)) >>> 0, 19), dom = [...VALID_DOMAINS][seed % VALID_DOMAINS.size];
    const cnt = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM incursion_solves WHERE day_key = ?').bind(dk).first();
    const solves = cnt?.cnt || 0; let mine = false;
    const s = await getSessionCitizen(request, env);
    if (s) mine = !!(await env.DB.prepare('SELECT 1 FROM incursion_solves WHERE day_key = ? AND citizen_key = ?').bind(dk, s.row.citizen_key).first());
    return json({ ok: true, dayKey: dk, domainId: dom, solves, target: 25, pct: Math.min(100, Math.round((solves / 25) * 100)), solvedByMe: mine });
  }
  if (m === 'POST' && p === '/api/incursion/solve') {
    const s = await getSessionCitizen(request, env); if (!s) return json({ ok: false, error: 'Sign in required.' }, 401);
    const dk = utcDayKey(), seed = dk.split('-').reduce((a, b) => (a * 41 + parseInt(b, 10)) >>> 0, 19), dom = [...VALID_DOMAINS][seed % VALID_DOMAINS.size];
    const alr = await env.DB.prepare('SELECT 1 FROM incursion_solves WHERE day_key = ? AND citizen_key = ?').bind(dk, s.row.citizen_key).first();
    if (!alr) {
      const { seasonKey } = seasonInfo(), now = Date.now();
      await env.DB.batch([
        env.DB.prepare('INSERT OR IGNORE INTO incursion_solves (day_key, citizen_key, domain_id, created_at) VALUES (?, ?, ?, ?)').bind(dk, s.row.citizen_key, dom, now),
        env.DB.prepare('INSERT INTO faction_war_events (season_key, faction_id, domain_id, citizen_key, points, created_at) VALUES (?, ?, ?, ?, 100, ?)').bind(seasonKey, s.row.faction_id, dom, s.row.citizen_key, now),
        env.DB.prepare('UPDATE citizens SET iso8_balance = iso8_balance + 75, xp = xp + 120, updated_at = ? WHERE citizen_key = ?').bind(now, s.row.citizen_key),
      ]);
    }
    const cnt = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM incursion_solves WHERE day_key = ?').bind(dk).first();
    return json({ ok: true, alreadySolved: !!alr, dayKey: dk, domainId: dom, solves: cnt?.cnt || 0, target: 25, pct: Math.min(100, Math.round(((cnt?.cnt || 0) / 25) * 100)) });
  }
  if (m === 'POST' && p === '/api/duel') {
    const s = await getSessionCitizen(request, env); if (!s) return json({ ok: false, error: 'Sign in required.' }, 401);
    const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
    const tr = b.data.track === 'world' ? 'world' : 'marvel', sc = clampInt(b.data.score, 0, 2000, 0), qids = Array.isArray(b.data.qids) ? b.data.qids.filter(x => typeof x === 'string').slice(0, 5) : [];
    if (qids.length < 3) return json({ ok: false, error: 'Play a quiz round first.' }, 400);
    const id = randomTokenHex(4).toUpperCase();
    await env.DB.prepare('INSERT INTO duels (duel_id, creator_key, creator_id, creator_score, qids_json, track, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(id, s.row.citizen_key, s.row.citizen_id, sc, JSON.stringify(qids), tr, Date.now()).run();
    return json({ ok: true, duelId: id, track: tr, score: sc }, 201);
  }
  if (m === 'GET' && p === '/api/duel') {
    const id = String(url.searchParams.get('id') || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{6,12}$/.test(id)) return json({ ok: false, error: 'Invalid duel code.' }, 400);
    const row = await env.DB.prepare('SELECT duel_id, creator_id, creator_score, qids_json, track, created_at FROM duels WHERE duel_id = ?').bind(id).first();
    if (!row) return json({ ok: false, error: 'Duel not found.' }, 404);
    const att = await env.DB.prepare('SELECT challenger_id, score, created_at FROM duel_attempts WHERE duel_id = ? ORDER BY score DESC, created_at ASC LIMIT 20').bind(id).all();
    return json({ ok: true, duel: { duelId: row.duel_id, creatorId: row.creator_id, creatorScore: row.creator_score, track: row.track, qids: JSON.parse(row.qids_json || '[]'), createdAt: row.created_at, attempts: (att.results || []).map(a => ({ challengerId: a.challenger_id, score: a.score, ts: a.created_at })) } });
  }
  if (m === 'POST' && p === '/api/duel/submit') {
    const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
    const id = String(b.data.duelId || '').trim().toUpperCase(), row = await env.DB.prepare('SELECT duel_id, creator_id, creator_score FROM duels WHERE duel_id = ?').bind(id).first();
    if (!row) return json({ ok: false, error: 'Duel not found.' }, 404);
    const s = await getSessionCitizen(request, env), cid = s ? s.row.citizen_id : cleanDisplayName(b.data.challengerId, 'Challenger'), sc = clampInt(b.data.score, 0, 2000, 0);
    await env.DB.prepare('INSERT INTO duel_attempts (duel_id, challenger_id, score, created_at) VALUES (?, ?, ?, ?)').bind(id, cid, sc, Date.now()).run();
    return json({ ok: true, duelId: id, challengerId: cid, score: sc, creatorId: row.creator_id, creatorScore: row.creator_score, won: sc > row.creator_score });
  }
  if (m === 'POST' && p === '/api/feedback') {
    const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
    const rating = clampInt(b.data.rating, 1, 5, 0);
    if (rating < 1 || rating > 5) return json({ ok: false, error: 'Pick 1–5 stars.' }, 400);
    const cat = new Set(['general','idea','bug','game','ui']).has(b.data.category) ? b.data.category : 'general';
    const msg = stripHtml(b.data.message, 600);
    if (msg.length < 3) return json({ ok: false, error: 'Write a short note.' }, 400);
    const s = await getSessionCitizen(request, env);
    const res = await env.DB.prepare('INSERT INTO feedback (rating, category, message, citizen_id, device, created_at) VALUES (?, ?, ?, ?, ?, ?)').bind(rating, cat, msg, s ? s.row.citizen_id : 'Guest', stripHtml(b.data.device, 48) || 'unknown', Date.now()).run();
    return json({ ok: true, id: res.meta?.last_row_id || null }, 201);
  }
  return json({ ok: false, error: 'API route not found.' }, 404);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // Protect /admin page with Cloudflare Access (Zero Trust)
    if (url.pathname === '/admin' || url.pathname === '/admin.html') {
      const adm = await verifyAdminAccess(request, env);
      if (!adm.ok) return json({ ok: false, error: 'Admin access denied — Cloudflare Access sign-in required.' }, adm.status);
      return env.ASSETS.fetch(new URL('/admin.html', request.url));
    }

    // Phase 3 WebSocket War Room proxy (forwards to WarRoomDO when bound)
    if (url.pathname === '/ws/war') {
      if (!env.WAR_ROOM) return json({ ok: false, error: 'Live War Room WebSocket worker not bound yet.' }, 503);
      const id = env.WAR_ROOM.idFromName('global-main-event');
      return env.WAR_ROOM.get(id).fetch(request);
    }

    if (url.pathname.startsWith('/api/')) {
      try { return await handleApi(request, env, ctx, url); }
      catch (err) {
        console.error(JSON.stringify({ level: 'error', path: url.pathname, msg: String(err?.message || err) }));
        return json({ ok: false, error: 'Internal server error.' }, 500);
      }
    }
    return env.ASSETS.fetch(request);
  },
};
