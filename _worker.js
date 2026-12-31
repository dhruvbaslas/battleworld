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
const DOMAIN_AFFINITY = {"2099":"tech","doomstadt":"mystic","higher-avalon":"mystic","helios":"cosmic","savage-land":"cosmic","technopolis":"tech","greenland":"cosmic","dystopia":"cosmic","apocalypse":"cosmic","valley-of-doom":"cosmic","spider-island":"cosmic","regency":"tech","king-james":"mystic","weirdworld":"mystic","kun-lun":"mystic","utopolis":"cosmic","new-mars":"cosmic","doomgard":"cosmic","arachnia":"cosmic","marville":"cosmic","eye-of-agamotto":"mystic","manhattan":"cosmic","the-city":"tech","warzone":"tech","new-quack-city":"cosmic","far-east":"mystic","hydra-empire":"tech","hala-field":"tech","monarchy-of-m":"cosmic","sentinel-territories":"tech","wastelands":"cosmic","mutopia":"cosmic","westchester":"cosmic","killville":"tech","arcadia":"cosmic","bar-sinister":"tech","limbo":"mystic","deadlands":"cosmic","perfection":"tech","new-xandar":"cosmic","the-shield":"cosmic","beyonder-1984":"mystic","the-void":"mystic","chronopolis":"tech"};
const DOMAIN_BARONS = { doomstadt:'God Emperor Doom','higher-avalon':'Captain Britain',helios:'Khonshu / Moon Knight','savage-land':'Red Hulk',technopolis:'Baron Tony Stark',greenland:'Doc Green',dystopia:'Maestro',apocalypse:'En Sabah Nur','valley-of-doom':'Sheriff Steve Rogers','spider-island':'Spider Queen',regency:'Regent','king-james':'King James',weirdworld:'Morgan le Fay','kun-lun':'Emperor Zheng Zu',utopolis:'Hyperion','new-mars':'Killraven',doomgard:'Thor Corps',arachnia:'Spider-Man Noir',marville:'Kid Iron Man','eye-of-agamotto':'Sheriff Strange',manhattan:'Medusa & Black Bolt','the-city':'The Maker',warzone:'President Stark','new-quack-city':'Howard the Human','far-east':'Baron Mordo','hydra-empire':'Baron Zemo','2099':'Miguel O’Hara','hala-field':'Carol Danvers','monarchy-of-m':'Magneto','sentinel-territories':'Master Mold',wastelands:'Red Skull',mutopia:'Cyclops',westchester:'Professor X',killville:'MODOK',arcadia:'Baroness She-Hulk','bar-sinister':'Mister Sinister',limbo:'Magik',deadlands:'Zombie Cap',perfection:'Lord Ultron','new-xandar':'Nova Prime','the-shield':'Abigail Brand','beyonder-1984':'The Beyonder','the-void':'Alioth',chronopolis:'Kang the Conqueror' };
const ARMORY_ITEMS = [
  { key:'patrol_drone', slot:'weapon', label:'Iron Patrol Drone', affinity:'tech', tier:1, cost:100, power:58, charges:2, hpBonus:0 },
  { key:'hex_bolt', slot:'weapon', label:'Darkhold Hex Bolt', affinity:'mystic', tier:1, cost:125, power:68, charges:2, hpBonus:0 },
  { key:'gamma_fist', slot:'weapon', label:'Gamma Breaker', affinity:'cosmic', tier:1, cost:150, power:78, charges:2, hpBonus:0 },
  { key:'wall_repair', slot:'shield', label:'Vibranium Plate', affinity:'cosmic', tier:1, cost:100, power:0, charges:0, hpBonus:60, reflectBonus:10 },
  { key:'dome_shield', slot:'shield', label:'Aegis Dome Shield', affinity:'tech', tier:1, cost:150, power:0, charges:0, hpBonus:95, reflectBonus:15 },
  { key:'repulsor_barrage', slot:'special', label:'Repulsor Barrage', affinity:'tech', tier:2, cost:250, power:95, charges:1, hpBonus:0, pierce:true },
  { key:'bifrost_strike', slot:'special', label:'Bifrost Strike', affinity:'mystic', tier:2, cost:275, power:105, charges:1, hpBonus:0, pierce:true },
  { key:'gamma_cataclysm', slot:'special', label:'Gamma Cataclysm', affinity:'cosmic', tier:3, cost:400, power:125, charges:1, hpBonus:0, pierce:true, stun:true },
];
const ARMORY_MAP = Object.fromEntries(ARMORY_ITEMS.map(x => [x.key, x]));
const EASY_DOMAINS = new Set(['marville','new-quack-city','valley-of-doom','king-james','spider-island','regency','arcadia','mutopia','far-east','utopolis','new-mars','savage-land','killville','westchester','monarchy-of-m']);
const BOSS_DOMAINS = new Set(['doomstadt','the-shield','perfection','deadlands','the-void','beyonder-1984','chronopolis']);

// 40+ Verified Overcharge Trivia Questions (answer matched by text + Fisher-Yates shuffled server-side!)
const OC_QUESTIONS = [
  { id:'oc01', q:'Who rules Battleworld from Castle Doom?', a:'God Emperor Doom', o:['God Emperor Doom','Thanos','Kang','Ultron'] },
  { id:'oc02', q:'Which wall separates north from south?', a:'The Shield', o:['The Shield','The Divide','The Rift','The Arc'] },
  { id:'oc03', q:'What corps enforces Doom’s law?', a:'Thor Corps', o:['Thor Corps','Nova Corps','X-Corps','Iron Guard'] },
  { id:'oc04', q:'Who built Battleworld in 1984?', a:'The Beyonder', o:['The Beyonder','Reed Richards','Loki','Galactus'] },
  { id:'oc05', q:'Who anchors Battleworld’s power for Doom?', a:'Molecule Man', o:['Molecule Man','Silver Surfer','Wanda','Vision'] },
  { id:'oc06', q:'What color is God Emperor Doom’s armor?', a:'White', o:['White','Crimson','Emerald','Black'] },
  { id:'oc07', q:'Who serves as Sheriff of Battleworld?', a:'Stephen Strange', o:['Stephen Strange','Reed Richards','Tony Stark','Wong'] },
  { id:'oc08', q:'Which hero became Battleworld’s sun?', a:'Johnny Storm', o:['Johnny Storm','Sentry','Sunfire','Nova'] },
  { id:'oc09', q:'Who was fused into The Shield wall itself?', a:'Ben Grimm', o:['Ben Grimm','Colossus','Groot','Hulk'] },
  { id:'oc10', q:'Who commands The Shield garrison?', a:'Abigail Brand', o:['Abigail Brand','Nick Fury','Maria Hill','Carol Danvers'] },
  { id:'oc11', q:'Which metal powers Captain America’s shield?', a:'Vibranium', o:['Vibranium','Adamantium','Uru','Promethium'] },
  { id:'oc12', q:'What metal coats Logan’s claws?', a:'Adamantium', o:['Adamantium','Vibranium','Uru','Mysterium'] },
  { id:'oc13', q:'What ore is Mjolnir forged from?', a:'Uru', o:['Uru','Vibranium','Adamantium','Dargonite'] },
  { id:'oc14', q:'Who rules the robotic realm Perfection?', a:'Lord Ultron', o:['Lord Ultron','Master Mold','Zola','Kang'] },
  { id:'oc15', q:'Which beast devours timelines in The Void?', a:'Alioth', o:['Alioth','Galactus','Maestro','Annihilus'] },
  { id:'oc16', q:'Who leads A-Force in Arcadia?', a:'She-Hulk', o:['She-Hulk','Storm','Wasp','Gamora'] },
  { id:'oc17', q:'Who leads Carol Corps in Hala Field?', a:'Carol Danvers', o:['Carol Danvers','Monica Rambeau','Gamora','Medusa'] },
  { id:'oc18', q:'Which evil Hulk reigns over Dystopia?', a:'Maestro', o:['Maestro','Red Hulk','Abomination','Skaar'] },
  { id:'oc19', q:'Which domain mandates powered armor for all?', a:'Technopolis', o:['Technopolis','Marville','Limbo','Arcadia'] },
  { id:'oc20', q:'Which sorceress governs Limbo?', a:'Magik', o:['Magik','Agatha','Clea','Morgan le Fay'] },
  { id:'oc21', q:'Who runs the TVA archive in Loki?', a:'Ouroboros (OB)', o:['Ouroboros (OB)','Mobius','B-15','Casey'] },
  { id:'oc22', q:'What is Mobius’s dream hobby?', a:'Riding a jet ski', o:['Riding a jet ski','Sailing ships','Racing cars','Flying jets'] },
  { id:'oc23', q:'Who founded Bar Sinister?', a:'Mister Sinister', o:['Mister Sinister','Baron Zemo','MODOK','Osborn'] },
  { id:'oc24', q:'Who swings through Domain 2099?', a:'Miguel O’Hara', o:['Miguel O’Hara','Miles Morales','Ben Reilly','Kaine'] },
  { id:'oc25', q:'Who commands Domain 2099’s megacorp?', a:'Alchemax', o:['Alchemax','Oscorp','Roxxon','AIM'] },
  { id:'oc26', q:'Which hero gave Molecule Man a burger?', a:'Miles Morales', o:['Miles Morales','Deadpool','Peter Parker','Hawkeye'] },
  { id:'oc27', q:'Who built Chronopolis outside time?', a:'Kang', o:['Kang','Doom','Reed','Thanos'] },
  { id:'oc28', q:'Who is Valeria Richards’s godfather?', a:'Doctor Doom', o:['Doctor Doom','Tony Stark','Reed Richards','Strange'] },
  { id:'oc29', q:'Who plays Doom in Avengers: Doomsday?', a:'Robert Downey Jr.', o:['Robert Downey Jr.','Mads Mikkelsen','Cillian Murphy','Hugh Jackman'] },
  { id:'oc30', q:'Which hero wielded a Gauntlet vs Doom?', a:'Black Panther', o:['Black Panther','Iron Man','Thor','Cap'] },
  { id:'oc31', q:'What book corrupted Wanda Maximoff?', a:'The Darkhold', o:['The Darkhold','Vishanti','Necronomicon','Cask'] },
  { id:'oc32', q:'Which eye amulet protects Strange?', a:'Eye of Agamotto', o:['Eye of Agamotto','Cosmic Cube','Nega-Bands','Tesseract'] },
  { id:'oc33', q:'What is two colliding Earths called?', a:'An Incursion', o:['An Incursion','A Blip','A Snap','A Drift'] },
  { id:'oc34', q:'Who rules Monarchy of M?', a:'Magneto', o:['Magneto','Apocalypse','Xavier','Cyclops'] },
  { id:'oc35', q:'Who leads Higher Avalon’s knights?', a:'Captain Britain', o:['Captain Britain','Black Knight','Hyperion','Thor'] },
  { id:'oc36', q:'What cursed sword does Black Knight hold?', a:'Ebony Blade', o:['Ebony Blade','Soulsword','Necrosword','Muramasa'] },
  { id:'oc37', q:'Which quarantined realm holds Zombies?', a:'The Deadlands', o:['The Deadlands','Perfection','Arcadia','Mutopia'] },
  { id:'oc38', q:'Who rules The City’s time dome?', a:'The Maker', o:['The Maker','Zola','MODOK','Osborn'] },
  { id:'oc39', q:'Who fights Baron Zheng Zu in K’un-Lun?', a:'Shang-Chi', o:['Shang-Chi','Iron Fist','Moon Knight','Blade'] },
  { id:'oc40', q:'Who floats Weirdworld above a caldera?', a:'Morgan le Fay', o:['Morgan le Fay','Clea','Magik','Enchantress'] },
  { id:'oc41', q:'Who rebuilds the multiverse after Secret Wars?', a:'Reed Richards', o:['Reed Richards','Tony Stark','Strange','Banner'] },
  { id:'oc42', q:'Which realm reverses Howard the Duck?', a:'New Quack City', o:['New Quack City','Marville','Killville','Weirdworld'] },
];
function shuffleServer(arr) { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function dailyBountyDomain(dayKey) {
  const arr = [...VALID_DOMAINS];
  const seed = dayKey.split('-').reduce((a, b) => (a * 37 + parseInt(b, 10)) >>> 0, 17);
  return arr[seed % arr.length];
}
function cityProfile(domainId, isBounty = false) {
  const difficulty = EASY_DOMAINS.has(domainId) ? 1 : (BOSS_DOMAINS.has(domainId) ? 3 : 2);
  const bossMaxHp = difficulty === 1 ? 180 : (difficulty === 2 ? 240 : 320);
  const dmgMin = difficulty === 1 ? 22 : (difficulty === 2 ? 28 : 34);
  const dmgMax = difficulty === 1 ? 36 : (difficulty === 2 ? 44 : 54);
  const rewardIso8 = (difficulty === 1 ? 100 : (difficulty === 2 ? 125 : 175)) + (isBounty ? 50 : 0);
  const rewardXp = (difficulty === 1 ? 150 : (difficulty === 2 ? 185 : 250)) + (isBounty ? 75 : 0);
  return { difficulty, bossMaxHp, dmgMin, dmgMax, rewardIso8, rewardXp };
}
function pickBossIntent(round, bossHp, bossMaxHp) {
  if (round === 1) return 'quick';
  if (round === 2) return 'heavy';
  if (round === 3 && bossHp < bossMaxHp * 0.65) return 'shield';
  if (round === 4) return 'heavy';
  return 'quick';
}
function rollEnemyDmg(prof, intent) {
  if (intent === 'shield') return 0;
  const base = prof.dmgMin + Math.floor(Math.random() * (prof.dmgMax - prof.dmgMin + 1));
  return intent === 'heavy' ? Math.round(base * 1.55) : base;
}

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
    xp: r.xp, iso8Balance: r.iso8_balance ?? 100, mvpScore: r.mvp_score ?? 0, conquestMedals: r.conquest_medals ?? 0,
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
    return json({ ok: true, db: true, liveCitizens: c?.cnt || 0, phase: 4, version: '2.2.0' });
  }

  // --- Cross-Device Zero-Repeat Quiz Seen-ID Sync ---
  if (m === 'GET' && p === '/api/quiz/seen') {
    const s = await getSessionCitizen(request, env); if (!s) return json({ ok: false, error: 'Sign in required.' }, 401);
    let seen = {}; try { seen = JSON.parse(s.row.seen_quiz_ids_json || '{}'); } catch {}
    return json({ ok: true, seen });
  }
  if (m === 'POST' && p === '/api/quiz/seen') {
    const s = await getSessionCitizen(request, env); if (!s) return json({ ok: true, localOnly: true });
    const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
    let cur = {}; try { cur = JSON.parse(s.row.seen_quiz_ids_json || '{}'); } catch {}
    const next = { ...cur };
    for (const tr of ['intel', 'world', 'overcharge']) {
      const a = Array.isArray(cur[tr]) ? cur[tr] : [];
      const inc = Array.isArray(b.data.seen?.[tr]) ? b.data.seen[tr].filter(x => typeof x === 'string').map(x => x.slice(0, 48)) : [];
      next[tr] = [...new Set([...a, ...inc])].slice(-320);
    }
    await env.DB.prepare('UPDATE citizens SET seen_quiz_ids_json=?, updated_at=? WHERE citizen_key=?').bind(JSON.stringify(next), Date.now(), s.row.citizen_key).run();
    return json({ ok: true, seen: next });
  }

  // --- Personal 3-Slot Armory & Refund Partial Blueprints ---
  if (m === 'GET' && p === '/api/armory') {
    const s = await getSessionCitizen(request, env);
    if (!s) return json({ ok: true, items: ARMORY_ITEMS, owned: [], loadout: {}, partialRefundable: 0, iso8Balance: 0 });
    const [ownedRes, partialRes] = await Promise.all([
      env.DB.prepare('SELECT item_key FROM personal_armory WHERE citizen_key=?').bind(s.row.citizen_key).all(),
      env.DB.prepare("SELECT SUM(bc.iso8_amount) AS refund FROM blueprint_contributions bc JOIN territory_blueprints tb ON tb.territory_id=bc.territory_id AND tb.blueprint_key=bc.blueprint_key WHERE bc.citizen_key=? AND tb.status='funding'").bind(s.row.citizen_key).first(),
    ]);
    let loadout = {}; try { loadout = JSON.parse(s.row.loadout_json || '{}'); } catch {}
    return json({
      ok: true,
      items: ARMORY_ITEMS,
      owned: (ownedRes.results || []).map(r => r.item_key),
      loadout,
      partialRefundable: Number(partialRes?.refund || 0),
      iso8Balance: s.row.iso8_balance ?? 0,
      xp: s.row.xp ?? 0,
      mvpScore: s.row.mvp_score ?? 0,
      conquestMedals: s.row.conquest_medals ?? 0,
    });
  }
  if (m === 'POST' && p === '/api/armory/buy') {
    const s = await getSessionCitizen(request, env); if (!s) return json({ ok: false, error: 'Sign in required.' }, 401);
    const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
    const item = ARMORY_MAP[String(b.data.itemKey || '')];
    if (!item) return json({ ok: false, error: 'Item not found.' }, 404);
    const exists = await env.DB.prepare('SELECT 1 FROM personal_armory WHERE citizen_key=? AND item_key=?').bind(s.row.citizen_key, item.key).first();
    if (exists) return json({ ok: false, error: 'Already unlocked!' }, 409);
    const debit = await env.DB.prepare('UPDATE citizens SET iso8_balance=iso8_balance-?, mvp_score=mvp_score+?, updated_at=? WHERE citizen_key=? AND iso8_balance>=?')
      .bind(item.cost, item.cost, Date.now(), s.row.citizen_key, item.cost).run();
    if (!debit?.meta?.changes) return json({ ok: false, error: `Need ${item.cost} Iso-8 — win a Siege or Quiz to earn more.` }, 409);
    let loadout = {}; try { loadout = JSON.parse(s.row.loadout_json || '{}'); } catch {}
    loadout[item.slot] = item.key;
    await env.DB.batch([
      env.DB.prepare('INSERT INTO personal_armory (citizen_key, item_key, unlocked_at) VALUES (?,?,?)').bind(s.row.citizen_key, item.key, Date.now()),
      env.DB.prepare('UPDATE citizens SET loadout_json=?, updated_at=? WHERE citizen_key=?').bind(JSON.stringify(loadout), Date.now(), s.row.citizen_key),
    ]);
    const fresh = await env.DB.prepare('SELECT iso8_balance, mvp_score FROM citizens WHERE citizen_key=?').bind(s.row.citizen_key).first();
    return json({ ok: true, item, loadout, iso8Balance: fresh?.iso8_balance ?? 0, mvpScore: fresh?.mvp_score ?? 0 }, 201);
  }
  if (m === 'POST' && p === '/api/armory/equip') {
    const s = await getSessionCitizen(request, env); if (!s) return json({ ok: false, error: 'Sign in required.' }, 401);
    const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
    const item = ARMORY_MAP[String(b.data.itemKey || '')];
    if (!item) return json({ ok: false, error: 'Item not found.' }, 404);
    const owned = await env.DB.prepare('SELECT 1 FROM personal_armory WHERE citizen_key=? AND item_key=?').bind(s.row.citizen_key, item.key).first();
    if (!owned) return json({ ok: false, error: 'Unlock this item first.' }, 403);
    let loadout = {}; try { loadout = JSON.parse(s.row.loadout_json || '{}'); } catch {}
    loadout[item.slot] = item.key;
    await env.DB.prepare('UPDATE citizens SET loadout_json=?, updated_at=? WHERE citizen_key=?').bind(JSON.stringify(loadout), Date.now(), s.row.citizen_key).run();
    return json({ ok: true, loadout });
  }
  if (m === 'POST' && p === '/api/armory/refund-partials') {
    const s = await getSessionCitizen(request, env); if (!s) return json({ ok: false, error: 'Sign in required.' }, 401);
    const rows = (await env.DB.prepare("SELECT bc.id, bc.territory_id, bc.blueprint_key, bc.iso8_amount FROM blueprint_contributions bc JOIN territory_blueprints tb ON tb.territory_id=bc.territory_id AND tb.blueprint_key=bc.blueprint_key WHERE bc.citizen_key=? AND tb.status='funding'").bind(s.row.citizen_key).all()).results || [];
    if (!rows.length) return json({ ok: true, refunded: 0, iso8Balance: s.row.iso8_balance ?? 0 });
    const totalRefund = rows.reduce((sum, r) => sum + Number(r.iso8_amount || 0), 0);
    const byBp = new Map();
    for (const r of rows) {
      const k = `${r.territory_id}::${r.blueprint_key}`;
      byBp.set(k, (byBp.get(k) || 0) + Number(r.iso8_amount || 0));
    }
    const stmts = [
      env.DB.prepare('UPDATE citizens SET iso8_balance=iso8_balance+?, updated_at=? WHERE citizen_key=?').bind(totalRefund, Date.now(), s.row.citizen_key),
    ];
    for (const r of rows) stmts.push(env.DB.prepare('DELETE FROM blueprint_contributions WHERE id=?').bind(r.id));
    for (const [k, amt] of byBp) {
      const [tid, bpKey] = k.split('::');
      stmts.push(env.DB.prepare("UPDATE territory_blueprints SET funded_iso8=MAX(0, funded_iso8-?), updated_at=? WHERE territory_id=? AND blueprint_key=?").bind(amt, Date.now(), tid, bpKey));
    }
    await env.DB.batch(stmts);
    const fresh = await env.DB.prepare('SELECT iso8_balance FROM citizens WHERE citizen_key=?').bind(s.row.citizen_key).first();
    return json({ ok: true, refunded: totalRefund, iso8Balance: fresh?.iso8_balance ?? 0 });
  }

  // --- Battleworld Siege v2.2: Solo-First 5-Round Tactical Engine + Multi-Player Shared City Liberation ---
  if (m === 'GET' && p === '/api/siege/map') {
    const s = await getSessionCitizen(request, env);
    const { seasonKey } = seasonInfo();
    const bountyId = dailyBountyDomain(utcDayKey());
    const [libRes, active, revRes, myWinsRes] = await Promise.all([
      env.DB.prepare('SELECT * FROM sector_liberation WHERE season_key=? ORDER BY liberation_pct DESC LIMIT 60').bind(seasonKey).all(),
      s ? env.DB.prepare("SELECT * FROM siege_battles WHERE citizen_key=? AND status='active' ORDER BY started_at DESC LIMIT 1").bind(s.row.citizen_key).first() : null,
      s ? env.DB.prepare('SELECT * FROM revenge_alerts WHERE victim_domain_id=? AND resolved=0 ORDER BY created_at DESC LIMIT 3').bind(s.row.home_domain).all() : null,
      s ? env.DB.prepare('SELECT DISTINCT target_domain_id FROM siege_contributions WHERE season_key=? AND citizen_key=? AND won=1').bind(seasonKey, s.row.citizen_key).all() : null,
    ]);
    const clearedIds = (myWinsRes?.results || []).map(r => r.target_domain_id);
    const cityStats = [...VALID_DOMAINS].map(id => {
      const prof = cityProfile(id, id === bountyId);
      const lib = (libRes.results || []).find(r => r.target_domain_id === id && (!s || r.attacking_domain_id === s.row.home_domain));
      const captured = (libRes.results || []).find(r => r.target_domain_id === id && r.captured_by_domain);
      return {
        id,
        baron: DOMAIN_BARONS[id] || 'Realm Baron',
        affinity: DOMAIN_AFFINITY[id] || 'cosmic',
        difficulty: prof.difficulty,
        bossMaxHp: prof.bossMaxHp,
        rewardIso8: prof.rewardIso8,
        rewardXp: prof.rewardXp,
        isBounty: id === bountyId,
        liberationPct: lib?.liberation_pct || 0,
        capturedBy: captured?.captured_by_domain || null,
        clearedByMe: clearedIds.includes(id),
      };
    });
    return json({
      ok: true,
      seasonKey,
      bountyId,
      clearedCount: clearedIds.length,
      totalCities: VALID_DOMAINS.size,
      activeSiege: active || null,
      revengeAlerts: revRes?.results || [],
      cities: cityStats,
      liberationBoard: (libRes.results || []).slice(0, 12),
    });
  }

  if (m === 'POST' && p === '/api/siege/start') {
    const s = await getSessionCitizen(request, env); if (!s) return json({ ok: false, error: 'Sign in required.' }, 401);
    const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
    const targetId = String(b.data.targetDomainId || '').trim();
    const mode = b.data.mode === 'defend' ? 'defend' : 'attack';
    if (!VALID_DOMAINS.has(targetId)) return json({ ok: false, error: 'Invalid target city.' }, 400);
    if (mode === 'attack' && targetId === s.row.home_domain) return json({ ok: false, error: 'Pick a rival city to attack.' }, 400);

    // Abandon previous stale battle cleanly so user never gets stuck
    await env.DB.prepare("UPDATE siege_battles SET status='lost', phase='ended', updated_at=? WHERE citizen_key=? AND status='active'").bind(Date.now(), s.row.citizen_key).run();

    let loadout = {}; try { loadout = JSON.parse(s.row.loadout_json || '{}'); } catch {}
    const shieldItem = loadout.shield ? ARMORY_MAP[loadout.shield] : null;
    const weaponItem = loadout.weapon ? ARMORY_MAP[loadout.weapon] : null;
    const specialItem = loadout.special ? ARMORY_MAP[loadout.special] : null;
    const cityDome = await env.DB.prepare("SELECT status FROM territory_blueprints WHERE territory_id=? AND blueprint_key='dome_shield' AND status='active'").bind(s.row.home_domain).first();
    const playerMaxHp = 200 + (shieldItem?.hpBonus || 0) + (cityDome ? 30 : 0);

    const isBounty = targetId === dailyBountyDomain(utcDayKey());
    const prof = cityProfile(targetId, isBounty);
    const charges = {};
    if (weaponItem) charges[weaponItem.key] = weaponItem.charges || 2;
    if (specialItem) charges[specialItem.key] = specialItem.charges || 1;
    const now = Date.now(), sid = `sg_${now}_${Math.floor(Math.random() * 9999)}`;
    const firstIntent = pickBossIntent(1, prof.bossMaxHp, prof.bossMaxHp);
    const initLog = [`Battle started vs ${DOMAIN_BARONS[targetId] || targetId}! Goal: drop HP to 0 in 5 rounds.`];
    await env.DB.prepare(`INSERT INTO siege_battles (id, citizen_key, home_domain_id, target_domain_id, mode, difficulty, boss_name, boss_affinity, round, max_rounds, player_hp, player_max_hp, boss_hp, boss_max_hp, boss_shield, boss_stunned, player_charge, boss_intent, pending_enemy_dmg, weapon_charges_json, loadout_json, overcharge_ready, overcharge_used, parries_hit, breaks_landed, damage_dealt, phase, status, log_json, reward_iso8, reward_xp, started_at, updated_at)
      VALUES (?,?,?,?,?,?,?,?,1,5,?,?,?,?,0,0,1.0,?,0,?,?,0,0,0,0,0,'player','active',?,?,?, ?,?)`)
      .bind(sid, s.row.citizen_key, s.row.home_domain, targetId, mode, prof.difficulty, DOMAIN_BARONS[targetId] || targetId, DOMAIN_AFFINITY[targetId] || 'cosmic',
        playerMaxHp, playerMaxHp, prof.bossMaxHp, prof.bossMaxHp, firstIntent, JSON.stringify(charges), JSON.stringify(loadout),
        JSON.stringify(initLog), prof.rewardIso8, prof.rewardXp, now, now).run();
    const siege = await env.DB.prepare('SELECT * FROM siege_battles WHERE id=?').bind(sid).first();
    return json({ ok: true, siege }, 201);
  }

  async function finalizeSiege(sg, status, log) {
    const now = Date.now();
    const { seasonKey } = seasonInfo();
    const won = status === 'won';
    const rewardIso = won ? sg.reward_iso8 : 0;
    const rewardXp = won ? sg.reward_xp : Math.round(sg.reward_xp * 0.25);
    const mvpGain = Math.round(sg.damage_dealt * 0.5) + sg.parries_hit * 15 + sg.breaks_landed * 20 + (won ? 50 : 0);
    let libAfter = null, capturedNow = false;

    const stmts = [
      env.DB.prepare("UPDATE siege_battles SET status=?, phase='ended', log_json=?, updated_at=? WHERE id=? AND status='active'")
        .bind(status, JSON.stringify(log.slice(-10)), now, sg.id),
      env.DB.prepare('UPDATE citizens SET iso8_balance=iso8_balance+?, xp=xp+?, mvp_score=mvp_score+?, updated_at=? WHERE citizen_key=?')
        .bind(rewardIso, rewardXp, mvpGain, now, sg.citizen_key),
      env.DB.prepare('INSERT INTO siege_contributions (season_key, target_domain_id, attacking_domain_id, citizen_key, damage_dealt, won, created_at) VALUES (?,?,?,?,?,?,?)')
        .bind(seasonKey, sg.target_domain_id, sg.home_domain_id, sg.citizen_key, sg.damage_dealt, won ? 1 : 0, now),
    ];

    if (won && sg.mode === 'attack') {
      const cur = await env.DB.prepare('SELECT * FROM sector_liberation WHERE season_key=? AND target_domain_id=? AND attacking_domain_id=?').bind(seasonKey, sg.target_domain_id, sg.home_domain_id).first();
      const newPct = Math.min(100, (cur?.liberation_pct || 0) + 20);
      const newWins = (cur?.wins_count || 0) + 1;
      capturedNow = newPct >= 100 && !cur?.captured_by_domain;
      libAfter = newPct;
      stmts.push(
        env.DB.prepare(`INSERT INTO sector_liberation (season_key, target_domain_id, attacking_domain_id, liberation_pct, wins_count, captured_by_domain, updated_at)
          VALUES (?,?,?,?,?,?,?) ON CONFLICT(season_key, target_domain_id, attacking_domain_id) DO UPDATE SET liberation_pct=excluded.liberation_pct, wins_count=excluded.wins_count, captured_by_domain=COALESCE(sector_liberation.captured_by_domain, excluded.captured_by_domain), updated_at=excluded.updated_at`)
          .bind(seasonKey, sg.target_domain_id, sg.home_domain_id, newPct, newWins, newPct >= 100 ? sg.home_domain_id : null, now),
        env.DB.prepare('INSERT INTO territory_state (territory_id, dominance_points, updated_at) VALUES (?, 100, ?) ON CONFLICT(territory_id) DO UPDATE SET dominance_points=dominance_points+100, updated_at=excluded.updated_at')
          .bind(sg.home_domain_id, now),
        env.DB.prepare('INSERT INTO revenge_alerts (victim_domain_id, attacker_domain_id, attacker_citizen_id, resolved, created_at) VALUES (?,?,?,0,?)')
          .bind(sg.target_domain_id, sg.home_domain_id, sg.citizen_key, now),
      );
      if (capturedNow) {
        stmts.push(env.DB.prepare('UPDATE citizens SET conquest_medals=conquest_medals+1, iso8_balance=iso8_balance+100 WHERE citizen_key=?').bind(sg.citizen_key));
      }
      stmts.push(env.DB.prepare("INSERT OR IGNORE INTO war_history (idempotency_key, attacker_id, defender_id, winner_id, attacker_hp_end, defender_hp_end, damage_dealt, salvage_summary, mvp_citizen_key, started_at, ended_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
        .bind(sg.id, sg.home_domain_id, sg.target_domain_id, sg.home_domain_id, sg.player_hp, sg.boss_hp, sg.damage_dealt, `+20% Lib (${newPct}%)`, sg.citizen_key, sg.started_at, now));
    } else if (won && sg.mode === 'defend') {
      stmts.push(env.DB.prepare('UPDATE revenge_alerts SET resolved=1 WHERE victim_domain_id=? AND resolved=0').bind(sg.home_domain_id));
      stmts.push(env.DB.prepare('UPDATE sector_liberation SET liberation_pct=MAX(0, liberation_pct-20), updated_at=? WHERE season_key=? AND target_domain_id=?').bind(now, seasonKey, sg.home_domain_id));
    }
    await env.DB.batch(stmts);
    const updated = await env.DB.prepare('SELECT * FROM siege_battles WHERE id=?').bind(sg.id).first();
    const freshCit = await env.DB.prepare('SELECT iso8_balance, xp, mvp_score, conquest_medals FROM citizens WHERE citizen_key=?').bind(sg.citizen_key).first();
    return { siege: updated, liberationPct: libAfter, capturedNow, rewardIso, rewardXp, citizen: freshCit };
  }

  if (m === 'POST' && p === '/api/siege/overcharge') {
    const s = await getSessionCitizen(request, env); if (!s) return json({ ok: false, error: 'Sign in required.' }, 401);
    const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
    const sg = await env.DB.prepare("SELECT * FROM siege_battles WHERE id=? AND citizen_key=? AND status='active'").bind(String(b.data.siegeId || ''), s.row.citizen_key).first();
    if (!sg) return json({ ok: false, error: 'No active Siege.' }, 404);
    if (sg.overcharge_used) return json({ ok: false, error: 'Overcharge already used in this Siege.' }, 409);
    let seenObj = {}; try { seenObj = JSON.parse(s.row.seen_quiz_ids_json || '{}'); } catch {}
    const seenOc = new Set(Array.isArray(seenObj.overcharge) ? seenObj.overcharge : []);
    let pool = OC_QUESTIONS.filter(q => !seenOc.has(q.id));
    if (!pool.length) { seenOc.clear(); pool = OC_QUESTIONS; }
    const q = pool[Math.floor(Math.random() * pool.length)];
    seenOc.add(q.id);
    seenObj.overcharge = [...seenOc].slice(-150);
    const opts = shuffleServer(q.o);
    const ansIdx = opts.indexOf(q.a);
    await env.DB.batch([
      env.DB.prepare('UPDATE citizens SET seen_quiz_ids_json=? WHERE citizen_key=?').bind(JSON.stringify(seenObj), s.row.citizen_key),
      env.DB.prepare('INSERT OR REPLACE INTO live_war_overcharges (war_id, citizen_key, q_id, q_text, ans_idx, issued_at, used, won) VALUES (?,?,?,?,?,?,0,0)')
        .bind(sg.id, s.row.citizen_key, q.id, q.q, ansIdx, Date.now()),
    ]);
    return json({ ok: true, prompt: { id: q.id, q: q.q, opts } });
  }
  if (m === 'POST' && p === '/api/siege/overcharge/answer') {
    const s = await getSessionCitizen(request, env); if (!s) return json({ ok: false, error: 'Sign in required.' }, 401);
    const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
    const sid = String(b.data.siegeId || '');
    const pr = await env.DB.prepare('SELECT * FROM live_war_overcharges WHERE war_id=? AND citizen_key=?').bind(sid, s.row.citizen_key).first();
    if (!pr) return json({ ok: false, error: 'No active Overcharge question.' }, 404);
    const inWindow = Date.now() - pr.issued_at <= 7500;
    const correct = inWindow && Number(b.data.choiceIdx) === pr.ans_idx;
    await env.DB.prepare('UPDATE siege_battles SET overcharge_ready=?, overcharge_used=1, updated_at=? WHERE id=? AND citizen_key=?')
      .bind(correct ? 1 : 0, Date.now(), sid, s.row.citizen_key).run();
    return json({ ok: true, correct, inWindow });
  }

  if (m === 'POST' && p === '/api/siege/action') {
    const s = await getSessionCitizen(request, env); if (!s) return json({ ok: false, error: 'Sign in required.' }, 401);
    const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
    const sg = await env.DB.prepare("SELECT * FROM siege_battles WHERE id=? AND citizen_key=? AND status='active'").bind(String(b.data.siegeId || ''), s.row.citizen_key).first();
    if (!sg) return json({ ok: false, error: 'No active Siege.' }, 404);
    if (sg.phase !== 'player') return json({ ok: false, error: 'Complete the incoming Parry first!' }, 409);

    const action = String(b.data.action || 'strike');
    let log = []; try { log = JSON.parse(sg.log_json || '[]'); } catch {}
    let charges = {}; try { charges = JSON.parse(sg.weapon_charges_json || '{}'); } catch {}
    let loadout = {}; try { loadout = JSON.parse(sg.loadout_json || '{}'); } catch {}
    const shieldItem = loadout.shield ? ARMORY_MAP[loadout.shield] : null;
    const homeAff = DOMAIN_AFFINITY[sg.home_domain_id] || 'tech';
    const prof = cityProfile(sg.target_domain_id, false);

    let dealt = 0, nextCharge = 1.0, nextBossShield = sg.boss_shield, nextBossStun = Math.max(0, sg.boss_stunned - 1);
    let nextPlayerHp = sg.player_hp, breaksAdd = 0, overchargeConsumed = false, guarding = false;

    const ocMult = sg.overcharge_ready ? 2.0 : 1.0;
    const calcMult = (aff) => (AFFINITY_BEATS[aff] === sg.boss_affinity ? 1.5 : (AFFINITY_BEATS[sg.boss_affinity] === aff ? 0.85 : 1.0));

    if (action === 'guard') {
      guarding = true;
      const heal = 18;
      const reflect = 22 + (shieldItem?.reflectBonus || 0);
      nextPlayerHp = Math.min(sg.player_max_hp, nextPlayerHp + heal);
      dealt = reflect;
      nextCharge = 1.35;
      log.push(`R${sg.round}: 🛡 Guard & Charge! +${heal} HP, next hit +35%, reflected ${reflect} DMG.`);
    } else if (action === 'weapon' || action === 'special') {
      const itemKey = action === 'weapon' ? loadout.weapon : loadout.special;
      const item = itemKey ? ARMORY_MAP[itemKey] : null;
      if (!item || (charges[item.key] || 0) <= 0) return json({ ok: false, error: `No ${action} charges left.` }, 409);
      charges[item.key] = (charges[item.key] || 0) - 1;
      const mult = calcMult(item.affinity) * sg.player_charge * ocMult;
      overchargeConsumed = sg.overcharge_ready === 1;
      dealt = Math.round(item.power * mult);
      if (item.pierce) { nextBossShield = 0; }
      if (item.stun || (sg.boss_intent === 'heavy' && AFFINITY_BEATS[item.affinity] === sg.boss_affinity)) {
        nextBossStun = 1; breaksAdd = 1;
        log.push(`R${sg.round}: ⚡ ${item.label} BREAKS boss! ${dealt} DMG + STUNNED!`);
      } else {
        log.push(`R${sg.round}: 🔥 ${item.label} hits for ${dealt} DMG${overchargeConsumed ? ' (2× CRIT!)' : ''}${item.pierce ? ' (pierced shield!)' : ''}.`);
      }
    } else {
      const mult = calcMult(homeAff) * sg.player_charge * ocMult;
      overchargeConsumed = sg.overcharge_ready === 1;
      dealt = Math.round(38 * mult);
      if (sg.boss_intent === 'heavy' && AFFINITY_BEATS[homeAff] === sg.boss_affinity) {
        nextBossStun = 1; breaksAdd = 1;
        log.push(`R${sg.round}: ⚡ BREAK STRIKE! Cancelled heavy blast · ${dealt} DMG + STUN!`);
      } else {
        log.push(`R${sg.round}: ⚔ Strike (${homeAff.toUpperCase()}) deals ${dealt} DMG${overchargeConsumed ? ' (2× CRIT!)' : ''}.`);
      }
    }

    // Apply damage against boss shield then HP
    let hpDmg = dealt;
    if (nextBossShield > 0 && action !== 'special') {
      const absorbed = Math.min(nextBossShield, action === 'weapon' ? Math.round(hpDmg * 0.4) : hpDmg);
      nextBossShield -= absorbed;
      hpDmg -= absorbed;
    }
    const nextBossHp = Math.max(0, sg.boss_hp - hpDmg);
    const totalDmg = sg.damage_dealt + dealt;

    const updatedSg = {
      ...sg,
      boss_hp: nextBossHp,
      boss_shield: nextBossShield,
      boss_stunned: nextBossStun,
      player_hp: nextPlayerHp,
      player_charge: nextCharge,
      damage_dealt: totalDmg,
      breaks_landed: sg.breaks_landed + breaksAdd,
      overcharge_ready: overchargeConsumed ? 0 : sg.overcharge_ready,
    };

    if (nextBossHp <= 0) {
      log.push(`★ VICTORY! ${sg.boss_name} defeated in Round ${sg.round}!`);
      await env.DB.prepare('UPDATE siege_battles SET boss_hp=0, boss_shield=?, boss_stunned=?, player_hp=?, player_charge=?, weapon_charges_json=?, overcharge_ready=?, breaks_landed=?, damage_dealt=? WHERE id=?')
        .bind(nextBossShield, nextBossStun, nextPlayerHp, nextCharge, JSON.stringify(charges), updatedSg.overcharge_ready, updatedSg.breaks_landed, totalDmg, sg.id).run();
      const fin = await finalizeSiege(updatedSg, 'won', log);
      return json({ ok: true, ...fin });
    }

    // Boss turn: stunned or shield intent skips Parry Bar cleanly!
    if (nextBossStun > 0 || sg.boss_intent === 'shield') {
      let shAdd = 0;
      if (nextBossStun > 0) log.push(`💫 ${sg.boss_name} is STUNNED — skips attack!`);
      else { shAdd = 38; nextBossShield += shAdd; log.push(`◈ ${sg.boss_name} raises +${shAdd} Arcane Shield.`); }
      if (sg.round >= sg.max_rounds) {
        const won = (nextPlayerHp / sg.player_max_hp) >= (nextBossHp / sg.boss_max_hp);
        log.push(won ? `★ Round 5 Complete — You win by HP%!` : `Defeat — ${sg.boss_name} held higher HP%.`);
        await env.DB.prepare('UPDATE siege_battles SET boss_hp=?, boss_shield=?, player_hp=?, damage_dealt=?, breaks_landed=?, overcharge_ready=? WHERE id=?')
          .bind(nextBossHp, nextBossShield, nextPlayerHp, totalDmg, updatedSg.breaks_landed, updatedSg.overcharge_ready, sg.id).run();
        const fin = await finalizeSiege({ ...updatedSg, boss_shield: nextBossShield }, won ? 'won' : 'lost', log);
        return json({ ok: true, ...fin });
      }
      const nextRound = sg.round + 1;
      const nextIntent = pickBossIntent(nextRound, nextBossHp, sg.boss_max_hp);
      await env.DB.prepare("UPDATE siege_battles SET round=?, boss_hp=?, boss_shield=?, boss_stunned=0, player_hp=?, player_charge=?, boss_intent=?, pending_enemy_dmg=0, weapon_charges_json=?, overcharge_ready=?, breaks_landed=?, damage_dealt=?, phase='player', log_json=?, updated_at=? WHERE id=?")
        .bind(nextRound, nextBossHp, nextBossShield, nextPlayerHp, nextCharge, nextIntent, JSON.stringify(charges), updatedSg.overcharge_ready, updatedSg.breaks_landed, totalDmg, JSON.stringify(log.slice(-10)), Date.now(), sg.id).run();
      const fresh = await env.DB.prepare('SELECT * FROM siege_battles WHERE id=?').bind(sg.id).first();
      return json({ ok: true, siege: fresh });
    }

    // Enter Timing Parry Phase (ONLY for incoming enemy attacks!)
    let incomingDmg = rollEnemyDmg(prof, sg.boss_intent);
    if (guarding) incomingDmg = Math.max(6, Math.round(incomingDmg * 0.5));
    await env.DB.prepare("UPDATE siege_battles SET boss_hp=?, boss_shield=?, boss_stunned=0, player_hp=?, player_charge=?, pending_enemy_dmg=?, weapon_charges_json=?, overcharge_ready=?, breaks_landed=?, damage_dealt=?, phase='parry', log_json=?, updated_at=? WHERE id=?")
      .bind(nextBossHp, nextBossShield, nextPlayerHp, nextCharge, incomingDmg, JSON.stringify(charges), updatedSg.overcharge_ready, updatedSg.breaks_landed, totalDmg, JSON.stringify(log.slice(-10)), Date.now(), sg.id).run();
    const fresh = await env.DB.prepare('SELECT * FROM siege_battles WHERE id=?').bind(sg.id).first();
    return json({ ok: true, siege: fresh });
  }

  if (m === 'POST' && p === '/api/siege/parry') {
    const s = await getSessionCitizen(request, env); if (!s) return json({ ok: false, error: 'Sign in required.' }, 401);
    const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
    const sg = await env.DB.prepare("SELECT * FROM siege_battles WHERE id=? AND citizen_key=? AND status='active'").bind(String(b.data.siegeId || ''), s.row.citizen_key).first();
    if (!sg) return json({ ok: false, error: 'No active Siege.' }, 404);
    if (sg.phase !== 'parry') return json({ ok: false, error: 'No incoming attack to parry.' }, 409);

    const timing = b.data.timing === 'perfect' ? 'perfect' : (b.data.timing === 'block' ? 'block' : 'miss');
    const raw = Math.max(1, sg.pending_enemy_dmg || 25);
    const taken = timing === 'perfect' ? Math.max(2, Math.round(raw * 0.2)) : (timing === 'block' ? Math.max(4, Math.round(raw * 0.6)) : raw);
    const counter = timing === 'perfect' ? 25 : 0;
    const nextPlayerHp = Math.max(0, sg.player_hp - taken);
    const nextBossHp = Math.max(0, sg.boss_hp - counter);
    const parries = sg.parries_hit + (timing === 'perfect' ? 1 : 0);
    const totalDmg = sg.damage_dealt + counter;
    let log = []; try { log = JSON.parse(sg.log_json || '[]'); } catch {}
    log.push(timing === 'perfect'
      ? `★ PERFECT PARRY! Took only ${taken} DMG & countered for ${counter}!`
      : (timing === 'block' ? `🛡 Blocked! Reduced hit to ${taken} DMG.` : `Direct hit! Took ${taken} DMG.`));

    const curSg = { ...sg, player_hp: nextPlayerHp, boss_hp: nextBossHp, parries_hit: parries, damage_dealt: totalDmg };
    await env.DB.prepare('UPDATE siege_battles SET player_hp=?, boss_hp=?, parries_hit=?, damage_dealt=?, pending_enemy_dmg=0 WHERE id=?')
      .bind(nextPlayerHp, nextBossHp, parries, totalDmg, sg.id).run();

    if (nextBossHp <= 0) {
      log.push(`★ VICTORY via Parry Counter-Bolt!`);
      const fin = await finalizeSiege(curSg, 'won', log);
      return json({ ok: true, parryResult: { timing, taken, counter }, ...fin });
    }
    if (nextPlayerHp <= 0) {
      log.push(`Defeat — ${sg.boss_name} broke through your defenses.`);
      const fin = await finalizeSiege(curSg, 'lost', log);
      return json({ ok: true, parryResult: { timing, taken, counter }, ...fin });
    }
    if (sg.round >= sg.max_rounds) {
      const won = (nextPlayerHp / sg.player_max_hp) >= (nextBossHp / sg.boss_max_hp);
      log.push(won ? `★ Round 5 Complete — You win by HP%!` : `Defeat — ${sg.boss_name} held higher HP%.`);
      const fin = await finalizeSiege(curSg, won ? 'won' : 'lost', log);
      return json({ ok: true, parryResult: { timing, taken, counter }, ...fin });
    }
    const nextRound = sg.round + 1;
    const nextIntent = pickBossIntent(nextRound, nextBossHp, sg.boss_max_hp);
    await env.DB.prepare("UPDATE siege_battles SET round=?, boss_intent=?, phase='player', log_json=?, updated_at=? WHERE id=?")
      .bind(nextRound, nextIntent, JSON.stringify(log.slice(-10)), Date.now(), sg.id).run();
    const fresh = await env.DB.prepare('SELECT * FROM siege_battles WHERE id=?').bind(sg.id).first();
    return json({ ok: true, parryResult: { timing, taken, counter }, siege: fresh });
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
    const s = await getSessionCitizen(request, env); if (!s) return json({ ok: false, error: 'Sign in required.' }, 401);
    const b = await readJsonBody(request); if (!b.ok) return json({ ok: false, error: b.error }, b.status);
    const sid = String(b.data.strikeId || '');
    const st = await env.DB.prepare("SELECT * FROM live_war_strikes WHERE id=?").bind(sid).first();
    if (!st || st.resolved || st.intercepted || Date.now() > st.impact_at) return json({ ok: false, error: 'Too late to intercept.' }, 409);
    // FIX: Attackers can NEVER intercept their own missiles!
    if (st.actor_key === s.row.citizen_key || st.from_id === s.row.home_domain) return json({ ok: false, error: 'Cannot intercept your own missile!' }, 403);
    await env.DB.prepare("UPDATE live_war_strikes SET intercepted=1 WHERE id=?").bind(sid).run();
    return json({ ok: true, reductionPct: 45 });
  }
  if (m === 'POST' && p === '/api/war/overcharge/request') {
    const s = await getSessionCitizen(request, env); if (!s) return json({ ok: false, error: 'Sign in required.' }, 401);
    const w = await env.DB.prepare("SELECT id FROM live_wars WHERE status='active' LIMIT 1").first();
    if (!w) return json({ ok: false, error: 'No active war.' }, 404);
    const ex = await env.DB.prepare("SELECT * FROM live_war_overcharges WHERE war_id=? AND citizen_key=?").bind(w.id, s.row.citizen_key).first();
    if (ex) return json({ ok: false, error: 'Overcharge already used in this war.' }, 409);
    const qRaw = OC_QUESTIONS[Math.floor(Math.random() * OC_QUESTIONS.length)];
    const shuf = shuffleServer(qRaw.o);
    await env.DB.prepare("INSERT INTO live_war_overcharges (war_id, citizen_key, q_id, q_text, ans_idx, issued_at, used, won) VALUES (?,?,?,?,?,?,0,0)")
      .bind(w.id, s.row.citizen_key, qRaw.id, qRaw.q, shuf.indexOf(qRaw.a), Date.now()).run();
    return json({ ok: true, prompt: { id: qRaw.id, q: qRaw.q, opts: shuf } });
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
