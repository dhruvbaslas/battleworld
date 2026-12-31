// Battleworld v2.0 Phase 1 — Zero-Build Native ES Module Application Entry
import { appStore, bus, escapeHTML, safeGet, safeSet, safeGetJSON, safeSetJSON, utcDayKey } from '../core/state.js';
import { apiFetch, getAuthToken, setAuthToken, isApiAvailable } from '../core/api.js';
import { DOMAINS, DOMAIN_BY_ID, FACTIONS, FACTION_BY_ID, CANON_SEED, CITIZEN_QS, TOUR_STOPS, SPOT_CHALLENGES, COLLECTIBLE_CARDS, REWARD_TRACK, WORLD_CITIES, REGION_BELTS, SHIELD_LAT, haversineKm, haversineDistance, bearingArrow } from '../data/domains.js';
import { CHRONICLE_CHAPTERS } from '../data/story.js';
import { GUIDE_ITEMS, GUIDE_BY_ID, collectPrereqChain } from '../data/guide.js';
import { RELICS as EASTER_EGGS, RELIC_BY_ID, SUBTERRANEAN_MARKERS, SIGNAL_BANDS, classifySignalBand, getDailyRelicHunt, measureSignalToStop } from '../data/relics.js';
import { INTEL_MARVEL_BANK, INTEL_WORLD_BANK, OVERCHARGE_POOL, DAILY_DILEMMAS, CONNECTIONS_PUZZLES, shuffleArray, shuffleOptions, computeFiftyFifty, drawNextQuestions, exportSeenQuizIds, mergeSeenQuizIds, getSeenProgress } from '../data/quizzes.js';
import { createAudioEngine } from './audio.js';
import { createFxPool } from './fxPool.js';
import { getSafeAnisotropy, applyMobileViewOffset, createSignalRings } from './globe.js';
import { createInvestigationSheet } from '../ui/investigationSheet.js';
import { createUpdatesInbox, getPushStatus, subscribeToWebPush, updatePushPrefs, unsubscribeWebPush, sendTestPush } from '../ui/updates.js';
import { renderWarRoomView } from '../ui/warRoom.js';
import { createWarArena } from '../ui/warArena.js';
import { createSiegeArena } from '../ui/siegeArena.js';
import { renderPlayPillarView, openRelicDecodePuzzle } from '../ui/play.js';
import { renderRelicVaultMarkup, renderBinderMarkup } from '../ui/passport.js';
import { buildCompareMarkup, findShortestDomainPath } from '../ui/explore.js';
import { ONBOARD_DONE_KEY, ONBOARD_STEPS, isOnboardDone, markOnboardDone } from '../ui/onboarding.js';


// Attach dynamic .ans index onto modular quiz banks for Registry compatibility
INTEL_MARVEL_BANK.forEach(q => { if (q.ans === undefined) q.ans = Math.max(0, q.opts.indexOf(q.answer)); });
INTEL_WORLD_BANK.forEach(q => { if (q.ans === undefined) q.ans = Math.max(0, q.opts.indexOf(q.answer)); });

const _qShuffleCache = new Map();
function getShuffledQuizView(qObj) {
  if (!qObj) return null;
  if (!_qShuffleCache.has(qObj.id)) {
    _qShuffleCache.set(qObj.id, shuffleOptions(qObj));
  }
  return _qShuffleCache.get(qObj.id);
}
function resetQuizShuffleCache() { _qShuffleCache.clear(); }
const SFX = createAudioEngine();

    import * as THREE from 'three';
    import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
    import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
    import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
    import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
    import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/* ============================================================================
   1. VERIFIED DATASETS (44 Realms, 12 Factions, 136 Canon #1, 17 Axes, 5 Relics)
============================================================================ */
// DOMAINS -> data/domains.js
// FACTIONS -> data/domains.js
// CANON_SEED -> data/domains.js
const AXES = ["tech","magic","brawn","rebel","order","chaos","alp","des","jun","urb","retro","future","hero","ruthless","low_dng","high_dng","weird"];
// CITIZEN_QS -> data/domains.js
// EASTER_EGGS -> data/relics.js

// [extracted to ES module: /^const SUBTERRANEAN_MARKERS = \[/]
// [extracted to ES module: /^const TOUR_STOPS = \[/]

// 20-question Lore Quiz (Casual + Lore Master!)
// [extracted to ES module: /^const INTEL_MARVEL_BANK = \[/]

// 15-question World Atlas Geography & Earth Twins bank (All-Ages!)
// [extracted to ES module: /^const INTEL_WORLD_BANK = \[/]

// Spot-it-on-the-Globe Interactive Challenges (turn the 3D planet into the game board!)
// [extracted to ES module: /^const SPOT_CHALLENGES = \[/]

// 8 Chronological Lore Chapters (Comics + Series + Honest MCU Preview!)
// [extracted to ES module: /^const CHRONICLE_CHAPTERS = \[/]

// Daily 15-sec "Survive Battleworld" Moral/Tactical Dilemmas (Reigns style!)
const DILEMMA_BANK = [
  { id:'d1', q:'A Thor Corps patrol asks if your neighbor remembers "Earth-616."', a:{ label:'Shield your neighbor & lie', eff:'rebel', xp:65, res:'They vanish safely into Manhattan’s underground.' }, b:{ label:'Report them to Doomstadt', eff:'loyal', xp:65, res:'The patrol rewards your loyalty with ration seals.' } },
  { id:'d2', q:'You recover a cracked Arc Reactor near the border of Technopolis.', a:{ label:'Sell it to Bar Sinister', eff:'rebel', xp:65, res:'Rich in coin, watched by twice as many spies.' }, b:{ label:'Deliver it to Stark’s forge', eff:'loyal', xp:65, res:'Technopolis upgrades your beacon clearance.' } },
  { id:'d3', q:'Refugees bang on the north gate as Deadlands spores drift over -32°S.', a:{ label:'Open the gate & risk infection', eff:'rebel', xp:65, res:'Dozens survive — Thor Corps warns your banner.' }, b:{ label:'Seal the blast doors shut', eff:'loyal', xp:65, res:'The sector holds cleanly through the night.' } },
  { id:'d4', q:'A sorcerer offers a forbidden scroll showing the world before Doom.', a:{ label:'Read every word tonight', eff:'rebel', xp:65, res:'Memory burns bright — you can never unsee it.' }, b:{ label:'Burn it before dawn', eff:'loyal', xp:65, res:'Calm returns, along with a quiet promotion.' } },
  { id:'d5', q:'An Ultron courier drone crashes in your courtyard carrying encrypted keys.', a:{ label:'Transmit keys to the rebels', eff:'rebel', xp:65, res:'A secret supply arc flickers open in the north.' }, b:{ label:'Turn it in to the Baron’s guard', eff:'loyal', xp:65, res:'Doomstadt logs your commendable vigilance.' } }
];

// 12 Collectible Foil Canon Cards (Card Binder inside Passport!)
// [extracted to ES module: /^const COLLECTIBLE_CARDS = \[/]

// [extracted to ES module: /^const REWARD_TRACK = \[/]

// [extracted to ES module: /^const WORLD_CITIES = \[/]
// [extracted to ES module: /^function haversineKm\(/]
// [extracted to ES module: /^function bearingArrow\(/]
function getMysteryColor(km) {
  if (km === 0) return { hex:'#10b981', emoji:'🟩', label:'FOUND!' };
  if (km < 2200) return { hex:'#ef4444', emoji:'🟥', label:'BLAZING' };
  if (km < 4500) return { hex:'#f97316', emoji:'🟧', label:'HOT' };
  if (km < 7500) return { hex:'#facc15', emoji:'🟨', label:'WARM' };
  if (km < 11000) return { hex:'#38bdf8', emoji:'🟦', label:'COOL' };
  return { hex:'#1e3a8a', emoji:'⬛', label:'FREEZING' };
}
function getRadioBulletin(d) {
  const f = FACTION_BY_ID.get(d.allegiance) || null;
  const byBiome = {
    alpine: `Wind shear rising across ${d.name}. ${d.baron} watches the high passes.`,
    desert: `Heat shimmer reported over ${d.name}. Caravan beacon active at ${Math.round(Math.abs(d.lat))}°${d.lat>=0?'N':'S'}.`,
    jungle: `Canopy mist dense inside ${d.name}. Watch for apex patrols below the ridge.`,
    urban: `Transit grid online in ${d.name}. Threat level ${d.threat}/5 — skies clear tonight.`,
    gamma: `Rift radiation spike near ${d.name}. Shield sensors tracking anomalous pulses.`
  };
  return byBiome[d.biome] || `Live sector relay active from #${d.num} ${d.name}.`;
}
function getEstimatedTemp(lat, biome, elevMeters) {
  const base = 30 - Math.abs(lat) * 0.56 - Math.max(0, elevMeters) * 0.0045;
  const mod = biome === 'desert' ? 9 : (biome === 'gamma' ? 7 : (biome === 'jungle' ? 4 : (biome === 'alpine' ? -6 : 1)));
  return Math.round(Math.max(-35, Math.min(54, base + mod)));
}
// DOMAIN_BY_ID -> data/domains.js
// FACTION_BY_ID -> data/domains.js
// [extracted to ES module: /^function escapeHTML\(/]
function getDailyDispatch(dayKey) {
  const seed = dayKey.split('-').reduce((a, b) => (a * 31 + parseInt(b, 10)) >>> 0, 17);
  const dom = DOMAINS[seed % DOMAINS.length];
  const fac = FACTIONS[(seed >> 2) % FACTIONS.length];
  return { day: dayKey, domain: dom, faction: fac, copy: `${dayKey} UTC · Active surge in #${dom.num} ${dom.name} (${dom.zone}) — ${fac.short} watch order.` };
}
function getDailyExpedition(dayKey) {
  const seed = dayKey.split('-').reduce((a, b) => (a * 41 + parseInt(b, 10)) >>> 0, 23);
  const pick = (pool, off) => pool[(seed + off) % pool.length];
  const north = DOMAINS.filter(d => d.zone === 'North');
  const central = DOMAINS.filter(d => d.zone === 'Central');
  const other = DOMAINS.filter(d => d.zone === 'Exile' || d.zone === 'Border' || d.zone === 'Island');
  const stops = [pick(north, 0), pick(central, 7), pick(other, 13)];
  return {
    day: dayKey,
    title: `Relay to ${stops[2].name}`,
    story: `Carry a multiverse dispatch from ${stops[0].name}, cut across ${stops[1].name}, and verify the signal at ${stops[2].name}.`,
    stops
  };
}
function getDailyAnomaly(dayKey) {
  const seed = dayKey.split('-').reduce((a, b) => (a * 53 + parseInt(b, 10)) >>> 0, 7);
  const d = DOMAINS[seed % DOMAINS.length];
  let bestLat = d.lat + 8, bestLon = d.lon + 8, bestMinDist = -1;
  for (let k = 0; k < 8; k++) {
    const ang = ((seed + k) * 0.785398); // 8 compass angles
    const candLat = Math.max(-72, Math.min(72, d.lat + Math.sin(ang) * 8.5));
    const candLon = ((d.lon + Math.cos(ang) * 8.5 + 540) % 360) - 180;
    let minD = Infinity;
    for (const dm of DOMAINS) {
      const dl = ((candLon - dm.lon + 540) % 360) - 180;
      const dist = Math.hypot(candLat - dm.lat, dl);
      if (dist < minD) minD = dist;
    }
    if (minD > bestMinDist) { bestMinDist = minD; bestLat = candLat; bestLon = candLon; }
  }
  return {
    id: `anomaly-${dayKey}`, name: 'Daily Rift Anomaly', domain: d.id,
    lat: bestLat, lon: bestLon,
    color: '#38bdf8', sub: false, isDaily: true,
    hint: `Fresh UTC signal pulsing near ${d.name} (${d.biome} biome)`,
    freqTarget: 22 + (seed % 58)
  };
}

/* ============================================================================
   2. 3D NOISE, COSINE ENGINE, NAME#NUMBER VALIDATOR & WEB AUDIO SFX
============================================================================ */
const Noise3D = (() => {
  const p = new Uint8Array(512);
  let seed = 15513;
  const perm = Array.from({length:256}, (_,i)=>i);
  for (let i=255;i>0;i--) { seed=(seed*1664525+1013904223)>>>0; const j=seed%(i+1); [perm[i],perm[j]]=[perm[j],perm[i]]; }
  for (let i=0;i<512;i++) p[i]=perm[i&255];
  const fade=t=>t*t*t*(t*(t*6-15)+10), lerp=(a,b,t)=>a+t*(b-a);
  const grad=(h,x,y,z)=>{ h&=15; const u=h<8?x:y, v=h<4?y:(h===12||h===14?x:z); return ((h&1)?-u:u)+((h&2)?-v:v); };
  function noise(x,y,z) {
    const X=Math.floor(x)&255, Y=Math.floor(y)&255, Z=Math.floor(z)&255;
    x-=Math.floor(x); y-=Math.floor(y); z-=Math.floor(z);
    const u=fade(x), v=fade(y), w=fade(z);
    const A=p[X]+Y, AA=p[A]+Z, AB=p[A+1]+Z, B=p[X+1]+Y, BA=p[B]+Z, BB=p[B+1]+Z;
    return lerp(lerp(lerp(grad(p[AA],x,y,z),grad(p[BA],x-1,y,z),u),lerp(grad(p[AB],x,y-1,z),grad(p[BB],x-1,y-1,z),u),v),
      lerp(lerp(grad(p[AA+1],x,y,z-1),grad(p[BA+1],x-1,y,z-1),u),lerp(grad(p[AB+1],x,y-1,z-1),grad(p[BB+1],x-1,y-1,z-1),u),v),w);
  }
  function fbm(x,y,z,oct=4){ let s=0,a=0.5,f=1,m=0; for(let i=0;i<oct;i++){ s+=noise(x*f,y*f,z*f)*a; m+=a; f*=2.05; a*=0.5; } return s/m; }
  function ridged(x,y,z,oct=4){ let s=0,a=0.5,f=1,m=0; for(let i=0;i<oct;i++){ const n=1-Math.abs(noise(x*f,y*f,z*f)); s+=n*n*a; m+=a; f*=2.12; a*=0.5; } return s/m; }
  return { noise, fbm, ridged };
})();

// [extracted to ES module: /^const SFX = \{/]

const RESERVED_NAMES = new Set(['anonymous','admin','administrator','moderator','mod','system','null','undefined','bot','server','owner','battleworld']);
const BAD_WORDS = ['fuck','shit','bitch','asshole','nigger','faggot','cunt','dick','pussy','slut','whore','rape','nazi'];
function sanitizeName(raw) { return (raw || '').trim().replace(/\s+/g, '_').replace(/[^A-Za-z0-9_-]/g, ''); }
function validateCitizenHandle(rawHandle) {
  const txt = (rawHandle || '').trim();
  if (!txt) return { ok:false, error:'Enter Name#Number (for example Stark#7).' };
  const parts = txt.split('#');
  if (parts.length !== 2) return { ok:false, error:'Use Name#Number format (for example Alex#1 or TonyStark#2).' };
  const base = sanitizeName(parts[0]);
  const numStr = parts[1].trim();
  if (base.length < 2 || base.length > 24) return { ok:false, error:'Name must be 2–24 chars (A–Z, 0–9, _, -).' };
  const low = base.toLowerCase();
  if (RESERVED_NAMES.has(low)) return { ok:false, error:`"${base}" is reserved by the Registry.` };
  if (BAD_WORDS.some(w => low.includes(w))) return { ok:false, error:'Name rejected by content filter.' };
  if (!/^\d+$/.test(numStr)) return { ok:false, error:'Number after # must be digits (1–999999).' };
  const num = parseInt(numStr, 10);
  if (num < 1 || num > 999999) return { ok:false, error:'Number must be between 1 and 999999.' };
  return { ok:true, base, num, display:`${base}#${num}`, key:`${low}#${num}` };
}

const AXIS_IDX = Object.fromEntries(AXES.map((a,i) => [a,i]));
function objToVec(o) { const v=new Float64Array(AXES.length); if(o) for(const [k,val] of Object.entries(o)) if(AXIS_IDX[k]!==undefined) v[AXIS_IDX[k]]=val; return v; }
function normVec(v) { let m=0; for(let i=0;i<v.length;i++) m+=v[i]*v[i]; m=Math.sqrt(m)||1; const o=new Float64Array(v.length); for(let i=0;i<v.length;i++) o[i]=v[i]/m; return o; }
function cosSim(a,b) { let d=0,ma=0,mb=0; for(let i=0;i<a.length;i++){d+=a[i]*b[i];ma+=a[i]*a[i];mb+=b[i]*b[i];} return d/((Math.sqrt(ma)||1)*(Math.sqrt(mb)||1)); }
const DOMAIN_NORMS = new Map(DOMAINS.map(d => [d.id, normVec(objToVec(d.vec))]));
const FACTION_NORMS = new Map(FACTIONS.map(f => [f.id, normVec(objToVec(f.vec))]));

function scoreCitizenship(selectedOptIndices) {
  const u = new Float64Array(AXES.length);
  selectedOptIndices.forEach((ci, qi) => {
    const w = CITIZEN_QS[qi].opts[ci].w;
    for (const [k,val] of Object.entries(w)) if (AXIS_IDX[k]!==undefined) u[AXIS_IDX[k]] += val;
  });
  const domRanked = DOMAINS.map(d => ({ d, s: cosSim(u, DOMAIN_NORMS.get(d.id)) })).sort((a,b) => b.s - a.s);
  const top = domRanked[0], runnerUp = domRanked[1];
  const facRanked = FACTIONS.map(f => ({
    f, s: cosSim(u, FACTION_NORMS.get(f.id)) * 0.88 + (f.homes.includes(top.d.id) ? 0.12 : 0)
  })).sort((a,b) => b.s - a.s);
  const faction = facRanked[0].f;
  return {
    domain: top.d, fitPct: Math.min(99, Math.max(58, Math.round(top.s * 104))),
    runnerUp: runnerUp.d, faction,
    factionFitPct: Math.min(99, Math.max(60, Math.round(facRanked[0].s * 106))),
    isUndercover: !faction.homes.includes(top.d.id)
  };
}

/* ============================================================================
   3. UNIFIED REGISTRY & GAMEPLAY STATE (Clean Canon Reset + Defensive Hydration)
============================================================================ */
const STORAGE_KEY = 'battleworld_fresh_v3';
const LEGACY_STORAGE_KEYS = ['battleworld_2_local_preview_v1', 'bw_registry_v4', 'bw_passport_v1', 'bw_passport_v2', 'bw_passport_v3'];
try {
  LEGACY_STORAGE_KEYS.forEach(k => localStorage.removeItem(k));
} catch (e) {}

const Registry = (() => {
  const canonMap = new Map();
  CANON_SEED.forEach(([name, domainId, factionId], i) => {
    const key = `${name.toLowerCase()}#1`;
    canonMap.set(key, { key, base:name, num:1, display:`${name}#1`, domainId, factionId, isCanon:true, ts:1735689600000 + i*1000 });
  });

  const utcDayKey = (d = new Date()) => d.toISOString().slice(0, 10);
  const prevUtcDayKey = (k) => utcDayKey(new Date(Date.parse(k + 'T00:00:00Z') - 86400000));
  const pickDailyIds = (bank, day, salt) => {
    const seed = day.split('-').reduce((a, b) => (a * 37 + parseInt(b, 10)) >>> 0, salt);
    const used = new Set(), out = [];
    for (let k = 0; k < bank.length && out.length < 5; k++) {
      const idx = (seed + k * 7) % bank.length;
      if (!used.has(idx)) { used.add(idx); out.push(bank[idx].id); }
    }
    return out;
  };

  function defaultState() {
    return {
      version: 5, onboarded: false,
      citizenId: null, citizenKey: null, displayName: 'Explorer',
      ownedIds: [], renameUsed: false, anonymous: false,
      confirmedFaction: null, homeDomain: null,
      hometownCity: null, hometownDomain: null,
      xp: 0, streak: 0, lastActiveDay: null,
      mysteryStreak: 0, mysteryWins: 0,
      loyaltyScore: 0, chronicleChoices: {}, collectedCards: [], factionSupport: {},
      achievements: [], relics: [], dailyAnomalies: [],
      passportStamps: [], readRealms: [], realmNotes: {},
      tipsDismissed: false,
      rewardLedger: {}, daily: {}
    };
  }
  const AUTH_TOKEN_KEY = 'bw_auth_token_v1';
  let liveCitizens = [];
  let syncStatus = 'local'; // 'local' | 'syncing' | 'synced' | 'offline'
  let syncTimer = null;
  let pendingPin = '';
  const apiEnabled = () => typeof location !== 'undefined' && /^https?:$/.test(location.protocol) && typeof fetch === 'function';
  const getToken = () => { try { return localStorage.getItem(AUTH_TOKEN_KEY) || ''; } catch (e) { return ''; } };
  const setToken = (t) => { try { if (t) localStorage.setItem(AUTH_TOKEN_KEY, t); else localStorage.removeItem(AUTH_TOKEN_KEY); } catch (e) {} };
  const getSyncStatus = () => syncStatus;
  const setPendingPin = (p) => { pendingPin = String(p || ''); };
  const getPendingPin = () => pendingPin;

  async function apiFetch(path, opts = {}) {
    if (!apiEnabled()) return { ok: false, offline: true, error: 'Cloud sync unavailable offline.' };
    const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
    const tok = getToken();
    if (tok) headers['Authorization'] = `Bearer ${tok}`;
    try {
      const body = opts.body === undefined ? undefined : (typeof opts.body === 'string' ? opts.body : JSON.stringify(opts.body));
      const res = await fetch(path, { ...opts, body, headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, status: res.status, ...data, error: data.error || `HTTP ${res.status}` };
      return { ok: true, status: res.status, ...data };
    } catch (e) {
      return { ok: false, offline: true, error: 'Network unavailable — saved locally.' };
    }
  }

  function scheduleCloudPush() {
    if (!apiEnabled() || !getToken() || !state.onboarded) return;
    syncStatus = 'syncing';
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(() => { pushStateNow().catch(() => {}); }, 1100);
  }

  async function pushStateNow() {
    if (!apiEnabled() || !getToken() || !state.onboarded) return { ok: false };
    syncStatus = 'syncing';
    const r = await apiFetch('/api/state', {
      method: 'PUT',
      body: JSON.stringify({ displayName: state.displayName, state })
    });
    if (r.ok) { syncStatus = 'synced'; }
    else if (r.status === 401) { setToken(''); syncStatus = 'local'; }
    else { syncStatus = 'offline'; }
    return r;
  }

  async function refreshCensus() {
    if (!apiEnabled()) return { ok: false, liveCitizens };
    const r = await apiFetch('/api/census', { method: 'GET' });
    if (r.ok && Array.isArray(r.citizens)) {
      liveCitizens = r.citizens;
      return { ok: true, liveCitizens };
    }
    return { ok: false, liveCitizens };
  }

  async function hydrateFromCloud() {
    if (!apiEnabled()) return { ok: false };
    await refreshCensus();
    const tok = getToken();
    if (!tok) { syncStatus = 'local'; return { ok: false }; }
    syncStatus = 'syncing';
    const r = await apiFetch('/api/me', { method: 'GET' });
    if (r.status === 401) { setToken(''); syncStatus = 'local'; return { ok: false, expired: true }; }
    if (!r.ok || !r.state) { syncStatus = 'offline'; return { ok: false }; }
    const cloudSt = { ...defaultState(), ...r.state, version: 5, onboarded: true };
    if (r.citizen) {
      if (typeof r.citizen.iso8Balance === 'number') cloudSt.iso8Balance = r.citizen.iso8Balance;
      if (typeof r.citizen.mvpScore === 'number') cloudSt.mvpScore = r.citizen.mvpScore;
      if (typeof r.citizen.xp === 'number') cloudSt.xp = Math.max(cloudSt.xp || 0, r.citizen.xp);
    }
    // Keep richer progress if local device earned XP while offline
    if (state.onboarded && state.citizenKey === cloudSt.citizenKey && (state.xp > cloudSt.xp || state.passportStamps.length > cloudSt.passportStamps.length || state.relics.length > cloudSt.relics.length)) {
      state.iso8Balance = cloudSt.iso8Balance ?? state.iso8Balance ?? 100;
      state.mvpScore = cloudSt.mvpScore ?? state.mvpScore ?? 0;
      localSaveOnly(state);
      await pushStateNow();
    } else {
      state = cloudSt;
      localSaveOnly(state);
      syncStatus = 'synced';
    }
    return { ok: true, citizen: r.citizen };
  }

  async function checkAvailabilityRemote(rawHandle) {
    const local = checkAvailability(rawHandle);
    if (!local.ok || local.status === 'reserved') return local;
    if (!apiEnabled()) return local;
    const r = await apiFetch(`/api/check?id=${encodeURIComponent(local.display)}`, { method: 'GET' });
    if (r.offline) return local;
    if (!r.ok) return { ok: false, status: 'invalid', error: r.error || local.error };
    if (r.status === 'reserved' || r.status === 'taken') return { ...local, status: r.status, error: r.error, suggestion: r.suggestion };
    return { ...local, status: 'available' };
  }

  async function registerRemote(pin) {
    const r = await apiFetch('/api/register', {
      method: 'POST',
      body: JSON.stringify({
        citizenId: state.citizenId, displayName: state.displayName, pin,
        factionId: state.confirmedFaction, homeDomain: state.homeDomain, state
      })
    });
    if (r.ok && r.token) {
      setToken(r.token); pendingPin = '';
      if (r.state) {
        state = { ...defaultState(), ...r.state, version: 5, onboarded: true };
        if (r.citizen) {
          if (typeof r.citizen.iso8Balance === 'number') state.iso8Balance = r.citizen.iso8Balance;
          if (typeof r.citizen.mvpScore === 'number') state.mvpScore = r.citizen.mvpScore;
        }
        localSaveOnly(state);
      }
      syncStatus = 'synced';
      refreshCensus().catch(() => {});
    }
    return r;
  }

  async function loginRemote(rawHandle, pin) {
    const v = validateCitizenHandle(rawHandle);
    if (!v.ok) return { ok: false, error: v.error };
    const r = await apiFetch('/api/login', {
      method: 'POST',
      body: JSON.stringify({ citizenId: v.display, pin })
    });
    if (r.ok && r.token && r.state) {
      setToken(r.token);
      state = { ...defaultState(), ...r.state, version: 5, onboarded: true };
      if (r.citizen) {
        if (typeof r.citizen.iso8Balance === 'number') state.iso8Balance = r.citizen.iso8Balance;
        if (typeof r.citizen.mvpScore === 'number') state.mvpScore = r.citizen.mvpScore;
        if (typeof r.citizen.xp === 'number') state.xp = Math.max(state.xp || 0, r.citizen.xp);
      }
      localSaveOnly(state);
      syncStatus = 'synced';
      refreshCensus().catch(() => {});
    }
    return r;
  }

  async function logoutRemote() {
    if (apiEnabled() && getToken()) await apiFetch('/api/logout', { method: 'POST' }).catch(() => {});
    setToken(''); try { localStorage.removeItem('bw_session_token_v1'); } catch (e) {} pendingPin = ''; syncStatus = 'local';
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    state = defaultState();
    localSaveOnly(state);
    refreshCensus().catch(() => {});
    return { ok: true };
  }

  async function changePinRemote(currentPin, newPin) {
    return apiFetch('/api/pin', { method: 'POST', body: JSON.stringify({ currentPin, newPin }) });
  }

  async function renameRemote(newRawHandle) {
    if (!getToken()) return renameOnce(newRawHandle);
    const r = await apiFetch('/api/rename', { method: 'POST', body: JSON.stringify({ newCitizenId: newRawHandle }) });
    if (r.ok && r.state) {
      state = { ...defaultState(), ...r.state, version: 5, onboarded: true };
      localSaveOnly(state);
      refreshCensus().catch(() => {});
      return { ok: true, display: state.citizenId };
    }
    return r;
  }

  function localSaveOnly(s = state) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch (e) {} }
  function save(s = state) { localSaveOnly(s); if (s === state) scheduleCloudPush(); }
  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        const s = { ...defaultState(), ...raw };
        s.version = 5;
        s.ownedIds = Array.isArray(s.ownedIds) ? s.ownedIds : [];
        s.achievements = Array.isArray(s.achievements) ? s.achievements : [];
        s.relics = Array.isArray(s.relics) ? s.relics : [];
        s.dailyAnomalies = Array.isArray(s.dailyAnomalies) ? s.dailyAnomalies : [];
        s.passportStamps = Array.isArray(s.passportStamps) ? s.passportStamps : [];
        s.readRealms = Array.isArray(s.readRealms) ? s.readRealms : [];
        s.collectedCards = Array.isArray(s.collectedCards) ? s.collectedCards : [];
        s.chronicleChoices = s.chronicleChoices && typeof s.chronicleChoices === 'object' ? s.chronicleChoices : {};
        s.factionSupport = s.factionSupport && typeof s.factionSupport === 'object' ? s.factionSupport : {};
        s.loyaltyScore = typeof s.loyaltyScore === 'number' ? s.loyaltyScore : 0;
        s.realmNotes = s.realmNotes && typeof s.realmNotes === 'object' ? s.realmNotes : {};
        s.rewardLedger = s.rewardLedger && typeof s.rewardLedger === 'object' ? s.rewardLedger : {};
        s.daily = s.daily && typeof s.daily === 'object' ? s.daily : {};
        if (s.citizenId && s.confirmedFaction) s.onboarded = true;
        return s;
      }
    } catch (e) {}
    return defaultState();
  }
  let state = load();

  function checkAvailability(rawHandle) {
    const v = validateCitizenHandle(rawHandle);
    if (!v.ok) return { ...v, status: 'invalid' };
    if (canonMap.has(v.key)) {
      const ex = canonMap.get(v.key);
      let cand = 2;
      while (canonMap.has(`${v.base.toLowerCase()}#${cand}`) || (state.citizenKey === `${v.base.toLowerCase()}#${cand}`)) cand++;
      return {
        ...v, status: 'reserved', existing: ex,
        error: `${ex.display} is reserved by Canon #1 Citizen in ${DOMAIN_BY_ID.get(ex.domainId)?.name || ex.domainId}.`,
        suggestion: `${v.base}#${cand}`
      };
    }
    return { ...v, status: 'available' };
  }

  function getDailyMysteryTarget(day = utcDayKey()) {
    const seed = day.split('-').reduce((a, b) => (a * 67 + parseInt(b, 10)) >>> 0, 11);
    return DOMAINS[seed % DOMAINS.length];
  }
  function ensureDay(day = utcDayKey()) {
    const expSeed = day.split('-').reduce((a, b) => (a * 19 + parseInt(b, 10)) >>> 0, 5);
    const spot = SPOT_CHALLENGES[expSeed % SPOT_CHALLENGES.length];
    const mystTarget = getDailyMysteryTarget(day);
    if (!state.daily[day] || typeof state.daily[day] !== 'object') {
      state.daily[day] = {
        day, visitedRealms: [], loreReadRealms: [], missionsCompleted: [],
        expeditionVisited: [], expeditionDone: false,
        lifelines: { fifty: false, hint: false },
        spotDone: false, spotCorrect: false, spotDomainId: spot.domainId,
        mystery: { targetId: mystTarget.id, guesses: [], won: false },
        intel: { status:'not_started', qIds:drawNextQuestions('intel', 5).map(q => q.id), currentIdx:0, answers:[], score:0, combo:0, maxCombo:0, awaitingNext:false, hiddenOpts:[] },
        world: { status:'not_started', qIds:drawNextQuestions('world', 5).map(q => q.id), currentIdx:0, answers:[], score:0, combo:0, maxCombo:0, awaitingNext:false, hiddenOpts:[] }
      };
      save();
      if (getAuthToken()) apiFetch('/api/quiz/seen', { method: 'POST', body: { seen: exportSeenQuizIds() } }).catch(() => {});
    } else {
      // Defensive hydration so older/partial day records NEVER crash Relics & Tasks or Quiz!
      const d = state.daily[day];
      if (!Array.isArray(d.visitedRealms)) d.visitedRealms = [];
      if (!Array.isArray(d.loreReadRealms)) d.loreReadRealms = [];
      if (!Array.isArray(d.missionsCompleted)) d.missionsCompleted = [];
      if (!Array.isArray(d.expeditionVisited)) d.expeditionVisited = [];
      if (typeof d.expeditionDone !== 'boolean') d.expeditionDone = false;
      if (!d.lifelines || typeof d.lifelines !== 'object') d.lifelines = { fifty: false, hint: false };
      if (typeof d.spotDone !== 'boolean') d.spotDone = false;
      if (typeof d.spotCorrect !== 'boolean') d.spotCorrect = false;
      if (!d.spotDomainId) d.spotDomainId = spot.domainId;
      if (!d.mystery || !Array.isArray(d.mystery.guesses)) d.mystery = { targetId: mystTarget.id, guesses: [], won: false };
      if (!d.intel || !Array.isArray(d.intel.qIds)) d.intel = { status:'not_started', qIds:drawNextQuestions('intel', 5).map(q => q.id), currentIdx:0, answers:[], score:0, combo:0, maxCombo:0, awaitingNext:false, hiddenOpts:[] };
      if (!d.world || !Array.isArray(d.world.qIds)) d.world = { status:'not_started', qIds:drawNextQuestions('world', 5).map(q => q.id), currentIdx:0, answers:[], score:0, combo:0, maxCombo:0, awaitingNext:false, hiddenOpts:[] };
    }
    return state.daily[day];
  }
  function submitMysteryGuess(domainId, day = utcDayKey()) {
    touchStreak(day); const d = ensureDay(day);
    const m = d.mystery;
    if (m.won) return { won: true, already: true, m };
    const guessDom = DOMAIN_BY_ID.get(domainId), targetDom = DOMAIN_BY_ID.get(m.targetId);
    if (!guessDom || !targetDom) return { ok: false, m };
    if (m.guesses.some(g => g.domainId === domainId)) return { duplicate: true, m };
    const km = guessDom.id === targetDom.id ? 0 : haversineKm(guessDom.lat, guessDom.lon, targetDom.lat, targetDom.lon);
    const dir = km === 0 ? '✓' : bearingArrow(guessDom.lat, guessDom.lon, targetDom.lat, targetDom.lon);
    const col = getMysteryColor(km);
    m.guesses.push({ domainId, name: guessDom.name, km, dir, emoji: col.emoji, hex: col.hex, label: col.label });
    if (km === 0) {
      m.won = true;
      state.mysteryWins = (state.mysteryWins || 0) + 1;
      state.mysteryStreak = (state.mysteryStreak || 0) + 1;
      grantIdempotent(`mystery:${day}`, 140, 'Mystery Solver');
    }
    save();
    return { ok: true, won: m.won, km, dir, col, guessDom, targetDom, m };
  }
  function setHometown(cityName, domainId) {
    state.hometownCity = cityName; state.hometownDomain = domainId; save();
  }
  function setRealmNote(domainId, note) {
    const clean = (note || '').trim().slice(0, 140);
    if (clean) state.realmNotes[domainId] = clean; else delete state.realmNotes[domainId];
    save();
  }
  function resetAllData() {
    try {
      [STORAGE_KEY, ...LEGACY_STORAGE_KEYS].forEach(k => localStorage.removeItem(k));
    } catch (e) {}
    state = defaultState();
    save(state);
    return state;
  }

  function touchStreak(day = utcDayKey()) {
    if (state.lastActiveDay === day) return;
    state.streak = state.lastActiveDay === prevUtcDayKey(day) ? state.streak + 1 : 1;
    state.lastActiveDay = day; save();
  }
  function grantIdempotent(key, xpAmt, ach) {
    if (state.rewardLedger[key]) return false;
    state.rewardLedger[key] = Date.now();
    state.xp += xpAmt;
    if (ach && !state.achievements.includes(ach)) state.achievements.push(ach);
    save(); return true;
  }

  function evaluateMissions(day = utcDayKey()) {
    const d = ensureDay(day);
    const done = (id, xp, ach) => {
      if (!d.missionsCompleted.includes(id)) d.missionsCompleted.push(id);
      save(); grantIdempotent(`mission:${day}:${id}`, xp, ach);
    };
    if (d.visitedRealms.length >= 1) done('realm_visitor', 50, 'First Dispatch');
    if (d.visitedRealms.length >= 3) done('world_surveyor', 120, 'Realm Surveyor');
    if (d.loreReadRealms.length >= 1) done('lore_explorer', 60, null);
    if (d.intel.status === 'completed') {
      done('daily_intelligence', 150, null);
      if (d.intel.answers.every(a => a.correct)) grantIdempotent(`ach:perfect:${day}`, 0, 'Perfect Dispatch');
    }
    if (d.world.status === 'completed') {
      grantIdempotent(`world:${day}`, 100, d.world.answers.every(a => a.correct) ? 'World Scholar' : null);
    }
  }

  function unlockCardForDomain(id) {
    if (typeof COLLECTIBLE_CARDS === 'undefined') return null;
    const card = COLLECTIBLE_CARDS.find(c => c.domain === id);
    if (card && !state.collectedCards.includes(card.id)) {
      state.collectedCards.push(card.id);
      grantIdempotent(`card:${card.id}`, 35, null);
      save(); return card;
    }
    return null;
  }
  function addFactionSupport(pts = 10) {
    const f = state.confirmedFaction || 'house-of-doom';
    state.factionSupport[f] = (state.factionSupport[f] || 0) + pts;
    save();
  }
  function recordChronicleChoice(chapterId, choiceIdx, eff, delta = 15) {
    const first = state.chronicleChoices[chapterId] === undefined;
    state.chronicleChoices[chapterId] = choiceIdx;
    if (first) {
      state.loyaltyScore = Math.max(-100, Math.min(100, (state.loyaltyScore || 0) + (eff === 'loyal' ? delta : -delta)));
      grantIdempotent(`chr:${chapterId}`, 45, null);
      addFactionSupport(15);
    }
    save(); return first;
  }
  function answerDilemma(dilemmaId, choiceKey, eff, xp = 65, day = utcDayKey()) {
    touchStreak(day); const d = ensureDay(day);
    if (d.dilemmaDone) return false;
    d.dilemmaDone = true; d.dilemmaChoice = choiceKey;
    state.loyaltyScore = Math.max(-100, Math.min(100, (state.loyaltyScore || 0) + (eff === 'loyal' ? 18 : -18)));
    grantIdempotent(`dil:${day}`, xp, null);
    addFactionSupport(12);
    save(); return true;
  }
  function getAlignmentLabel() {
    const sc = state.loyaltyScore || 0;
    if (sc >= 35) return { label:"Doom's Hand", color:'#10b981' };
    if (sc >= 10) return { label:'Order Keeper', color:'#34d399' };
    if (sc <= -35) return { label:'Secret Rebel', color:'#f43f5e' };
    if (sc <= -10) return { label:'Raft Sympathizer', color:'#fb7185' };
    return { label:'Neutral Witness', color:'#fde047' };
  }
  function recordRealmVisit(id, day = utcDayKey()) {
    touchStreak(day); const d = ensureDay(day);
    if (!d.visitedRealms.includes(id)) { d.visitedRealms.push(id); save(); }
    const newCard = unlockCardForDomain(id);
    // Check Daily 3-Stop Expedition Contract
    const exp = getDailyExpedition(day);
    if (exp.stops.some(s => s.id === id) && !d.expeditionVisited.includes(id)) {
      d.expeditionVisited.push(id);
      if (d.expeditionVisited.length >= 3 && !d.expeditionDone) {
        d.expeditionDone = true;
        grantIdempotent(`exp:${day}`, 150, 'Expedition Seal');
      }
      save();
    }
    evaluateMissions(day);
    return newCard;
  }
  function recordLoreRead(id, day = utcDayKey()) {
    touchStreak(day); const d = ensureDay(day);
    if (!d.loreReadRealms.includes(id)) { d.loreReadRealms.push(id); save(); }
    evaluateMissions(day);
  }
  function claimArtifact(egg, day = utcDayKey()) {
    touchStreak(day);
    if (egg.isDaily) {
      const isNew = !state.dailyAnomalies.includes(egg.id);
      if (isNew) state.dailyAnomalies.push(egg.id);
      grantIdempotent(`anom:${egg.id}`, 60, null);
      save(); return { isNew, xp: 60 };
    }
    const isNew = !state.relics.includes(egg.id);
    if (isNew) state.relics.push(egg.id);
    grantIdempotent(`relic:${egg.id}`, 75, null);
    if (state.relics.length >= 5) grantIdempotent('ach:all-relics', 200, 'Relic Master');
    save(); return { isNew, xp: 75 };
  }

  function submitQuiz(track, choiceIdx, timedBonus = false, day = utcDayKey()) {
    touchStreak(day); const d = ensureDay(day);
    const slot = track === 'world' ? d.world : d.intel;
    const bank = track === 'world' ? INTEL_WORLD_BANK : INTEL_MARVEL_BANK;
    if (slot.status === 'completed' || slot.awaitingNext) return { slot, locked: true };
    const qId = slot.qIds[slot.currentIdx];
    const qObj = bank.find(x => x.id === qId);
    if (!qObj || slot.answers.some(a => a.qId === qId)) return { slot, locked: true };
    const correct = choiceIdx === qObj.ans;
    let pts = 0;
    if (correct) {
      slot.combo = (slot.combo || 0) + 1;
      slot.maxCombo = Math.max(slot.maxCombo || 0, slot.combo);
      const mult = slot.combo >= 3 ? 2.0 : (slot.combo >= 2 ? 1.5 : 1.0);
      pts = Math.round(100 * mult) + (timedBonus ? 40 : 0);
      slot.score += pts;
    } else slot.combo = 0;
    slot.answers.push({ qId, choiceIdx, correct, pts });
    slot.status = 'in_progress';
    slot.awaitingNext = true;
    slot.hiddenOpts = [];
    save();
    return { slot, correct, pts, qObj };
  }
  function advanceQuiz(track, day = utcDayKey()) {
    const d = ensureDay(day);
    const slot = track === 'world' ? d.world : d.intel;
    if (slot.status === 'completed') return slot;
    slot.awaitingNext = false; slot.hiddenOpts = [];
    slot.currentIdx = slot.answers.length;
    if (slot.currentIdx >= slot.qIds.length) {
      slot.status = 'completed'; slot.completedAt = Date.now();
      evaluateMissions(day);
    }
    save(); return slot;
  }
  function useLifeline(track, type, day = utcDayKey()) {
    const d = ensureDay(day);
    const slot = track === 'world' ? d.world : d.intel;
    const bank = track === 'world' ? INTEL_WORLD_BANK : INTEL_MARVEL_BANK;
    if (d.lifelines[type] || slot.status === 'completed' || slot.awaitingNext) return { ok:false };
    const qObj = bank.find(x => x.id === slot.qIds[slot.currentIdx]);
    if (!qObj) return { ok:false };
    d.lifelines[type] = true;
    if (type === 'fifty') {
      const wrong = [0,1,2,3].filter(i => i !== qObj.ans);
      slot.hiddenOpts = shuffleArray(wrong).slice(0, 2);
    }
    save();
    return { ok:true, hint: qObj.hint };
  }
  function submitSpotGuess(domainId, day = utcDayKey()) {
    const d = ensureDay(day);
    if (d.spotDone) return { done:true, correct: d.spotCorrect };
    d.spotDone = true;
    d.spotCorrect = (domainId === d.spotDomainId);
    if (d.spotCorrect) grantIdempotent(`spot:${day}`, 120, 'Cartographer');
    save();
    return { done:true, correct: d.spotCorrect, target: DOMAIN_BY_ID.get(d.spotDomainId) };
  }

  function createHandle(rawHandle, displayName) {
    const chk = checkAvailability(rawHandle);
    if (!chk.ok || chk.status === 'reserved') return { ok:false, error: chk.error, suggestion: chk.suggestion };
    state.citizenId = chk.display;
    state.citizenKey = chk.key;
    state.displayName = (displayName || chk.base).trim().slice(0, 24) || chk.base;
    state.anonymous = false;
    state.renameUsed = false;
    if (!state.ownedIds.includes(chk.display)) state.ownedIds.push(chk.display);
    save(); return { ok:true, display: chk.display };
  }
  function renameOnce(rawHandle) {
    if (state.renameUsed) return { ok:false, error:'One-time rename already used; Citizen ID is permanent.' };
    const chk = checkAvailability(rawHandle);
    if (!chk.ok || chk.status === 'reserved') return { ok:false, error: chk.error, suggestion: chk.suggestion };
    state.citizenId = chk.display; state.citizenKey = chk.key; state.renameUsed = true;
    if (!state.ownedIds.includes(chk.display)) state.ownedIds.push(chk.display);
    save(); return { ok:true, display: chk.display };
  }
  function finalizeOnboarding(factionId, homeDomainId) {
    if (!state.citizenId) return { ok:false, error:'Create a Name#Number ID first.' };
    state.confirmedFaction = factionId;
    state.homeDomain = homeDomainId || (FACTION_BY_ID.get(factionId)?.homes?.[0] || 'doomstadt');
    state.onboarded = true;
    state.tipsDismissed = true;
    grantIdempotent('onboard:passport', 50, null);
    save();
    return { ok:true };
  }
  function stampDomain(id) { if (!state.passportStamps.includes(id)) { state.passportStamps.push(id); save(); } return state.passportStamps.length; }
  function toggleRead(id) {
    const has = state.readRealms.includes(id);
    if (has) state.readRealms = state.readRealms.filter(x => x !== id); else state.readRealms.push(id);
    save(); return !has;
  }
  function getLevel(xp = state.xp) { return Math.floor(xp / 200) + 1; }
  function getRarityTier() {
    const score = state.xp + state.relics.length * 100 + state.passportStamps.length * 15 + (state.achievements.includes('Perfect Dispatch') ? 250 : 0);
    if (score >= 1200 || (state.relics.length >= 5 && state.passportStamps.length >= 20)) return { tier:4, label:'Multiverse Sovereign', border:'#fde047', accent:'#34d399', css:'tier-sovereign' };
    if (score >= 700 || state.relics.length >= 3) return { tier:3, label:"Baron's Circle", border:'#f59e0b', accent:'#fde047', css:'' };
    if (score >= 380 || state.passportStamps.length >= 10) return { tier:2, label:'Vanguard', border:'#38bdf8', accent:'#67e8f9', css:'' };
    if (score >= 150 || state.passportStamps.length >= 3) return { tier:1, label:'Scout', border:'#34d399', accent:'#6ee7b7', css:'' };
    return { tier:0, label:'Recruit', border:'#64748b', accent:'#cbd5e1', css:'' };
  }

  function getAllCitizens() {
    const seen = new Set();
    const list = [];
    // Add live global citizens first (including current signed-in user once)
    if (state.onboarded && state.citizenId && !canonMap.has(state.citizenKey)) {
      seen.add(state.citizenKey);
      list.push({
        key: state.citizenKey, base: state.citizenId.split('#')[0], num: Number(state.citizenId.split('#')[1]) || 1,
        display: state.citizenId, domainId: state.homeDomain || 'doomstadt',
        factionId: state.confirmedFaction || 'house-of-doom', isCanon: false, ts: Date.now(), isMe: true
      });
    }
    liveCitizens.forEach(c => {
      if (!c || !c.key || seen.has(c.key) || canonMap.has(c.key)) return;
      seen.add(c.key);
      list.push(c);
    });
    canonMap.forEach(c => { list.push(c); });
    return list;
  }
  function getCitizen(q) {
    if (!q) return null;
    const k = q.trim().toLowerCase();
    return getAllCitizens().find(c => c.key === k || c.display.toLowerCase() === k) || null;
  }
  function searchCitizens(q) {
    const qu = (q || '').trim().toLowerCase(); if (!qu) return [];
    return getAllCitizens().filter(c => c.key.includes(qu) || c.display.toLowerCase().includes(qu)).slice(0, 16);
  }
  function getCensus() {
    const byDomain = {}, byFaction = {}, df = {};
    DOMAINS.forEach(d => { byDomain[d.id] = { id:d.id, num:d.num, name:d.name, zone:d.zone, source:d.source, canon:0, named:0, total:0, live:0, leadFaction:null }; df[d.id] = {}; });
    FACTIONS.forEach(f => { byFaction[f.id] = { id:f.id, name:f.name, short:f.short, color:f.color, canon:0, named:0, total:0, live:0, domainsHeld:0 }; });
    const citizens = getAllCitizens();
    let canonCount = 0, namedCount = 0;
    citizens.forEach(c => {
      if (c.isCanon) { canonCount++; byDomain[c.domainId].canon++; byFaction[c.factionId].canon++; }
      else { namedCount++; byDomain[c.domainId].named++; byDomain[c.domainId].live++; byFaction[c.factionId].named++; byFaction[c.factionId].live++; }
      df[c.domainId][c.factionId] = (df[c.domainId][c.factionId] || 0) + (c.isCanon ? 1 : 2);
    });
    DOMAINS.forEach(d => {
      const bd = byDomain[d.id]; bd.total = bd.canon + bd.live;
      let bestF = null, bestV = -1;
      for (const [fid, val] of Object.entries(df[d.id])) if (val > bestV) { bestV = val; bestF = fid; }
      bd.leadFaction = bestF; if (bestF && byFaction[bestF]) byFaction[bestF].domainsHeld++;
    });
    FACTIONS.forEach(f => { const bf = byFaction[f.id]; bf.total = bf.canon + bf.live; });
    return {
      total: canonCount + namedCount, liveTotal: namedCount, canonCount, namedCount,
      populatedRealms: DOMAINS.filter(d => byDomain[d.id].total > 0).length,
      exileTotal: DOMAINS.filter(d => d.zone==='Exile').reduce((a,d)=>a+byDomain[d.id].total,0),
      domFaction: Object.values(byFaction).sort((a,b)=>b.total-a.total)[0],
      byDomain, byFaction, citizens
    };
  }
  function compareCitizens(aKey, bKey) {
    const a = getCitizen(aKey), b = getCitizen(bKey);
    if (!a || !b) return null;
    const da = DOMAIN_BY_ID.get(a.domainId), db = DOMAIN_BY_ID.get(b.domainId);
    const fa = FACTION_BY_ID.get(a.factionId), fb = FACTION_BY_ID.get(b.factionId);
    if (fa.id === fb.id) return { a, b, da, db, fa, fb, status:'SWORN ALLIES', color:'#34d399', msg:`Both stand under ${fa.name}.` };
    if (fa.rival === fb.id || fb.rival === fa.id) return { a, b, da, db, fa, fb, status:'BLOOD RIVALS', color:'#f43f5e', msg:`${fa.short} and ${fb.short} are locked in open rivalry.` };
    return { a, b, da, db, fa, fb, status:'UNEASY TRUCE', color:'#facc15', msg:`Different banners across ${da.name} and ${db.name}.` };
  }

  function startNewQuizRound(track, day = utcDayKey()) {
    const d = ensureDay(day);
    const key = track === 'world' ? 'world' : 'intel';
    const fresh = drawNextQuestions(key, 5);
    resetQuizShuffleCache();
    d[key] = { status:'not_started', qIds:fresh.map(q => q.id), currentIdx:0, answers:[], score:0, combo:0, maxCombo:0, awaitingNext:false, hiddenOpts:[] };
    d.lifelines = { fifty: false, hint: false };
    save();
    if (getAuthToken()) apiFetch('/api/quiz/seen', { method: 'POST', body: { seen: exportSeenQuizIds() } }).catch(() => {});
    return d[key];
  }

  return {
    get state() { return state; }, utcDayKey, ensureDay, resetAllData, getLevel, getRarityTier, checkAvailability,
    checkAvailabilityRemote, registerRemote, loginRemote, logoutRemote, changePinRemote, renameRemote,
    hydrateFromCloud, pushStateNow, refreshCensus, getToken, getSyncStatus, setPendingPin, getPendingPin,
    createHandle, renameOnce, finalizeOnboarding,
    recordRealmVisit, recordLoreRead, claimArtifact,
    recordChronicleChoice, answerDilemma, getAlignmentLabel, addFactionSupport,
    submitQuiz, advanceQuiz, startNewQuizRound, useLifeline, submitSpotGuess, submitMysteryGuess, getDailyMysteryTarget,
    setHometown, setRealmNote,
    stampDomain, toggleRead, getAllCitizens, getCitizen, searchCitizens, getCensus, compareCitizens, save
  };
})();

/* ============================================================================
   4. PORTRAITS, FACTION EMBLEMS & HERO CANVAS
============================================================================ */
function generateFactionEmblemSVG(f, size = 34) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 40 40" class="shrink-0">
    <polygon points="20,2 37,11 37,29 20,38 3,29 3,11" fill="#07111b" stroke="${f.color}" stroke-width="2.4"/>
    <circle cx="20" cy="20" r="9.5" fill="${f.color}33" stroke="${f.accent}" stroke-width="1.4"/>
    <polygon points="20,10 25,20 20,30 15,20" fill="${f.accent}"/>
  </svg>`;
}
function generateBaronPortraitSVG(d) {
  const bg = d.color || '#10b981', ac = d.sc || '#fde047';
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><radialGradient id="g" cx="50%" cy="35%"><stop offset="0%" stop-color="${bg}" stop-opacity="0.85"/><stop offset="100%" stop-color="#050911"/></radialGradient></defs><rect width="120" height="120" fill="url(#g)"/><path d="M25,112 C28,74 44,68 60,68 C76,68 92,74 95,112 Z" fill="#0a0f18" stroke="${ac}" stroke-width="2.5"/><circle cx="60" cy="48" r="21" fill="#1e293b" stroke="${ac}" stroke-width="2"/><path d="M44,44 Q60,34 76,44" stroke="${ac}" stroke-width="3" fill="none"/><circle cx="52" cy="49" r="3.4" fill="${ac}"/><circle cx="68" cy="49" r="3.4" fill="${ac}"/></svg>`);
}
function renderHeroLandscape(cv, d) {
  const ctx = cv.getContext('2d'), w = cv.width, h = cv.height;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  if (d.biome === 'desert') { g.addColorStop(0,'#1f120b'); g.addColorStop(0.55,'#9a5328'); g.addColorStop(1,'#e2aa58'); }
  else if (d.biome === 'jungle') { g.addColorStop(0,'#061a14'); g.addColorStop(0.55,'#155436'); g.addColorStop(1,'#3a8a43'); }
  else if (d.biome === 'gamma') { g.addColorStop(0,'#1a090c'); g.addColorStop(0.55,'#5e2416'); g.addColorStop(1,'#c2410c'); }
  else if (d.biome === 'urban') { g.addColorStop(0,'#040814'); g.addColorStop(0.55,'#122038'); g.addColorStop(1,'#1e293b'); }
  else { g.addColorStop(0,'#071422'); g.addColorStop(0.55,'#1c415c'); g.addColorStop(1,'#3e6357'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  let seed = d.num * 7919;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let l=0;l<3;l++) {
    ctx.beginPath(); ctx.moveTo(0,h);
    const baseH = h*(0.42+l*0.15);
    for (let x=0;x<=w;x+=24) ctx.lineTo(x, baseH - rand()*(65-l*14) + Math.sin(x*0.02+l)*14);
    ctx.lineTo(w,h); ctx.closePath();
    ctx.fillStyle = l===0?'rgba(20,28,42,0.72)':l===1?'rgba(10,16,26,0.86)':'#050911';
    ctx.fill();
  }
}

/* ============================================================================
   5. TRUE REAL-WORLD SATELLITE-STITCHED BATTLEWORLD + EARTH TWINS 3D ENGINE
============================================================================ */
const GLOBE_RADIUS = 1.0;
// SHIELD_LAT -> data/domains.js
const SEA_LEVEL = 0.43;

function latLonToVec3(lat, lon, r = GLOBE_RADIUS) {
  const phi = THREE.MathUtils.degToRad(90 - lat), theta = THREE.MathUtils.degToRad(lon + 180);
  return new THREE.Vector3(-r*Math.sin(phi)*Math.cos(theta), r*Math.cos(phi), r*Math.sin(phi)*Math.sin(theta));
}
function vec3ToLatLon(v) {
  const n = v.clone().normalize();
  return { lat: THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(n.y,-1,1))), lon: ((THREE.MathUtils.radToDeg(Math.atan2(n.z,-n.x))-180+540)%360)-180 };
}
const smooth01 = (e0, e1, x) => { const t = Math.max(0, Math.min(1, (x-e0)/(e1-e0||1e-6))); return t*t*(3-2*t); };
const mix3 = (a, b, t) => [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t];

const NORTH_DOMAINS = [], SOUTH_DOMAINS = [];
DOMAINS.forEach((d, idx) => {
  d.index = idx;
  d.unitVec = latLonToVec3(d.lat, d.lon, 1.0);
  d.earthUnitVec = latLonToVec3(d.earthLat, d.earthLon, 1.0);
  if (d.zone === 'Exile') SOUTH_DOMAINS.push(d); else NORTH_DOMAINS.push(d);
});

function findDomainBW(vx, vy, vz, lat) {
  const list = lat < SHIELD_LAT ? SOUTH_DOMAINS : NORTH_DOMAINS;
  const w1 = Noise3D.fbm(vx*2.5+1.3, vy*2.5-0.7, vz*2.5+2.1, 3);
  const w2 = Noise3D.fbm(vx*2.5-2.4, vy*2.5+1.9, vz*2.5-1.1, 3);
  const w3 = Noise3D.fbm(vx*2.5+0.5, vy*2.5+2.8, vz*2.5-2.3, 3);
  const wx = vx + w1*0.20, wy = vy + w2*0.18, wz = vz + w3*0.20;
  let best = list[0], second = list[0], d1 = 999, d2 = 999;
  for (let i=0;i<list.length;i++) {
    const d = list[i];
    const dx = wx-d.unitVec.x, dy = wy-d.unitVec.y, dz = wz-d.unitVec.z;
    const dist = dx*dx + dy*dy + dz*dz;
    if (dist < d1) { d2=d1; second=best; d1=dist; best=d; }
    else if (dist < d2) { d2=dist; second=d; }
  }
  return { domain: best, secondDomain: second, d1: Math.sqrt(d1), d2: Math.sqrt(d2) };
}

function latLonToUV(lat, lon) {
  return { u: (((lon + 180) % 360) + 360) % 360 / 360, v: Math.max(0.001, Math.min(0.999, (90 - lat) / 180)) };
}
function sampleBilinearRGB(buf, sw, sh, u, v) {
  if (!buf) return null;
  const fx = ((((u % 1) + 1) % 1)) * (sw - 1);
  const fy = Math.max(0, Math.min(1, v)) * (sh - 1);
  const x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = (x0 + 1) % sw, y1 = Math.min(sh - 1, y0 + 1);
  const tx = fx - x0, ty = fy - y0;
  const i00=(y0*sw+x0)*4, i10=(y0*sw+x1)*4, i01=(y1*sw+x0)*4, i11=(y1*sw+x1)*4;
  const w00=(1-tx)*(1-ty), w10=tx*(1-ty), w01=(1-tx)*ty, w11=tx*ty;
  return [
    buf[i00]*w00 + buf[i10]*w10 + buf[i01]*w01 + buf[i11]*w11,
    buf[i00+1]*w00 + buf[i10+1]*w10 + buf[i01+1]*w01 + buf[i11+1]*w11,
    buf[i00+2]*w00 + buf[i10+2]*w10 + buf[i01+2]*w01 + buf[i11+2]*w11
  ];
}
function isPixelLand(dayRGB, brcRGB) {
  if (!dayRGB) return false;
  // In three.js earth_bump_roughness_clouds_4096.jpg, G = roughness (ocean is shiny/low, land is rough/high!)
  if (brcRGB && brcRGB[1] < 118) return false;
  if (dayRGB[2] > dayRGB[0] + 18 && dayRGB[2] > dayRGB[1] + 10) return false;
  return true;
}

// Verified real-world Earth Twin land anchor table (deep inland coordinates with crisp satellite texture!)
const BIOME_FALLBACK_UVS = {
  desert: [latLonToUV(24.0, 14.0), latLonToUV(23.5, 47.0), latLonToUV(-24.0, 133.0), latLonToUV(30.0, 26.0)], // Sahara / Arabia / Outback / Egypt
  jungle: [latLonToUV(-3.5, -62.0), latLonToUV(0.5, 22.0), latLonToUV(-2.0, 114.0), latLonToUV(-5.5, -56.0)],  // Amazon / Congo / Borneo / Para
  alpine: [latLonToUV(46.5, 10.5), latLonToUV(31.5, 86.0), latLonToUV(45.5, 25.4), latLonToUV(40.0, -108.0)],  // Alps / Tibet / Carpathians / Rockies
  urban:  [latLonToUV(41.2, -75.0), latLonToUV(48.8, 3.0), latLonToUV(35.8, 139.2), latLonToUV(51.5, -1.0)],   // NE US / France / Kanto / SE UK
  gamma:  [latLonToUV(37.5, 42.0), latLonToUV(26.5, 58.0), latLonToUV(-23.5, -68.5), latLonToUV(14.5, 40.3)]   // Anatolia / Zagros / Atacama / Danakil
};

// Precompute stable local tangent basis (eU, eV) at every domain center for distortion-free 1:1 satellite mapping
DOMAINS.forEach(d => {
  const n = d.unitVec;
  const ref = Math.abs(n.y) < 0.92 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  d.tanU = new THREE.Vector3().crossVectors(ref, n).normalize();
  d.tanV = new THREE.Vector3().crossVectors(n, d.tanU).normalize();
  // Fixed slight per-domain angle so adjacent regions aren't identical clones without twisting latitudes harshly
  const ang = ((d.index * 0.47) % 1.0 - 0.5) * 0.35;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const ru = d.tanU.clone().multiplyScalar(ca).addScaledVector(d.tanV, sa);
  const rv = d.tanV.clone().multiplyScalar(ca).addScaledVector(d.tanU, -sa);
  d.tanU = ru; d.tanV = rv;
});

function isInlandPatchScore(srcDay, srcBRC, sw, sh, u, v) {
  let score = 0;
  // Check a small local footprint so donor anchors sit deeply inland (avoids ocean leaks on continents!)
  const radU = 0.018, radV = 0.036;
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      const su = u + dx * radU * 0.5, sv = Math.max(0.05, Math.min(0.95, v + dy * radV * 0.5));
      if (isPixelLand(sampleBilinearRGB(srcDay, sw, sh, su, sv), sampleBilinearRGB(srcBRC, sw, sh, su, sv))) score++;
    }
  }
  return score;
}

const domainAnchorUV = new Map();
function buildDomainLandAnchors(srcDay, srcBRC, sw, sh) {
  DOMAINS.forEach(d => {
    const start = latLonToUV(d.earthLat, d.earthLon);
    if (!srcDay) { domainAnchorUV.set(d.id, start); return; }
    // Prefer anchors where the ENTIRE surrounding patch is real continental land (eliminates blurry fallbacks!)
    if (isInlandPatchScore(srcDay, srcBRC, sw, sh, start.u, start.v) >= 21) { domainAnchorUV.set(d.id, start); return; }
    let bestUV = null, bestScore = -1;
    for (let r = 0.015; r <= 0.085; r += 0.018) {
      for (let a = 0; a < 10; a++) {
        const ang = (a / 10) * Math.PI * 2;
        const u = start.u + Math.cos(ang) * r, v = Math.max(0.06, Math.min(0.92, start.v + Math.sin(ang) * r * 1.4));
        const sc = isInlandPatchScore(srcDay, srcBRC, sw, sh, u, v);
        if (sc > bestScore) { bestScore = sc; bestUV = { u, v }; }
        if (sc >= 22) { domainAnchorUV.set(d.id, { u, v }); return; }
      }
    }
    if (bestScore >= 18 && bestUV) { domainAnchorUV.set(d.id, bestUV); return; }
    const fbs = BIOME_FALLBACK_UVS[d.biome] || BIOME_FALLBACK_UVS.alpine;
    domainAnchorUV.set(d.id, fbs[d.index % fbs.length]);
  });
}

function sampleSatelliteLandColor(dom, vx, vy, vz, elev, macro, ridge, srcDay, srcNight, srcBRC, sw, sh) {
  const anchor = domainAnchorUV.get(dom.id) || BIOME_FALLBACK_UVS[dom.biome][0];
  // True 1:1 tangent-space Earth-scale UV mapping centered on domain (NO 10x zoom blur!)
  const dx = vx - dom.unitVec.x, dy = vy - dom.unitVec.y, dz = vz - dom.unitVec.z;
  const tx = dx * dom.tanU.x + dy * dom.tanU.y + dz * dom.tanU.z;
  const ty = dx * dom.tanV.x + dy * dom.tanV.y + dz * dom.tanV.z;
  // Equirectangular 1:1 scale on unit sphere: 1 rad = 1/(2*PI) in U, 1/PI in V
  const latCos = Math.max(0.38, Math.sin(anchor.v * Math.PI));
  const scaleU = 0.145 / latCos;
  const scaleV = 0.290;
  // Gentle mirrored wrap keeps coordinates deep inside the verified real satellite land patch without sharp tile seams!
  const fold = (val, lim) => {
    const t = Math.abs(val) % (lim * 2);
    return (t <= lim ? t : lim * 2 - t) * (val < 0 ? -1 : 1);
  };
  const du = fold(tx * scaleU, 0.055);
  const dv = fold(ty * scaleV, 0.085);
  const u = anchor.u + du;
  const v = Math.max(0.04, Math.min(0.95, anchor.v + dv));

  let rgb = sampleBilinearRGB(srcDay, sw, sh, u, v);
  let brc = sampleBilinearRGB(srcBRC, sw, sh, u, v);
  let night = sampleBilinearRGB(srcNight, sw, sh, u, v);

  // Smooth ocean rejection: blend seamlessly toward biome land center if edge touches ocean/lake
  if (!isPixelLand(rgb, brc)) {
    const fbs = BIOME_FALLBACK_UVS[dom.biome] || BIOME_FALLBACK_UVS.alpine;
    const fb = fbs[dom.index % fbs.length];
    const u2 = fb.u + du * 0.65, v2 = Math.max(0.08, Math.min(0.90, fb.v + dv * 0.65));
    const rgb2 = sampleBilinearRGB(srcDay, sw, sh, u2, v2);
    const brc2 = sampleBilinearRGB(srcBRC, sw, sh, u2, v2);
    if (isPixelLand(rgb2, brc2)) {
      rgb = rgb2; brc = brc2; night = sampleBilinearRGB(srcNight, sw, sh, u2, v2);
    } else {
      const fbCol = { desert:[174,142,102], jungle:[42,84,42], alpine:[88,100,76], urban:[88,92,86], gamma:[88,74,60] }[dom.biome] || [84,96,72];
      rgb = fbCol; brc = [128,180,0]; night = [0,0,0];
    }
  }

  let [r, g, b] = rgb;
  // Photographic fine-grain SRTM elevation detail from the real satellite bump channel!
  const bumpSample = brc ? (brc[0] / 255 - 0.5) * 0.16 : 0;

  // Natural photographic biome grading (preserves crisp satellite relief & avoids cartoon saturation!)
  if (dom.biome === 'desert' && dom.id === 'new-mars') { r = Math.min(255, r*1.12); g *= 0.78; b *= 0.64; }
  else if (dom.biome === 'gamma') { r = r*0.82 + 12; g = g*0.74 + 8; b = b*0.64 + 6; }
  else if (dom.biome === 'jungle') { r *= 0.88; g = Math.min(255, g*1.04); b *= 0.82; }

  // Crisp alpine peak snow blended organically with noise (no blocky flat white caps)
  const snowLine = elev + macro * 0.06 + ridge * 0.05;
  const snow = smooth01(0.84, 0.99, snowLine);
  if (snow > 0) { r = r*(1-snow)+232*snow; g = g*(1-snow)+236*snow; b = b*(1-snow)+242*snow; }

  // Sharp pinpoint NASA night lights on land (no huge blurry yellow smudges!)
  let nr = 0, ng = 0, nb = 0;
  if (night) {
    const urbanBoost = (dom.biome === 'urban' || ['doomstadt','monarchy-of-m','hydra-empire','warzone','new-attilan'].includes(dom.id)) ? 1.55 : 0.42;
    const lum = (night[0]*0.3 + night[1]*0.59 + night[2]*0.11) / 255;
    if (lum > 0.10) {
      const sharp = Math.pow(Math.min(1, lum), 1.35) * urbanBoost;
      nr = Math.min(255, night[0] * sharp * 1.45);
      ng = Math.min(255, night[1] * sharp * 1.25);
      nb = Math.min(255, night[2] * sharp * 0.98);
    }
  }
  return { r, g, b, nr, ng, nb, bumpSample };
}

const QUALITY_PROFILES = {
  Ultra:    { segW:256, segH:128, texW:2048, texH:1024, weatherScale:1.0 },
  Balanced: { segW:192, segH:96,  texW:2048, texH:1024, weatherScale:0.75 },
  Mobile:   { segW:120, segH:60,  texW:1024, texH:512,  weatherScale:0.4 }
};
const isMobileDevice = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || window.innerWidth < 768;
let currentQuality = isMobileDevice ? 'Mobile' : 'Balanced';

const PRIMARY_4K = 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/textures/planets/';
const FALLBACK_4K = 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/planets/';
function loadImg(url, timeoutMs = 6000) {
  return new Promise(resolve => {
    let done = false;
    const img = new Image(); img.crossOrigin = 'anonymous';
    const t = setTimeout(() => { if (!done) { done = true; resolve(null); } }, timeoutMs);
    img.onload = () => { if (!done) { done = true; clearTimeout(t); resolve(img); } };
    img.onerror = () => { if (!done) { done = true; clearTimeout(t); resolve(null); } };
    img.src = url;
  });
}
async function loadSatelliteSources() {
  const [dayImg, nightImg, brcImg] = await Promise.all([
    loadImg(PRIMARY_4K + 'earth_day_4096.jpg', 6000).then(r => r || loadImg(FALLBACK_4K + 'earth_day_4096.jpg', 5000)),
    loadImg(PRIMARY_4K + 'earth_night_4096.jpg', 6000).then(r => r || loadImg(FALLBACK_4K + 'earth_night_4096.jpg', 5000)),
    loadImg(PRIMARY_4K + 'earth_bump_roughness_clouds_4096.jpg', 6000).then(r => r || loadImg(FALLBACK_4K + 'earth_bump_roughness_clouds_4096.jpg', 5000))
  ]);
  const sw = 2048, sh = 1024;
  const extract = (img) => {
    if (!img) return null;
    try {
      const c = document.createElement('canvas'); c.width = sw; c.height = sh;
      const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, sw, sh);
      return ctx.getImageData(0, 0, sw, sh).data;
    } catch (e) { return null; }
  };
  return { dayImg, nightImg, brcImg, srcDay: extract(dayImg), srcNight: extract(nightImg), srcBRC: extract(brcImg), sw, sh };
}

function makeProceduralCloudCanvas(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'), img = ctx.createImageData(w, h), d = img.data;
  for (let y=0;y<h;y++) {
    const lat = 90 - (y/(h-1))*180, phi = THREE.MathUtils.degToRad(90-lat);
    const sp = Math.sin(phi), cp = Math.cos(phi);
    for (let x=0;x<w;x++) {
      const lon = (x/(w-1))*360-180, th = THREE.MathUtils.degToRad(lon+180);
      const vx=-sp*Math.cos(th), vy=cp, vz=sp*Math.sin(th);
      const n = Noise3D.fbm(vx*2.9, vy*3.2, vz*2.9, 4)*0.5 + 0.5;
      const a = Math.max(0, Math.min(255, Math.round((n - 0.46) * 820)));
      const i = (y*w+x)*4; d[i]=0; d[i+1]=200; d[i+2]=a; d[i+3]=255;
    }
  }
  ctx.putImageData(img, 0, 0); return c;
}
function makeFallbackEarthDay() {
  const c = document.createElement('canvas'); c.width=512; c.height=256;
  const ctx = c.getContext('2d'); ctx.fillStyle='#082342'; ctx.fillRect(0,0,512,256);
  ctx.fillStyle='#3b6c32'; ctx.beginPath(); ctx.ellipse(140,100,65,45,0.2,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(310,115,90,55,-0.1,0,Math.PI*2); ctx.fill(); return c;
}
function makeFallbackEarthNight() {
  const c = document.createElement('canvas'); c.width=512; c.height=256;
  const ctx = c.getContext('2d'); ctx.fillStyle='#000'; ctx.fillRect(0,0,512,256); return c;
}

let currentHeightField = null, currentHeightW = 0, currentHeightH = 0, currentDomainGrid = null;
function sampleHeightAtLatLon(lat, lon) {
  if (!currentHeightField) return SEA_LEVEL;
  const u = (((lon+180)%360)+360)%360/360, v = Math.max(0, Math.min(1, (90-lat)/180));
  return currentHeightField[Math.min(currentHeightH-1, Math.floor(v*(currentHeightH-1))) * currentHeightW + Math.min(currentHeightW-1, Math.floor(u*(currentHeightW-1)))];
}

async function buildBattleworldMaps(profileName, onProgress) {
  const cfg = QUALITY_PROFILES[profileName];
  const w = cfg.texW, h = cfg.texH;
  onProgress(14, 'Streaming Real 4K Earth Satellite Imagery...');
  const src = await loadSatelliteSources();
  buildDomainLandAnchors(src.srcDay, src.srcBRC, src.sw, src.sh);

  onProgress(32, 'Stitching Verified Earth-Twin Satellite Biomes...');
  await new Promise(r => setTimeout(r, 0));

  const heightField = new Float32Array(w * h);
  const domGrid = new Uint8Array(w * h);
  const dayC = document.createElement('canvas'); dayC.width=w; dayC.height=h;
  const dayCtx = dayC.getContext('2d'), dayImg = dayCtx.createImageData(w, h);
  const nightC = document.createElement('canvas'); nightC.width=w; nightC.height=h;
  const nightCtx = nightC.getContext('2d'), nightImg = nightCtx.createImageData(w, h);
  const dataC = document.createElement('canvas'); dataC.width=w; dataC.height=h;
  const dataCtx = dataC.getContext('2d'), dataImg = dataCtx.createImageData(w, h);
  const dA = dayImg.data, nA = nightImg.data, mA = dataImg.data;
  const chunk = 64;

  for (let y0=0; y0<h; y0+=chunk) {
    const y1 = Math.min(h, y0 + chunk);
    for (let y=y0; y<y1; y++) {
      const lat = 90 - (y/(h-1))*180, phi = THREE.MathUtils.degToRad(90-lat);
      const sp = Math.sin(phi), cp = Math.cos(phi), absLat = Math.abs(lat);
      const poleFade = absLat > 78 ? Math.max(0, 1 - (absLat - 78)/12) : 1.0;

      for (let x=0; x<w; x++) {
        const lon = (x/(w-1))*360 - 180, th = THREE.MathUtils.degToRad(lon+180);
        const vx = -sp*Math.cos(th), vy = cp, vz = sp*Math.sin(th);
        const vor = findDomainBW(vx, vy, vz, lat);
        const dom = vor.domain;
        const seamGap = vor.d2 - vor.d1;
        const seamBlend = 0.5 * (1 - smooth01(0.0, 0.24, seamGap));
        const s1 = Math.min(1.25, dom.elevScale);
        const s2 = vor.secondDomain ? Math.min(1.25, vor.secondDomain.elevScale) : s1;
        const smoothES = s1*(1-seamBlend) + s2*seamBlend;

        const contWarp = Noise3D.fbm(vx*1.7+2.1, vy*1.7-1.3, vz*1.7+0.9, 4);
        const macro = Noise3D.fbm(vx*3.0, vy*3.0, vz*3.0, 4);
        const ridge = Noise3D.ridged(vx*6.2, vy*6.2, vz*6.2, 4);
        let elev;
        if (dom.id === 'weirdworld') elev = 0.25 + macro*0.07;
        else if (dom.zone === 'Island' && vor.d1 < 0.22) {
          const im = 0.18 - vor.d1*0.85 + macro*0.16;
          elev = SEA_LEVEL + im*0.48 + (im>0 ? ridge*0.16*smoothES : 0);
        } else {
          const cm = contWarp*0.42 + macro*0.28 + 0.04;
          elev = SEA_LEVEL + 0.015 + cm*0.64;
          if (elev > SEA_LEVEL) {
            const ramp = smooth01(SEA_LEVEL, SEA_LEVEL+0.12, elev);
            elev += ridge * 0.20 * smoothES * ramp * poleFade;
          } else elev -= ridge * 0.14;
        }
        // Organic ocean channel separates the northern realms from the Deadlands south of the Shield Wall (no ruler-straight cut!)
        const shieldWobble = SHIELD_LAT + contWarp * 2.1 + macro * 1.1;
        const sd = Math.abs(lat - shieldWobble);
        if (sd < 3.4) {
          const moat = smooth01(0.6, 3.4, sd);
          elev = (SEA_LEVEL - 0.11)*(1-moat) + elev*moat;
        }
        elev = Math.max(0.05, Math.min(0.98, elev));

        const idx1 = y*w + x, i4 = idx1*4;
        heightField[idx1] = elev; domGrid[idx1] = dom.index;
        const isLand = elev >= SEA_LEVEL;
        const borderEdge = isLand ? (1 - smooth01(0.002, 0.010, seamGap)) : 0;

        let r, g, b, nr=0, ng=0, nb=0, detailElev = elev;
        if (!isLand) {
          // True Earth-Twins deep satellite ocean palette (no harsh cyan outlines!)
          const depth = SEA_LEVEL - elev;
          const abyss=[4,14,36], mid=[7,34,74], shelf=[14,68,108], foam=[186,214,228];
          let oc = depth < 0.042 ? mix3(shelf, mid, depth/0.042) : mix3(mid, abyss, Math.min(1, (depth-0.042)/0.22));
          if (depth < 0.006) oc = mix3(oc, foam, (1 - depth/0.006)*0.22);
          r=oc[0]; g=oc[1]; b=oc[2];
        } else {
          const p1 = sampleSatelliteLandColor(dom, vx, vy, vz, elev, macro, ridge, src.srcDay, src.srcNight, src.srcBRC, src.sw, src.sh);
          r = p1.r; g = p1.g; b = p1.b; nr = p1.nr; ng = p1.ng; nb = p1.nb;
          let bs = p1.bumpSample || 0;
          if (seamGap < 0.24 && vor.secondDomain && vor.secondDomain.id !== dom.id) {
            const p2 = sampleSatelliteLandColor(vor.secondDomain, vx, vy, vz, elev, macro, ridge, src.srcDay, src.srcNight, src.srcBRC, src.sw, src.sh);
            r = r*(1-seamBlend)+p2.r*seamBlend; g = g*(1-seamBlend)+p2.g*seamBlend; b = b*(1-seamBlend)+p2.b*seamBlend;
            nr = nr*(1-seamBlend)+p2.nr*seamBlend; ng = ng*(1-seamBlend)+p2.ng*seamBlend; nb = nb*(1-seamBlend)+p2.nb*seamBlend;
            bs = bs*(1-seamBlend)+(p2.bumpSample||0)*seamBlend;
          }
          // Infuse real Earth SRTM fine-grain topographic bump into terrain elevation so mountains cast crisp shadows!
          detailElev = Math.max(SEA_LEVEL + 0.002, Math.min(0.99, elev + bs * smooth01(SEA_LEVEL, SEA_LEVEL + 0.06, elev)));
          // Organic polar ice caps (feathered with macro noise so they never form hard flat white polygons!)
          const iceLat = absLat + macro * 9.0 + contWarp * 6.0;
          if (iceLat > 73) {
            const ice = smooth01(73, 84, iceLat);
            r = r*(1-ice)+232*ice; g = g*(1-ice)+238*ice; b = b*(1-ice)+244*ice;
          }
          // Warm ember glow ONLY on volcanic ridges in Limbo / Deadlands / Perfection
          if ((dom.id==='limbo'||dom.id==='deadlands'||dom.id==='perfection') && ridge > 0.78) {
            const glow = smooth01(0.78, 0.94, ridge);
            nr = Math.max(nr, 255*glow); ng = Math.max(ng, 96*glow); nb = Math.max(nb, 16*glow);
          }
        }
        dA[i4]=Math.round(r); dA[i4+1]=Math.round(g); dA[i4+2]=Math.round(b); dA[i4+3]=255;
        nA[i4]=Math.round(nr); nA[i4+1]=Math.round(ng); nA[i4+2]=Math.round(nb); nA[i4+3]=255;
        // ALWAYS alpha=255 so Canvas2D never premultiplies RGB!
        mA[i4] = Math.round(detailElev*255);
        mA[i4+1] = Math.round((isLand ? 0 : 1)*255);
        mA[i4+2] = Math.round(borderEdge*255);
        mA[i4+3] = 255;
      }
    }
    onProgress(32 + Math.round((y1/h)*56), `Stitching Satellite Terrain (${Math.round((y1/h)*100)}%)...`);
    await new Promise(r => setTimeout(r, 0));
  }

  dayCtx.putImageData(dayImg, 0, 0); nightCtx.putImageData(nightImg, 0, 0); dataCtx.putImageData(dataImg, 0, 0);
  currentHeightField = heightField; currentHeightW = w; currentHeightH = h; currentDomainGrid = domGrid;

  const maxAniso = renderer ? Math.min(8, getSafeAnisotropy(renderer, 8)) : 8;
  const mkS = c => { const t = new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=THREE.RepeatWrapping; t.anisotropy=maxAniso; return t; };
  const mkL = c => { const t = new THREE.CanvasTexture(c); t.colorSpace=THREE.NoColorSpace; t.wrapS=THREE.RepeatWrapping; t.anisotropy=maxAniso; return t; };
  const mkImgS = (img, fb) => { const t = img ? new THREE.Texture(img) : new THREE.CanvasTexture(fb); if (img) t.needsUpdate=true; t.colorSpace=THREE.SRGBColorSpace; t.wrapS=THREE.RepeatWrapping; t.anisotropy=maxAniso; return t; };
  const mkImgL = (img, fb) => { const t = img ? new THREE.Texture(img) : new THREE.CanvasTexture(fb); if (img) t.needsUpdate=true; t.colorSpace=THREE.NoColorSpace; t.wrapS=THREE.RepeatWrapping; t.anisotropy=maxAniso; return t; };

  const fCanvas = document.createElement('canvas'); fCanvas.width=512; fCanvas.height=256;
  const fTex = new THREE.CanvasTexture(fCanvas); fTex.colorSpace=THREE.SRGBColorSpace; fTex.wrapS=THREE.RepeatWrapping;
  const cloudFB = src.brcImg ? null : makeProceduralCloudCanvas(1024, 512);
  const realCloudTex = mkImgL(src.brcImg, cloudFB);

  return {
    bw: { day: mkS(dayC), night: mkS(nightC), data: mkL(dataC), factionCanvas: fCanvas, factionTex: fTex, cloud: realCloudTex },
    earth: { day: mkImgS(src.dayImg, makeFallbackEarthDay()), night: mkImgS(src.nightImg, makeFallbackEarthNight()), brc: realCloudTex },
    isSatelliteLive: Boolean(src.dayImg)
  };
}

function paintFactionHeatmap(texBundle) {
  if (!texBundle || !currentDomainGrid) return;
  const census = Registry.getCensus();
  const fc = texBundle.bw.factionCanvas, w = fc.width, h = fc.height;
  const ctx = fc.getContext('2d'), img = ctx.createImageData(w, h), d = img.data;
  const domRGB = DOMAINS.map(dom => {
    const hex = (FACTION_BY_ID.get(census.byDomain[dom.id]?.leadFaction)?.color || dom.color).replace('#','');
    return [parseInt(hex.slice(0,2),16), parseInt(hex.slice(2,4),16), parseInt(hex.slice(4,6),16)];
  });
  for (let y=0;y<h;y++) {
    const sy = Math.min(currentHeightH-1, Math.floor((y/h)*currentHeightH));
    for (let x=0;x<w;x++) {
      const sx = Math.min(currentHeightW-1, Math.floor((x/w)*currentHeightW));
      const si = sy*currentHeightW+sx, i4=(y*w+x)*4;
      if (currentHeightField[si] < SEA_LEVEL) { d[i4]=d[i4+1]=d[i4+2]=d[i4+3]=0; }
      else { const rgb = domRGB[currentDomainGrid[si]]||[16,185,129]; d[i4]=rgb[0]; d[i4+1]=rgb[1]; d[i4+2]=rgb[2]; d[i4+3]=255; }
    }
  }
  ctx.putImageData(img, 0, 0); texBundle.bw.factionTex.needsUpdate = true;
}

/* --- Three.js Scene Globals --- */
let scene, camera, renderer, composer, bloomPass, controls, raycaster, mouse;
let terrainMesh, terrainUniforms, cloudMesh, cloudUniforms, atmoUniforms;
let sunSprite, shieldGroup, shieldTrimMat, weirdworldGroup, landmarkGroup, auroraGroup, pinGroup, subGroup, arcGroup, routeGroup, expArcGroup, weatherGroup, breachGroup, relicGroup, selectionRing, incursionGroup;
let currentsGroup, currentData = [], patrolGroup, patrolItems = [], mysteryRingGroup;
let chronicleGroup, chronicleParticles = [], chronicleClashRing = null;
let textures = null;
let activeTheme = 0;

// Borders OFF by default so Battleworld reads as a pure photoreal satellite planet!
let surfaceMode = 'battleworld', lightingMode = 0, sunAngleDeg = 44, reliefScale = 1.5, cloudCover = 0.45;
let sunDir = new THREE.Vector3();
const reduceMotion = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
let autoRotate = !reduceMotion, showClouds = true, showBorders = false, showLandmarks = true, showSubterranean = false, showWeather = true;
let showCurrents = true, showBloom = true, showPatrols = true;
let showPopRings = false, showFactionHeatmap = false, breachActive = false, photoMode = false;
let activeFilter = 'ALL', activeEra = 'ALL', spotModeActive = false;
let selectedDomain = null, hoveredDomain = null;
let isPointerDown = false, pointerDownPos = { x:0, y:0 }, activePointers = new Map(), multiTouchGesture = false;
let flyAnim = null, flyoverAnim = null, pickOnGlobe = false, rafId = null;
let incursionActive = false, incursionStart = 0;
let incEarthA, incEarthB, incNova, incRing1, incRing2, incSparks, incSparkVel = [], incLight, incBaseCam = null, incExploded = false;
function buildRealIncursionGroup(tex) {
  const g = new THREE.Group();
  const makeTwin = (tint, rimHex, rotY) => {
    const holder = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.66, 48, 36),
      new THREE.MeshStandardMaterial({ map: tex.earth.day, color: tint, roughness: 0.72, metalness: 0.06, emissive: new THREE.Color(rimHex), emissiveIntensity: 0.08 })
    );
    core.rotation.y = rotY;
    const atmo = new THREE.Mesh(
      new THREE.SphereGeometry(0.735, 36, 24),
      new THREE.ShaderMaterial({
        side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { uCol: { value: new THREE.Color(rimHex) } },
        vertexShader: `varying vec3 vN, vV; void main(){ vec4 wp=modelMatrix*vec4(position,1.0); vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-wp.xyz); gl_Position=projectionMatrix*viewMatrix*wp; }`,
        fragmentShader: `uniform vec3 uCol; varying vec3 vN, vV; void main(){ float f=pow(max(0.0, 0.72 - dot(vN, -vV)), 3.2); gl_FragColor=vec4(uCol, f*0.95); }`
      })
    );
    holder.add(core, atmo);
    holder.userData.core = core;
    return holder;
  };
  incEarthA = makeTwin(0xe0f2fe, 0x38bdf8, 0.4);   // Earth-616 (cool sapphire aura)
  incEarthB = makeTwin(0xffedd5, 0xf97316, 3.1);   // Earth-1610 (molten amber-crimson aura)
  incNova = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 32, 24),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uOpacity: { value: 0 } },
      vertexShader: `varying vec3 vN, vV; void main(){ vec4 wp=modelMatrix*vec4(position,1.0); vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-wp.xyz); gl_Position=projectionMatrix*viewMatrix*wp; }`,
      fragmentShader: `uniform float uOpacity; varying vec3 vN, vV; void main(){ float c=pow(max(0.0, dot(vN, vV)), 2.2); vec3 col=mix(vec3(1.0,0.45,0.08), vec3(1.0,0.98,0.88), c); gl_FragColor=vec4(col, c*uOpacity); }`
    })
  );
  incRing1 = new THREE.Mesh(
    new THREE.TorusGeometry(0.45, 0.022, 12, 72),
    new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  incRing1.rotation.x = Math.PI * 0.46;
  incRing2 = new THREE.Mesh(
    new THREE.TorusGeometry(0.45, 0.016, 12, 72),
    new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  incRing2.rotation.set(0.4, 0.7, 0.3);
  const sparkCv = document.createElement('canvas'); sparkCv.width = 32; sparkCv.height = 32;
  const sctx = sparkCv.getContext('2d'), sg = sctx.createRadialGradient(16,16,1,16,16,16);
  sg.addColorStop(0,'rgba(255,255,255,1)'); sg.addColorStop(0.35,'rgba(255,230,150,0.85)'); sg.addColorStop(1,'rgba(255,120,0,0)');
  sctx.fillStyle = sg; sctx.fillRect(0,0,32,32);
  const N = 320, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  incSparkVel = [];
  const palette = [new THREE.Color('#ffffff'), new THREE.Color('#fef08a'), new THREE.Color('#fb923c'), new THREE.Color('#ef4444'), new THREE.Color('#34d399')];
  for (let i = 0; i < N; i++) {
    const dir = new THREE.Vector3(Math.random()*2-1, Math.random()*2-1, Math.random()*2-1).normalize();
    const spd = 0.7 + Math.random() * 2.8;
    incSparkVel.push(dir.multiplyScalar(spd));
    const c = palette[i % palette.length];
    col[i*3] = c.r; col[i*3+1] = c.g; col[i*3+2] = c.b;
  }
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  sGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  incSparks = new THREE.Points(sGeo, new THREE.PointsMaterial({ size: 0.095, map: new THREE.CanvasTexture(sparkCv), vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  incLight = new THREE.PointLight(0xffedd5, 0, 12);
  g.add(incEarthA, incEarthB, incNova, incRing1, incRing2, incSparks, incLight);
  g.visible = false;
  return g;
}

const labelMap = new Map(), subLabelMap = new Map(), pinMap = new Map(), relicMap = new Map();
const arcParticles = [], routeParticles = [], expParticles = [], breachRings = [], breachThorArcs = [], auroraMats = [];

function getPinRadius(lat, lon) {
  const e = sampleHeightAtLatLon(lat, lon);
  return GLOBE_RADIUS + Math.max(0, (e - SEA_LEVEL) * reliefScale * 0.018) + 0.007;
}
function updateSun() {
  const rad = THREE.MathUtils.degToRad(sunAngleDeg);
  sunDir.set(Math.cos(rad)*0.86, 0.36, Math.sin(rad)*0.86).normalize();
  if (terrainUniforms) terrainUniforms.uSunDir.value.copy(sunDir);
  if (cloudUniforms) cloudUniforms.uSunDir.value.copy(sunDir);
  if (atmoUniforms) atmoUniforms.uSunDir.value.copy(sunDir);
  if (sunSprite) sunSprite.position.copy(sunDir).multiplyScalar(18);
}
function findRelicInAncestry(obj) {
  let cur = obj; while (cur) { if (cur.userData?.relic) return cur.userData.relic; cur = cur.parent; } return null;
}

function buildLandmarks() {
  landmarkGroup = new THREE.Group();
  const mats = {};
  const M = (hex, opts = {}) => {
    const k = hex + JSON.stringify(opts);
    if (!mats[k]) mats[k] = new THREE.MeshStandardMaterial({ color: hex, roughness: opts.r ?? 0.55, metalness: opts.m ?? 0.25, ...(opts.e !== undefined ? { emissive: opts.e, emissiveIntensity: opts.ei ?? 0.55 } : {}) });
    return mats[k];
  };
  const place = (lat, lon, alt = 0) => {
    const g = new THREE.Group();
    const p = latLonToVec3(lat, lon, getPinRadius(lat, lon) + alt);
    g.position.copy(p); g.lookAt(p.clone().multiplyScalar(2));
    return g;
  };
  const addBox = (g, w, h, d, x, y, z, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z + d * 0.5); g.add(m); return m; };
  const addCone = (g, r, h, seg, x, y, z, mat) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat); m.rotation.x = Math.PI / 2; m.position.set(x, y, z + h * 0.5); g.add(m); return m; };
  const addCyl = (g, rt, rb, h, seg, x, y, z, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.rotation.x = Math.PI / 2; m.position.set(x, y, z + h * 0.5); g.add(m); return m; };

  // Lore-accurate 3D miniature architecture for ALL 44 Battleworld realms!
  DOMAINS.forEach(d => {
    const g = place(d.lat, d.lon, -0.004);
    const id = d.id;

    if (id === 'doomstadt') {
      // Grand Castle Doom: white marble keep + 4 corner turrets + soaring gold spire
      addBox(g, 0.022, 0.022, 0.024, 0, 0, 0, M(0xe2e8f0, { r: 0.35 }));
      [[-0.011,-0.011],[0.011,-0.011],[-0.011,0.011],[0.011,0.011]].forEach(([tx,ty]) => {
        addCyl(g, 0.0042, 0.0048, 0.028, 8, tx, ty, 0, M(0xcbd5e1, { r: 0.4 }));
        addCone(g, 0.0055, 0.013, 6, tx, ty, 0.028, M(0x059669, { r: 0.35, e: 0x059669, ei: 0.35 }));
      });
      addCone(g, 0.009, 0.036, 4, 0, 0, 0.024, M(0xfacc15, { m: 0.85, r: 0.25, e: 0xca8a04, ei: 0.45 }));
    } else if (id === 'doomgard') {
      // Asgardian Golden Citadel + glowing rainbow Bifrost strip
      addCyl(g, 0.009, 0.014, 0.012, 10, 0, 0, 0, M(0xf59e0b, { m: 0.8, e: 0xd97706, ei: 0.35 }));
      addCone(g, 0.010, 0.028, 8, 0, 0, 0.012, M(0xfde047, { m: 0.9, r: 0.2, e: 0xfacc15, ei: 0.5 }));
      addBox(g, 0.028, 0.004, 0.003, 0.018, 0, 0, M(0x38bdf8, { e: 0x38bdf8, ei: 0.7 }));
    } else if (id === 'helios') {
      // Egyptia / Helios: Triad of Great Golden Pyramids
      addCone(g, 0.016, 0.022, 4, -0.004, 0, 0, M(0xd4a359, { r: 0.8 }));
      addCone(g, 0.011, 0.016, 4, 0.013, 0.009, 0, M(0xe2b971, { r: 0.8 }));
      addCone(g, 0.008, 0.011, 4, 0.012, -0.011, 0, M(0xc89646, { r: 0.8 }));
    } else if (id === 'apocalypse') {
      // Domain of Apocalypse: Obsidian Celestial Pyramid with crimson glow apex
      addCone(g, 0.018, 0.028, 4, 0, 0, 0, M(0x1f2937, { m: 0.5, r: 0.35 }));
      addCone(g, 0.006, 0.009, 4, 0, 0, 0.026, M(0xf43f5e, { e: 0xe11d48, ei: 0.85 }));
    } else if (id === 'savage-land' || id === 'limbo' || id === 'deadlands' || id === 'perfection') {
      // Lore-tinted Volcanic Calderas with glowing magma craters
      const lavaHex = id === 'limbo' ? 0xff5a1f : (id === 'deadlands' ? 0xa855f7 : (id === 'perfection' ? 0xf97316 : 0xef4444));
      addCone(g, 0.020, 0.024, 9, 0, 0, 0, M(0x2b2426, { r: 0.92 }));
      const crater = new THREE.Mesh(new THREE.CircleGeometry(0.0065, 10), new THREE.MeshBasicMaterial({ color: lavaHex }));
      crater.position.z = 0.0245; g.add(crater);
    } else if (id === 'manhattan' || id === 'arachnia' || id === 'spider-island') {
      // Classic Skyscraper Cluster + iconic spire
      const glow = id === 'manhattan' ? 0x60a5fa : (id === 'spider-island' ? 0xf43f5e : 0x38bdf8);
      addBox(g, 0.006, 0.006, 0.028, 0, 0, 0, M(0x1e293b, { m: 0.7, e: glow, ei: 0.45 }));
      addCone(g, 0.003, 0.010, 4, 0, 0, 0.028, M(0xe2e8f0, { e: glow, ei: 0.6 }));
      addBox(g, 0.0055, 0.0055, 0.018, -0.009, 0.004, 0, M(0x334155, { m: 0.6, e: glow, ei: 0.3 }));
      addBox(g, 0.005, 0.005, 0.014, 0.008, -0.005, 0, M(0x334155, { m: 0.6, e: glow, ei: 0.3 }));
      addBox(g, 0.005, 0.0045, 0.011, 0.007, 0.007, 0, M(0x475569, { m: 0.5 }));
    } else if (id === 'technopolis' || id === '2099' || id === 'utopolis' || id === 'the-city') {
      // Futuristic / Cyberpunk / Arcology Spires
      const col = id === '2099' ? 0xe879f9 : (id === 'utopolis' ? 0xf8fafc : (id === 'the-city' ? 0x94a3b8 : 0x22d3ee));
      const baseHex = id === 'utopolis' ? 0xe2e8f0 : 0x111827;
      [[-0.009,0.002,0.019],[0.001,0.004,0.032],[0.009,-0.004,0.023],[-0.003,-0.008,0.014]].forEach(([ox,oy,ht]) => {
        addBox(g, 0.0052, 0.0052, ht, ox, oy, 0, M(baseHex, { m: 0.78, e: col, ei: 0.5 }));
      });
      if (id === 'utopolis') {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0016, 6, 18), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        ring.position.set(0.001, 0.004, 0.024); g.add(ring);
      }
    } else if (id === 'kun-lun' || id === 'far-east') {
      // Tiered Jade / Vermilion Pagoda Temples
      const roof = id === 'kun-lun' ? 0x10b981 : 0xe11d48;
      addBox(g, 0.014, 0.014, 0.006, 0, 0, 0, M(0x78350f, { r: 0.7 }));
      addCone(g, 0.013, 0.006, 4, 0, 0, 0.006, M(roof, { r: 0.4, e: roof, ei: 0.25 }));
      addBox(g, 0.010, 0.010, 0.005, 0, 0, 0.010, M(0xfef3c7, { r: 0.6 }));
      addCone(g, 0.010, 0.006, 4, 0, 0, 0.015, M(roof, { r: 0.4 }));
      addCone(g, 0.0055, 0.009, 4, 0, 0, 0.020, M(0xfacc15, { m: 0.85 }));
    } else if (id === 'eye-of-agamotto') {
      // Sanctum Astral Dome + golden halo ring
      addCyl(g, 0.011, 0.013, 0.010, 10, 0, 0, 0, M(0x92400e, { r: 0.5 }));
      addCone(g, 0.011, 0.012, 10, 0, 0, 0.010, M(0xf59e0b, { m: 0.75, e: 0xfbbf24, ei: 0.55 }));
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.013, 0.0014, 6, 20), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
      halo.position.z = 0.022; g.add(halo);
    } else if (id === 'higher-avalon' || id === 'king-james' || id === 'monarchy-of-m') {
      // Medieval Castles & Royal Crimson Citadel
      const flag = id === 'monarchy-of-m' ? 0xe11d48 : (id === 'higher-avalon' ? 0x3b82f6 : 0xb91c1c);
      const stone = id === 'monarchy-of-m' ? 0x7f1d1d : 0x94a3b8;
      addBox(g, 0.018, 0.016, 0.014, 0, 0, 0, M(stone, { r: 0.75 }));
      [[-0.008,-0.007],[0.008,-0.007],[-0.008,0.007],[0.008,0.007]].forEach(([tx,ty]) => {
        addCyl(g, 0.0032, 0.0036, 0.020, 6, tx, ty, 0, M(stone, { r: 0.7 }));
        addCone(g, 0.0042, 0.008, 6, tx, ty, 0.020, M(flag, { e: flag, ei: 0.25 }));
      });
    } else if (id === 'bar-sinister') {
      // Gothic obsidian manor spires with crimson windows
      addBox(g, 0.016, 0.010, 0.018, 0, 0, 0, M(0x0f172a, { r: 0.45 }));
      addCone(g, 0.005, 0.018, 4, -0.006, 0, 0.018, M(0x1e293b, { e: 0xe11d48, ei: 0.4 }));
      addCone(g, 0.005, 0.022, 4, 0.006, 0, 0.018, M(0x1e293b, { e: 0xe11d48, ei: 0.4 }));
    } else if (id === 'hydra-empire' || id === 'warzone') {
      // Brutalist Bunker Fortress
      const accent = id === 'hydra-empire' ? 0x10b981 : 0xf97316;
      addBox(g, 0.020, 0.014, 0.012, 0, 0, 0, M(0x334155, { r: 0.8 }));
      addBox(g, 0.010, 0.008, 0.012, 0, 0, 0.012, M(0x1e293b, { e: accent, ei: 0.55 }));
    } else if (id === 'greenland') {
      // Gamma Reactor Silo & Crater
      addCyl(g, 0.008, 0.011, 0.018, 8, 0, 0, 0, M(0x3f3f46, { r: 0.7 }));
      addCyl(g, 0.005, 0.005, 0.006, 8, 0, 0, 0.018, M(0x22c55e, { e: 0x22c55e, ei: 0.9 }));
    } else if (id === 'sentinel-territories') {
      // Sentinel Factory Gantries & Scanner Eye
      addBox(g, 0.006, 0.006, 0.024, -0.007, 0, 0, M(0x475569, { m: 0.7 }));
      addBox(g, 0.006, 0.006, 0.024, 0.007, 0, 0, M(0x475569, { m: 0.7 }));
      addBox(g, 0.018, 0.006, 0.005, 0, 0, 0.020, M(0xc026d3, { e: 0xd946ef, ei: 0.8 }));
    } else if (id === 'dystopia') {
      // Tilted ruined skyscraper
      const b = addBox(g, 0.009, 0.009, 0.026, 0, 0, 0, M(0x57534e, { r: 0.85, e: 0xb45309, ei: 0.25 }));
      b.rotation.y = 0.22;
    } else if (id === 'new-mars') {
      // Crimson Geodesic Colony Domes
      const dom1 = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), M(0xf8fafc, { m: 0.3, r: 0.25, e: 0x38bdf8, ei: 0.2 }));
      dom1.position.set(-0.005, 0, 0.004); g.add(dom1);
      const dom2 = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 6), M(0xe2e8f0, { m: 0.3, r: 0.25 }));
      dom2.position.set(0.009, 0.005, 0.003); g.add(dom2);
    } else if (id === 'new-xandar') {
      // Nova Corps Starburst Citadel
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.012, 0), M(0xfacc15, { m: 0.85, e: 0xf59e0b, ei: 0.5 }));
      star.position.z = 0.015; g.add(star);
      addCyl(g, 0.006, 0.012, 0.010, 6, 0, 0, 0, M(0x0284c7, { m: 0.5 }));
    } else if (id === 'weirdworld') {
      // Floating Crystal Obelisks
      const c1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.010, 0), M(0x2dd4bf, { e: 0x14b8a6, ei: 0.7 }));
      c1.position.set(-0.004, 0, 0.022); g.add(c1);
      const c2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.007, 0), M(0xe879f9, { e: 0xc026d3, ei: 0.7 }));
      c2.position.set(0.009, 0.006, 0.026); g.add(c2);
    } else if (id === 'beyonder-1984') {
      // Retro 1984 Suburban Cottages + glowing green portal cube
      [[-0.008,-0.005],[0.006,-0.004]].forEach(([hx,hy]) => {
        addBox(g, 0.009, 0.007, 0.006, hx, hy, 0, M(0xfef3c7, { r: 0.75 }));
        addCone(g, 0.0065, 0.005, 4, hx, hy, 0.006, M(0xb45309, { r: 0.7 }));
      });
      addBox(g, 0.006, 0.006, 0.006, 0, 0.009, 0.004, M(0x2dd4bf, { e: 0x2dd4bf, ei: 0.9 }));
    } else if (id === 'the-void') {
      // Ruined TVA Obelisk in The Void
      const ob = addBox(g, 0.008, 0.006, 0.030, 0, 0, 0, M(0x2e1065, { e: 0xc084fc, ei: 0.65 }));
      ob.rotation.x = 0.16;
    } else if (id === 'chronopolis') {
      // LEGO-style stacked bright primary cubes ziggurat!
      addBox(g, 0.014, 0.014, 0.008, 0, 0, 0, M(0xef4444, { r: 0.25 }));
      addBox(g, 0.010, 0.010, 0.008, 0, 0, 0.008, M(0xfacc15, { r: 0.25 }));
      addBox(g, 0.0065, 0.0065, 0.008, 0, 0, 0.016, M(0x3b82f6, { r: 0.25 }));
    } else if (id === 'the-shield') {
      // Multiple amber-lit Watchtower Bastions spanning the -32°S Shield Wall!
      [-140, -90, -40, 12, 62, 112, 162].forEach(lon => {
        const tg = place(-32, lon, 0.004);
        addBox(tg, 0.010, 0.010, 0.022, 0, 0, 0, M(0x334155, { r: 0.6 }));
        addBox(tg, 0.012, 0.012, 0.005, 0, 0, 0.022, M(0xfacc15, { e: 0xf59e0b, ei: 0.65 }));
        landmarkGroup.add(tg);
      });
      return;
    } else if (id === 'new-quack-city' || id === 'killville') {
      // Art-Deco Noir / Neon City Blocks
      const acc = id === 'new-quack-city' ? 0xfbbf24 : 0xf43f5e;
      addBox(g, 0.007, 0.007, 0.018, -0.005, 0, 0, M(0x27272a, { e: acc, ei: 0.45 }));
      addBox(g, 0.006, 0.006, 0.013, 0.006, 0.003, 0, M(0x3f3f46, { e: acc, ei: 0.35 }));
    } else if (id === 'westchester' || id === 'marville' || id === 'regency' || id === 'mutopia' || id === 'arcadia') {
      // Mansions / Academies / Garden Domes / Pavilions
      const col = id === 'mutopia' ? 0xf472b6 : (id === 'arcadia' ? 0x34d399 : (id === 'westchester' ? 0xfde047 : 0xe2e8f0));
      addBox(g, 0.015, 0.009, 0.009, 0, 0, 0, M(0xe2e8f0, { r: 0.6 }));
      addCone(g, 0.009, 0.008, 4, 0, 0, 0.009, M(col, { r: 0.45, e: col, ei: 0.2 }));
    } else {
      // Remaining desert / frontier / border realms: distinctive Obelisk / Outpost Tower
      const col = d.biome === 'desert' ? 0xd4a359 : (d.biome === 'gamma' ? 0x84cc16 : 0x94a3b8);
      addCyl(g, 0.0035, 0.0065, 0.018, 6, 0, 0, 0, M(col, { r: 0.65, e: d.sc, ei: 0.22 }));
    }
    const HERO_IDS = ['doomstadt','doomgard','helios','apocalypse','manhattan','technopolis','2099','kun-lun','limbo','deadlands','chronopolis','weirdworld'];
    if (HERO_IDS.includes(id)) g.scale.setScalar(1.52);
    landmarkGroup.add(g);
  });

  // InstancedMesh dense megacity skylines for the 6 biggest urban realms (1 draw call each!)
  const megaDefs = [
    { id:'manhattan', lat:36, lon:-104, col:0x60a5fa, count:54, spread:3.1, hMax:0.022 },
    { id:'technopolis', lat:36, lon:134, col:0x22d3ee, count:52, spread:3.0, hMax:0.026 },
    { id:'2099', lat:12, lon:164, col:0xe879f9, count:58, spread:2.9, hMax:0.028 },
    { id:'utopolis', lat:2, lon:4, col:0xf8fafc, count:44, spread:2.6, hMax:0.021 },
    { id:'the-city', lat:31, lon:-128, col:0x94a3b8, count:46, spread:2.8, hMax:0.020 },
    { id:'arachnia', lat:41, lon:-82, col:0x38bdf8, count:42, spread:2.5, hMax:0.019 }
  ];
  const dummy = new THREE.Object3D();
  const unitBox = new THREE.BoxGeometry(0.0026, 0.0026, 1.0);
  megaDefs.forEach(mc => {
    const im = new THREE.InstancedMesh(unitBox, new THREE.MeshStandardMaterial({ color:0x1e293b, emissive:mc.col, emissiveIntensity:0.55, metalness:0.75, roughness:0.35 }), mc.count);
    let seed = mc.count * 1337 + Math.round(mc.lat * 10);
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < mc.count; i++) {
      const ang = rnd() * Math.PI * 2, rad = 0.55 + rnd() * mc.spread;
      const lat = mc.lat + Math.sin(ang) * rad * 0.72, lon = mc.lon + Math.cos(ang) * rad;
      const pos = latLonToVec3(lat, lon, getPinRadius(lat, lon) - 0.004);
      const h = 0.004 + Math.pow(rnd(), 1.6) * mc.hMax;
      dummy.position.copy(pos); dummy.lookAt(pos.clone().multiplyScalar(2));
      dummy.translateZ(h * 0.5);
      dummy.scale.set(0.75 + rnd() * 0.9, 0.75 + rnd() * 0.9, h);
      dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
    }
    im.instanceMatrix.needsUpdate = true; landmarkGroup.add(im);
  });

  // InstancedMesh jungle canopies in Savage Land & Arcadia
  const treeGeo = new THREE.ConeGeometry(0.0038, 0.011, 5);
  treeGeo.rotateX(Math.PI / 2);
  [[ -8, -62, 48, 0x15803d ], [ 8, -58, 36, 0x16a34a ]].forEach(([clat, clon, cnt, hex]) => {
    const im = new THREE.InstancedMesh(treeGeo, new THREE.MeshStandardMaterial({ color: hex, roughness: 0.85 }), cnt);
    let seed = cnt * 991 + Math.abs(Math.round(clat * 17));
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < cnt; i++) {
      const ang = rnd() * Math.PI * 2, rad = 0.8 + rnd() * 4.2;
      const lat = clat + Math.sin(ang) * rad * 0.75, lon = clon + Math.cos(ang) * rad;
      const pos = latLonToVec3(lat, lon, getPinRadius(lat, lon) - 0.003);
      dummy.position.copy(pos); dummy.lookAt(pos.clone().multiplyScalar(2));
      const sc = 0.7 + rnd() * 0.8; dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
    }
    im.instanceMatrix.needsUpdate = true; landmarkGroup.add(im);
  });

  landmarkGroup.visible = showLandmarks && surfaceMode !== 'earth';
  scene.add(landmarkGroup);
}

// Living Multiverse Wind / Energy Currents (Earth Nullschool style!)
function buildCurrents(scale = 1.0) {
  if (currentsGroup) scene.remove(currentsGroup);
  currentsGroup = new THREE.Group(); currentData = [];
  const count = Math.max(90, Math.round(420 * scale));
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const zone = Math.random();
    let lat, lon, spdLat, spdLon, c;
    if (zone < 0.28) {
      // Amber Shield Wall jet stream along -32°S
      lat = SHIELD_LAT + (Math.random() - 0.5) * 9; lon = Math.random() * 360 - 180;
      spdLat = 0; spdLon = 0.34 + Math.random() * 0.22; c = new THREE.Color('#fde047');
    } else if (zone < 0.44) {
      // Violet Deadlands / Void swirling rift stream
      lat = Math.random() < 0.5 ? -56 + (Math.random()-0.5)*18 : 66 + (Math.random()-0.5)*16;
      lon = Math.random() * 360 - 180; spdLat = (Math.random()-0.5)*0.08; spdLon = -0.26 - Math.random()*0.18;
      c = new THREE.Color('#c084fc');
    } else {
      // Cool cyan atmospheric planetary trade winds
      lat = (Math.random() - 0.3) * 110; lon = Math.random() * 360 - 180;
      spdLat = Math.sin(lat * 0.08) * 0.06; spdLon = 0.16 + Math.random() * 0.18;
      c = new THREE.Color('#38bdf8');
    }
    const p = latLonToVec3(lat, lon, GLOBE_RADIUS + 0.038 + Math.random() * 0.014);
    pos[i*3] = p.x; pos[i*3+1] = p.y; pos[i*3+2] = p.z;
    col[i*3] = c.r; col[i*3+1] = c.g; col[i*3+2] = c.b;
    currentData.push({ lat, lon, spdLat, spdLon, alt: 0.038 + (i % 5) * 0.003 });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const dotCv = document.createElement('canvas'); dotCv.width = 16; dotCv.height = 16;
  const ctx = dotCv.getContext('2d'), g = ctx.createRadialGradient(8,8,1,8,8,8);
  g.addColorStop(0,'rgba(255,255,255,0.95)'); g.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0,0,16,16);
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.022, map: new THREE.CanvasTexture(dotCv), vertexColors: true, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false }));
  currentsGroup.add(pts); currentsGroup.userData.pts = pts;
  currentsGroup.visible = showCurrents && surfaceMode !== 'earth';
  scene.add(currentsGroup);
}

// Orbiting Lore Traffic (NASA Eyes style: Thor Corps patrols, Stark Quinjet & Bifrost transit!)
function buildPatrols() {
  if (patrolGroup) scene.remove(patrolGroup);
  patrolGroup = new THREE.Group(); patrolItems = [];
  // 4 Thor Corps golden interceptors orbiting the -32°S Shield Wall
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.011, 0), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
    patrolGroup.add(m);
    patrolItems.push({ kind: 'shield', mesh: m, lon: i * 90, speed: 0.14 + (i % 2) * 0.03 });
  }
  // Curved flight arcs between major allied capitals
  [['manhattan','technopolis',0x38bdf8],['doomgard','higher-avalon',0xfacc15],['doomstadt','monarchy-of-m',0x34d399]].forEach(([aId, bId, hex], idx) => {
    const a = DOMAIN_BY_ID.get(aId), b = DOMAIN_BY_ID.get(bId); if (!a || !b) return;
    const p1 = latLonToVec3(a.lat, a.lon, GLOBE_RADIUS + 0.022), p2 = latLonToVec3(b.lat, b.lon, GLOBE_RADIUS + 0.022);
    const mid = p1.clone().add(p2).multiplyScalar(0.5).normalize().multiplyScalar(GLOBE_RADIUS + 0.16 + p1.distanceTo(p2) * 0.12);
    const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
    patrolGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(44)), new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: 0.28 })));
    const craft = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 8), new THREE.MeshBasicMaterial({ color: hex }));
    patrolGroup.add(craft);
    patrolItems.push({ kind: 'arc', mesh: craft, curve, offset: idx * 0.33, speed: 0.16 });
  });
  patrolGroup.visible = showPatrols && surfaceMode !== 'earth';
  scene.add(patrolGroup);
}

// 3D Hot/Cold Guess Rings for Daily Mystery Realm (Battleworld Globle!)
function renderMysteryRingsOnGlobe() {
  if (!mysteryRingGroup) return;
  clearGroup(mysteryRingGroup);
  const d = Registry.ensureDay();
  (d.mystery?.guesses || []).forEach(g => {
    const dm = DOMAIN_BY_ID.get(g.domainId); if (!dm) return;
    const pos = latLonToVec3(dm.lat, dm.lon, getPinRadius(dm.lat, dm.lon) + 0.010);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.036, 0.056, 28), new THREE.MeshBasicMaterial({ color: g.hex, side: THREE.DoubleSide, transparent: true, opacity: 0.92 }));
    ring.position.copy(pos); ring.lookAt(pos.clone().multiplyScalar(2));
    mysteryRingGroup.add(ring);
  });
}

function getAllActiveArtifacts() {
  return [...EASTER_EGGS, getDailyAnomaly(Registry.utcDayKey())];
}

function buildEasterEggRelics() {
  if (relicGroup) scene.remove(relicGroup);
  relicGroup = new THREE.Group(); relicMap.clear();
  getAllActiveArtifacts().forEach((egg, idx) => {
    const r = egg.sub ? GLOBE_RADIUS + egg.alt : getPinRadius(egg.lat, egg.lon) + 0.026;
    const pos = latLonToVec3(egg.lat, egg.lon, r);
    const found = egg.isDaily ? Registry.state.dailyAnomalies.includes(egg.id) : Registry.state.relics.includes(egg.id);
    const holder = new THREE.Group();
    holder.position.copy(pos); holder.lookAt(pos.clone().multiplyScalar(2));
    // Subtle shimmering size from space so they feel like real hidden Easter eggs!
    const coreMat = new THREE.MeshStandardMaterial({ color:egg.color, emissive:egg.color, emissiveIntensity:found?0.22:0.95, roughness:0.2, metalness:0.8, transparent:true, opacity:found?0.42:0.92 });
    const haloMat = new THREE.MeshBasicMaterial({ color:egg.color, side:THREE.DoubleSide, transparent:true, opacity:found?0.14:0.58, depthWrite:false });
    const ringGroup = new THREE.Group();
    const core = new THREE.Mesh(egg.isDaily ? new THREE.OctahedronGeometry(0.013, 0) : new THREE.IcosahedronGeometry(0.012, 0), coreMat);
    ringGroup.add(new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0018, 8, 24), haloMat));
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.016, 0.023, 20), haloMat); halo.position.z = 0.002;
    const hitSphere = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), new THREE.MeshBasicMaterial({ transparent:true, opacity:0, depthWrite:false }));
    holder.add(core, ringGroup, halo, hitSphere);
    holder.traverse(c => { c.userData.relic = egg; });
    relicGroup.add(holder);
    relicMap.set(egg.id, { holder, core, halo, ringGroup, phase: idx*1.2 });
  });
  scene.add(relicGroup);
}

function buildWeatherParticles(scale = 0.7) {
  if (weatherGroup) scene.remove(weatherGroup);
  weatherGroup = new THREE.Group();
  const addFX = (lat, lon, count, color, size, spread, altOff, kind) => {
    const n = Math.max(4, Math.round(count*scale)), arr = new Float32Array(n*3);
    for (let i=0;i<n;i++) { const p = latLonToVec3(lat+(Math.random()-0.5)*spread, lon+(Math.random()-0.5)*spread, GLOBE_RADIUS+altOff+Math.random()*0.02); arr[i*3]=p.x; arr[i*3+1]=p.y; arr[i*3+2]=p.z; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const mat = new THREE.PointsMaterial({ color, size, transparent:true, opacity:0.7, depthWrite:false });
    const pts = new THREE.Points(geo, mat); pts.userData = { kind, baseMat:mat }; weatherGroup.add(pts);
  };
  addFX(-18,98,32,0xff6b22,0.013,10,0.02,'ember');
  addFX(-54,-42,30,0xa855f7,0.012,14,0.02,'ember');
  addFX(-16,62,24,0x2dd4bf,0.012,10,0.04,'mist');
  weatherGroup.visible = showWeather && surfaceMode !== 'earth';
  scene.add(weatherGroup);
}

function drawExpeditionArcs() {
  if (!expArcGroup) return;
  clearGroup(expArcGroup, expParticles);
  const exp = getDailyExpedition(Registry.utcDayKey());
  for (let i = 0; i < exp.stops.length - 1; i++) {
    const p1 = pinMap.get(exp.stops[i].id)?.pos, p2 = pinMap.get(exp.stops[i+1].id)?.pos;
    if (!p1 || !p2) continue;
    const mid = p1.clone().add(p2).multiplyScalar(0.5).normalize().multiplyScalar(GLOBE_RADIUS + 0.19 + p1.distanceTo(p2)*0.16);
    const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
    expArcGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(42)), new THREE.LineBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.85 })));
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
    expArcGroup.add(dot); expParticles.push({ mesh: dot, curve, offset: i * 0.4 });
  }
}

function updatePinVisuals() {
  const census = Registry.getCensus();
  DOMAINS.forEach(d => {
    const p = pinMap.get(d.id); if (!p) return;
    const useEarth = surfaceMode === 'earth';
    p.pos = latLonToVec3(useEarth?d.earthLat:d.lat, useEarth?d.earthLon:d.lon, useEarth?GLOBE_RADIUS+0.010:getPinRadius(d.lat, d.lon));
    p.group.position.copy(p.pos); p.group.lookAt(p.pos.clone().multiplyScalar(2));
    const leadF = FACTION_BY_ID.get(census.byDomain[d.id]?.leadFaction);
    p.coreMat.color.set(showFactionHeatmap && leadF ? leadF.color : d.sc);
    p.halo.scale.setScalar(showPopRings ? Math.min(2.2, 0.9 + (census.byDomain[d.id]?.total||1)*0.18) : 1.0);
  });
}

function initScene(tex) {
  textures = tex;
  const container = document.getElementById('canvas-container');
  const w = container.clientWidth || window.innerWidth, h = container.clientHeight || window.innerHeight;
  const cfg = QUALITY_PROFILES[currentQuality];

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(38, w/h, 0.03, 180);
  camera.position.set(0.32, 1.05, 3.30);

  try { renderer = new THREE.WebGLRenderer({ antialias: !isMobileDevice, powerPreference: 'high-performance' }); }
  catch (e) { renderer = null; container.innerHTML = '<div class="fixed inset-0 flex items-center justify-center p-6 bg-[#02060e] text-center"><div class="ge-glass rounded-2xl p-6 max-w-md space-y-2"><div class="font-display text-base font-bold text-amber-300">WebGL Unavailable</div><p class="text-xs text-slate-300">Passport, Quizzes, and Census remain fully usable.</p></div></div>'; return; }
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobileDevice ? 1.75 : 2.0));
  renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); stopLoop(); });
  renderer.domElement.addEventListener('webglcontextrestored', () => startLoop());
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.06;
  controls.enablePan = false; controls.minDistance = 1.24; controls.maxDistance = 5.2;
  controls.addEventListener('start', () => { flyAnim = null; if (flyoverAnim) stopFlyover(); });

  scene.add(new THREE.AmbientLight(0xdbeafe, 0.38));
  const dl = new THREE.DirectionalLight(0xfff7ea, 1.58); dl.position.set(4,2.2,4); scene.add(dl);

  // Starfield
  const sCount = 3000, sPos = new Float32Array(sCount*3), sCol = new Float32Array(sCount*3);
  for (let i=0;i<sCount;i++) {
    const r=38+Math.random()*54, th=Math.random()*Math.PI*2, ph=Math.acos(2*Math.random()-1);
    sPos[i*3]=r*Math.sin(ph)*Math.cos(th); sPos[i*3+1]=r*Math.cos(ph); sPos[i*3+2]=r*Math.sin(ph)*Math.sin(th);
    const b=0.45+Math.random()*0.55; sCol[i*3]=b; sCol[i*3+1]=b*0.97; sCol[i*3+2]=b*0.94;
  }
  const sGeo = new THREE.BufferGeometry(); sGeo.setAttribute('position', new THREE.BufferAttribute(sPos,3)); sGeo.setAttribute('color', new THREE.BufferAttribute(sCol,3));
  scene.add(new THREE.Points(sGeo, new THREE.PointsMaterial({ size:0.13, vertexColors:true, transparent:true, opacity:0.85, depthWrite:false })));

  sunSprite = (() => {
    const c=document.createElement('canvas'); c.width=128; c.height=128;
    const ctx=c.getContext('2d'), g=ctx.createRadialGradient(64,64,2,64,64,64);
    g.addColorStop(0,'rgba(255,252,240,1)'); g.addColorStop(0.2,'rgba(255,228,175,0.6)'); g.addColorStop(1,'transparent');
    ctx.fillStyle=g; ctx.fillRect(0,0,128,128);
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({ map:new THREE.CanvasTexture(c), transparent:true, blending:THREE.AdditiveBlending, depthWrite:false }));
    sp.scale.set(4.4,4.4,1); scene.add(sp); return sp;
  })();

  paintFactionHeatmap(tex);

  terrainUniforms = {
    uDayTex:{value:tex.bw.day}, uNightTex:{value:tex.bw.night},
    uDataTex:{value:tex.bw.data}, uBRCTex:{value:tex.earth.brc}, uCloudTex:{value:tex.bw.cloud},
    uFactionTex:{value:tex.bw.factionTex},
    uSunDir:{value:sunDir.clone()}, uTime:{value:0},
    uReliefScale:{value:reliefScale}, uCloudCover:{value:cloudCover}, uCloudOffset:{value:0},
    uLightMode:{value:0}, uSurfaceMode:{value:0}, uTheme:{value:0}, uCutaway:{value:0}, uFactionHeat:{value:0}, uBorderGlow:{value:0}
  };
  terrainMesh = new THREE.Mesh(
    new THREE.SphereGeometry(GLOBE_RADIUS, cfg.segW, cfg.segH),
    new THREE.ShaderMaterial({
      uniforms: terrainUniforms, transparent: false,
      vertexShader: `
        uniform sampler2D uDataTex, uBRCTex; uniform float uReliefScale; uniform int uSurfaceMode;
        varying vec2 vUv; varying vec3 vNormalW, vTangentW, vPosW;
        void main() {
          vUv = uv;
          float elev = uSurfaceMode == 1 ? texture2D(uBRCTex, uv).r : texture2D(uDataTex, uv).r;
          float disp = uSurfaceMode == 1 ? (elev * uReliefScale * 0.012) : (max(0.0, elev - 0.43) * uReliefScale * 0.022);
          vec4 wp = modelMatrix * vec4(position + normal * disp, 1.0);
          vPosW = wp.xyz; vNormalW = normalize(mat3(modelMatrix) * normal);
          vec3 up = abs(normal.y) < 0.99 ? vec3(0.0,1.0,0.0) : vec3(1.0,0.0,0.0);
          vTangentW = normalize(mat3(modelMatrix) * normalize(cross(up, normal)));
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform sampler2D uDayTex, uNightTex, uDataTex, uBRCTex, uCloudTex, uFactionTex;
        uniform vec3 uSunDir; uniform float uTime, uReliefScale, uCloudCover, uCloudOffset, uCutaway, uFactionHeat, uBorderGlow;
        uniform int uLightMode, uSurfaceMode, uTheme;
        varying vec2 vUv; varying vec3 vNormalW, vTangentW, vPosW;
        void main() {
          vec3 N0 = normalize(vNormalW), T = normalize(vTangentW - N0 * dot(N0, vTangentW)), B = cross(N0, T);
          vec3 V = normalize(cameraPosition - vPosW), L = normalize(uSunDir);
          vec3 dayCol = texture2D(uDayTex, vUv).rgb;
          vec3 nightCol = texture2D(uNightTex, vUv).rgb;
          vec4 dat = texture2D(uDataTex, vUv);

          if (uSurfaceMode == 2 || uTheme == 3) {
            float lum = dot(dayCol, vec3(0.299,0.587,0.114));
            float gx = smoothstep(0.955, 1.0, abs(sin(vUv.x * 120.0)));
            float gy = smoothstep(0.955, 1.0, abs(sin(vUv.y * 60.0)));
            vec3 tac = uTheme == 3
              ? mix(vec3(0.01,0.05,0.14), vec3(0.08,0.52,0.72), smoothstep(0.06,0.58,lum)) + vec3(0.18,0.85,1.0)*max(gx,gy)*0.22 + nightCol*1.6
              : mix(vec3(0.02,0.06,0.12), vec3(0.09,0.28,0.22), smoothstep(0.08,0.62,lum));
            if (uFactionHeat > 0.05) { vec4 fh = texture2D(uFactionTex, vUv); tac = mix(tac, fh.rgb*0.65, fh.a*uFactionHeat*0.72); }
            float rimH = pow(1.0 - max(dot(N0, V), 0.0), 3.6);
            tac += (uTheme == 3 ? vec3(0.18,0.82,1.0) : vec3(0.2,0.9,0.6)) * rimH * 0.65;
            gl_FragColor = vec4(tac, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
            return;
          }

          vec2 texel = vec2(1.0/2048.0, 1.0/1024.0);
          float hL, hR, hD, hU, waterMask;
          if (uSurfaceMode == 1) {
            hL = texture2D(uBRCTex, vUv-vec2(texel.x,0.0)).r; hR = texture2D(uBRCTex, vUv+vec2(texel.x,0.0)).r;
            hD = texture2D(uBRCTex, vUv-vec2(0.0,texel.y)).r; hU = texture2D(uBRCTex, vUv+vec2(0.0,texel.y)).r;
            waterMask = 1.0 - smoothstep(0.22, 0.52, texture2D(uBRCTex, vUv).g);
          } else {
            hL = texture2D(uDataTex, vUv-vec2(texel.x,0.0)).r; hR = texture2D(uDataTex, vUv+vec2(texel.x,0.0)).r;
            hD = texture2D(uDataTex, vUv-vec2(0.0,texel.y)).r; hU = texture2D(uDataTex, vUv+vec2(0.0,texel.y)).r;
            waterMask = dat.g;
          }
          float bump = uReliefScale * 5.2 * (1.0 - waterMask * 0.985);
          vec3 N = normalize(N0 + T*((hL-hR)*bump) + B*((hD-hU)*bump));

          // Vivid cinema Blue-Marble color grade (kills flat dusty look!)
          float luma = dot(dayCol, vec3(0.299, 0.587, 0.114));
          vec3 vivid = mix(vec3(luma), dayCol, 1.28);
          vec3 oceanTint = mix(vec3(0.015,0.085,0.26), vec3(0.04,0.24,0.44), clamp(luma*2.1,0.0,1.0));
          dayCol = mix(vivid, mix(vivid, oceanTint, 0.55), waterMask);

          if (uTheme == 1) {
            // Doom's Emerald Citadel theme
            dayCol = mix(vec3(luma*0.22, luma*0.62, luma*0.42), dayCol*vec3(0.55,1.12,0.78), 0.35);
          } else if (uTheme == 2) {
            // Classic Gold Atlas theme
            dayCol = mix(vec3(luma*0.92, luma*0.72, luma*0.36), dayCol*vec3(1.16,0.96,0.62), 0.30);
          }

          float sunMacro = dot(N0, L), sunMicro = max(dot(N, L), 0.0);
          float dayMix = uLightMode == 1 ? 1.0 : (uLightMode == 2 ? 0.04 : smoothstep(-0.18, 0.26, sunMacro));
          vec2 cuv = vec2(fract(vUv.x - uCloudOffset - 0.0032), vUv.y);
          float cSh = smoothstep(0.20, 0.85, texture2D(uCloudTex, cuv).b) * uCloudCover;
          float shadow = 1.0 - cSh * 0.42 * smoothstep(-0.05, 0.30, sunMacro) * (uLightMode == 2 ? 0.0 : 1.0);

          // Tight crisp sunlight glint (NO giant flat grey-white ocean blob!)
          vec3 H = normalize(L + V);
          float spec = pow(max(dot(N, H), 0.0), 190.0) * waterMask * 0.62 * max(sunMacro, 0.0);
          float twilight = exp(-pow((sunMacro+0.01)/0.14, 2.0));
          vec3 sunTint = mix(vec3(1.0), vec3(1.22,0.82,0.52), twilight*0.48);
          vec3 lit = dayCol * (0.075 + 1.24*sunMicro*shadow) * sunTint + vec3(1.0,0.96,0.86)*spec;
          vec3 dark = dayCol * 0.042 + nightCol * (uTheme == 1 ? vec3(0.4,1.9,1.1) : vec3(2.45,2.25,1.95));
          vec3 col = uLightMode == 1 ? (dayCol*(0.40+0.78*sunMicro)*shadow + vec3(spec*0.55)) : (uLightMode == 2 ? dark : mix(dark, lit, dayMix));

          if (uSurfaceMode == 0) {
            if (uFactionHeat > 0.05) { vec4 fh = texture2D(uFactionTex, vUv); col = mix(col, fh.rgb*(0.35+0.72*max(sunMacro,0.25)), fh.a*uFactionHeat*0.42); }
            col = mix(col, vec3(0.98,0.86,0.52), dat.b * 0.38 * uBorderGlow);
          }

          float rim = pow(1.0 - max(dot(N0, V), 0.0), 4.2);
          vec3 rimCol = uTheme == 1 ? vec3(0.18,0.95,0.62) : (uTheme == 2 ? vec3(0.98,0.78,0.28) : mix(vec3(0.92,0.44,0.16), vec3(0.26,0.68,1.0), smoothstep(-0.18,0.65,sunMacro)));
          col = mix(col, rimCol, rim * smoothstep(-0.34,0.65,sunMacro) * 0.48);

          if (uCutaway > 0.1) {
            float gx = smoothstep(0.94,1.0,abs(sin(vUv.x*84.0)));
            float gy = smoothstep(0.94,1.0,abs(sin(vUv.y*42.0)));
            col = mix(col, vec3(0.68,0.35,1.0), max(gx,gy)*0.52*uCutaway);
          }
          gl_FragColor = vec4(col, mix(1.0, 0.32, uCutaway));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    })
  );
  scene.add(terrainMesh);

  // Dual-Layer Swirling Real 4K Cloud Deck (true parallax depth!)
  cloudUniforms = { uCloudTex:{value:tex.bw.cloud}, uSunDir:{value:sunDir.clone()}, uCloudCover:{value:cloudCover}, uLightMode:{value:0} };
  cloudMesh = new THREE.Group();
  const cloudMat1 = new THREE.ShaderMaterial({
    uniforms: cloudUniforms, transparent:true, depthWrite:false,
    vertexShader: `varying vec2 vUv; varying vec3 vNormalW; void main(){ vUv=uv; vNormalW=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `uniform sampler2D uCloudTex; uniform vec3 uSunDir; uniform float uCloudCover; uniform int uLightMode; varying vec2 vUv; varying vec3 vNormalW; void main(){ float c=smoothstep(0.20,0.88,texture2D(uCloudTex,vUv).b)*uCloudCover; if(c<0.025)discard; float s=dot(normalize(vNormalW),normalize(uSunDir)); float lit=uLightMode==1?0.96:(uLightMode==2?0.05:smoothstep(-0.18,0.30,s)); gl_FragColor=vec4(mix(vec3(0.05,0.08,0.14),vec3(1.0,0.99,0.97),lit), c*0.66*(0.14+0.86*lit)); }`
  });
  const cm1 = new THREE.Mesh(new THREE.SphereGeometry(GLOBE_RADIUS+0.026, 72, 48), cloudMat1);
  const cm2 = new THREE.Mesh(new THREE.SphereGeometry(GLOBE_RADIUS+0.042, 64, 42), cloudMat1);
  cm2.rotation.y = 1.9; cm2.scale.setScalar(1.0);
  cloudMesh.add(cm1, cm2);
  scene.add(cloudMesh);

  // Thin Outer Rayleigh Halo
  atmoUniforms = { uSunDir:{value:sunDir.clone()} };
  scene.add(new THREE.Mesh(
    new THREE.SphereGeometry(GLOBE_RADIUS*1.072, 72, 48),
    new THREE.ShaderMaterial({
      uniforms: atmoUniforms, side:THREE.BackSide, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
      vertexShader: `varying vec3 vNormalW, vPosW; void main(){ vec4 wp=modelMatrix*vec4(position,1.0); vPosW=wp.xyz; vNormalW=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*wp; }`,
      fragmentShader: `uniform vec3 uSunDir; varying vec3 vNormalW, vPosW; void main(){ vec3 N=normalize(vNormalW), V=normalize(cameraPosition-vPosW); float s=dot(N,normalize(uSunDir)); float a=pow(clamp(max(-dot(N,V),0.0)/0.36,0.0,1.0),3.2)*smoothstep(-0.34,0.60,s)*0.58; gl_FragColor=vec4(mix(vec3(0.84,0.38,0.14),vec3(0.28,0.64,1.0),smoothstep(-0.18,0.72,s)),a); }`
    })
  ));

  // The Shield Wall (-32°S)
  shieldGroup = new THREE.Group();
  const sRad = GLOBE_RADIUS * Math.cos(THREE.MathUtils.degToRad(Math.abs(SHIELD_LAT)));
  const sY = GLOBE_RADIUS * Math.sin(THREE.MathUtils.degToRad(SHIELD_LAT));
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(sRad+0.020, sRad+0.014, 0.022, 96, 1, true), new THREE.MeshStandardMaterial({ color:0x111827, roughness:0.4, metalness:0.85, side:THREE.DoubleSide }));
  wall.position.y = sY; shieldGroup.add(wall);
  shieldTrimMat = new THREE.MeshBasicMaterial({ color:0xfacc15 });
  const trim = new THREE.Mesh(new THREE.TorusGeometry(sRad+0.021, 0.0036, 8, 96), shieldTrimMat);
  trim.rotation.x=Math.PI/2; trim.position.y=sY+0.011; shieldGroup.add(trim);
  scene.add(shieldGroup);

  weirdworldGroup = new THREE.Group();
  const wwRock = new THREE.Mesh(new THREE.ConeGeometry(0.052,0.042,7), new THREE.MeshStandardMaterial({ color:0x4b3b36, roughness:0.9 }));
  wwRock.rotation.x=-Math.PI/2; wwRock.position.z=-0.018;
  const wwCap = new THREE.Mesh(new THREE.CylinderGeometry(0.052,0.042,0.010,7), new THREE.MeshStandardMaterial({ color:0x2a7b44, emissive:0x15803d, emissiveIntensity:0.2 }));
  wwCap.rotation.x=Math.PI/2; weirdworldGroup.add(wwRock, wwCap);
  const wp = latLonToVec3(-16,62,GLOBE_RADIUS+0.062); weirdworldGroup.position.copy(wp); weirdworldGroup.lookAt(wp.clone().multiplyScalar(2));
  scene.add(weirdworldGroup);

  auroraGroup = new THREE.Group();
  const am = new THREE.ShaderMaterial({
    uniforms:{uTime:{value:0}}, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, side:THREE.DoubleSide,
    vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader:`uniform float uTime; varying vec2 vUv; void main(){ float w=sin(vUv.x*16.0+uTime*1.3)*0.5+0.5; gl_FragColor=vec4(mix(vec3(0.08,0.92,0.58),vec3(0.62,0.28,0.98),vUv.y), sin(vUv.y*3.14159)*(0.18+0.4*w)*0.48); }`
  });
  auroraMats.push(am); const aur = new THREE.Mesh(new THREE.CylinderGeometry(0.32,0.34,0.08,48,1,true), am); aur.position.y=0.99; auroraGroup.add(aur); scene.add(auroraGroup);

  buildLandmarks(); buildWeatherParticles(cfg.weatherScale); buildCurrents(cfg.weatherScale); buildPatrols(); buildEasterEggRelics();
  mysteryRingGroup = new THREE.Group(); scene.add(mysteryRingGroup); renderMysteryRingsOnGlobe();
  chronicleGroup = new THREE.Group(); scene.add(chronicleGroup);

  // Selective UnrealBloom post-processing (auto-skipped on Mobile for crisp 60 FPS!)
  if (!isMobileDevice) {
    try {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.24, 0.42, 0.88);
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    } catch (e) { composer = null; bloomPass = null; }
  }

  pinGroup = new THREE.Group();
  const labelsLayer = document.getElementById('labels-layer'); labelsLayer.innerHTML = '';
  DOMAINS.forEach(d => {
    const grp = new THREE.Group();
    const coreMat = new THREE.MeshBasicMaterial({ color:d.sc });
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 10, 10), coreMat);
    const haloMat = new THREE.MeshBasicMaterial({ color:d.color, side:THREE.DoubleSide, transparent:true, opacity:0.55, depthWrite:false });
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.014,0.021,20), haloMat); halo.position.z=0.002;
    const hit = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), new THREE.MeshBasicMaterial({ transparent:true, opacity:0, depthWrite:false }));
    grp.add(core, halo, hit); grp.traverse(c => { c.userData.domain = d; });
    pinGroup.add(grp); pinMap.set(d.id, { group:grp, coreMat, halo, haloMat, pos:new THREE.Vector3() });

    const lbl = document.createElement('div');
    lbl.className = 'globe-label' + (d.source==='MCU'?' mcu-tag':'') + (d.source==='Bonus'?' bonus-tag':'');
    lbl.textContent = d.name; lbl.addEventListener('click', e => { e.stopPropagation(); handleDomainClick(d); });
    labelsLayer.appendChild(lbl); labelMap.set(d.id, lbl);
  });
  scene.add(pinGroup);

  subGroup = new THREE.Group();
  SUBTERRANEAN_MARKERS.forEach(sm => {
    const pos = latLonToVec3(sm.lat, sm.lon, 0.88);
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), new THREE.MeshBasicMaterial({ color:0xc084fc }));
    m.position.copy(pos); subGroup.add(m);
    const lbl = document.createElement('div'); lbl.className='globe-label sub-tag'; lbl.textContent=sm.name; lbl.style.display='none';
    lbl.addEventListener('click', e => { e.stopPropagation(); const p=DOMAIN_BY_ID.get(sm.parent); if(p) selectDomain(p,true); });
    labelsLayer.appendChild(lbl); subLabelMap.set(sm.id, { el:lbl, pos });
  });
  subGroup.visible = false; scene.add(subGroup);

  arcGroup = new THREE.Group(); scene.add(arcGroup);
  routeGroup = new THREE.Group(); scene.add(routeGroup);
  expArcGroup = new THREE.Group(); expArcGroup.visible = false; scene.add(expArcGroup);
  breachGroup = new THREE.Group(); scene.add(breachGroup);
  selectionRing = new THREE.Mesh(new THREE.RingGeometry(0.024,0.036,28), new THREE.MeshBasicMaterial({ color:0x34d399, side:THREE.DoubleSide, transparent:true, opacity:0.95 }));
  selectionRing.visible = false; scene.add(selectionRing);
  updatePinVisuals(); updateSun();

  incursionGroup = buildRealIncursionGroup(tex);
  scene.add(incursionGroup);
  fxPool = createFxPool(THREE, scene, 24);
  signalRings = createSignalRings(THREE, scene, latLonToVec3, GLOBE_RADIUS);

  raycaster = new THREE.Raycaster(); mouse = new THREE.Vector2();
  window.addEventListener('resize', () => { if (invSheet?.isOpen()) applyMobileViewOffset(camera, window.innerWidth, window.innerHeight, appStore.get('sheetDetent'), true); const cw=container.clientWidth||window.innerWidth, ch=container.clientHeight||window.innerHeight; camera.aspect=cw/ch; camera.updateProjectionMatrix(); renderer.setSize(cw,ch); if(composer) composer.setSize(cw,ch); });
  renderer.domElement.addEventListener('pointerdown', e => {
    activePointers.set(e.pointerId, { x:e.clientX, y:e.clientY });
    if (activePointers.size > 1) { multiTouchGesture = true; isPointerDown = false; return; }
    multiTouchGesture = false; isPointerDown = true; pointerDownPos = { x:e.clientX, y:e.clientY };
  });
  renderer.domElement.addEventListener('pointermove', onPointerMove);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('pointercancel', e => { activePointers.delete(e.pointerId); if (!activePointers.size) { isPointerDown=false; multiTouchGesture=false; } });
}

function clearGroup(g, arr) {
  while (g.children.length) { const c=g.children[0]; g.remove(c); if(c.geometry)c.geometry.dispose(); if(c.material)c.material.dispose(); }
  if (arr) arr.length = 0;
}
function syncPresetSliders(rVal, cVal) {
  reliefScale = rVal; cloudCover = cVal;
  const rEl=document.getElementById('relief-slider'), rLb=document.getElementById('relief-val');
  const cEl=document.getElementById('cloud-slider'), cLb=document.getElementById('cloud-val');
  if (rEl) rEl.value=String(reliefScale); if (rLb) rLb.textContent=`${reliefScale.toFixed(1)}×`;
  if (cEl) cEl.value=String(cloudCover); if (cLb) cLb.textContent=`${Math.round(cloudCover*100)}%`;
  if (terrainUniforms) { terrainUniforms.uReliefScale.value=reliefScale; terrainUniforms.uCloudCover.value=cloudCover; }
  if (cloudUniforms) cloudUniforms.uCloudCover.value=cloudCover;
}
function applySurfaceMode(mode) {
  surfaceMode = mode;
  document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('active', b.dataset.surface===mode));
  if (mode === 'earth') {
    terrainUniforms.uDayTex.value = textures.earth.day; terrainUniforms.uNightTex.value = textures.earth.night;
    terrainUniforms.uSurfaceMode.value = 1; cloudUniforms.uCloudTex.value = textures.earth.brc;
    shieldGroup.visible = weirdworldGroup.visible = landmarkGroup.visible = auroraGroup.visible = weatherGroup.visible = relicGroup.visible = false;
    if (currentsGroup) currentsGroup.visible = false;
    if (patrolGroup) patrolGroup.visible = false;
    syncPresetSliders(1.4, 0.52);
  } else {
    terrainUniforms.uDayTex.value = textures.bw.day; terrainUniforms.uNightTex.value = textures.bw.night;
    terrainUniforms.uSurfaceMode.value = mode==='tactical'?2:0; cloudUniforms.uCloudTex.value = textures.bw.cloud;
    shieldGroup.visible = true; weirdworldGroup.visible = true; landmarkGroup.visible = showLandmarks && mode!=='tactical';
    auroraGroup.visible = showWeather; weatherGroup.visible = showWeather; relicGroup.visible = true;
    if (currentsGroup) currentsGroup.visible = showCurrents;
    if (patrolGroup) patrolGroup.visible = showPatrols;
    syncPresetSliders(1.5, 0.45);
  }
  updatePinVisuals(); if (selectedDomain) drawLoreArcs(selectedDomain);
}
function setSubterranean(state) {
  showSubterranean = state;
  terrainMesh.material.transparent = state; terrainMesh.material.needsUpdate = true;
  terrainUniforms.uCutaway.value = state ? 1.0 : 0.0; subGroup.visible = state;
  document.getElementById('btn-subterranean').classList.toggle('active', state);
  if (!state) subLabelMap.forEach(s => s.el.style.display='none');
}
function toggleShieldBreach(force) {
  breachActive = typeof force==='boolean' ? force : !breachActive;
  document.getElementById('btn-breach').classList.toggle('breach-active', breachActive);
  document.getElementById('breach-banner').classList.toggle('hidden', !breachActive);
  clearGroup(breachGroup, breachThorArcs); breachRings.length = 0;
  if (breachActive) {
    SFX.playAlert(); shieldTrimMat.color.setHex(0xe11d48);
    const dgPos = pinMap.get('doomgard').pos;
    [-42,78,-148].forEach((lon, idx) => {
      const bPos = latLonToVec3(SHIELD_LAT, lon, GLOBE_RADIUS+0.028);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.02,0.036,24), new THREE.MeshBasicMaterial({ color:0xf43f5e, side:THREE.DoubleSide, transparent:true, opacity:0.9 }));
      ring.position.copy(bPos); ring.lookAt(bPos.clone().multiplyScalar(2)); breachGroup.add(ring); breachRings.push({ mesh:ring, phase:idx*0.33 });
      const mid = dgPos.clone().add(bPos).multiplyScalar(0.5).normalize().multiplyScalar(GLOBE_RADIUS+0.34);
      const curve = new THREE.QuadraticBezierCurve3(dgPos, mid, bPos);
      const tMat = new THREE.ShaderMaterial({
        transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
        uniforms:{uTime:{value:0}, uColor:{value:new THREE.Color(idx%2===0?'#f43f5e':'#fde047')}},
        vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
        fragmentShader:`uniform float uTime; uniform vec3 uColor; varying vec2 vUv; void main(){ float t=fract(vUv.x-uTime*0.5); float p=smoothstep(0.0,0.16,t)*(1.0-smoothstep(0.16,0.42,t)); gl_FragColor=vec4(uColor*(0.3+p*2.1),(0.28+p*0.85)); }`
      });
      breachGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve,48,0.004,6,false), tMat)); breachThorArcs.push({ mat:tMat });
    });
  } else shieldTrimMat.color.setHex(0xfacc15);
}

function getHit(e) {
  if (!renderer) return null;
  const rect = renderer.domElement.getBoundingClientRect();
  mouse.x = ((e.clientX-rect.left)/rect.width)*2 - 1; mouse.y = -((e.clientY-rect.top)/rect.height)*2 + 1;
  raycaster.setFromCamera(mouse, camera);
  if (typeof interceptorActive !== 'undefined' && interceptorActive && interceptorGroup && interceptorGroup.children.length) {
    const ih = raycaster.intersectObjects(interceptorGroup.children, true);
    if (ih.length) {
      let o = ih[0].object;
      while (o && !o.userData?.riftId && o.parent) o = o.parent;
      if (o?.userData?.riftId) return { riftId: o.userData.riftId };
    }
  }
  let bestRelic = null, bestRelicDist = Infinity;
  if (relicGroup && relicGroup.visible && !spotModeActive) {
    const rh = raycaster.intersectObjects(relicGroup.children, true);
    for (let i=0;i<rh.length;i++) {
      const eg = findRelicInAncestry(rh[i].object);
      if (eg && (!eg.sub || showSubterranean)) { bestRelic = eg; bestRelicDist = rh[i].distance; break; }
    }
  }
  const ph = raycaster.intersectObjects(pinGroup.children, true);
  let bestPin = null, bestPinDist = Infinity;
  if (ph.length && ph[0].object.userData?.domain) {
    bestPin = ph[0].object.userData.domain; bestPinDist = ph[0].distance;
  }
  // Prefer whichever visible object is actually closest to the camera along the click ray
  if (bestRelic && (!bestPin || bestRelicDist + 0.015 < bestPinDist)) return { relic: bestRelic };
  if (bestPin) return { domain:bestPin, lat: surfaceMode==='earth'?bestPin.earthLat:bestPin.lat, lon: surfaceMode==='earth'?bestPin.earthLon:bestPin.lon };
  if (bestRelic) return { relic: bestRelic };
  const gh = raycaster.intersectObject(terrainMesh);
  if (gh.length) {
    const p = gh[0].point.clone().normalize(), { lat, lon } = vec3ToLatLon(p);
    return { domain: surfaceMode==='earth'?null:findDomainBW(p.x,p.y,p.z,lat).domain, lat, lon };
  }
  return null;
}

function onPointerMove(e) {
  const tip = document.getElementById('hover-tooltip'), hit = getHit(e);
  if (hit && hit.lat !== undefined) {
    document.getElementById('telemetry-coords').textContent = `LAT ${Math.abs(hit.lat).toFixed(1)}°${hit.lat>=0?'N':'S'} · LON ${Math.abs(hit.lon).toFixed(1)}°${hit.lon>=0?'E':'W'}`;
    const meters = Math.round((sampleHeightAtLatLon(hit.lat, hit.lon)-SEA_LEVEL)*14000);
    const elEl = document.getElementById('telemetry-elev');
    if (elEl) elEl.textContent = meters>=0?`ELEV +${meters.toLocaleString()} m`:`DEPTH ${meters.toLocaleString()} m`;
    const tmpEl = document.getElementById('telemetry-temp');
    if (tmpEl) tmpEl.textContent = `${getEstimatedTemp(hit.lat, hit.domain?.biome || 'alpine', meters)}°C`;
  }
  if (isPointerDown) { tip.style.opacity='0'; return; }
  if (hit && hit.relic) {
    renderer.domElement.style.cursor='pointer';
    document.getElementById('tooltip-dot').style.backgroundColor = hit.relic.color;
    document.getElementById('tooltip-name').textContent = hit.relic.name;
    document.getElementById('tooltip-meta').textContent = 'Click to Decode Signal!';
    tip.style.left=`${e.clientX}px`; tip.style.top=`${e.clientY}px`; tip.style.opacity='1';
  } else if (hit && hit.domain) {
    const d = hit.domain; if (hoveredDomain !== d) { hoveredDomain = d; SFX.playHover(); }
    renderer.domElement.style.cursor='pointer';
    document.getElementById('tooltip-dot').style.backgroundColor = d.color;
    document.getElementById('tooltip-name').textContent = `#${d.num} ${d.name}`;
    document.getElementById('tooltip-meta').textContent = `${d.biome.toUpperCase()} · Threat ${d.threat}/5`;
    tip.style.left=`${e.clientX}px`; tip.style.top=`${e.clientY}px`; tip.style.opacity='1';
  } else { hoveredDomain=null; renderer.domElement.style.cursor='grab'; tip.style.opacity='0'; }
}

function onPointerUp(e) {
  activePointers.delete(e.pointerId);
  if (multiTouchGesture) { if (!activePointers.size) multiTouchGesture=false; isPointerDown=false; return; }
  if (!isPointerDown) return; isPointerDown=false;
  if (Math.hypot(e.clientX-pointerDownPos.x, e.clientY-pointerDownPos.y) < 10) {
    const hit = getHit(e);
    if (interceptorActive) {
      if (hit && hit.riftId && typeof hitInterceptorRift === 'function') hitInterceptorRift(hit.riftId);
      return; // HARD LOCK: never open City Info or Relics while playing Incursion Interceptor!
    }
    if (hit && hit.relic) { openDecodeModal(hit.relic); return; }
    if (hit && hit.domain) handleDomainClick(hit.domain);
  }
}

function handleDomainClick(d) {
  if (invSheet?.isOpen()) {
    invSheet.highlightFromGlobe(d.id);
    flyToDomain(d, 2.35);
    return;
  }
  if (spotModeActive) {
    spotModeActive = false;
    document.getElementById('spot-banner').classList.add('hidden');
    const res = Registry.submitSpotGuess(d.id);
    if (res.correct) { SFX.playChord(); showToast(`★ Spot Challenge! +120 XP (Cartographer unlocked)`, true); }
    else { SFX.playAlert(); showToast(`Close! Target was ${res.target?.name || 'another realm'}.`); }
    updateNavStatus(); openQuizModal(qTrack); return;
  }
  if (pickOnGlobe) {
    const o=document.getElementById('route-origin'), dt=document.getElementById('route-dest');
    if (!o.value) o.value=d.id; else dt.value=d.id; computeRoute(); return;
  }
  selectDomain(d, true);
}

function flyToDomain(d, distOverride) {
  stopFlyover(); SFX.playWhoosh();
  const useEarth = surfaceMode==='earth';
  flyAnim = { startDir:camera.position.clone().normalize(), endDir:latLonToVec3(useEarth?d.earthLat:d.lat, useEarth?d.earthLon:d.lon, 1.0), startDist:camera.position.length(), endDist:distOverride||(window.innerWidth<768?2.15:1.72), peakBoost:0.34, startTime:performance.now(), duration:880 };
}
function startFlyover(d) {
  flyAnim=null; SFX.playWhoosh(); const ue=surfaceMode==='earth';
  flyoverAnim={domain:d, lat:ue?d.earthLat:d.lat, lon:ue?d.earthLon:d.lon, startTime:performance.now()};
  document.getElementById('flyover-label').textContent=`Low-Orbit Flyover: ${d.name}`;
  document.getElementById('btn-exit-flyover').classList.remove('hidden');
}
function stopFlyover() { if(!flyoverAnim)return; flyoverAnim=null; controls.target.set(0,0,0); document.getElementById('btn-exit-flyover').classList.add('hidden'); }
function drawLoreArcs(d) {
  clearGroup(arcGroup, arcParticles); const s = pinMap.get(d.id).pos;
  (d.links||[]).forEach((tid, i) => {
    const t=DOMAIN_BY_ID.get(tid); if(!t||t.id===d.id)return;
    const e=pinMap.get(t.id).pos, mid=s.clone().add(e).multiplyScalar(0.5).normalize().multiplyScalar(GLOBE_RADIUS+0.14+s.distanceTo(e)*0.16);
    const curve=new THREE.QuadraticBezierCurve3(s,mid,e);
    arcGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(36)), new THREE.LineBasicMaterial({ color:i%2===0?0x34d399:0xfacc15, transparent:true, opacity:0.75 })));
    const p=new THREE.Mesh(new THREE.SphereGeometry(0.01,8,8), new THREE.MeshBasicMaterial({ color:0xffffff })); arcGroup.add(p); arcParticles.push({ mesh:p, curve, offset:i*0.3 });
  });
}

function startIncursion() {
  incursionActive = true; incExploded = false; incursionStart = performance.now();
  incursionGroup.visible = true; incBaseCam = camera.position.clone();
  incEarthA.visible = incEarthB.visible = true;
  incEarthA.scale.setScalar(1); incEarthB.scale.setScalar(1);
  incNova.material.uniforms.uOpacity.value = 0; incRing1.material.opacity = 0; incRing2.material.opacity = 0; incSparks.material.opacity = 0; incLight.intensity = 0;
  terrainMesh.visible = cloudMesh.visible = shieldGroup.visible = weirdworldGroup.visible = landmarkGroup.visible = pinGroup.visible = relicGroup.visible = false;
  if (currentsGroup) currentsGroup.visible = false;
  if (patrolGroup) patrolGroup.visible = false;
  if (mysteryRingGroup) mysteryRingGroup.visible = false;
  labelMap.forEach(l => l.style.display = 'none');
  document.getElementById('btn-skip-intro').classList.remove('hidden');
  const tit = document.getElementById('incursion-title');
  if (tit) {
    tit.classList.remove('reveal'); tit.style.opacity = '1';
    document.getElementById('incursion-kicker').textContent = 'INCURSION DETECTED · EARTH-616 × EARTH-1610';
    document.getElementById('incursion-kicker').classList.remove('hidden');
    document.getElementById('incursion-main').classList.add('hidden');
    document.getElementById('incursion-sub').classList.add('hidden');
  }
}
function endIncursion() {
  incursionActive = false; incursionGroup.visible = false;
  if (incBaseCam) { camera.position.copy(incBaseCam); incBaseCam = null; }
  terrainMesh.visible = pinGroup.visible = true;
  cloudMesh.visible = showClouds; shieldGroup.visible = surfaceMode!=='earth'; weirdworldGroup.visible = surfaceMode!=='earth';
  landmarkGroup.visible = showLandmarks && surfaceMode==='battleworld'; relicGroup.visible = surfaceMode!=='earth';
  if (currentsGroup) currentsGroup.visible = showCurrents && surfaceMode!=='earth';
  if (patrolGroup) patrolGroup.visible = showPatrols && surfaceMode!=='earth';
  if (mysteryRingGroup) mysteryRingGroup.visible = true;
  document.getElementById('btn-skip-intro').classList.add('hidden');
  const fl = document.getElementById('incursion-flash'); if (fl) fl.style.opacity = '0';
  const tit = document.getElementById('incursion-title');
  if (tit) { tit.style.opacity = '0'; tit.classList.remove('reveal'); }
  if (!Registry.state.tipsDismissed && !Registry.state.onboarded) document.getElementById('quick-chips')?.classList.remove('hidden');
  if (typeof maybeShowWelcome === 'function') setTimeout(maybeShowWelcome, 380);
}

/* --- Artifact Decode Discovery Mini-Game --- */
function openDecodeModal(egg) {
  const modal = document.getElementById('decode-modal');
  const target = egg.freqTarget || (30 + (egg.name.length * 7) % 55);
  document.getElementById('decode-badge').textContent = egg.isDaily ? 'Daily Anomaly' : 'Hidden Relic';
  document.getElementById('decode-title').textContent = egg.name;
  document.getElementById('decode-lore').textContent = egg.hint;
  const gem = document.getElementById('decode-gem');
  gem.style.background = egg.color; gem.style.color = '#040912';
  const sl = document.getElementById('decode-slider'), out = document.getElementById('decode-freq-readout'), btn = document.getElementById('btn-decode-claim');
  sl.value = String((target + 35) % 100);
  const check = () => {
    const val = Number(sl.value), diff = Math.abs(val - target);
    const locked = diff <= 6;
    out.textContent = locked ? `LOCKED · ${val} MHz ✓` : `${val} MHz (Target ~ ${diff < 18 ? 'CLOSE!' : 'SCANNING'})`;
    out.className = locked ? 'text-[11px] font-mono-tech text-emerald-300 font-bold tabular-nums' : 'text-[11px] font-mono-tech text-slate-300 tabular-nums';
    btn.disabled = !locked;
    btn.classList.toggle('opacity-50', !locked);
    btn.textContent = locked ? `Claim ${egg.name} (+${egg.isDaily?60:75} XP)` : 'Match Frequency First';
  };
  check();
  sl.oninput = () => { check(); if (SFX.enabled) SFX.tone(300 + Number(sl.value)*4, 0, 0.04, 'sine', 0.015); };
  btn.onclick = () => {
    const res = Registry.claimArtifact(egg);
    if (res.ok && typeof contributeWar==='function') contributeWar(40, egg.domain);
    modal.classList.add('hidden');
    buildEasterEggRelics(); updateNavStatus(); SFX.playChord();
    showToast(res.isNew ? `★ ${egg.name} Added to Passport (+${res.xp} XP)` : `${egg.name} already decoded!`, res.isNew);
    if (isPassportOpen()) renderPassportHub();
  };
  modal.classList.remove('hidden');
}

/* --- Radar Hot/Cold + Compass Bearing --- */
let radarActive = false, radarTargetIdx = 0;
function updateRadarUI() {
  if (!radarActive || !camera) return;
  const list = getAllActiveArtifacts();
  const egg = list[radarTargetIdx % list.length];
  const camDir = camera.position.clone().normalize(), eggDir = latLonToVec3(egg.lat, egg.lon, 1.0);
  const deg = THREE.MathUtils.radToDeg(camDir.angleTo(eggDir));
  const found = egg.isDaily ? Registry.state.dailyAnomalies.includes(egg.id) : Registry.state.relics.includes(egg.id);
  const dot=document.getElementById('radar-heat-dot'), temp=document.getElementById('radar-temp'), arr=document.getElementById('radar-arrow');
  document.getElementById('radar-title').textContent = (found?'✓ ':'') + egg.name;
  document.getElementById('radar-hint').textContent = egg.sub ? 'Enable Subterranean Cutaway!' : egg.hint;
  let label, col;
  if (found) { label='FOUND'; col='#34d399'; }
  else if (deg < 16) { label='BLAZING'; col='#fb7185'; }
  else if (deg < 35) { label='HOT'; col='#f59e0b'; }
  else if (deg < 70) { label='WARM'; col='#facc15'; }
  else { label='COLD'; col='#38bdf8'; }
  if (dot) dot.style.background = col;
  if (temp) { temp.textContent=`${label} · ${Math.round(deg)}°`; temp.style.color=col; }
  if (arr) {
    const local = eggDir.clone().project(camera);
    const angle = Math.atan2(local.x, local.y) * 180 / Math.PI;
    arr.style.transform = `rotate(${angle}deg)`;
  }
  if (!found && SFX.enabled) SFX.playSonar(deg);
}

function stopLoop() { if (rafId!==null) { cancelAnimationFrame(rafId); rafId=null; } }
function startLoop() { if (rafId===null && !document.hidden && renderer && scene && camera) rafId=requestAnimationFrame(animate); }

const projV = new THREE.Vector3(), _tmpN = new THREE.Vector3(), _tmpV = new THREE.Vector3();
const DEG2RAD = Math.PI / 180;
function animate() {
  rafId = null; if (document.hidden || !renderer || !scene || !camera) return;
  rafId = requestAnimationFrame(animate);
  const nowMs = performance.now(), tSec = nowMs * 0.001;
  if (incursionActive) {
    const dur = 3900, p = Math.min(1, (nowMs - incursionStart) / dur);
    if (p < 0.54) {
      // Phase 1: Two real 4K Twin Earths accelerate toward collision
      const a = p / 0.54, ease = a * a * (2.2 - 1.2 * a);
      const sep = (1 - ease) * 1.92 + 0.34;
      incEarthA.position.set(-sep, 0.04 * Math.sin(a * 6), 0);
      incEarthB.position.set(sep, -0.04 * Math.sin(a * 6), 0);
      incEarthA.userData.core.rotation.y += 0.014 + a * 0.03;
      incEarthB.userData.core.rotation.y -= 0.014 + a * 0.03;
      if (p > 0.38) {
        const heat = (p - 0.38) / 0.16;
        incNova.scale.setScalar(0.3 + heat * 1.6);
        incNova.material.uniforms.uOpacity.value = heat * 0.95;
        incLight.intensity = heat * 6.0;
      }
    } else {
      // Phase 2: Impact supernova explosion + shockwave rings + fiery debris + BATTLEWORLD title reveal!
      const e = (p - 0.54) / 0.46;
      if (!incExploded) {
        incExploded = true;
        terrainMesh.visible = pinGroup.visible = true;
        cloudMesh.visible = showClouds; shieldGroup.visible = surfaceMode!=='earth'; weirdworldGroup.visible = surfaceMode!=='earth';
        landmarkGroup.visible = showLandmarks && surfaceMode==='battleworld'; relicGroup.visible = surfaceMode!=='earth';
        if (currentsGroup) currentsGroup.visible = showCurrents && surfaceMode!=='earth';
        if (patrolGroup) patrolGroup.visible = showPatrols && surfaceMode!=='earth';
        if (mysteryRingGroup) mysteryRingGroup.visible = true;
        incEarthA.visible = incEarthB.visible = false;
        const fl = document.getElementById('incursion-flash');
        if (fl) { fl.style.opacity = '0.96'; setTimeout(() => { fl.style.opacity = '0'; }, 380); }
        const tit = document.getElementById('incursion-title');
        if (tit) {
          document.getElementById('incursion-kicker').classList.add('hidden');
          document.getElementById('incursion-main').classList.remove('hidden');
          document.getElementById('incursion-sub').classList.remove('hidden');
          requestAnimationFrame(() => tit.classList.add('reveal'));
        }
        SFX.playWhoosh();
      }
      const boom = Math.pow(e, 0.55);
      incNova.scale.setScalar(1.8 + boom * 7.2);
      incNova.material.uniforms.uOpacity.value = Math.max(0, (1 - e * 1.45) * 0.95);
      incLight.intensity = Math.max(0, (1 - e) * 14.0);
      incRing1.scale.setScalar(0.6 + boom * 8.4);
      incRing1.material.opacity = Math.max(0, (1 - e) * 0.95);
      incRing2.scale.setScalar(0.4 + boom * 7.1);
      incRing2.material.opacity = Math.max(0, (1 - e * 1.1) * 0.85);
      const posAttr = incSparks.geometry.attributes.position;
      for (let i = 0; i < incSparkVel.length; i++) {
        const v = incSparkVel[i];
        posAttr.setXYZ(i, v.x * boom * 1.75, v.y * boom * 1.75, v.z * boom * 1.75);
      }
      posAttr.needsUpdate = true;
      incSparks.material.opacity = Math.max(0, 1 - e * 1.05);
      // Camera recoil shake right after impact (respects reduced-motion!)
      if (incBaseCam && !reduceMotion) {
        const shake = Math.max(0, (1 - e * 3.2)) * 0.085;
        camera.position.set(incBaseCam.x + (Math.random()-0.5)*shake, incBaseCam.y + (Math.random()-0.5)*shake, incBaseCam.z);
      }
      if (p > 0.84) {
        const tit = document.getElementById('incursion-title');
        if (tit) tit.style.opacity = String(Math.max(0, (1 - p) / 0.16));
      }
    }
    if (p >= 1) endIncursion();
  } else {
    terrainUniforms.uTime.value = tSec;
    auroraMats.forEach(m => m.uniforms.uTime.value = tSec);
    if (cloudMesh && cloudMesh.visible) {
      if (cloudMesh.children && cloudMesh.children.length >= 2) {
        cloudMesh.children[0].rotation.y += 0.00022;
        cloudMesh.children[1].rotation.y += 0.00038;
        terrainUniforms.uCloudOffset.value = (cloudMesh.children[0].rotation.y / (Math.PI * 2)) % 1;
      } else {
        cloudMesh.rotation.y += 0.00022;
        terrainUniforms.uCloudOffset.value = (cloudMesh.rotation.y / (Math.PI * 2)) % 1;
      }
    }
    chronicleParticles.forEach(it => it.curve.getPoint(((tSec * 0.42) + it.offset) % 1, it.mesh.position));
    if (chronicleClashRing && chronicleClashRing.visible) {
      const cp = (tSec * 1.1) % 1;
      chronicleClashRing.scale.setScalar(1 + cp * 3.4);
      chronicleClashRing.material.opacity = (1 - cp) * 0.92;
    }
    if (weirdworldGroup && weirdworldGroup.visible) weirdworldGroup.position.copy(latLonToVec3(-16,62,GLOBE_RADIUS+0.062+Math.sin(tSec*1.8)*0.004));
    if (relicGroup && relicGroup.visible) {
      relicGroup.children.forEach((h, i) => {
        const egg=h.userData.relic; h.visible=!egg.sub||showSubterranean;
        const e=relicMap.get(egg.id);
        if (e) { e.core.rotation.y+=0.025; e.ringGroup.rotation.z+=0.018*(i%2===0?1:-1); e.halo.scale.setScalar(1+Math.sin(tSec*3.2+i)*0.18); }
      });
    }
    if (typeof updateInterceptorFrame === 'function') updateInterceptorFrame(nowMs);
    if (fxPool) fxPool.update(nowMs);
    if (signalRings) signalRings.update(tSec);
    arcParticles.forEach(it => it.curve.getPoint(((tSec*0.4)+it.offset)%1, it.mesh.position));
    routeParticles.forEach(it => it.curve.getPoint((tSec*0.36)%1, it.mesh.position));
    expParticles.forEach(it => it.curve.getPoint(((tSec*0.34)+it.offset)%1, it.mesh.position));
    // Living Multiverse Wind / Energy Currents (zero-allocation inline math for buttery 60 FPS!)
    if (currentsGroup && currentsGroup.visible && currentsGroup.userData.pts) {
      const pa = currentsGroup.userData.pts.geometry.attributes.position;
      for (let i = 0; i < currentData.length; i++) {
        const cd = currentData[i];
        cd.lon = ((cd.lon + cd.spdLon + 180) % 360) - 180;
        cd.lat = Math.max(-80, Math.min(80, cd.lat + cd.spdLat));
        const phi = (90 - cd.lat) * DEG2RAD, th = (cd.lon + 180) * DEG2RAD;
        const r = GLOBE_RADIUS + cd.alt, sp = Math.sin(phi);
        pa.setXYZ(i, -r * sp * Math.cos(th), r * Math.cos(phi), r * sp * Math.sin(th));
      }
      pa.needsUpdate = true;
    }
    // Orbiting Lore Traffic (Thor Corps patrols + Quinjet + Bifrost!)
    if (patrolGroup && patrolGroup.visible) {
      patrolItems.forEach(it => {
        if (it.kind === 'shield') {
          it.lon = (it.lon + it.speed) % 360;
          const p = latLonToVec3(SHIELD_LAT, it.lon - 180, GLOBE_RADIUS + 0.048);
          it.mesh.position.copy(p); it.mesh.rotation.y += 0.06;
        } else {
          it.curve.getPoint(((tSec * it.speed) + it.offset) % 1, it.mesh.position);
        }
      });
    }
    if (breachActive) {
      breachRings.forEach(r => { const p=(tSec*0.8+r.phase)%1; r.mesh.scale.setScalar(1+p*3); r.mesh.material.opacity=(1-p)*0.9; });
      breachThorArcs.forEach(it => it.mat.uniforms.uTime.value=tSec);
    }
    if (flyoverAnim) {
      const el=(nowMs-flyoverAnim.startTime)*0.00028, cLat=flyoverAnim.lat+Math.cos(el*0.7)*4, cLon=flyoverAnim.lon+Math.sin(el)*12;
      camera.position.lerp(latLonToVec3(cLat-5,cLon-9,GLOBE_RADIUS+0.36),0.06); controls.target.lerp(latLonToVec3(cLat+2,cLon+5,GLOBE_RADIUS+0.02),0.06);
    } else if (flyAnim) {
      const t=Math.min(1,(nowMs-flyAnim.startTime)/flyAnim.duration), ease=t<0.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
      camera.position.copy(new THREE.Vector3().lerpVectors(flyAnim.startDir,flyAnim.endDir,ease).normalize().multiplyScalar(THREE.MathUtils.lerp(flyAnim.startDist,flyAnim.endDist,ease)+Math.sin(t*Math.PI)*flyAnim.peakBoost));
      if (t>=1) flyAnim=null;
    } else if (autoRotate && !isPointerDown && !selectedDomain && !tourActive && !spotModeActive) {
      const a=0.0007, x=camera.position.x, z=camera.position.z; camera.position.x=x*Math.cos(a)-z*Math.sin(a); camera.position.z=x*Math.sin(a)+z*Math.cos(a);
    }
    if (selectionRing.visible) selectionRing.scale.setScalar(1+Math.sin(tSec*5)*0.18);
    const dist = camera.position.length();
    updateRadarUI();
    const mini = document.getElementById('mini-globe');
    if (mini) {
      mini.classList.toggle('hidden', photoMode || dist > 1.92);
      if (dist <= 1.92) { const ll = vec3ToLatLon(camera.position); document.getElementById('mini-globe-dot').style.left=`${((ll.lon+180)/360)*100}%`; document.getElementById('mini-globe-dot').style.top=`${((90-ll.lat)/180)*100}%`; }
    }
    const w=window.innerWidth, h=window.innerHeight;
    if (incursionActive) {
      DOMAINS.forEach(d => { const lbl = labelMap.get(d.id); if (lbl) lbl.style.display = 'none'; });
    } else {
    DOMAINS.forEach(d => {
      const lbl=labelMap.get(d.id), p=pinMap.get(d.id); if(!lbl||!p)return;
      if (photoMode) { lbl.style.display='none'; return; }
      const showLOD = d.source==='MCU' || ['deadlands','manhattan','weirdworld','limbo','doomgard'].includes(d.id) || dist<2.2 || selectedDomain?.id===d.id || hoveredDomain?.id===d.id || activeFilter!=='ALL' || activeEra!=='ALL' || spotModeActive;
      if (!showLOD) { lbl.style.display='none'; return; }
      _tmpN.copy(p.pos).normalize();
      _tmpV.subVectors(camera.position, p.pos).normalize();
      const facing = _tmpN.dot(_tmpV);
      if (facing > 0.20) {
        projV.copy(p.pos).project(camera);
        lbl.style.left=`${(projV.x*0.5+0.5)*w}px`; lbl.style.top=`${(-projV.y*0.5+0.5)*h}px`;
        lbl.style.opacity=Math.min(1,(facing-0.20)*3.6).toFixed(2); lbl.style.display='block';
      } else lbl.style.display='none';
    });
    }
    if (showSubterranean && !photoMode) {
      subLabelMap.forEach(({el,pos}) => { projV.copy(pos).project(camera); if(projV.z<1){el.style.left=`${(projV.x*0.5+0.5)*w}px`;el.style.top=`${(-projV.y*0.5+0.5)*h}px`;el.style.display='block';}else el.style.display='none'; });
    }
  }
  controls.update();
  if (composer && showBloom && !incursionActive && surfaceMode !== 'tactical') composer.render();
  else renderer.render(scene, camera);
}

/* ============================================================================
   6. SUPREMACY PASSPORT PNG CARD RENDERER (Name#Number + Seals + Relics!)
============================================================================ */
function drawQRMatrix(ctx, seedStr, x, y, size) {
  let seed=0; for(let i=0;i<seedStr.length;i++) seed=(seed*31+seedStr.charCodeAt(i))>>>0;
  const cells=11, cs=size/cells; ctx.fillStyle='#07121c'; ctx.fillRect(x-4,y-4,size+8,size+8); ctx.fillStyle='#ecfdf5';
  for(let r=0;r<cells;r++) for(let c=0;c<cells;c++){ const corner=(r<3&&c<3)||(r<3&&c>cells-4)||(r>cells-4&&c<3); seed=(seed*1664525+1013904223)>>>0; if(corner||(seed&3)>1) ctx.fillRect(x+c*cs+0.5,y+r*cs+0.5,cs-1,cs-1); }
}
function renderSupremacyCard(cv, format = 'id') {
  const st = Registry.state;
  const fac = FACTION_BY_ID.get(st.confirmedFaction) || FACTIONS[0];
  const dom = DOMAIN_BY_ID.get(st.homeDomain || fac.homes?.[0]) || DOMAINS[0];
  const tier = Registry.getRarityTier(), lvl = Registry.getLevel();
  const perfect = st.achievements.includes('Perfect Dispatch');
  const expSeal = st.achievements.includes('Expedition Seal');
  const isStory = format === 'story';
  cv.width = isStory?1080:1200; cv.height = isStory?1920:700;
  const ctx = cv.getContext('2d'), W=cv.width, H=cv.height;
  const bg = ctx.createLinearGradient(0,0,W,H); bg.addColorStop(0,'#040912'); bg.addColorStop(0.5,'#0b1826'); bg.addColorStop(1,'#04080f');
  ctx.fillStyle=bg; ctx.fillRect(0,0,W,H);
  const glow = ctx.createRadialGradient(W*0.32,isStory?420:200,30,W*0.32,isStory?420:200,isStory?620:540);
  glow.addColorStop(0,fac.color+'55'); glow.addColorStop(1,'transparent'); ctx.fillStyle=glow; ctx.fillRect(0,0,W,H);
  const fg = ctx.createLinearGradient(0,0,W,H);
  const selFrame = st.cardFrame || 'standard';
  if (selFrame === 'prism' || (selFrame === 'standard' && tier.tier >= 4)) {
    fg.addColorStop(0,'#fde047'); fg.addColorStop(0.32,'#34d399'); fg.addColorStop(0.66,'#38bdf8'); fg.addColorStop(1,'#f472b6');
  } else if (selFrame === 'doom-gold') {
    fg.addColorStop(0,'#fef08a'); fg.addColorStop(0.45,'#f59e0b'); fg.addColorStop(0.75,'#fde047'); fg.addColorStop(1,'#b45309');
  } else if (selFrame === 'void-violet') {
    fg.addColorStop(0,'#e879f9'); fg.addColorStop(0.5,'#7c3aed'); fg.addColorStop(1,'#38bdf8');
  } else {
    fg.addColorStop(0,tier.border); fg.addColorStop(0.5,fac.accent); fg.addColorStop(1,tier.border);
  }
  ctx.strokeStyle=fg; ctx.lineWidth=isStory?12:10; ctx.strokeRect(isStory?40:20,isStory?180:20,W-(isStory?80:40),H-(isStory?360:40));
  ctx.strokeStyle='rgba(255,255,255,0.16)'; ctx.lineWidth=2; ctx.strokeRect(isStory?56:34,isStory?196:34,W-(isStory?112:68),H-(isStory?392:68));
  const tmpLand = document.createElement('canvas'); tmpLand.width=640; tmpLand.height=300; renderHeroLandscape(tmpLand, dom);

  const drawRelicSlots = (startX, y, spacing, r) => {
    EASTER_EGGS.forEach((eg, i) => {
      const cx=startX+i*spacing, own=st.relics.includes(eg.id);
      ctx.beginPath(); ctx.arc(cx,y,r,0,Math.PI*2); ctx.fillStyle=own?eg.color:'rgba(255,255,255,0.06)'; ctx.fill();
      ctx.lineWidth=2.5; ctx.strokeStyle=own?'#fff':'rgba(255,255,255,0.22)'; ctx.stroke();
      if (own) { ctx.fillStyle='#040912'; ctx.font=`bold ${Math.round(r*1.05)}px sans-serif`; ctx.textAlign='center'; ctx.fillText('★',cx,y+r*0.36); }
    });
    ctx.textAlign='left';
  };
  const buildMrz = (cid, facShort, xp, stamps) => {
    const clean = (s) => String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
    const [nm, num] = String(cid||'CITIZEN#0').split('#');
    const line1 = `P<BTW${clean(nm)}<<${clean(num||'0')}`.padEnd(40,'<').slice(0,40);
    const fCode = clean(facShort).slice(0,6).padEnd(6,'X');
    const xpStr = String(xp||0).padStart(6,'0');
    const stStr = String(stamps||0).padStart(2,'0');
    const line2 = `15513${fCode}${xpStr}M${stStr}<<261224<<<<<<`.padEnd(40,'<').slice(0,40);
    return [line1, line2];
  };
  const [mrz1, mrz2] = buildMrz(st.citizenId, fac.short, st.xp, st.passportStamps.length);
  if (!isStory) {
    const fitText = (text, maxW) => {
      if (ctx.measureText(text).width <= maxW) return text;
      let t = text;
      while (t.length > 3 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
      return t + '…';
    };
    // Subtle guilloche wave lines across passport data page
    ctx.save(); ctx.strokeStyle='rgba(251,191,36,0.06)'; ctx.lineWidth=1.5;
    for (let y=96; y<580; y+=18) { ctx.beginPath(); for (let x=40; x<=1160; x+=20) { const wy=y+Math.sin(x*0.015+y*0.05)*5; if(x===40)ctx.moveTo(x,wy);else ctx.lineTo(x,wy); } ctx.stroke(); }
    ctx.restore();
    // Diplomatic header bar
    ctx.fillStyle='rgba(0,0,0,0.42)'; ctx.fillRect(36,36,1128,72);
    ctx.strokeStyle='rgba(251,191,36,0.45)'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(36,108); ctx.lineTo(1164,108); ctx.stroke();
    // Gold biometric chip
    ctx.fillStyle='#eab308'; ctx.fillRect(62,56,42,30); ctx.strokeStyle='#422006'; ctx.lineWidth=2; ctx.strokeRect(72,62,22,18);
    ctx.fillStyle='#fde047'; ctx.font='bold 22px monospace'; ctx.fillText('MULTIVERSE PASSPORT · EARTH-15513', 120, 79);
    ctx.fillStyle='#cbd5e1'; ctx.textAlign='right'; ctx.font='bold 18px monospace'; ctx.fillText(`TYPE P · CODE BTW · ${tier.label.toUpperCase()}`, 1138, 79); ctx.textAlign='left';
    // Portrait window (left)
    ctx.drawImage(tmpLand, 62, 138, 340, 210);
    ctx.strokeStyle='#fbbf24'; ctx.lineWidth=3; ctx.strokeRect(62,138,340,210);
    ctx.fillStyle='rgba(2,6,14,0.72)'; ctx.fillRect(62,312,340,36);
    ctx.fillStyle='#fde047'; ctx.font='bold 15px monospace'; ctx.fillText(`HOME: #${dom.num} ${dom.name.toUpperCase().slice(0,18)}`, 74, 336);
    // Relic dots below portrait
    ctx.fillStyle='#94a3b8'; ctx.font='bold 15px monospace'; ctx.fillText(`RELICS (${st.relics.length}/5) · STAMPS (${st.passportStamps.length}/44)`, 62, 396);
    drawRelicSlots(88, 444, 62, 22);
    if (perfect) { ctx.beginPath(); ctx.arc(90,522,30,0,Math.PI*2); ctx.fillStyle='rgba(180,83,9,0.28)'; ctx.fill(); ctx.strokeStyle='#fde047'; ctx.lineWidth=3; ctx.stroke(); ctx.fillStyle='#fef08a'; ctx.font='bold 9px monospace'; ctx.textAlign='center'; ctx.fillText('PERFECT',90,519); ctx.fillText('QUIZ',90,531); ctx.textAlign='left'; }
    if (expSeal) { ctx.beginPath(); ctx.arc(168,522,30,0,Math.PI*2); ctx.fillStyle='rgba(136,19,55,0.32)'; ctx.fill(); ctx.strokeStyle='#fb7185'; ctx.lineWidth=3; ctx.stroke(); ctx.fillStyle='#ffe4e6'; ctx.font='bold 9px monospace'; ctx.textAlign='center'; ctx.fillText('EXPED.',168,519); ctx.fillText('SEAL',168,531); ctx.textAlign='left'; }
    // Diplomatic data fields (right)
    const fx = 440;
    const drawField = (lbl, val, x, y, col='#f8fafc', size=26, maxW=520) => {
      ctx.fillStyle='#94a3b8'; ctx.font='bold 13px monospace'; ctx.fillText(lbl, x, y);
      ctx.fillStyle=col; ctx.font=`bold ${size}px monospace`; ctx.fillText(fitText(val, maxW), x, y+30, maxW);
    };
    drawField('PASSPORT / CITIZEN NO.', (st.citizenId||'UNREGISTERED').toUpperCase(), fx, 152, '#fde047', 40, 690);
    drawField('HOLDER NAME', st.displayName.toUpperCase(), fx, 232, '#ffffff', 28, 360);
    drawField('RANK / LEVEL', `${tier.label.toUpperCase()} · LVL ${lvl}`, fx+380, 232, tier.accent, 22, 320);
    drawField('FACTION / ALLEGIANCE', fac.name.toUpperCase(), fx, 312, fac.accent, 24, 690);
    drawField('XP / STREAK', `${st.xp} XP · ${st.streak}D`, fx, 392, '#34d399', 26, 300);
    drawField('WINS / DUELS', `MYSTERY ${st.mysteryWins||0}W · DUEL ${st.duelWins||0}W`, fx+310, 392, '#38bdf8', 21, 380);
    ctx.fillStyle='#1e293b'; ctx.fillRect(fx,456,520,12); ctx.fillStyle=fg; ctx.fillRect(fx,456,520*Math.max(0.06,(st.xp%200)/200),12);
    ctx.fillStyle='#94a3b8'; ctx.font='bold 13px monospace'; ctx.fillText('ISSUING AUTHORITY: EARTH-15513 CITIZEN REGISTRY · UNOFFICIAL FAN PROJECT', fx, 502);
    ctx.fillStyle='#cbd5e1'; ctx.font='italic 17px sans-serif'; ctx.fillText(fitText(`"${fac.motto}"`, 510), fx, 536, 510);
    drawQRMatrix(ctx, `${st.citizenId}|${fac.id}|${st.xp}|${st.relics.length}`, 1002, 416, 134);
    // Authentic MRZ strip
    ctx.fillStyle='#e5ebf3'; ctx.fillRect(28, 580, 1144, 92);
    ctx.fillStyle='#eab308'; ctx.fillRect(28, 580, 1144, 4);
    ctx.fillStyle='#0f172a'; ctx.font='bold 29px monospace';
    ctx.fillText(mrz1, 58, 622, 1084);
    ctx.fillText(mrz2, 58, 658, 1084);
  } else {
    ctx.textAlign='center';
    ctx.fillStyle='#fde047'; ctx.font='bold 24px monospace'; ctx.fillText('MULTIVERSE PASSPORT · EARTH-15513', W/2, 260);
    ctx.fillStyle=tier.accent; ctx.font='bold 28px monospace'; ctx.fillText(`★ ${tier.label.toUpperCase()} ★`, W/2, 310);
    ctx.fillStyle='#fff'; ctx.font='bold 60px sans-serif'; ctx.fillText((st.citizenId||'UNREGISTERED').toUpperCase().slice(0,18), W/2, 396, 920);
    ctx.fillStyle='#94a3b8'; ctx.font='bold 28px monospace'; ctx.fillText(st.displayName.toUpperCase(), W/2, 444, 920);
    ctx.drawImage(tmpLand, 120, 494, 840, 390); ctx.strokeStyle='#fbbf24'; ctx.lineWidth=4; ctx.strokeRect(120,494,840,390);
    ctx.fillStyle=fac.color; ctx.font='bold 40px sans-serif'; ctx.fillText(fac.name.toUpperCase(), W/2, 972, 920);
    ctx.fillStyle='#fff'; ctx.font='bold 34px monospace'; ctx.fillText(`LVL ${lvl} · ${st.xp} XP · ${st.streak}D STREAK`, W/2, 1070, 920);
    ctx.fillStyle='#e5ebf3'; ctx.fillRect(62, 1600, W-124, 98);
    ctx.fillStyle='#0f172a'; ctx.font='bold 23px monospace'; ctx.fillText(mrz1.slice(0,34), W/2, 1640, 900); ctx.fillText(mrz2.slice(0,34), W/2, 1676, 900);
    ctx.fillStyle='#94a3b8'; ctx.font='bold 26px monospace'; ctx.fillText(`HOME: #${dom.num} ${dom.name.toUpperCase()} · ${st.passportStamps.length}/44 STAMPS`, W/2, 1126, 920);
    drawRelicSlots(W/2-200, 1265, 100, 34);
    if (perfect) { ctx.fillStyle='#fde047'; ctx.font='bold 26px monospace'; ctx.fillText('★ PERFECT QUIZ SEAL ★', W/2, 1370); }
    if (expSeal) { ctx.fillStyle='#fb7185'; ctx.font='bold 26px monospace'; ctx.fillText('◈ EXPEDITION SEAL ◈', W/2, 1412); }
    drawQRMatrix(ctx, `${st.citizenId}|${fac.id}|${st.xp}`, W/2-90, 1465, 180);
    ctx.textAlign='left';
  }
}

/* ============================================================================
   7. UI: PASSPORT (Name#Number), DUAL QUIZ, EXPEDITION, TOUR, VOYAGER, CENSUS
============================================================================ */
let toastTimer = null;
function showToast(msg, isXp=false) {
  const el=document.getElementById('toast'); if(!el)return;
  el.textContent=msg; el.classList.toggle('toast-xp',!!isXp); el.classList.remove('hidden');
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.add('hidden'), isXp?3600:2800);
}
function isPassportOpen() { return document.getElementById('passport-hub').classList.contains('open'); }
function applyTheme(tIdx) {
  activeTheme = Number(tIdx) || 0;
  if (terrainUniforms) terrainUniforms.uTheme.value = activeTheme;
  document.querySelectorAll('.theme-btn').forEach(b => {
    const on = Number(b.dataset.theme) === activeTheme;
    b.classList.toggle('active', on);
    b.classList.toggle('border-emerald-400/50', on);
    b.classList.toggle('bg-emerald-500/20', on);
  });
}

function closeAllDrawers() {
  document.getElementById('passport-hub').classList.replace('open','closed');
  document.getElementById('voyager-card').classList.replace('open','closed');
  document.getElementById('guide-drawer')?.classList.replace('open','closed');
  document.getElementById('play-hub')?.classList.replace('open','closed');
  document.getElementById('controls-drawer').classList.add('hidden');
  document.getElementById('explore-drawer').classList.add('hidden');
  document.getElementById('expedition-card').classList.add('hidden');
  document.getElementById('fab-layers')?.classList.remove('active');
}
function updateNavStatus() {
  const st=Registry.state, lbl=document.getElementById('nav-passport-label'), xpEl=document.getElementById('nav-passport-xp'), dot=document.getElementById('nav-passport-dot');
  if (typeof updateAvatarUI === "function") updateAvatarUI();
  if (st.onboarded) {
    const fac=FACTION_BY_ID.get(st.confirmedFaction);
    if (lbl) lbl.textContent='Passport';
    if (xpEl) xpEl.textContent=`LVL ${Registry.getLevel()} · ${st.xp} XP`;
    if (dot && fac) dot.style.background=fac.color;
  } else {
    if (lbl) lbl.textContent='Join';
    if (xpEl) xpEl.textContent='';
    if (dot) dot.style.background='#fde047';
  }
}

/* --- Unified Passport Hub (Name#Number Onboarding -> Live Dossier) --- */
let pTab='card', pCardFmt='id', pOnbStep=1, pOnbMode='create', pQuizAns=[], pRecResult=null, pShowEdit=false;
function openPassportHub(tab='card') { closeAllDrawers(); pTab=tab; document.getElementById('passport-hub').classList.replace('closed','open'); renderPassportHub(); }
function renderPassportHub() {
  const st=Registry.state, body=document.getElementById('phub-body'), tabsBar=document.getElementById('phub-tabs');
  const titleEl=document.getElementById('phub-title'), subEl=document.getElementById('phub-sub');
  if (!body) return; updateNavStatus();

  if (!st.onboarded) {
    tabsBar.classList.add('hidden');
    titleEl.textContent = `Join Battleworld (${pOnbStep}/3)`;
    subEl.textContent = 'One-Time Setup · Name#Number + Faction';

    const stepper = `<div class="flex items-center gap-1.5 text-[10px] font-mono-tech mb-1">${[
      {n:1,t:'ID'},{n:2,t:'Faction'},{n:3,t:'Mint'}
    ].map((s,i)=>`<div class="flex-1 flex items-center gap-1.5 px-2 py-1.5 rounded-xl border ${pOnbStep===s.n?'bg-emerald-500/20 border-emerald-400/60 text-emerald-200 font-bold':(pOnbStep>s.n?'bg-emerald-500/10 border-emerald-400/30 text-emerald-300':'bg-black/35 border-white/10 text-slate-500')}"><span class="w-4 h-4 rounded-full bg-black/45 flex items-center justify-center text-[9px]">${pOnbStep>s.n?'✓':s.n}</span><span>${s.t}</span></div>`).join('')}</div>`;

    if (pOnbStep === 1) {
      const modeTabs = `<div class="grid grid-cols-2 gap-1 p-1 rounded-xl bg-black/50 border border-white/10 text-[11px] font-semibold">
        <button id="onb-mode-create" class="py-1.5 rounded-lg ${pOnbMode==='create'?'bg-emerald-500/25 text-emerald-100 border border-emerald-400/50':'text-slate-400 hover:text-white'}">Create New ID</button>
        <button id="onb-mode-login" class="py-1.5 rounded-lg ${pOnbMode==='login'?'bg-sky-500/25 text-sky-100 border border-sky-400/50':'text-slate-400 hover:text-white'}">Sign In (PIN)</button>
      </div>`;

      if (pOnbMode === 'login') {
        body.innerHTML = `${modeTabs}
          <div class="ge-card rounded-2xl p-4 space-y-3 border border-sky-400/30">
            <div class="text-sm font-display font-bold text-white">Sign In to Your Passport</div>
            <p class="text-[11px] text-slate-300 leading-relaxed">Already created your <strong class="text-sky-300">Name#Number</strong> on another phone or laptop? Enter your ID &amp; PIN to sync everything here.</p>
            <div class="space-y-1">
              <label class="text-[9.5px] font-mono-tech uppercase text-slate-400">Citizen ID (Name#Number)</label>
              <input id="login-handle" class="w-full bg-black/55 border border-white/15 rounded-xl px-3 py-2 text-xs text-white font-mono-tech outline-none focus:border-sky-400" placeholder="e.g. Blank#1" autocomplete="username" />
            </div>
            <div class="space-y-1">
              <label class="text-[9.5px] font-mono-tech uppercase text-slate-400">Your PIN (4–8 digits)</label>
              <input id="login-pin" type="password" inputmode="numeric" maxlength="8" pattern="\\d*" class="w-full bg-black/55 border border-white/15 rounded-xl px-3 py-2 text-xs text-white font-mono-tech tracking-[0.3em] outline-none focus:border-sky-400" placeholder="••••" autocomplete="current-password" />
            </div>
            <div id="login-status" class="text-[10.5px] min-h-[16px]"></div>
            <button id="btn-login-submit" class="w-full py-2.5 rounded-xl bg-sky-500/85 hover:bg-sky-500 text-slate-950 font-bold text-xs shadow-lg">Sign In &amp; Sync Passport →</button>
            <div class="text-[9.5px] text-slate-400">Protected by PBKDF2 hash &amp; 5-attempt brute-force lockout. No email or Google login required.</div>
          </div>`;
        document.getElementById('onb-mode-create').onclick = () => { pOnbMode='create'; renderPassportHub(); };
        document.getElementById('onb-mode-login').onclick = () => { pOnbMode='login'; renderPassportHub(); };
        const doLogin = async () => {
          const btn = document.getElementById('btn-login-submit'), stEl = document.getElementById('login-status');
          const idVal = document.getElementById('login-handle').value.trim();
          const pinVal = document.getElementById('login-pin').value.trim();
          if (!idVal || !pinVal) { stEl.innerHTML = '<span class="text-rose-300">Enter both your Name#Number ID and PIN.</span>'; return; }
          btn.disabled = true; btn.textContent = 'Verifying...'; stEl.textContent = '';
          const r = await Registry.loginRemote(idVal, pinVal);
          if (!r.ok) {
            btn.disabled = false; btn.textContent = 'Sign In & Sync Passport →';
            stEl.innerHTML = `<span class="text-rose-300">${escapeHTML(r.error || 'Sign in failed.')}</span>`;
            return;
          }
          document.getElementById('quick-chips')?.classList.add('hidden');
          pOnbStep=1; pTab='card'; SFX.playChord();
          showToast(`☁ Welcome back, ${Registry.state.citizenId}!`, true);
          updateNavStatus(); paintFactionHeatmap(textures); updatePinVisuals(); buildEasterEggRelics(); renderMysteryRingsOnGlobe(); renderPassportHub();
        };
        document.getElementById('btn-login-submit').onclick = doLogin;
        document.getElementById('login-pin').addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
        return;
      }

      body.innerHTML = `${modeTabs}${stepper}
        <div class="ge-card rounded-2xl p-4 space-y-3">
          <div class="text-sm font-display font-bold text-white">Step 1 — Claim Your Citizen ID</div>
          <p class="text-[11px] text-slate-300 leading-relaxed">Just like all 136 Canon citizens (<span class="font-mono-tech text-amber-200">GodEmperorDoom#1</span>, <span class="font-mono-tech text-amber-200">MilesMorales#1</span>), claim a globally unique <strong class="text-emerald-300">Name#Number</strong> protected by your PIN.</p>
          <div class="space-y-1">
            <label class="text-[9.5px] font-mono-tech uppercase text-slate-400">Citizen ID (Name#Number)</label>
            <input id="onb-handle" value="${escapeHTML(st.citizenId||'')}" class="w-full bg-black/55 border border-white/15 rounded-xl px-3 py-2 text-xs text-white font-mono-tech outline-none focus:border-emerald-400" placeholder="e.g. Stark#7 or Nova#42" autocomplete="username" />
            <div id="onb-handle-status" class="text-[10.5px] min-h-[16px]"></div>
          </div>
          <div class="space-y-1">
            <label class="text-[9.5px] font-mono-tech uppercase text-slate-400">Secret PIN (4–8 digits, to log in on any device)</label>
            <input id="onb-pin" type="password" inputmode="numeric" maxlength="8" pattern="\\d*" value="${escapeHTML(Registry.getPendingPin())}" class="w-full bg-black/55 border border-white/15 rounded-xl px-3 py-2 text-xs text-white font-mono-tech tracking-[0.3em] outline-none focus:border-emerald-400" placeholder="••••" autocomplete="new-password" />
            <div id="onb-pin-status" class="text-[9.5px] text-slate-400">Keep this PIN — you'll use it on your phone &amp; laptop. No email needed.</div>
          </div>
          <div class="space-y-1">
            <label class="text-[9.5px] font-mono-tech uppercase text-slate-400">Display Name (optional)</label>
            <input id="onb-dname" value="${escapeHTML(st.displayName==='Explorer'?'':st.displayName)}" class="w-full bg-black/55 border border-white/15 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-emerald-400" placeholder="Shown on your card" />
          </div>
          <button id="onb-next-1" class="btn-primary w-full py-2.5 rounded-xl text-white font-bold text-xs">Check &amp; Continue to Faction Quiz →</button>
          <div class="text-[9.5px] text-slate-400">Globally reserved on Cloudflare D1. Nobody else can claim or open your ID.</div>
        </div>`;
      document.getElementById('onb-mode-create').onclick = () => { pOnbMode='create'; renderPassportHub(); };
      document.getElementById('onb-mode-login').onclick = () => { pOnbMode='login'; renderPassportHub(); };
      const hIn = document.getElementById('onb-handle'), hSt = document.getElementById('onb-handle-status');
      const pIn = document.getElementById('onb-pin'), pSt = document.getElementById('onb-pin-status');
      let chkSeq = 0, chkTimer = null;
      const showCheck = (c) => {
        if (!hSt.isConnected) return;
        if (c.status==='available') hSt.innerHTML = `<span class="text-emerald-300 font-semibold">✓ ${escapeHTML(c.display)} is available globally!</span>`;
        else if (c.status==='taken') hSt.innerHTML = `<span class="text-amber-300">${escapeHTML(c.error)}</span> <button id="btn-go-signin" class="underline text-sky-300 font-bold ml-1">Sign In</button> <button id="btn-use-sug" class="underline text-emerald-300 font-bold ml-1">Use ${escapeHTML(c.suggestion)}</button>`;
        else if (c.status==='reserved') hSt.innerHTML = `<span class="text-amber-300">${escapeHTML(c.error)}</span> <button id="btn-use-sug" class="underline text-emerald-300 font-bold ml-1">Use ${escapeHTML(c.suggestion)}</button>`;
        else hSt.innerHTML = `<span class="text-rose-300">${escapeHTML(c.error)}</span>`;
        const sugBtn = document.getElementById('btn-use-sug');
        if (sugBtn) sugBtn.onclick = () => { hIn.value = c.suggestion; liveCheck(true); };
        const siBtn = document.getElementById('btn-go-signin');
        if (siBtn) siBtn.onclick = () => { pOnbMode='login'; renderPassportHub(); setTimeout(()=>{ const li=document.getElementById('login-handle'); if(li) li.value=c.display; },0); };
      };
      const liveCheck = (immediate = false) => {
        const raw = hIn.value.trim(); if (!raw) { hSt.textContent=''; return; }
        const local = Registry.checkAvailability(raw);
        if (!local.ok || local.status==='reserved') { showCheck(local); return; }
        clearTimeout(chkTimer);
        const run = async () => {
          const seq = ++chkSeq;
          hSt.innerHTML = `<span class="text-slate-400">Checking global registry...</span>`;
          const c = await Registry.checkAvailabilityRemote(raw);
          if (seq === chkSeq) showCheck(c);
        };
        if (immediate) run(); else chkTimer = setTimeout(run, 260);
      };
      hIn.oninput = () => liveCheck(false); if (hIn.value.trim()) liveCheck(true);
      document.getElementById('onb-next-1').onclick = async () => {
        const btn = document.getElementById('onb-next-1');
        const pinVal = (pIn.value || '').trim();
        if (!/^\d{4,8}$/.test(pinVal)) {
          pSt.innerHTML = '<span class="text-rose-300 font-semibold">PIN must be 4 to 8 digits (0–9).</span>';
          pIn.focus(); return;
        }
        btn.disabled = true; btn.textContent = 'Checking global availability...';
        const chk = await Registry.checkAvailabilityRemote(hIn.value);
        btn.disabled = false; btn.textContent = 'Check & Continue to Faction Quiz →';
        if (!chk.ok || chk.status !== 'available') { showCheck(chk); showToast(chk.error || 'ID unavailable'); return; }
        const r = Registry.createHandle(hIn.value, document.getElementById('onb-dname').value);
        if (!r.ok) { showCheck(r); showToast(r.error); return; }
        Registry.setPendingPin(pinVal);
        pOnbStep = 2; pQuizAns = []; pRecResult = null; renderPassportHub();
      };
      return;
    }

    if (pOnbStep === 2 && !pRecResult) {
      const qi = pQuizAns.length, q = CITIZEN_QS[qi];
      body.innerHTML = `${stepper}
        <div class="ge-card rounded-2xl p-4 space-y-3">
          <div class="flex justify-between text-[10px] font-mono-tech text-emerald-300"><span>Step 2 — Faction Quiz Q${qi+1}/${CITIZEN_QS.length}</span><span class="text-slate-400">${escapeHTML(q.dim)}</span></div>
          <div class="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden"><div class="h-full bg-gradient-to-r from-emerald-400 to-amber-400" style="width:${(qi/CITIZEN_QS.length)*100}%"></div></div>
          <div class="font-semibold text-white text-[13px] leading-snug">${escapeHTML(q.q)}</div>
          <div class="space-y-2">${q.opts.map((o,i)=>`<button data-onbq="${i}" class="quiz-option w-full text-left p-3 rounded-xl bg-black/45 border border-white/15 text-xs text-slate-100 leading-snug"><span class="text-emerald-300 font-mono-tech font-bold mr-1.5">${escapeHTML(o.k)}.</span>${escapeHTML(o.x)}</button>`).join('')}</div>
          ${qi>0?'<button id="onb-back" class="text-[10.5px] text-slate-400 hover:text-white">← Back</button>':''}
        </div>`;
      body.querySelectorAll('[data-onbq]').forEach(b => b.onclick = () => {
        pQuizAns.push(Number(b.dataset.onbq));
        if (pQuizAns.length >= CITIZEN_QS.length) { pRecResult = scoreCitizenship(pQuizAns); pOnbStep = 3; }
        renderPassportHub();
      });
      const bk = document.getElementById('onb-back'); if (bk) bk.onclick = () => { pQuizAns.pop(); renderPassportHub(); };
      return;
    }

    const rf = pRecResult.faction;
    body.innerHTML = `${stepper}
      <div class="ge-card rounded-2xl p-4 space-y-3 border" style="border-color:${rf.color}88">
        <div class="text-[10px] font-mono-tech uppercase text-amber-300">Step 3 — ${pRecResult.factionFitPct}% Faction Match</div>
        <div class="flex items-center gap-3">${generateFactionEmblemSVG(rf, 44)}<div><div class="font-display text-base font-bold text-white">${escapeHTML(rf.name)}</div><div class="text-[11px] italic text-slate-300">"${escapeHTML(rf.motto)}"</div></div></div>
        <p class="text-[11.5px] text-slate-200 leading-relaxed">${escapeHTML(rf.desc)}</p>
        <div class="rounded-xl p-2.5 bg-black/40 border border-white/10 text-[10.5px] text-slate-300">ID: <strong class="font-mono-tech text-emerald-300">${escapeHTML(st.citizenId)}</strong> · Home: <strong class="text-white">#${pRecResult.domain.num} ${escapeHTML(pRecResult.domain.name)}</strong></div>
        <div class="flex gap-2">
          <button id="onb-confirm" class="btn-primary flex-1 py-2.5 rounded-xl text-white font-bold text-xs">Confirm &amp; Mint Passport (+50 XP)</button>
          <button id="onb-retake" class="px-3 py-2.5 rounded-xl bg-white/10 text-slate-200 text-xs">Retake</button>
        </div>
      </div>`;
    document.getElementById('onb-confirm').onclick = async () => {
      const btn = document.getElementById('onb-confirm');
      btn.disabled = true; btn.textContent = 'Reserving Globally & Minting...';
      Registry.finalizeOnboarding(rf.id, pRecResult.domain.id);
      const pin = Registry.getPendingPin();
      if (pin) {
        const rr = await Registry.registerRemote(pin);
        if (!rr.ok && !rr.offline) {
          btn.disabled = false; btn.textContent = 'Confirm & Mint Passport (+50 XP)';
          showToast(rr.error || 'Could not reserve ID globally.');
          if (rr.code === 'TAKEN') { pOnbStep = 1; pOnbMode = 'login'; renderPassportHub(); }
          return;
        }
      }
      document.getElementById('quick-chips')?.classList.add('hidden');
      pOnbStep=1; pQuizAns=[]; pRecResult=null; pTab='card';
      SFX.playChord(); showToast(`★ Passport Minted & Protected: ${Registry.state.citizenId} (+50 XP)`, true);
      updateNavStatus(); paintFactionHeatmap(textures); updatePinVisuals(); renderPassportHub();
    };
    document.getElementById('onb-retake').onclick = () => { pOnbStep=2; pQuizAns=[]; pRecResult=null; renderPassportHub(); };
    return;
  }

  // Returning citizen — straight to live Passport!
  tabsBar.classList.remove('hidden');
  document.querySelectorAll('[data-ptab]').forEach(x => x.classList.toggle('active', x.dataset.ptab===pTab));
  const tier = Registry.getRarityTier(), fac = FACTION_BY_ID.get(st.confirmedFaction) || FACTIONS[0];
  titleEl.textContent = st.citizenId;
  subEl.textContent = `${tier.label} · ${fac.short}`;

  if (pTab === 'card') {
    const lvl = Registry.getLevel(), xpInLvl = st.xp % 200, xpPct = Math.max(4, Math.round((xpInLvl / 200) * 100));
    const seals = [
      { name:'First Dispatch', icon:'🚀', desc:'Visit 1 realm' },
      { name:'Realm Surveyor', icon:'🧭', desc:'Visit 3 realms' },
      { name:'Perfect Dispatch', icon:'👑', desc:'5/5 Lore Quiz' },
      { name:'World Scholar', icon:'🌍', desc:'5/5 World Quiz' },
      { name:'Relic Master', icon:'💎', desc:'Find 5/5 relics' },
      { name:'Expedition Seal', icon:'◈', desc:'3-stop relay' },
      { name:'Cartographer', icon:'🎯', desc:'Spot on Globe' },
      { name:'Mystery Solver', icon:'🧩', desc:'Daily Mystery' }
    ];
    const frameCls = (CARD_FRAMES.find(f=>f.id===(st.cardFrame||'standard')&&f.unlocked())?.cls)||tier.css;
    body.innerHTML = `
      <div class="rounded-2xl p-3 border border-emerald-400/25 bg-black/45 space-y-2 mb-2.5">
        <div class="grid grid-cols-2 gap-2">
          <div class="rounded-xl bg-black/55 border border-emerald-400/35 px-3 py-2">
            <div class="text-[8.5px] font-mono-tech uppercase text-emerald-300 font-bold">Total XP · Lv ${lvl}</div>
            <div class="font-mono-tech text-base font-bold text-white tabular-nums mt-0.5">⚡ ${Number(st.xp || 0).toLocaleString()}</div>
            <div class="w-full h-1.5 bg-white/10 rounded-full overflow-hidden mt-1.5"><div class="h-full bg-emerald-400 rounded-full" style="width:${xpPct}%"></div></div>
            <div class="text-[8px] font-mono-tech text-slate-400 mt-1">${200 - xpInLvl} XP to Lv ${lvl + 1}</div>
          </div>
          <div class="rounded-xl bg-black/55 border border-amber-400/40 px-3 py-2">
            <div class="text-[8.5px] font-mono-tech uppercase text-amber-300 font-bold">War Currency</div>
            <div class="font-mono-tech text-base font-bold text-amber-200 tabular-nums mt-0.5">◈ ${Number(st.iso8Balance ?? 100).toLocaleString()} Iso-8</div>
            <div class="text-[8px] text-slate-400 mt-1.5 leading-tight">Spend in <strong class="text-amber-200">War Room</strong> to arm blueprints</div>
          </div>
        </div>
      </div>
      <div class="bw-passport-shell ${frameCls}" style="${frameCls?'':'background:linear-gradient(135deg,'+tier.border+','+fac.color+'99,#fbbf24)'}">
        <div class="rounded-[15.5px] bg-[#060d1c] p-2.5 space-y-2.5">
          <div class="flex items-center justify-between gap-2 px-0.5">
            <div class="flex p-0.5 rounded-xl bg-black/55 border border-white/10 text-[9.5px]">
              <button data-pfmt="id" class="px-2.5 py-1 rounded-lg font-semibold transition ${pCardFmt==='id'?'bg-emerald-500/30 text-emerald-100':'text-slate-400'}">ID Card</button>
              <button data-pfmt="story" class="px-2.5 py-1 rounded-lg font-semibold transition ${pCardFmt==='story'?'bg-emerald-500/30 text-emerald-100':'text-slate-400'}">Story 9:16</button>
            </div>
            <button id="btn-toggle-edit-id" class="px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-[10px] font-semibold shrink-0 text-slate-100">⚙ Edit</button>
          </div>
          <div class="rounded-xl overflow-hidden border border-white/12 bg-black/65 shadow-inner flex justify-center">
            <canvas id="phub-card-canvas" class="${pCardFmt==='story'?'max-h-[380px] w-auto':'w-full h-auto'}"></canvas>
          </div>
          <div class="flex items-center gap-1 overflow-x-auto no-scrollbar">${CARD_FRAMES.map(fr=>{ const ok=fr.unlocked(), sel=(st.cardFrame||"standard")===fr.id; return `<button data-setframe="${fr.id}" ${ok?"":"disabled"} class="px-2 py-1 rounded-lg text-[9px] font-mono-tech whitespace-nowrap border ${sel?"bg-emerald-500/25 border-emerald-400 text-emerald-100 font-bold":(ok?"bg-black/45 border-white/15 text-slate-300":"bg-black/25 border-white/5 text-slate-600")}" title="${fr.req}">${ok?"":"🔒 "}${fr.label}</button>`; }).join("")}</div>
          <div class="grid grid-cols-2 gap-2">
            <button id="btn-phub-dl" class="btn-primary py-2.5 rounded-xl text-white font-bold text-[11.5px]">Download PNG</button>
            <button id="btn-phub-share" class="py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-100 font-semibold text-[11.5px]">Share Passport</button>
          </div>
          ${pShowEdit ? `
            <div class="pt-2.5 border-t border-white/10 space-y-2">
              <div class="flex gap-1.5"><input id="edit-dname" value="${escapeHTML(st.displayName)}" class="flex-1 min-w-0 bg-black/55 border border-white/15 rounded-xl px-2.5 py-1.5 text-xs text-white" /><button id="btn-save-dname" class="px-3 py-1.5 rounded-xl bg-emerald-500/25 border border-emerald-400/50 text-emerald-200 text-[10.5px] font-semibold">Save</button></div>
              ${!st.renameUsed ? `<div class="flex gap-1.5"><input id="edit-rename" class="flex-1 min-w-0 bg-black/55 border border-white/15 rounded-xl px-2.5 py-1.5 text-xs text-white font-mono-tech" placeholder="1-time rename Name#Num" /><button id="btn-save-rename" class="px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/45 text-amber-200 text-[10px] font-semibold">Rename</button></div>` : '<div class="text-[9.5px] text-slate-400">Citizen ID is permanently locked.</div>'}
              ${Registry.getToken() ? `
                <div class="grid grid-cols-2 gap-1.5">
                  <input id="edit-pin-cur" type="password" inputmode="numeric" maxlength="8" placeholder="Current PIN" class="bg-black/55 border border-white/15 rounded-xl px-2.5 py-1.5 text-[11px] text-white font-mono-tech" />
                  <input id="edit-pin-new" type="password" inputmode="numeric" maxlength="8" placeholder="New PIN" class="bg-black/55 border border-white/15 rounded-xl px-2.5 py-1.5 text-[11px] text-white font-mono-tech" />
                </div>
                <button id="btn-change-pin" class="w-full py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-200 text-[10px] font-semibold">Update PIN &amp; Sign Out Other Devices</button>
                <div class="grid grid-cols-2 gap-1.5">
                  <button id="btn-sync-now" class="py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 text-[10px] font-semibold">☁ Sync Now</button>
                  <button id="btn-signout" class="py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-slate-200 text-[10px] font-semibold">Sign Out</button>
                </div>` : ''}
              <div class="rounded-xl p-2.5 bg-black/35 border border-white/10 space-y-2">
                <div class="text-[9.5px] font-mono-tech uppercase text-sky-300 font-bold">Alerts &amp; Notifications</div>
                <div id="push-status-box" class="rounded-lg px-2.5 py-1.5 bg-black/50 border border-white/10 text-[10px] text-slate-300 leading-snug">Checking notification status...</div>
                <div class="grid grid-cols-3 gap-1 text-[9.5px]">
                  <label class="flex items-center gap-1 text-slate-200"><input id="pref-upd" type="checkbox" checked class="accent-emerald-400" />Updates</label>
                  <label class="flex items-center gap-1 text-slate-200"><input id="pref-daily" type="checkbox" checked class="accent-emerald-400" />Daily</label>
                  <label class="flex items-center gap-1 text-slate-200"><input id="pref-war" type="checkbox" checked class="accent-emerald-400" />War</label>
                </div>
                <div class="grid grid-cols-2 gap-1.5">
                  <button type="button" id="btn-push-enable-save" class="min-h-[42px] rounded-xl bg-emerald-500/18 hover:bg-emerald-500/28 border border-emerald-400/45 text-emerald-200 text-[10.5px] font-semibold">Enable / Save</button>
                  <button type="button" id="btn-push-test" class="min-h-[42px] rounded-xl bg-sky-500/18 hover:bg-sky-500/28 border border-sky-400/45 text-sky-200 text-[10.5px] font-semibold">Test Alert</button>
                </div>
                <button type="button" id="btn-push-disable" class="w-full py-1.5 rounded-lg bg-white/5 hover:bg-white/12 border border-white/10 text-slate-400 text-[9.5px]">Disable All Alerts</button>
              </div>
              <button id="btn-reset-local-data" class="w-full py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-200 text-[10px] font-semibold">${Registry.getToken()?'Clear Local Cache (Keep Cloud ID)':'Reset Test Data (Keep 136 Canon Only)'}</button>
            </div>` : ''}
        </div>
      </div>

      <div class="space-y-1.5">
        <div class="text-[9.5px] font-mono-tech uppercase text-amber-300 font-bold tracking-wider px-0.5">Seals &amp; Achievements (${st.achievements.length}/8)</div>
        <div class="grid grid-cols-2 gap-1.5">
          ${seals.map(a => { const ok = st.achievements.includes(a.name); return `<div class="rounded-xl p-2 border flex items-center gap-2 ${ok?'bg-amber-500/12 border-amber-400/45':'bg-black/35 border-white/8 opacity-65'}"><span class="text-sm shrink-0">${ok?a.icon:'○'}</span><div class="min-w-0 leading-tight"><div class="text-[10px] font-semibold ${ok?'text-amber-100':'text-slate-300'} truncate">${a.name}</div><div class="text-[8.5px] text-slate-400 truncate">${a.desc}</div></div></div>`; }).join('')}
        </div>
      </div>
      <div class="text-[9px] text-slate-400 text-center">${Registry.getSyncStatus()==='synced'?'☁ Synced globally with Cloudflare D1 · Protected by PIN':(Registry.getSyncStatus()==='syncing'?'☁ Syncing to cloud...':(Registry.getToken()?'☁ Offline cache — will sync when online':'Saved locally in this browser'))} · Unofficial fan project</div>`;
    renderSupremacyCard(document.getElementById('phub-card-canvas'), pCardFmt);
    body.querySelectorAll('[data-setframe]').forEach(b=>b.onclick=()=>{Registry.state.cardFrame=b.dataset.setframe;Registry.save();renderPassportHub();showToast('Card frame updated!');});
    document.getElementById('btn-toggle-edit-id').onclick = () => { pShowEdit=!pShowEdit; renderPassportHub(); };
    if (pShowEdit) {
      document.getElementById('btn-save-dname').onclick = () => { st.displayName=(document.getElementById('edit-dname').value||'').trim().slice(0,24)||'Explorer'; Registry.save(); showToast('Saved.'); renderPassportHub(); };
      const rn=document.getElementById('edit-rename'); if(rn) document.getElementById('btn-save-rename').onclick=async()=>{ const r=await Registry.renameRemote(rn.value); showToast(r.ok?`Renamed to ${r.display}`:r.error); renderPassportHub(); };
      const cp=document.getElementById('btn-change-pin'); if(cp) cp.onclick=async()=>{ const r=await Registry.changePinRemote(document.getElementById('edit-pin-cur').value,document.getElementById('edit-pin-new').value); showToast(r.ok?'PIN updated & other devices signed out.':(r.error||'Failed')); if(r.ok){document.getElementById('edit-pin-cur').value='';document.getElementById('edit-pin-new').value='';} };
      const sy=document.getElementById('btn-sync-now'); if(sy) sy.onclick=async()=>{ showToast('Syncing...'); await Registry.pushStateNow(); await Registry.hydrateFromCloud(); updateNavStatus(); renderPassportHub(); showToast('☁ Synced!'); };
      const so=document.getElementById('btn-signout'); if(so) so.onclick=async()=>{ await Registry.logoutRemote(); pOnbStep=1; pOnbMode='login'; pShowEdit=false; updateNavStatus(); paintFactionHeatmap(textures); updatePinVisuals(); renderPassportHub(); showToast('Signed out of this device.'); };
      const rst=document.getElementById('btn-reset-local-data'); if(rst) rst.onclick=async()=>{ if(!confirm(Registry.getToken()?'Clear local session on this device? Your cloud ID stays safe and you can sign back in with your PIN.':'Reset your citizen ID, XP, stamps, notes, and quiz progress back to the 136 Canon citizens?')) return; if(Registry.getToken()){ await Registry.logoutRemote(); } else { Registry.resetAllData(); } pOnbStep=1; pOnbMode='create'; pQuizAns=[]; pRecResult=null; pShowEdit=false; pTab='card'; updateNavStatus(); paintFactionHeatmap(textures); updatePinVisuals(); buildEasterEggRelics(); renderMysteryRingsOnGlobe(); renderPassportHub(); showToast('Local state cleared.'); };
      const setPushBox = (msg, tone = 'slate') => {
        const bx = document.getElementById('push-status-box');
        if (!bx) return;
        bx.textContent = msg;
        bx.className = `rounded-lg px-2.5 py-1.5 bg-black/50 border text-[10px] leading-snug ${tone==='ok'?'border-emerald-400/45 text-emerald-200':tone==='err'?'border-rose-400/45 text-rose-200':tone==='warn'?'border-amber-400/45 text-amber-200':'border-white/10 text-slate-300'}`;
      };
      getPushStatus().then(ps => setPushBox(ps.label, ps.subscribed ? 'ok' : (ps.permission === 'denied' || ps.iosA2hs ? 'warn' : 'slate'))).catch(() => {});
      const pSave=document.getElementById('btn-push-enable-save'); if(pSave) pSave.onclick=async()=>{ setPushBox('Registering alerts...'); const prefs={ updates:!!document.getElementById('pref-upd')?.checked, daily:!!document.getElementById('pref-daily')?.checked, warAlerts:!!document.getElementById('pref-war')?.checked }; const r=await subscribeToWebPush(prefs); if(r.ok){ setPushBox(`✓ ${r.reason}`, 'ok'); showToast('Alerts enabled & saved!'); } else { setPushBox(`⚠ ${r.reason || r.error || 'Could not enable alerts.'}`, 'warn'); showToast(r.reason || 'Alerts blocked'); } };
      const pTest=document.getElementById('btn-push-test'); if(pTest) pTest.onclick=async()=>{ setPushBox('Sending test alert...'); const r=await sendTestPush(); if(r.ok){ setPushBox(`✓ ${r.message}`, 'ok'); showToast('Test alert sent!'); } else { setPushBox(`⚠ ${r.error || 'Test alert failed.'}`, 'err'); showToast(r.error || 'Test alert failed'); } };
      const pDis=document.getElementById('btn-push-disable'); if(pDis) pDis.onclick=async()=>{ await unsubscribeWebPush(); setPushBox('All alerts disabled.', 'slate'); showToast('Alerts disabled.'); };
    }
    body.querySelectorAll('[data-pfmt]').forEach(b=>b.onclick=()=>{pCardFmt=b.dataset.pfmt;renderPassportHub();});
    document.getElementById('btn-phub-dl').onclick=()=>{ const a=document.createElement('a'); a.download=`battleworld-${st.citizenId.replace('#','_')}-${pCardFmt}.png`; a.href=document.getElementById('phub-card-canvas').toDataURL('image/png'); a.click(); showToast('PNG downloaded!'); };
    document.getElementById('btn-phub-share').onclick=async()=>{
      const cv=document.getElementById('phub-card-canvas');
      try {
        const blob=await new Promise(r=>cv.toBlob(r,'image/png'));
        if(navigator.canShare&&blob){const file=new File([blob],`battleworld-${pCardFmt}.png`,{type:'image/png'}); if(navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'Battleworld Passport'}); return;}}
        await navigator.clipboard.writeText(`Battleworld ${st.citizenId} · ${fac.short} · LVL ${Registry.getLevel()} · ${st.relics.length}/5 Relics · ${st.passportStamps.length}/44 Stamps`);
        showToast('Stats copied to clipboard!');
      } catch(e){ showToast('Use Download PNG to save your card.'); }
    };
    return;
  }

  if (pTab === 'cards') {
    const aln = Registry.getAlignmentLabel(), lPct = Math.round(((st.loyaltyScore || 0) + 100) / 2);
    const d = Registry.ensureDay();
    body.innerHTML = `
      <div class="ge-card rounded-2xl p-3 space-y-2">
        <div class="flex justify-between items-center text-[10px] font-mono-tech"><span class="text-amber-300 font-bold uppercase">Alignment</span><span style="color:${aln.color}" class="font-bold">${aln.label}</span></div>
        <div class="w-full h-2 rounded-full bg-gradient-to-r from-rose-500/40 via-amber-400/30 to-emerald-500/40 relative overflow-hidden">
          <div class="w-2.5 h-2.5 rounded-full bg-white shadow absolute top-1/2 -translate-y-1/2 -ml-1" style="left:${lPct}%"></div>
        </div>
        <div class="flex justify-between text-[8.5px] font-mono-tech text-slate-400"><span>← Secret Rebel</span><span>Doom’s Hand →</span></div>
      </div>
      <div class="ge-card rounded-2xl p-3 space-y-1.5">
        <div class="text-[9.5px] font-mono-tech uppercase text-cyan-300 font-bold">Today’s 3-Min Loop</div>
        <div class="grid grid-cols-3 gap-1.5 text-[9.5px] text-center">
          <button id="btn-loop-myst" class="p-2 rounded-xl border ${d.mystery?.won?'bg-emerald-500/20 border-emerald-400/50 text-emerald-200':'bg-black/45 border-white/10 text-slate-200'}">${d.mystery?.won?'✓':'🎯'} Mystery</button>
          <button id="btn-loop-dil" class="p-2 rounded-xl border ${d.dilemmaDone?'bg-emerald-500/20 border-emerald-400/50 text-emerald-200':'bg-black/45 border-white/10 text-slate-200'}">${d.dilemmaDone?'✓':'⚖'} Dilemma</button>
          <button id="btn-loop-chr" class="p-2 rounded-xl border ${Object.keys(st.chronicleChoices||{}).length?'bg-emerald-500/20 border-emerald-400/50 text-emerald-200':'bg-black/45 border-white/10 text-slate-200'}">${Object.keys(st.chronicleChoices||{}).length?'✓':'▶'} Story</button>
        </div>
      </div>
      <div class="space-y-2.5">
        ${renderRelicVaultMarkup(st.relics)}
        <div class="text-[9.5px] font-mono-tech uppercase text-violet-300 font-bold pt-1">Canon Card Binder (${(st.collectedCards||[]).length}/${COLLECTIBLE_CARDS.length})</div>
        ${renderBinderMarkup(st.collectedCards)}
      </div>
      <div class="space-y-1.5">
        <div class="text-[9.5px] font-mono-tech uppercase text-emerald-300 font-bold">Road to Secret Wars Track (${st.xp} XP)</div>
        ${REWARD_TRACK.map(r => {
          const ok = st.xp >= r.xp;
          return `<div class="rounded-xl px-2.5 py-2 border flex justify-between items-center text-[10px] ${ok?'bg-emerald-500/12 border-emerald-400/45':'bg-black/35 border-white/8 text-slate-500'}"><div><strong class="${ok?'text-emerald-200':'text-slate-400'}">${ok?'✓':'○'} ${r.label}</strong><div class="text-[9px] text-slate-400">${r.unlock}</div></div><span class="font-mono-tech ${ok?'text-amber-300':'text-slate-500'}">${r.xp} XP</span></div>`;
        }).join('')}
      </div>`;
    document.getElementById('btn-loop-myst').onclick=()=>{ closeAllDrawers(); openQuizModal('mystery'); };
    document.getElementById('btn-loop-dil').onclick=()=>{ closeAllDrawers(); openDilemmaModal(); };
    document.getElementById('btn-loop-chr').onclick=()=>{ closeAllDrawers(); openChronicle(); };
    body.querySelectorAll('[data-cardfly]').forEach(b=>b.onclick=()=>{ const dm=DOMAIN_BY_ID.get(b.dataset.cardfly); if(dm){ closeAllDrawers(); selectDomain(dm,true); } });
    return;
  }

  if (pTab === 'stamps') {
    const icon={alpine:'🏔',desert:'🏜',jungle:'🌴',urban:'🏙',gamma:'🌋'};
    body.innerHTML=`<div class="flex justify-between text-[10px] font-mono-tech text-slate-300"><span>OFFICIAL VISA STAMP PAGES</span><span class="text-emerald-300 font-bold">${st.passportStamps.length} / 44 INKED</span></div><div class="grid grid-cols-2 gap-2">${DOMAINS.map(d=>{const ok=st.passportStamps.includes(d.id); return `<button data-stampfly="${d.id}" class="bw-visa-stamp text-left ${ok?'inked text-emerald-100':'text-slate-400'}"><div class="flex justify-between text-[8.5px] font-mono-tech"><span>${icon[d.biome]||'✦'} ENTRY #${d.num}</span><span class="${ok?'text-emerald-300 font-bold':'text-slate-500'}">${ok?'APPROVED':'OPEN'}</span></div><div class="font-display font-bold text-[11px] truncate text-white mt-0.5">${escapeHTML(d.name)}</div><div class="text-[7.5px] font-mono-tech text-slate-400 uppercase mt-0.5">${ok?'EARTH-15513 · '+d.zone.toUpperCase():'TAP TO VISIT & STAMP'}</div></button>`;}).join('')}</div>`;
    body.querySelectorAll('[data-stampfly]').forEach(b=>b.onclick=()=>{const d=DOMAIN_BY_ID.get(b.dataset.stampfly); if(d) selectDomain(d,true);});
    return;
  }
  if (pTab === 'relics') {
    const d=Registry.ensureDay(), list=getAllActiveArtifacts();
    const expVis = Array.isArray(d.expeditionVisited) ? d.expeditionVisited : [];
    const misDone = Array.isArray(d.missionsCompleted) ? d.missionsCompleted : [];
    const visRealms = Array.isArray(d.visitedRealms) ? d.visitedRealms : [];
    body.innerHTML=`<div class="text-[10px] font-mono-tech uppercase text-purple-300 font-bold">5 Relics + Daily Anomaly</div><div class="space-y-1.5">${list.map((eg,i)=>{const own=eg.isDaily?st.dailyAnomalies.includes(eg.id):st.relics.includes(eg.id); return `<div class="ge-card rounded-xl p-2.5 flex items-center justify-between gap-2 ${own?'border border-emerald-400/45':''}"><div class="flex items-center gap-2 min-w-0"><span class="w-3.5 h-3.5 rounded-full shrink-0" style="background:${own?eg.color:'rgba(255,255,255,0.12)'};border:2px solid ${own?'#fff':'rgba(255,255,255,0.25)'}"></span><div class="min-w-0"><div class="font-semibold text-white text-[11px] truncate">${eg.isDaily?'[DAILY] ':''}${escapeHTML(eg.name)}</div><div class="text-[9.5px] text-slate-400 truncate">${escapeHTML(eg.hint)}</div></div></div><button data-track="${i}" class="px-2 py-1 rounded-lg bg-purple-500/20 border border-purple-400/40 text-purple-200 text-[10px] font-semibold shrink-0">${own?'Found':'Radar'}</button></div>`;}).join('')}</div>
    <div class="text-[10px] font-mono-tech uppercase text-emerald-300 font-bold pt-2">Daily Tasks</div>
    <div class="space-y-1.5">${[
      {t:'Realm Visitor',desc:'Visit 1 realm today',xp:50,done:misDone.includes('realm_visitor')},
      {t:'World Surveyor',desc:`Visit 3 distinct realms (${visRealms.length}/3)`,xp:120,done:misDone.includes('world_surveyor')},
      {t:'Lore Explorer',desc:'Click Read Full Lore in any realm',xp:60,done:misDone.includes('lore_explorer')},
      {t:'Daily Expedition',desc:`Complete 3-stop Expedition (${expVis.length}/3)`,xp:150,done:Boolean(d.expeditionDone)}
    ].map(m=>`<div class="ge-card rounded-xl p-2.5 flex justify-between items-center"><div><div class="font-semibold text-white text-[11px]">${m.done?'✓':'○'} ${m.t}</div><div class="text-[9.5px] text-slate-400">${m.desc}</div></div><span class="font-mono-tech text-[10px] px-2 py-0.5 rounded ${m.done?'bg-emerald-500/20 text-emerald-300':'bg-white/5 text-slate-300'}">+${m.xp}</span></div>`).join('')}</div>`;
    body.querySelectorAll('[data-track]').forEach(b=>b.onclick=()=>{
      radarTargetIdx=Number(b.dataset.track); radarActive=true; document.getElementById('radar-bar').classList.remove('hidden');
      const eg=getAllActiveArtifacts()[radarTargetIdx]; if(eg.sub) setSubterranean(true);
      closeAllDrawers(); const dm=DOMAIN_BY_ID.get(eg.domain); if(dm) flyToDomain(dm,1.9);
    });
    return;
  }
  pTab = 'card'; renderPassportHub();
}

/* --- Daily Expedition UI --- */
function openExpeditionCard() {
  closeAllDrawers();
  const day=Registry.utcDayKey(), exp=getDailyExpedition(day), d=Registry.ensureDay(day);
  document.getElementById('exp-title').textContent = exp.title;
  document.getElementById('exp-story').textContent = exp.story;
  document.getElementById('exp-stops').innerHTML = exp.stops.map((s,i) => {
    const done = d.expeditionVisited.includes(s.id);
    return `<button data-expfly="${s.id}" class="text-left p-2 rounded-xl border transition ${done?'bg-emerald-500/20 border-emerald-400/60':'bg-black/45 border-white/15 hover:border-rose-400/50'}"><div class="text-[9px] font-mono-tech ${done?'text-emerald-300':'text-rose-300'}">STOP ${i+1} ${done?'✓':''}</div><div class="font-semibold text-[10.5px] text-white truncate">${escapeHTML(s.name)}</div></button>`;
  }).join('');
  document.getElementById('exp-status').textContent = d.expeditionDone ? '★ COMPLETE! Expedition Seal stamped onto your Passport (+150 XP).' : `Progress: ${d.expeditionVisited.length}/3 stops · Reward: +150 XP & Expedition Seal`;
  document.querySelectorAll('[data-expfly]').forEach(b => b.onclick = () => { const dm=DOMAIN_BY_ID.get(b.dataset.expfly); if(dm) selectDomain(dm,true); });
  drawExpeditionArcs(); expArcGroup.visible = true;
  document.getElementById('expedition-card').classList.remove('hidden');
}

/* --- Dual-Track Quiz Modal (Combo + 50/50 + Hint + Timer + Spot-on-Globe!) --- */
let qTrack='marvel', qTimerEnabled=false, qTimerInt=null, qSecLeft=15;
function stopQTimer(){ if(qTimerInt){clearInterval(qTimerInt);qTimerInt=null;} }
function openQuizModal(track='marvel') {
  qTrack=track; document.getElementById('quiz-modal').classList.remove('hidden');
  document.querySelectorAll('[data-qtrack]').forEach(x=>x.classList.toggle('active',x.dataset.qtrack===track));
  renderQuizBody();
}
function renderQuizBody() {
  stopQTimer();
  document.querySelectorAll('[data-qtrack]').forEach(x=>x.classList.toggle('active',x.dataset.qtrack===qTrack));
  const body=document.getElementById('quiz-body'), day=Registry.utcDayKey(), d=Registry.ensureDay(day);
  if (qTrack === 'mystery') {
    const m = d.mystery, target = DOMAIN_BY_ID.get(m.targetId) || DOMAINS[0];
    const guesses = [...(m.guesses || [])].reverse();
    const emojiGrid = (m.guesses || []).map(g => g.emoji).join('');
    body.innerHTML = `
      <div class="rounded-2xl p-4 border border-rose-400/35 bg-gradient-to-br from-rose-500/15 via-slate-900/60 to-sky-500/12 space-y-2">
        <div class="flex items-center justify-between gap-2">
          <div>
            <div class="text-[9.5px] font-mono-tech uppercase text-rose-300 font-bold">Battleworld Globle · ${day} UTC</div>
            <div class="font-display text-base font-bold text-white">Daily Mystery Realm</div>
          </div>
          <div class="text-right font-mono-tech text-[10px]">
            <div class="text-amber-300 font-bold">${Registry.state.mysteryStreak||0}d Streak</div>
            <div class="text-slate-400">${Registry.state.mysteryWins||0} Wins</div>
          </div>
        </div>
        <p class="text-[11px] text-slate-300">Guess today's hidden realm! Every guess lights up a hot/cold ring on the 3D globe and shows exact distance + compass arrow.</p>
      </div>
      ${m.won ? `
        <div class="rounded-2xl p-4 border border-emerald-400/55 bg-emerald-500/15 text-center space-y-2">
          <div class="text-2xl">🎉</div>
          <div class="font-display text-lg font-bold text-white">${escapeHTML(target.name)}</div>
          <div class="text-xs text-emerald-200">Solved in <strong>${m.guesses.length}</strong> guess${m.guesses.length===1?'':'es'} (+140 XP · Mystery Solver)</div>
          <div class="text-xl tracking-widest py-1">${emojiGrid}</div>
          <div class="grid grid-cols-2 gap-2">
            <button id="btn-myst-share" class="btn-primary py-2 rounded-xl text-white font-bold text-[11px]">Copy Spoiler-Free Grid</button>
            <button id="btn-myst-fly" class="py-2 rounded-xl bg-white/10 border border-white/15 text-white font-semibold text-[11px]">Fly to Realm →</button>
          </div>
        </div>` : `
        <div class="flex gap-2">
          <select id="myst-select" class="flex-1 min-w-0 bg-black/55 border border-white/15 focus:border-emerald-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none">
            <option value="">Choose a realm to guess...</option>
            ${DOMAINS.filter(dm=>!m.guesses.some(g=>g.domainId===dm.id)).sort((a,b)=>a.name.localeCompare(b.name)).map(dm=>`<option value="${dm.id}">#${dm.num} ${escapeHTML(dm.name)} (${dm.zone})</option>`).join('')}
          </select>
          <button id="btn-myst-guess" class="btn-primary px-4 py-2.5 rounded-xl text-white font-bold text-xs shrink-0">Guess</button>
        </div>`}
      <div class="space-y-1.5 max-h-56 overflow-y-auto pr-1">
        ${guesses.length ? guesses.map(g => `<div class="rounded-xl px-3 py-2 border flex items-center justify-between gap-2 text-[11px]" style="border-color:${g.hex}66;background:${g.hex}18"><div class="flex items-center gap-2 min-w-0"><span class="text-sm">${g.emoji}</span><span class="font-semibold text-white truncate">${escapeHTML(g.name)}</span></div><div class="flex items-center gap-2 font-mono-tech text-[10px] shrink-0"><span style="color:${g.hex}" class="font-bold">${g.label}</span><span class="text-slate-300">${g.km.toLocaleString()} km</span><span class="text-white font-bold">${g.dir}</span></div></div>`).join('') : '<div class="text-center text-[11px] text-slate-500 py-4">No guesses yet — try Doomstadt, Manhattan, or Deadlands!</div>'}
      </div>`;
    if (m.won) {
      document.getElementById('btn-myst-share').onclick = async () => {
        const txt = `Battleworld Mystery (${day}) — ${m.guesses.length} guess${m.guesses.length===1?'':'es'}\n${emojiGrid}`;
        try { await navigator.clipboard.writeText(txt); showToast('Spoiler-free grid copied!'); } catch (e) { showToast(txt); }
      };
      document.getElementById('btn-myst-fly').onclick = () => { document.getElementById('quiz-modal').classList.add('hidden'); selectDomain(target, true); };
    } else {
      document.getElementById('btn-myst-guess').onclick = () => {
        const val = document.getElementById('myst-select').value; if (!val) return;
        const r = Registry.submitMysteryGuess(val);
        renderMysteryRingsOnGlobe();
        if (r.won) { SFX.playChord(); showToast(`★ Mystery Solved! +140 XP`, true); }
        else { SFX.playSelect(); const gd = DOMAIN_BY_ID.get(val); if (gd) flyToDomain(gd, 2.35); }
        updateNavStatus(); renderQuizBody();
      };
    }
    return;
  }
  const slot=qTrack==='world'?d.world:d.intel, bank=qTrack==='world'?INTEL_WORLD_BANK:INTEL_MARVEL_BANK;
  const spotObj = SPOT_CHALLENGES.find(s => s.domainId === d.spotDomainId) || SPOT_CHALLENGES[0];

  if (slot.status === 'completed') {
    const rightCnt = slot.answers.filter(a=>a.correct).length;
    const grade = rightCnt===5 ? {g:'S',col:'#fde047',bg:'from-amber-500/30 to-emerald-500/20',msg:'Flawless Dispatch!'}
      : rightCnt>=4 ? {g:'A',col:'#34d399',bg:'from-emerald-500/25 to-sky-500/20',msg:'Strong Intel Run!'}
      : rightCnt>=3 ? {g:'B',col:'#38bdf8',bg:'from-sky-500/25 to-indigo-500/20',msg:'Solid Reconnaissance'}
      : {g:'C',col:'#cbd5e1',bg:'from-slate-600/25 to-slate-800/20',msg:'Keep Exploring!'};
    body.innerHTML = `
      <div class="rounded-2xl p-4 border border-white/15 bg-gradient-to-br ${grade.bg} flex items-center gap-4">
        <div class="w-16 h-16 rounded-2xl bg-black/45 border-2 flex flex-col items-center justify-center shrink-0" style="border-color:${grade.col}">
          <span class="font-display text-2xl font-bold leading-none" style="color:${grade.col}">${grade.g}</span>
          <span class="text-[9px] font-mono-tech text-slate-300 mt-0.5">${rightCnt}/5</span>
        </div>
        <div class="min-w-0 flex-1">
          <div class="text-[9.5px] font-mono-tech uppercase text-emerald-300">${day} UTC · Completed</div>
          <div class="font-display text-xl font-bold text-white tabular-nums">${slot.score} pts</div>
          <div class="text-[11px] text-slate-200">${grade.msg} · Max Combo <strong class="text-amber-300">${slot.maxCombo||0}×</strong></div>
        </div>
      </div>
      ${!d.spotDone ? `<button id="btn-launch-spot" class="w-full py-3 rounded-2xl bg-gradient-to-r from-sky-500/25 to-emerald-500/25 border border-sky-400/55 hover:border-sky-300 text-sky-100 font-bold text-xs shadow-lg">🎯 Bonus Round: Spot It on the Globe (+120 XP) →</button>` : `<div class="ge-card rounded-xl p-2.5 text-[11px] ${d.spotCorrect?'text-emerald-300':'text-slate-400'}">Globe Spot Bonus: ${d.spotCorrect?'✓ Nailed it (+120 XP)!':'Attempted today.'}</div>`}
      <button id="btn-new-quiz-round" class="btn-primary w-full min-h-[44px] py-2.5 rounded-2xl text-white font-bold text-xs shadow-lg">↻ Play 5 Brand-New Questions (${(() => { const p = getSeenProgress(qTrack==='world'?'world':'intel'); return `${p.seenCount}/${p.total} explored`; })()})</button>
      <div class="space-y-1.5">${slot.qIds.map((qId,i)=>{const qo=bank.find(x=>x.id===qId), ans=slot.answers.find(a=>a.qId===qId), ok=!!ans?.correct; return `<div class="rounded-xl p-2.5 border ${ok?'bg-emerald-500/10 border-emerald-400/35':'bg-rose-500/10 border-rose-400/35'}"><div class="flex justify-between text-[10px] font-mono-tech"><span class="${ok?'text-emerald-300':'text-rose-300'} font-bold">Q${i+1} · ${ok?`✓ +${ans.pts}`:'✗ 0'}</span><span class="text-slate-300 truncate ml-2">${escapeHTML(qo?.opts[qo.ans]||'')}</span></div><div class="text-[11px] text-white mt-0.5">${escapeHTML(qo?.q||'')}</div></div>`;}).join('')}</div>`;
    const newRndBtn = document.getElementById('btn-new-quiz-round');
    if (newRndBtn) newRndBtn.onclick = () => { Registry.startNewQuizRound(qTrack==='world'?'world':'intel'); renderQuizBody(); };
    const spBtn = document.getElementById('btn-launch-spot');
    if (spBtn) spBtn.onclick = () => { document.getElementById('quiz-modal').classList.add('hidden'); spotModeActive=true; document.getElementById('spot-prompt').textContent=spotObj.prompt; document.getElementById('spot-banner').classList.remove('hidden'); };
    return;
  }

  const dispIdx = slot.awaitingNext ? Math.max(0, slot.answers.length-1) : slot.currentIdx;
  const qObj = bank.find(x=>x.id===slot.qIds[dispIdx]);
  const saved = slot.answers.find(a=>a.qId===qObj.id);
  const locked = Boolean(slot.awaitingNext && saved);
  const isLast = dispIdx >= slot.qIds.length - 1;
  const shuf = getShuffledQuizView(qObj);
  const combo = slot.combo || 0;
  const letters = ['A','B','C','D'];
  qSecLeft = 15;

  body.innerHTML = `
    <div class="space-y-2.5">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-1.5 flex-1">
          ${[0,1,2,3,4].map(i=>{
            const a = slot.answers[i];
            const cls = a ? (a.correct ? 'bg-emerald-400' : 'bg-rose-400') : (i===dispIdx ? 'bg-sky-400 shadow-[0_0_8px_#38bdf8]' : 'bg-white/15');
            return `<div class="q-step-dot ${cls}"></div>`;
          }).join('')}
        </div>
        <span class="font-mono-tech text-[10px] text-slate-300 shrink-0 tabular-nums">Q${dispIdx+1}/5</span>
      </div>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-1.5">
          <span class="px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-400/35 font-mono-tech text-[10px] font-bold text-emerald-200 tabular-nums">Score ${slot.score}</span>
          ${combo>=2?`<span class="px-2 py-0.5 rounded-lg bg-amber-500/20 border border-amber-400/45 text-amber-300 font-mono-tech text-[10px] font-bold">🔥 ${combo>=3?'2×':'1.5×'}</span>`:''}
          ${qTimerEnabled&&!locked?`<span id="q-timer-val" class="px-2 py-0.5 rounded-lg bg-sky-500/15 border border-sky-400/40 text-sky-300 font-mono-tech text-[10px] font-bold tabular-nums">⏱ 15s</span>`:''}
        </div>
        ${!locked ? `
          <div class="flex gap-1.5">
            <button id="btn-ll-fifty" ${d.lifelines.fifty?'disabled':''} class="px-2.5 py-1 rounded-xl border text-[10px] font-semibold ${d.lifelines.fifty?'border-white/5 text-slate-500 bg-black/25':'border-amber-400/45 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'}">50/50${d.lifelines.fifty?' ✓':''}</button>
            <button id="btn-ll-hint" ${d.lifelines.hint?'disabled':''} class="px-2.5 py-1 rounded-xl border text-[10px] font-semibold ${d.lifelines.hint?'border-white/5 text-slate-500 bg-black/25':'border-sky-400/45 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25'}">💡 Hint${d.lifelines.hint?' ✓':''}</button>
            ${!d.spotDone?`<button id="btn-launch-spot-mid" class="px-2.5 py-1 rounded-xl border border-emerald-400/45 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25 text-[10px] font-semibold">🎯 Spot</button>`:''}
          </div>` : ''}
      </div>
    </div>
    <div id="q-hint-box" class="hidden rounded-2xl p-3 bg-sky-500/12 border border-sky-400/40 text-[11.5px] text-sky-100 leading-snug"></div>
    <div class="rounded-2xl p-4 sm:p-5 bg-white/[0.03] border border-white/10 space-y-3.5 shadow-inner">
      <div class="font-display font-bold text-white text-[15px] sm:text-base leading-snug">${escapeHTML(qObj.q)}</div>
      <div class="space-y-2">${shuf.shuffledOpts.map((o,si)=>{ const i = qObj.opts.indexOf(o);
        const hidden = (slot.hiddenOpts||[]).includes(i);
        let cls='bg-black/45 border-white/12 text-slate-100';
        let badgeCls='bg-white/10 text-sky-200 border-white/15';
        if(locked){
          if(i===qObj.ans){ cls='bg-emerald-500/22 border-emerald-400 text-emerald-50 font-semibold'; badgeCls='bg-emerald-400 text-slate-950 border-emerald-300'; }
          else if(i===saved.choiceIdx){ cls='bg-rose-500/22 border-rose-400 text-rose-100'; badgeCls='bg-rose-400 text-slate-950 border-rose-300'; }
          else { cls='bg-black/25 border-white/5 text-slate-500'; badgeCls='bg-white/5 text-slate-600 border-white/5'; }
        } else if(hidden) {
          cls='opacity-35 pointer-events-none bg-black/20 border-dashed border-white/10 text-slate-500 line-through';
          badgeCls='bg-white/5 text-slate-600 border-white/10';
        }
        return `<button data-qans="${i}" ${locked||hidden?'disabled':''} class="${locked||hidden?'':'quiz-opt-card'} w-full text-left p-2.5 sm:p-3 rounded-2xl border text-xs sm:text-[13px] flex items-center gap-3 ${cls}"><span class="w-7 h-7 rounded-xl border font-mono-tech font-bold text-[11px] flex items-center justify-center shrink-0 ${badgeCls}">${letters[si]}</span><span class="leading-snug">${escapeHTML(o)}</span></button>`;
      }).join('')}</div>
      ${locked?`<div class="rounded-2xl p-3.5 border ${saved.correct?'bg-emerald-500/12 border-emerald-400/45 text-emerald-100':'bg-rose-500/12 border-rose-400/45 text-rose-100'} text-[11.5px] leading-relaxed"><div class="font-bold">${saved.correct?`✓ Spot on! (+${saved.pts} pts)`:'✗ Not quite (0 pts)'}</div><div class="text-slate-200 mt-0.5">${escapeHTML(qObj.exp)}</div></div><button id="btn-quiz-next" class="btn-primary w-full py-2.5 rounded-2xl text-white font-bold text-xs shadow-lg">${isLast?'See Final Score →':'Next Question →'}</button>`:''}
    </div>`;

  if (!locked) {
    if (qTimerEnabled) {
      qTimerInt = setInterval(() => {
        qSecLeft--; const tv=document.getElementById('q-timer-val'); if(tv) tv.textContent=`⏱ ${Math.max(0,qSecLeft)}s`;
        if (qSecLeft <= 0) { stopQTimer(); Registry.submitQuiz(qTrack, -1, false); renderQuizBody(); }
      }, 1000);
    }
    body.querySelectorAll('[data-qans]').forEach(b=>b.onclick=()=>{
      const bonus = qTimerEnabled && qSecLeft >= 8; stopQTimer();
      Registry.submitQuiz(qTrack, Number(b.dataset.qans), bonus); SFX.playSelect(); renderQuizBody();
    });
    const ff=document.getElementById('btn-ll-fifty'); if(ff) ff.onclick=()=>{ Registry.useLifeline(qTrack,'fifty'); renderQuizBody(); };
    const hh=document.getElementById('btn-ll-hint'); if(hh) hh.onclick=()=>{ const r=Registry.useLifeline(qTrack,'hint'); if(r.ok){ const hb=document.getElementById('q-hint-box'); hb.textContent='💡 Hint: '+r.hint; hb.classList.remove('hidden'); hh.disabled=true; } };
    const sm=document.getElementById('btn-launch-spot-mid'); if(sm) sm.onclick=()=>{ stopQTimer(); document.getElementById('quiz-modal').classList.add('hidden'); spotModeActive=true; document.getElementById('spot-prompt').textContent=spotObj.prompt; document.getElementById('spot-banner').classList.remove('hidden'); };
  } else {
    document.getElementById('btn-quiz-next').onclick=()=>{
      const u=Registry.advanceQuiz(qTrack);
      if(u.status==='completed'){ showToast(u.answers.every(a=>a.correct)?'★ Perfect Quiz! Seal unlocked!':'★ Quiz Complete!', true); SFX.playChord(); }
      updateNavStatus(); renderQuizBody();
    };
  }
}

/* --- Find My Hometown on Battleworld (Ancient Earth Hook!) --- */
function findDomainForEarthCoords(lat, lon) {
  let best = DOMAINS[0], bestKm = Infinity;
  DOMAINS.forEach(d => {
    const km = haversineKm(lat, lon, d.earthLat, d.earthLon);
    if (km < bestKm) { bestKm = km; best = d; }
  });
  return { domain: best, twinKm: bestKm, shieldKm: haversineKm(best.lat, best.lon, SHIELD_LAT, best.lon) };
}
function openHometownModal() {
  const modal = document.getElementById('hometown-modal');
  const chips = document.getElementById('hometown-chips');
  if (chips && !chips.dataset.init) {
    chips.dataset.init = '1';
    chips.innerHTML = ['Mumbai','New York','London','Tokyo','Cairo','Sydney','Rio de Janeiro','Paris'].map(c =>
      `<button data-hcity="${c}" class="px-2.5 py-1 rounded-full bg-white/10 hover:bg-cyan-500/20 border border-white/10 hover:border-cyan-400/50 text-[10.5px] text-slate-200">${c}</button>`
    ).join('');
    chips.querySelectorAll('[data-hcity]').forEach(b => b.onclick = () => {
      document.getElementById('hometown-input').value = b.dataset.hcity;
      resolveHometown(b.dataset.hcity);
    });
  }
  modal.classList.remove('hidden');
}
async function resolveHometown(query) {
  const q = (query || '').trim(); if (!q) return;
  const out = document.getElementById('hometown-result');
  out.classList.remove('hidden');
  out.innerHTML = '<div class="ge-card rounded-xl p-3 text-slate-300 text-[11px]">Scanning Earth-616 coordinates...</div>';
  const low = q.toLowerCase();
  let match = WORLD_CITIES.find(c => c[0].toLowerCase() === low) || WORLD_CITIES.find(c => c[0].toLowerCase().includes(low));
  let cityLabel, lat, lon, country;
  if (match) { [cityLabel, lat, lon, country] = match; }
  else {
    try {
      const resp = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`);
      const arr = resp.ok ? await resp.json() : [];
      if (arr && arr.length) { cityLabel = (arr[0].display_name || q).split(',')[0]; lat = parseFloat(arr[0].lat); lon = parseFloat(arr[0].lon); country = ''; }
    } catch (e) {}
  }
  if (lat === undefined || Number.isNaN(lat)) {
    out.innerHTML = '<div class="ge-card rounded-xl p-3 text-rose-300 text-[11px]">City not found — try a major city like Mumbai, London, Tokyo, or New York.</div>';
    return;
  }
  const { domain: dm, twinKm, shieldKm } = findDomainForEarthCoords(lat, lon);
  const fac = FACTION_BY_ID.get(dm.allegiance) || FACTIONS[0];
  out.innerHTML = `
    <div class="rounded-2xl p-4 border space-y-2.5" style="border-color:${dm.sc}88;background:linear-gradient(145deg,${dm.color}22,rgba(5,9,17,0.92))">
      <div class="flex items-center justify-between gap-2">
        <div>
          <div class="text-[9.5px] font-mono-tech uppercase text-cyan-300">${escapeHTML(cityLabel)}${country?', '+escapeHTML(country):''} (${Math.abs(lat).toFixed(1)}°${lat>=0?'N':'S'}, ${Math.abs(lon).toFixed(1)}°${lon>=0?'E':'W'})</div>
          <div class="font-display text-lg font-bold text-white">#${dm.num} ${escapeHTML(dm.name)}</div>
        </div>
        <span class="px-2 py-0.5 rounded-full text-[9.5px] font-mono-tech font-bold bg-black/45 text-amber-300 border border-amber-400/35">THREAT ${dm.threat}/5</span>
      </div>
      <p class="text-[11px] text-slate-200 leading-relaxed">Closest Earth Twin: <strong>${escapeHTML(dm.realWorldTwin)}</strong> (${twinKm.toLocaleString()} km away). Ruled by <strong>${escapeHTML(dm.baron)}</strong> · ${shieldKm.toLocaleString()} km from The Shield.</p>
      <div class="grid grid-cols-2 gap-1.5 pt-1">
        <button id="btn-ht-fly" class="btn-primary py-2 rounded-xl text-white font-bold text-[11px]">Fly &amp; Morph Globe →</button>
        <button id="btn-ht-save" class="py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-cyan-200 font-semibold text-[11px]">Save to Passport</button>
      </div>
      <button id="btn-ht-share" class="w-full py-1.5 rounded-xl bg-black/45 border border-white/10 text-[10.5px] text-slate-200 hover:border-emerald-400/50">Copy Share Result</button>
    </div>`;
  document.getElementById('btn-ht-fly').onclick = () => {
    document.getElementById('hometown-modal').classList.add('hidden');
    applySurfaceMode('earth');
    flyAnim = { startDir:camera.position.clone().normalize(), endDir:latLonToVec3(lat, lon, 1), startDist:camera.position.length(), endDist:1.95, peakBoost:0.28, startTime:performance.now(), duration:900 };
    setTimeout(() => { applySurfaceMode('battleworld'); selectDomain(dm, true); }, 1150);
  };
  document.getElementById('btn-ht-save').onclick = () => {
    Registry.setHometown(cityLabel, dm.id); showToast(`★ Hometown saved: ${cityLabel} → ${dm.name}`, true);
    if (isPassportOpen()) renderPassportHub();
  };
  document.getElementById('btn-ht-share').onclick = async () => {
    const txt = `In Battleworld (Earth-15513), ${cityLabel} falls inside #${dm.num} ${dm.name}, ruled by ${dm.baron} (Threat ${dm.threat}/5)!`;
    try { await navigator.clipboard.writeText(txt); showToast('Copied to clipboard!'); } catch (e) { showToast(txt); }
  };
}

/* --- Playable Battleworld Lore Chronicle (8 Chronological Chapters + Faction POV!) --- */
let chrActive = false, chrIdx = 0, chrPlaying = true, chrSpeed = 1, chrTimer = null;
function clearChronicleFX() {
  if (chronicleGroup) clearGroup(chronicleGroup, chronicleParticles);
  chronicleClashRing = null;
}
function showChronicleChapter(idx) {
  chrIdx = (idx + CHRONICLE_CHAPTERS.length) % CHRONICLE_CHAPTERS.length;
  const ch = CHRONICLE_CHAPTERS[chrIdx];
  const bar = document.getElementById('chronicle-bar');
  bar.classList.remove('hidden');
  document.getElementById('chr-step').textContent = `CH ${ch.num}/${CHRONICLE_CHAPTERS.length}`;
  document.getElementById('chr-source').textContent = ch.source;
  const myFac = FACTION_BY_ID.get(Registry.state.confirmedFaction);
  document.getElementById('chr-pov').textContent = myFac ? `POV: ${myFac.short}` : 'POV: Witness';
  document.getElementById('chr-title').textContent = ch.title;
  document.getElementById('chr-text').textContent = ch.text;

  // Canon #1 Character Tracker chips
  const actEl = document.getElementById('chr-actors');
  actEl.innerHTML = ch.actors.map(h => {
    const c = Registry.getCitizen(h);
    return `<button data-act="${c?.domainId || ch.focus}" class="text-[9.5px] font-mono-tech px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-200 hover:bg-amber-500/25">${escapeHTML(h)}</button>`;
  }).join('');
  actEl.querySelectorAll('[data-act]').forEach(b => b.onclick = () => { const dm = DOMAIN_BY_ID.get(b.dataset.act); if (dm) flyToDomain(dm, 1.85); });

  // Interactive Faction POV choices
  const chEl = document.getElementById('chr-choices');
  const chosen = Registry.state.chronicleChoices?.[ch.id];
  chEl.innerHTML = ch.choices.map((op, i) => {
    const picked = chosen === i;
    return `<button data-chrc="${i}" class="text-left px-2.5 py-1.5 rounded-xl border text-[10.5px] font-semibold transition ${picked ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100' : 'bg-black/45 border-white/15 text-slate-200 hover:border-violet-400/60'}">${picked?'✓ ':''}${escapeHTML(op.label)}</button>`;
  }).join('');
  chEl.querySelectorAll('[data-chrc]').forEach(b => b.onclick = () => {
    const i = Number(b.dataset.chrc), op = ch.choices[i];
    const isNew = Registry.recordChronicleChoice(ch.id, i, op.eff, op.delta);
    SFX.playChord(); showToast(isNew ? op.msg : 'Choice updated for this chapter.', isNew);
    updateNavStatus(); showChronicleChapter(chrIdx);
  });

  // Step dots
  document.getElementById('chr-dots').innerHTML = CHRONICLE_CHAPTERS.map((_, i) =>
    `<button data-chri="${i}" class="flex-1 h-1.5 rounded-full ${i===chrIdx?'bg-violet-400':(i<chrIdx?'bg-emerald-400/70':'bg-white/15')}" aria-label="Chapter ${i+1}"></button>`
  ).join('');
  document.querySelectorAll('[data-chri]').forEach(b => b.onclick = () => showChronicleChapter(Number(b.dataset.chri)));

  // 3D animated character arcs + battle clash ring!
  clearChronicleFX();
  const focusDom = DOMAIN_BY_ID.get(ch.focus);
  if (focusDom) { flyToDomain(focusDom, 2.05); Registry.recordRealmVisit(focusDom.id); }
  ch.routes.forEach(([fromId, toId, hex], ri) => {
    const a = DOMAIN_BY_ID.get(fromId), b = DOMAIN_BY_ID.get(toId);
    if (!a || !b) return;
    const p1 = latLonToVec3(a.lat, a.lon, getPinRadius(a.lat, a.lon) + 0.015);
    const p2 = latLonToVec3(b.lat, b.lon, getPinRadius(b.lat, b.lon) + 0.015);
    const mid = p1.clone().add(p2).multiplyScalar(0.5).normalize().multiplyScalar(GLOBE_RADIUS + 0.19 + p1.distanceTo(p2) * 0.15);
    const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
    chronicleGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(44)), new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: 0.9 })));
    const token = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    chronicleGroup.add(token);
    chronicleParticles.push({ mesh: token, curve, offset: ri * 0.25 });
  });
  if (ch.clash && focusDom) {
    const pos = latLonToVec3(focusDom.lat, focusDom.lon, getPinRadius(focusDom.lat, focusDom.lon) + 0.014);
    chronicleClashRing = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.048, 32), new THREE.MeshBasicMaterial({ color: 0xf43f5e, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
    chronicleClashRing.position.copy(pos); chronicleClashRing.lookAt(pos.clone().multiplyScalar(2));
    chronicleGroup.add(chronicleClashRing);
    SFX.playAlert();
  } else {
    SFX.playChord();
  }
}
function openChronicle() {
  closeAllDrawers(); stopTour();
  document.getElementById('quick-chips')?.classList.add('hidden');
  chrActive = true; chrPlaying = true;
  document.getElementById('btn-chr-play').textContent = 'Pause';
  showChronicleChapter(chrIdx);
  clearInterval(chrTimer);
  chrTimer = setInterval(() => { if (!document.hidden && chrActive && chrPlaying) showChronicleChapter(chrIdx + 1); }, Math.round(7500 / chrSpeed));
}
function stopChronicle() {
  chrActive = false; clearInterval(chrTimer);
  document.getElementById('chronicle-bar').classList.add('hidden');
  clearChronicleFX();
}

/* --- Daily 15-Sec "Survive Battleworld" Dilemma Card --- */
function openDilemmaModal() {
  const modal = document.getElementById('dilemma-modal'), body = document.getElementById('dilemma-body');
  const day = Registry.utcDayKey(), d = Registry.ensureDay(day);
  const seed = day.split('-').reduce((a, b) => (a * 73 + parseInt(b, 10)) >>> 0, 9);
  const item = DILEMMA_BANK[seed % DILEMMA_BANK.length];
  const aln = Registry.getAlignmentLabel();
  if (d.dilemmaDone) {
    const picked = d.dilemmaChoice === 'a' ? item.a : item.b;
    body.innerHTML = `<div class="rounded-2xl p-4 bg-emerald-500/12 border border-emerald-400/45 space-y-2 text-center"><div class="text-2xl">⚖</div><div class="font-display font-bold text-white text-base">Decision Logged</div><p class="text-slate-200 text-xs">${escapeHTML(picked.res)}</p><div class="text-[10.5px] font-mono-tech" style="color:${aln.color}">Alignment: ${aln.label}</div></div>`;
  } else {
    body.innerHTML = `<div class="ge-card rounded-2xl p-4 font-display font-bold text-white text-[15px] leading-snug">${escapeHTML(item.q)}</div>
      <button data-dil="a" class="quiz-opt-card w-full text-left p-3.5 rounded-2xl border border-rose-400/35 bg-rose-500/10 text-rose-100 text-xs font-semibold">A. ${escapeHTML(item.a.label)}</button>
      <button data-dil="b" class="quiz-opt-card w-full text-left p-3.5 rounded-2xl border border-emerald-400/35 bg-emerald-500/10 text-emerald-100 text-xs font-semibold">B. ${escapeHTML(item.b.label)}</button>
      <div class="text-[10px] font-mono-tech text-slate-400 text-center">Current Alignment: <strong style="color:${aln.color}">${aln.label}</strong> · +65 XP daily</div>`;
    body.querySelectorAll('[data-dil]').forEach(b => b.onclick = () => {
      const k = b.dataset.dil, op = k === 'a' ? item.a : item.b;
      Registry.answerDilemma(item.id, k, op.eff, op.xp, day);
      SFX.playChord(); updateNavStatus();
      showToast(`★ Dilemma Complete (+${op.xp} XP)`, true);
      openDilemmaModal();
    });
  }
  modal.classList.remove('hidden');
}

/* --- Tour --- */
let tourActive=false, tourIdx=0, tourPlaying=true, tourTimer=null;
function showTourStop(idx) {
  tourIdx=(idx+TOUR_STOPS.length)%TOUR_STOPS.length; const stop=TOUR_STOPS[tourIdx], d=DOMAIN_BY_ID.get(stop.id);
  document.getElementById('tour-card').classList.remove('hidden');
  document.getElementById('tour-step-badge').textContent=`STOP ${tourIdx+1}/${TOUR_STOPS.length}`;
  document.getElementById('tour-title').textContent=stop.title;
  document.getElementById('tour-earth-fact').textContent=stop.earth;
  document.getElementById('tour-lore-fact').textContent=stop.lore;
  if(d){ flyToDomain(d,1.85); Registry.recordRealmVisit(d.id); updateNavStatus(); }
}
function startTour() { closeAllDrawers(); tourActive=true; tourPlaying=true; document.getElementById('btn-tour-play').textContent='Pause Auto-Flight'; showTourStop(0); clearInterval(tourTimer); tourTimer=setInterval(()=>{if(!document.hidden&&tourActive&&tourPlaying)showTourStop(tourIdx+1);},6000); }
function stopTour() { tourActive=false; clearInterval(tourTimer); document.getElementById('tour-card').classList.add('hidden'); }

/* --- Voyager Card --- */
let currentCardMode='lore';
async function fetchWikiPhoto(title, imgEl, capEl, fb) {
  try { const r=await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`); if(!r.ok)throw 0; const j=await r.json(); const s=j.originalimage?.source||j.thumbnail?.source; if(s){imgEl.src=s;imgEl.style.opacity='1';capEl.textContent=fb;} } catch(e){imgEl.style.opacity='0';}
}
function updateCardHero(d, mode) {
  currentCardMode=mode;
  document.getElementById('tab-lore').classList.toggle('active',mode==='lore');
  document.getElementById('tab-twin').classList.toggle('active',mode==='twin');
  const cv=document.getElementById('card-hero-canvas'), img=document.getElementById('card-hero-photo'), cap=document.getElementById('card-hero-caption');
  renderHeroLandscape(cv, d);
  if(mode==='twin'){cap.textContent=d.realWorldTwin; fetchWikiPhoto(d.wikiTitle,img,cap,d.realWorldTwin);} else {img.style.opacity='0';cap.textContent=`#${d.num} ${d.name}`;}
}
function updateCardButtons(d) {
  const st=Registry.state.passportStamps.includes(d.id), rd=Registry.state.readRealms.includes(d.id);
  const sb=document.getElementById('btn-stamp-passport');
  sb.textContent=st?'★ Stamped':'Stamp Passport';
  sb.className=st?'px-2.5 py-1.5 rounded-lg border text-[10px] font-semibold bg-emerald-500/25 border-emerald-400/70 text-emerald-100':'px-2.5 py-1.5 rounded-lg border text-[10px] font-semibold bg-amber-500/20 border-amber-400/50 text-amber-200';
  const rb=document.getElementById('btn-toggle-read');
  rb.textContent=rd?'✓ Read':'Mark Read';
  rb.className=rd?'px-3 py-1.5 rounded-lg border text-[10px] font-semibold bg-emerald-500/25 border-emerald-400/70 text-emerald-100':'px-3 py-1.5 rounded-lg border text-[10px] font-semibold bg-white/5 border-white/15 text-slate-200';
}
function selectDomain(d, fly=true) {
  selectedDomain=d; SFX.playSelect();
  document.querySelectorAll('.globe-label').forEach(l=>l.classList.remove('selected')); labelMap.get(d.id)?.classList.add('selected');
  const p=pinMap.get(d.id); if(p){selectionRing.visible=true;selectionRing.position.copy(p.pos);selectionRing.lookAt(p.pos.clone().multiplyScalar(2));}
  if(fly) flyToDomain(d); drawLoreArcs(d); updateCardHero(d, currentCardMode);
  document.getElementById('card-baron-portrait').src=generateBaronPortraitSVG(d);
  document.getElementById('card-num-badge').textContent=`#${d.num}`;
  const sb=document.getElementById('card-source-badge'); sb.textContent=d.source;
  sb.className='text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md '+(d.source==='MCU'?'bg-emerald-500/25 text-emerald-200':d.source==='Bonus'?'bg-purple-500/25 text-purple-200':'bg-amber-500/25 text-amber-200');
  document.getElementById('card-banner-badge').textContent=d.banner;
  document.getElementById('card-title').textContent=d.name;
  const bd=Registry.getCensus().byDomain[d.id], leadF=FACTION_BY_ID.get(bd?.leadFaction);
  document.getElementById('card-control-faction').innerHTML=`<span style="color:${leadF?.color||'#10b981'}">●</span> ${escapeHTML(leadF?.short||'Unclaimed')} · <span class="text-slate-300 font-mono-tech">${bd?.total||0} citizens</span>`;
  document.getElementById('card-baron').textContent=d.baron; document.getElementById('card-baron-title').textContent=d.baronTitle;
  document.getElementById('card-allegiance').textContent=`ALLEGIANCE: ${d.allegiance}`;
  document.getElementById('card-threat-label').textContent=`${d.threat} / 5`; document.getElementById('card-zone-label').textContent=`BIOME: ${d.biome.toUpperCase()}`;
  const bars=document.getElementById('card-threat-bars'); bars.innerHTML='';
  for(let i=1;i<=5;i++){const b=document.createElement('div');b.className=`flex-1 h-full rounded-full ${i<=d.threat?(d.threat>=5?'bg-rose-500':d.threat>=4?'bg-amber-400':'bg-emerald-400'):'bg-slate-800'}`;bars.appendChild(b);}
  document.getElementById('card-geo').textContent=d.geoFeature;
  const sub=document.getElementById('card-sub-box'); if(d.subterranean){sub.classList.remove('hidden');document.getElementById('card-sub-text').textContent=d.subterranean;}else sub.classList.add('hidden');
  document.getElementById('card-lore').textContent=d.lore; document.getElementById('card-tiein').textContent=d.tieIn;
  const loreBtn=document.getElementById('btn-read-full-lore'), loreExp=document.getElementById('card-lore-expanded');
  loreExp.classList.add('hidden');
  loreExp.innerHTML=`<div><strong class="text-emerald-300">Ruler:</strong> ${escapeHTML(d.baron)}</div><div><strong class="text-amber-300">Tie-In:</strong> ${escapeHTML(d.tieIn)}</div><div><strong class="text-sky-300">Earth Twin:</strong> ${escapeHTML(d.realWorldTwin)}, ${escapeHTML(d.country)}</div>`;
  const syncL=()=>{loreBtn.textContent=Registry.ensureDay().loreReadRealms.includes(d.id)?'✓ Lore Logged':'Read Full Lore';};
  syncL();
  loreBtn.onclick=()=>{ loreExp.classList.remove('hidden'); const had=Registry.ensureDay().missionsCompleted.includes('lore_explorer'); Registry.recordLoreRead(d.id); syncL(); updateNavStatus(); if(!had&&Registry.ensureDay().missionsCompleted.includes('lore_explorer')) showToast('★ Lore Explorer (+60 XP)', true); };
  const cList=document.getElementById('card-canon-list'); cList.innerHTML='';
  Registry.getCensus().citizens.filter(c=>c.domainId===d.id).forEach(c=>{const sp=document.createElement('span');sp.className=`text-[10px] font-mono-tech px-2 py-0.5 rounded-md border ${c.isCanon?'bg-amber-500/15 border-amber-400/35 text-amber-200':'bg-emerald-500/20 border-emerald-400/55 text-emerald-100 font-bold'}`;sp.textContent=c.display;cList.appendChild(sp);});
  updateCardButtons(d);
  document.getElementById('card-twin-location').textContent=d.realWorldTwin; document.getElementById('card-twin-country').textContent=d.country; document.getElementById('card-twin-reason').textContent=d.sim;
  document.getElementById('card-maps-link').href=`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(d.mapsQuery)}`;
  document.getElementById('card-wiki-link').href=`https://en.wikipedia.org/wiki/${encodeURIComponent(d.wikiTitle)}`;
  const patchLink = document.getElementById('card-patch-wiki-link');
  if (patchLink) {
    patchLink.href = `https://marvel.fandom.com/wiki/Special:Search?query=${encodeURIComponent(d.name + ' Battleworld')}`;
    patchLink.textContent = `Search "${d.name}" on Marvel Wiki ↗`;
  }
  const radioTxt = document.getElementById('card-radio-text'), radioBtn = document.getElementById('btn-tune-radio');
  if (radioTxt) radioTxt.textContent = getRadioBulletin(d);
  if (radioBtn) radioBtn.onclick = () => { if (!SFX.enabled) SFX.toggle(); document.getElementById('btn-sound')?.classList.add('active'); SFX.playAmbientBiome(d.biome); showToast(`♪ Tuned to ${d.name} (${d.biome})`); };
  const noteIn = document.getElementById('card-note-input'), noteBtn = document.getElementById('btn-save-note');
  if (noteIn) noteIn.value = Registry.state.realmNotes?.[d.id] || '';
  if (noteBtn) noteBtn.onclick = () => { Registry.setRealmNote(d.id, noteIn.value); showToast(noteIn.value.trim() ? 'Note saved to this realm!' : 'Note cleared.'); };
  if (SFX.enabled) SFX.playAmbientBiome(d.biome);
  const conns=(d.links||[]).map(id=>DOMAIN_BY_ID.get(id)).filter(Boolean);
  const ce=document.getElementById('card-connections'); ce.innerHTML='';
  conns.forEach(t=>{const btn=document.createElement('button');btn.className='px-2.5 py-1 rounded-lg bg-white/5 hover:bg-emerald-500/20 border border-white/10 text-[11px] text-slate-200 flex items-center gap-1.5';btn.innerHTML=`<span class="w-1.5 h-1.5 rounded-full" style="background:${t.color}"></span><span>${escapeHTML(t.name)}</span>`;btn.onclick=()=>selectDomain(t,true);ce.appendChild(btn);});
  const nxt=conns[0]||DOMAINS[0];
  document.getElementById('btn-fly-connected-text').textContent=nxt.name; document.getElementById('btn-fly-connected').onclick=()=>selectDomain(nxt,true); document.getElementById('btn-flyover').onclick=()=>startFlyover(d);
  closeAllDrawers();
  const vc = document.getElementById('voyager-card');
  const mDot = document.getElementById('vc-mini-dot');
  const mTit = document.getElementById('vc-mini-title');
  const mMeta = document.getElementById('vc-mini-meta');
  if (mDot) mDot.style.backgroundColor = d.color || '#34d399';
  if (mTit) mTit.textContent = `#${d.num} ${d.name}`;
  if (mMeta) mMeta.textContent = `${d.baron || 'Unknown Baron'} · Threat ${d.threat}/5`;
  vc.classList.add('compact');
  const szBtn = document.getElementById('btn-toggle-card-size');
  if (szBtn) szBtn.textContent = '⤢ Expand';
  vc.classList.replace('closed','open');
  const hadV=Registry.ensureDay().missionsCompleted.includes('realm_visitor'), hadExp=Registry.ensureDay().expeditionDone;
  const newCard = Registry.recordRealmVisit(d.id);
  const ad=Registry.ensureDay();
  if(!hadExp&&ad.expeditionDone) showToast('★ Expedition Complete! +150 XP & Seal', true);
  else if(newCard) showToast(`★ Card Unlocked: ${newCard.name} (+35 XP)`, true);
  else if(!hadV&&ad.missionsCompleted.includes('realm_visitor')) showToast('★ Realm Visitor (+50 XP)', true);
  updateNavStatus();
}

/* --- Route Planner --- */
function initRoute() {
  const o=document.getElementById('route-origin'), dt=document.getElementById('route-dest');
  const opts=DOMAINS.map(d=>`<option value="${d.id}">#${d.num} ${escapeHTML(d.name)}</option>`).join('');
  o.innerHTML=opts; dt.innerHTML=opts; o.value='manhattan'; dt.value='deadlands';
  document.getElementById('btn-route-toggle').onclick=()=>document.getElementById('route-panel').classList.toggle('hidden');
  document.getElementById('btn-close-route').onclick=()=>document.getElementById('route-panel').classList.add('hidden');
  document.getElementById('btn-route-swap').onclick=()=>{const t=o.value;o.value=dt.value;dt.value=t;computeRoute();};
  document.getElementById('btn-pick-on-globe').onclick=e=>{pickOnGlobe=!pickOnGlobe;e.currentTarget.textContent=`Click on Globe: ${pickOnGlobe?'ON':'OFF'}`;e.currentTarget.classList.toggle('active',pickOnGlobe);};
  document.getElementById('btn-clear-route').onclick=()=>{clearGroup(routeGroup,routeParticles);document.getElementById('route-output').classList.add('hidden');};
  o.onchange=computeRoute; dt.onchange=computeRoute;
}
function computeRoute() {
  const a=DOMAIN_BY_ID.get(document.getElementById('route-origin').value), b=DOMAIN_BY_ID.get(document.getElementById('route-dest').value);
  if(!a||!b||a.id===b.id)return; clearGroup(routeGroup,routeParticles);
  const p1=pinMap.get(a.id).pos, p2=pinMap.get(b.id).pos, distKm=Math.round(p1.clone().normalize().angleTo(p2.clone().normalize())*6371);
  const cross=(a.zone==='Exile')!==(b.zone==='Exile');
  let verdict='SAFE PASSAGE', col=0x10b981, cls='text-emerald-300';
  if(cross){verdict='THOR CORPS ALERT — Shield Crossing!';col=0xef4444;cls='text-rose-400';SFX.playAlert();}
  const mid=p1.clone().add(p2).multiplyScalar(0.5).normalize().multiplyScalar(GLOBE_RADIUS+0.16+p1.distanceTo(p2)*0.18);
  const curve=new THREE.QuadraticBezierCurve3(p1,mid,p2);
  routeGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(48)), new THREE.LineBasicMaterial({color:col})));
  const bm=new THREE.Mesh(new THREE.SphereGeometry(0.016,10,10), new THREE.MeshBasicMaterial({color:0xffffff})); routeGroup.add(bm); routeParticles.push({mesh:bm,curve});
  const out=document.getElementById('route-output'); out.classList.remove('hidden');
  out.innerHTML=`<div class="font-bold ${cls} text-[10px]">${verdict}</div><div class="text-slate-300 flex justify-between mt-0.5"><span>${distKm.toLocaleString()} km</span><span>Shield: ${cross?'YES':'NO'}</span></div>`;
}

/* --- Census Modal --- */
let censusTab='overview', censusScope='all', donutMode='faction', barSort='top10';
function makeDonutSVG(slices) {
  const total=slices.reduce((a,s)=>a+s.value,0)||1, r=52, cx=68, cy=68, C=2*Math.PI*r; let off=0;
  const arcs=slices.filter(s=>s.value>0).map(s=>{const len=(s.value/total)*C; const svg=`<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${s.color}" stroke-width="18" stroke-dasharray="${len} ${C}" stroke-dashoffset="${-off}"/>`; off+=len; return svg;}).join('');
  return `<svg width="136" height="136" viewBox="0 0 136 136" class="shrink-0 -rotate-90">${arcs}<text x="${cx}" y="${cy+4}" text-anchor="middle" fill="#f8fafc" font-size="15" font-weight="700" transform="rotate(90 ${cx} ${cy})">${total}</text></svg>`;
}
function openCensusModal(tab='overview') {
  censusTab=tab; document.getElementById('census-modal').classList.remove('hidden');
  document.querySelectorAll('[data-ctab]').forEach(b=>b.classList.toggle('active',b.dataset.ctab===tab));
  renderCensusBody();
  Registry.refreshCensus().then(r => { if (r.ok && !document.getElementById('census-modal').classList.contains('hidden')) renderCensusBody(); }).catch(()=>{});
}
function renderCensusBody() {
  const body=document.getElementById('census-body'), census=Registry.getCensus(), isLive=censusScope==='live';
  if(censusTab==='overview'){
    let rows=Object.values(census.byDomain).sort((a,b)=>(isLive?b.live-a.live:b.total-a.total));
    if(barSort==='top10') rows=rows.slice(0,10); else if(barSort==='low') rows=rows.reverse().slice(0,10);
    const maxV=Math.max(1,...rows.map(r=>isLive?r.live:r.total));
    const slices=donutMode==='faction'?Object.values(census.byFaction).map(f=>({label:f.short,value:isLive?f.live:f.total,color:f.color})).sort((a,b)=>b.value-a.value)
      :(donutMode==='zone'?Object.entries({North:'#38bdf8',Central:'#f59e0b',Island:'#14b8a6',Border:'#eab308',Exile:'#9333ea'}).map(([z,c])=>({label:z,value:DOMAINS.filter(d=>d.zone===z).reduce((a,d)=>a+(isLive?census.byDomain[d.id].live:census.byDomain[d.id].total),0),color:c}))
      :Object.entries({MCU:'#10b981',Comics:'#f59e0b',Bonus:'#a855f7'}).map(([s,c])=>({label:s,value:DOMAINS.filter(d=>d.source===s).reduce((a,d)=>a+(isLive?census.byDomain[d.id].live:census.byDomain[d.id].total),0),color:c})));
    const dispatch=getDailyDispatch(Registry.utcDayKey());
    body.innerHTML=`
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-nums">
        <div class="ge-card rounded-xl p-3"><div class="text-[9px] font-mono-tech text-slate-400 uppercase">${isLive?'Live Citizens':'Total Citizens'}</div><div id="census-total-val" class="text-xl font-bold font-display text-white">${isLive?census.liveTotal:census.total}</div><div class="text-[9.5px] text-slate-400">${census.canonCount} canon · ${census.namedCount} live</div></div>
        <div class="ge-card rounded-xl p-3"><div class="text-[9px] font-mono-tech text-slate-400 uppercase">Populated</div><div class="text-xl font-bold font-display text-emerald-300">${census.populatedRealms}/44</div></div>
        <div class="ge-card rounded-xl p-3"><div class="text-[9px] font-mono-tech text-slate-400 uppercase">Lead Faction</div><div class="text-sm font-bold font-display text-amber-300 truncate mt-1">${escapeHTML(census.domFaction?.short||'—')}</div></div>
        <div class="ge-card rounded-xl p-3"><div class="text-[9px] font-mono-tech text-slate-400 uppercase">Exile Zone</div><div class="text-xl font-bold font-display text-rose-400">${census.exileTotal}</div></div>
      </div>
      <div class="rounded-xl p-3 bg-amber-500/10 border border-amber-400/35 flex flex-wrap items-center justify-between gap-2"><div><div class="text-[9.5px] font-mono-tech uppercase text-amber-300 font-bold">Daily Dispatch</div><div id="dispatch-copy" class="text-xs text-slate-100">${escapeHTML(dispatch.copy)}</div></div><button id="btn-dispatch-fly" class="px-3 py-1.5 rounded-lg bg-amber-500/25 border border-amber-400/50 text-amber-200 text-[10.5px] font-semibold">Fly to Sector</button></div>
      <div class="grid grid-cols-1 lg:grid-cols-[1.3fr_0.85fr] gap-4">
        <div class="ge-card rounded-2xl p-4 space-y-2"><div class="flex justify-between"><span class="text-xs font-bold text-white uppercase">Population</span><div class="flex gap-1 text-[10px]"><button data-sort="top10" class="bsort px-2 py-0.5 rounded border border-white/10 ${barSort==='top10'?'bg-emerald-500/25 text-emerald-200':'text-slate-300'}">Top 10</button><button data-sort="all" class="bsort px-2 py-0.5 rounded border border-white/10 ${barSort==='all'?'bg-emerald-500/25 text-emerald-200':'text-slate-300'}">All 44</button></div></div><div class="space-y-1.5 max-h-[260px] overflow-y-auto pr-1">${rows.map(r=>`<button data-fly="${r.id}" class="w-full text-left"><div class="flex justify-between text-[10.5px]"><span class="text-slate-200 truncate">#${r.num} ${escapeHTML(r.name)}</span><span class="font-mono-tech text-slate-300">${isLive?r.live:r.total}</span></div><div class="w-full h-2 bg-slate-900 rounded-full overflow-hidden"><div class="h-full bg-emerald-400" style="width:${((isLive?r.live:r.total)/maxV)*100}%"></div></div></button>`).join('')}</div></div>
        <div class="ge-card rounded-2xl p-4 space-y-2 flex flex-col items-center"><div class="flex gap-1 text-[9.5px] self-end"><button data-dmode="faction" class="donut-tab ${donutMode==='faction'?'active':''} px-2 py-0.5 rounded border border-white/10">Faction</button><button data-dmode="zone" class="donut-tab ${donutMode==='zone'?'active':''} px-2 py-0.5 rounded border border-white/10">Zone</button><button data-dmode="source" class="donut-tab ${donutMode==='source'?'active':''} px-2 py-0.5 rounded border border-white/10">Source</button></div>${makeDonutSVG(slices)}<div class="w-full space-y-1 max-h-36 overflow-y-auto text-[10px]">${slices.map(s=>`<div class="flex justify-between"><span class="flex items-center gap-1.5 text-slate-200"><i class="w-2 h-2 rounded-sm" style="background:${s.color}"></i>${escapeHTML(s.label)}</span><span class="font-mono-tech text-slate-300">${s.value}</span></div>`).join('')}</div></div>
      </div>`;
    document.getElementById('btn-dispatch-fly').onclick=()=>{document.getElementById('census-modal').classList.add('hidden');if(typeof setAppView==='function')setAppView('globe');selectDomain(dispatch.domain,true);};
    body.querySelectorAll('.bsort').forEach(b=>b.onclick=()=>{barSort=b.dataset.sort;renderCensusBody();});
    body.querySelectorAll('.donut-tab').forEach(b=>b.onclick=()=>{donutMode=b.dataset.dmode;renderCensusBody();});
    body.querySelectorAll('[data-fly]').forEach(b=>b.onclick=()=>{const d=DOMAIN_BY_ID.get(b.dataset.fly);if(d){document.getElementById('census-modal').classList.add('hidden');if(typeof setAppView==='function')setAppView('globe');selectDomain(d,true);}});
    return;
  }
  if(censusTab==='war'){
    const fl=Object.values(census.byFaction).sort((a,b)=>(b.domainsHeld-a.domainsHeld)||(b.total-a.total));
    const supMap = Registry.state.factionSupport || {};
    body.innerHTML=`<div class="text-[10px] font-mono-tech text-amber-300 mb-2">Live Faction Tug-of-War (Local preview — your Quizzes, Story &amp; Dilemmas boost your chosen faction!)</div><div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">${fl.map(f=>{const bonus=supMap[f.id]||0; const pct=Math.min(100,Math.round(((f.total*10+bonus)/220)*100)); return `<div class="ge-card rounded-xl p-3 space-y-1.5 border" style="border-color:${f.color}44"><div class="flex items-center gap-2.5">${generateFactionEmblemSVG(FACTION_BY_ID.get(f.id),34)}<div class="min-w-0 flex-1"><div class="font-display font-bold text-white text-xs truncate">${escapeHTML(f.name)}</div><div class="text-[10px] font-mono-tech text-slate-300">${f.domainsHeld} domains · ${f.total} citizens${bonus?' · +'+bonus+' war pts':''}</div></div></div><div class="w-full h-1.5 bg-black/55 rounded-full overflow-hidden"><div class="h-full rounded-full" style="width:${pct}%;background:${f.color}"></div></div></div>`;}).join('')}</div>`;
    return;
  }
  if(censusTab==='directory'){
    body.innerHTML=`<input id="dir-search" class="w-full bg-black/55 border border-white/15 rounded-xl px-3 py-2 text-xs text-white" placeholder="Search Name#Number citizens..." /><div id="dir-list" class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[380px] overflow-y-auto"></div>`;
    const draw=q=>{const qu=(q||'').trim().toLowerCase(); const list=census.citizens.filter(c=>!qu||c.display.toLowerCase().includes(qu)).slice(0,60); document.getElementById('dir-list').innerHTML=list.map(c=>`<button data-dc="${c.domainId}" class="text-left ge-card rounded-lg px-3 py-2 hover:border-emerald-400/50 flex justify-between items-center text-[11px]"><span class="font-mono-tech ${c.isCanon?'text-amber-200':'text-emerald-300 font-bold'}">${escapeHTML(c.display)}</span><span class="text-slate-400 truncate ml-2">${escapeHTML(DOMAIN_BY_ID.get(c.domainId)?.name||'')}</span></button>`).join(''); body.querySelectorAll('[data-dc]').forEach(b=>b.onclick=()=>{const d=DOMAIN_BY_ID.get(b.dataset.dc);if(d){document.getElementById('census-modal').classList.add('hidden');if(typeof setAppView==='function')setAppView('globe');selectDomain(d,true);}});};
    draw(''); document.getElementById('dir-search').oninput=e=>draw(e.target.value); return;
  }
  body.innerHTML=`<div class="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2"><input id="cmp-a" value="GodEmperorDoom#1" class="bg-black/55 border border-white/15 rounded-xl px-3 py-2 text-xs text-white font-mono-tech" /><input id="cmp-b" value="${escapeHTML(Registry.state.citizenId||'MilesMorales#1')}" class="bg-black/55 border border-white/15 rounded-xl px-3 py-2 text-xs text-white font-mono-tech" /><button id="btn-run-cmp" class="btn-primary px-4 py-2 rounded-xl text-white text-xs font-bold">Compare</button></div><div id="cmp-out"></div>`;
  const run=()=>{const r=Registry.compareCitizens(document.getElementById('cmp-a').value,document.getElementById('cmp-b').value); const out=document.getElementById('cmp-out'); if(!r){out.innerHTML='<div class="ge-card rounded-xl p-3 text-xs text-rose-300">Both handles must exist in the registry.</div>';return;} out.innerHTML=`<div class="ge-card rounded-2xl p-4 border space-y-2" style="border-color:${r.color}"><div class="text-xs font-mono-tech font-bold" style="color:${r.color}">${r.status}</div><div class="text-xs text-slate-200">${escapeHTML(r.msg)}</div><div class="grid grid-cols-2 gap-2 text-xs"><div class="bg-black/40 p-2.5 rounded-lg"><strong class="font-mono-tech text-white">${escapeHTML(r.a.display)}</strong><div class="text-emerald-300">${escapeHTML(r.da.name)}</div></div><div class="bg-black/40 p-2.5 rounded-lg"><strong class="font-mono-tech text-white">${escapeHTML(r.b.display)}</strong><div class="text-emerald-300">${escapeHTML(r.db.name)}</div></div></div></div>`;};
  document.getElementById('btn-run-cmp').onclick=run; run();
}

/* --- Command Palette --- */
function openCmdPalette() { document.getElementById('cmd-modal').classList.remove('hidden'); const i=document.getElementById('cmd-input'); i.value=''; i.focus(); renderCmdResults(''); }
function closeCmdPalette() { document.getElementById('cmd-modal').classList.add('hidden'); }
function renderCmdResults(q) {
  const qu=q.trim().toLowerCase(), out=document.getElementById('cmd-results');
  const actions=[
    {label:'Send Feedback (Stars & Suggestion)',tag:'HELP',run:openFeedbackModal},
    {label:'How It Works — Welcome Tour',tag:'TOUR',run:()=>openWelcomeModal(true)},
    {label:'Play Hero-dle (Character Wordle)',tag:'GAME',run:()=>openHerodleModal(false)},
    {label:'Play Multiverse Connections (4×4)',tag:'GAME',run:()=>openConnectionsModal()},
    {label:'Play Incursion Interceptor (3D Defense)',tag:'ARCADE',run:startInterceptor},
    {label:'Play Lore Chronicle (Story Mode)',tag:'STORY',run:openChronicle},
    {label:'Daily 15-Sec Dilemma Choice',tag:'PLAY',run:openDilemmaModal},
    {label:'Find My City on Battleworld',tag:'CITY',run:openHometownModal},
    {label:'Play Daily Mystery Realm (Globle)',tag:'GAME',run:()=>openQuizModal('mystery')},
    {label:'Start Guided Tour',tag:'TOUR',run:startTour},
    {label:'Open Daily Expedition',tag:'PLAY',run:openExpeditionCard},
    {label:'Open Quiz (Lore & World Atlas)',tag:'QUIZ',run:()=>openQuizModal('marvel')},
    {label:'Open Passport / Join',tag:'ID',run:()=>openPassportHub('card')},
    {label:'Open Live Census',tag:'CENSUS',run:()=>openCensusModal('overview')},
    {label:'Toggle Shield Breach',tag:'FX',run:()=>toggleShieldBreach()},
    {label:'Toggle Subterranean Cutaway',tag:'FX',run:()=>setSubterranean(!showSubterranean)}
  ];
  const doms=DOMAINS.filter(d=>!qu||d.name.toLowerCase().includes(qu)||d.biome.toLowerCase().includes(qu)).slice(0,6).map(d=>({label:`#${d.num} ${d.name}`,tag:d.biome.toUpperCase(),run:()=>selectDomain(d,true)}));
  const guides=qu?GUIDE_ITEMS.filter(g=>g.title.toLowerCase().includes(qu)||g.phase.toLowerCase().includes(qu)||g.type.toLowerCase().includes(qu)).slice(0,6).map(g=>({label:`${g.title} (${g.year})`,tag:g.type.toUpperCase()+' GUIDE',run:()=>{gSelectedId=g.id;gShowSpoiler=false;setAppView('guide');}})):[];
  const cits=qu?Registry.searchCitizens(qu).slice(0,5).map(c=>({label:c.display,tag:DOMAIN_BY_ID.get(c.domainId)?.name||'',run:()=>selectDomain(DOMAIN_BY_ID.get(c.domainId),true)})):[];
  const all=[...guides,...doms,...cits,...actions.filter(a=>!qu||a.label.toLowerCase().includes(qu))];
  out.innerHTML=all.map((it,i)=>`<button data-ci="${i}" class="w-full text-left px-4 py-2 hover:bg-white/10 flex justify-between items-center text-xs"><span class="text-white">${escapeHTML(it.label)}</span><span class="font-mono-tech text-[9.5px] text-emerald-300">${escapeHTML(it.tag)}</span></button>`).join('');
  out.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{closeCmdPalette();all[i].run();});
}

function togglePhotoMode() { photoMode=!photoMode; document.body.classList.toggle('photo-mode',photoMode); document.getElementById('btn-photo')?.classList.toggle('active',photoMode); }
function updateCountdown() { const diff=Math.max(0,Date.parse('2027-12-17T00:00:00Z')-Date.now()); const d=Math.floor(diff/86400000), h=Math.floor((diff%86400000)/3600000); const el=document.getElementById('sw-countdown'); if(el)el.textContent=`SECRET WARS (DEC 17, 2027) · T-${d}d ${h}h`; }
function applyFilters() { DOMAINS.forEach(d=>{const ok=(activeFilter==='ALL'||d.source===activeFilter)&&(activeEra==='ALL'||d.eras.includes(activeEra)); const p=pinMap.get(d.id); if(p){p.group.scale.setScalar(ok?1:0.35);p.haloMat.opacity=ok?0.55:0.1;} labelMap.get(d.id)?.classList.toggle('dimmed',!ok);}); }

function bindUI() {
  updateNavStatus(); updateCountdown(); setInterval(updateCountdown, 60000);
  document.getElementById('nav-explore').onclick=()=>{const dr=document.getElementById('explore-drawer'), open=dr.classList.contains('hidden'); closeAllDrawers(); if(open){dr.classList.remove('hidden');document.getElementById('domain-search').focus();}};
  document.getElementById('btn-close-explore').onclick=()=>document.getElementById('explore-drawer').classList.add('hidden');
  document.getElementById('nav-hometown').onclick=()=>{ closeAllDrawers(); openHometownModal(); };
  document.getElementById('btn-close-hometown').onclick=()=>document.getElementById('hometown-modal').classList.add('hidden');
  document.getElementById('btn-hometown-search').onclick=()=>resolveHometown(document.getElementById('hometown-input').value);
  document.getElementById('hometown-input').addEventListener('keydown', e=>{ if(e.key==='Enter') resolveHometown(e.currentTarget.value); });
  const hideQC=()=>{ Registry.state.tipsDismissed=true; Registry.save(); document.getElementById('quick-chips')?.classList.add('hidden'); };
  document.getElementById('qc-hometown').onclick=()=>{ hideQC(); openHometownModal(); };
  document.getElementById('qc-story').onclick=()=>{ hideQC(); openChronicle(); };
  document.getElementById('qc-mystery').onclick=()=>{ hideQC(); openQuizModal('mystery'); };
  document.getElementById('qc-dilemma').onclick=()=>{ hideQC(); openDilemmaModal(); };
  document.getElementById('qc-tour').onclick=()=>{ hideQC(); startTour(); };
  document.getElementById('qc-close').onclick=hideQC;
  document.getElementById('nav-story').onclick=openChronicle;
  document.getElementById('btn-chr-close').onclick=stopChronicle;
  document.getElementById('btn-chr-prev').onclick=()=>showChronicleChapter(chrIdx-1);
  document.getElementById('btn-chr-next').onclick=()=>showChronicleChapter(chrIdx+1);
  document.getElementById('btn-chr-play').onclick=e=>{ chrPlaying=!chrPlaying; e.currentTarget.textContent=chrPlaying?'Pause':'Play'; };
  document.getElementById('btn-chr-speed').onclick=e=>{ chrSpeed=chrSpeed===1?2:1; e.currentTarget.textContent=chrSpeed+'×'; clearInterval(chrTimer); chrTimer=setInterval(()=>{ if(!document.hidden&&chrActive&&chrPlaying) showChronicleChapter(chrIdx+1); }, Math.round(7500/chrSpeed)); };
  document.getElementById('btn-close-dilemma').onclick=()=>document.getElementById('dilemma-modal').classList.add('hidden');
  document.getElementById('btn-toggle-card-size').onclick=()=>{
    const vc=document.getElementById('voyager-card');
    const isCmp=vc.classList.toggle('compact');
    document.getElementById('btn-toggle-card-size').textContent=isCmp?'⤢ Expand':'⤡ Compact';
  };
  document.querySelectorAll('.theme-btn').forEach(b=>b.onclick=()=>applyTheme(b.dataset.theme));
  document.getElementById('nav-tour').onclick=startTour;
  document.getElementById('btn-tour-exit').onclick=stopTour;
  document.getElementById('btn-tour-prev').onclick=()=>showTourStop(tourIdx-1);
  document.getElementById('btn-tour-next').onclick=()=>showTourStop(tourIdx+1);
  document.getElementById('btn-tour-play').onclick=e=>{tourPlaying=!tourPlaying;e.currentTarget.textContent=tourPlaying?'Pause Auto-Flight':'Resume Auto-Flight';};
  document.getElementById('nav-expedition').onclick=openExpeditionCard;
  document.getElementById('btn-exp-close').onclick=()=>{document.getElementById('expedition-card').classList.add('hidden');if(expArcGroup)expArcGroup.visible=false;};
  document.getElementById('nav-quiz').onclick=()=>openQuizModal('marvel');
  document.getElementById('btn-close-quiz').onclick=()=>{stopQTimer();document.getElementById('quiz-modal').classList.add('hidden');};
  document.querySelectorAll('[data-qtrack]').forEach(b=>b.onclick=()=>{qTrack=b.dataset.qtrack;document.querySelectorAll('[data-qtrack]').forEach(x=>x.classList.toggle('active',x===b));renderQuizBody();});
  document.getElementById('btn-quiz-timer-toggle').onclick=e=>{qTimerEnabled=!qTimerEnabled;e.currentTarget.textContent=`Timer: ${qTimerEnabled?'15s':'OFF'}`;renderQuizBody();};
  document.getElementById('btn-spot-cancel').onclick=()=>{spotModeActive=false;document.getElementById('spot-banner').classList.add('hidden');openQuizModal(qTrack);};
  document.getElementById('nav-passport').onclick=()=>openPassportHub('card');
  document.getElementById('btn-phub-close').onclick=()=>{document.getElementById('passport-hub').classList.replace('open','closed');if(typeof setAppView==='function')setAppView('globe');};
  document.querySelectorAll('[data-ptab]').forEach(b=>b.onclick=()=>{pTab=b.dataset.ptab;renderPassportHub();});
  document.getElementById('btn-census-to-passport').onclick=()=>{document.getElementById('census-modal').classList.add('hidden');if(typeof setAppView==='function')setAppView('passport');else openPassportHub('card');};
  document.getElementById('btn-radar-toggle').onclick=()=>{radarActive=!radarActive;document.getElementById('radar-bar').classList.toggle('hidden',!radarActive);if(radarActive){const list=getAllActiveArtifacts(), i=list.findIndex(e=>e.isDaily?!Registry.state.dailyAnomalies.includes(e.id):!Registry.state.relics.includes(e.id));radarTargetIdx=i>=0?i:0;updateRadarUI();}};
  document.getElementById('btn-radar-fly').onclick=()=>{const eg=getAllActiveArtifacts()[radarTargetIdx%getAllActiveArtifacts().length]; if(eg.sub)setSubterranean(true); const dm=DOMAIN_BY_ID.get(eg.domain); if(dm)flyToDomain(dm,1.85);};
  document.getElementById('btn-radar-next').onclick=()=>{radarTargetIdx=(radarTargetIdx+1)%getAllActiveArtifacts().length;updateRadarUI();};
  document.getElementById('btn-radar-close').onclick=()=>{radarActive=false;document.getElementById('radar-bar').classList.add('hidden');};

  document.querySelectorAll('.qual-btn').forEach(b=>{b.classList.toggle('active',b.dataset.quality===currentQuality);b.onclick=async()=>{const qn=b.dataset.quality;if(qn===currentQuality)return;currentQuality=qn;document.querySelectorAll('.qual-btn').forEach(x=>x.classList.toggle('active',x===b));showToast(`Loading ${qn}...`);const fresh=await buildBattleworldMaps(qn,()=>{});textures=fresh;paintFactionHeatmap(textures);const cfg=QUALITY_PROFILES[qn];terrainMesh.geometry.dispose();terrainMesh.geometry=new THREE.SphereGeometry(GLOBE_RADIUS,cfg.segW,cfg.segH);terrainUniforms.uDataTex.value=textures.bw.data;terrainUniforms.uFactionTex.value=textures.bw.factionTex;terrainUniforms.uCloudTex.value=textures.bw.cloud;buildWeatherParticles(cfg.weatherScale);buildCurrents(cfg.weatherScale);applySurfaceMode(surfaceMode);};});
  document.querySelectorAll('.filter-chip').forEach(b=>b.onclick=()=>{activeFilter=b.dataset.filter;document.querySelectorAll('.filter-chip').forEach(x=>x.classList.toggle('active',x===b));applyFilters();});
  const eraDesc={'1984':"1984 Secret Wars",'2015':'2015 Secret Wars — 41 Baronies','2026':'2026 Avengers: Doomsday','ALL':'Full Atlas (44 Realms)'};
  const setEra = (er) => {
    activeEra = er;
    document.querySelectorAll('.era-btn').forEach(x => x.classList.toggle('active', x.dataset.era === er));
    document.querySelectorAll('[data-scrub]').forEach(x => {
      const on = x.dataset.scrub === er;
      x.classList.toggle('active', on);
      x.classList.toggle('bg-emerald-500/25', on);
      x.classList.toggle('text-emerald-200', on);
      x.classList.toggle('border', on);
      x.classList.toggle('border-emerald-400/45', on);
      x.classList.toggle('font-bold', on);
    });
    document.getElementById('era-subtitle').textContent = eraDesc[er] || 'Full Atlas';
    applyFilters();
  };
  document.querySelectorAll('.era-btn').forEach(b=>b.onclick=()=>setEra(b.dataset.era));
  document.querySelectorAll('[data-scrub]').forEach(b=>b.onclick=()=>setEra(b.dataset.scrub));
  document.querySelectorAll('.mode-btn').forEach(b=>b.onclick=()=>applySurfaceMode(b.dataset.surface));
  document.querySelectorAll('.light-btn').forEach(b=>b.onclick=()=>{lightingMode=Number(b.dataset.light);document.querySelectorAll('.light-btn').forEach(x=>x.classList.toggle('active',x===b));terrainUniforms.uLightMode.value=cloudUniforms.uLightMode.value=lightingMode;});
  document.getElementById('btn-controls-toggle').onclick=()=>{const dr=document.getElementById('controls-drawer'),open=dr.classList.contains('hidden');closeAllDrawers();if(open)dr.classList.remove('hidden');};
  document.getElementById('btn-close-controls').onclick=()=>{document.getElementById('controls-drawer').classList.add('hidden');document.getElementById('fab-layers')?.classList.remove('active');};
  document.getElementById('btn-close-card').onclick=()=>document.getElementById('voyager-card').classList.replace('open','closed');
  const mExp=document.getElementById('btn-vc-mini-expand'); if(mExp) mExp.onclick=()=>{ const vc=document.getElementById('voyager-card'); vc.classList.remove('compact'); const sb=document.getElementById('btn-toggle-card-size'); if(sb) sb.textContent='⤡ Compact'; };
  const mTap=document.getElementById('vc-mini-tap'); if(mTap) mTap.onclick=()=>{ const vc=document.getElementById('voyager-card'); vc.classList.remove('compact'); const sb=document.getElementById('btn-toggle-card-size'); if(sb) sb.textContent='⤡ Compact'; };
  const mCls=document.getElementById('btn-vc-mini-close'); if(mCls) mCls.onclick=()=>document.getElementById('voyager-card').classList.replace('open','closed');
  const mAtk=document.getElementById('btn-vc-attack'); if(mAtk) mAtk.onclick=()=>{ const tid=selectedDomain?.id; document.getElementById('voyager-card').classList.replace('open','closed'); siegeArena?.open(tid, 'attack'); };
  document.getElementById('tab-twin').onclick=()=>{if(selectedDomain)updateCardHero(selectedDomain,'twin');};
  document.getElementById('tab-lore').onclick=()=>{if(selectedDomain)updateCardHero(selectedDomain,'lore');};
  document.getElementById('btn-card-sub').onclick=()=>setSubterranean(!showSubterranean);
  document.getElementById('btn-exit-flyover').onclick=stopFlyover;
  document.getElementById('btn-dismiss-breach').onclick=()=>toggleShieldBreach(false);
  document.getElementById('btn-toggle-read').onclick=()=>{if(!selectedDomain)return;Registry.toggleRead(selectedDomain.id);updateCardButtons(selectedDomain);SFX.playSelect();};
  document.getElementById('btn-stamp-passport').onclick=()=>{if(!selectedDomain)return;const n=Registry.stampDomain(selectedDomain.id);if(typeof contributeWar==='function')contributeWar(15,selectedDomain.id);updateCardButtons(selectedDomain);updateNavStatus();SFX.playChord();showToast(`★ Stamped: ${selectedDomain.name} (${n}/44)`,true);};
  document.getElementById('relief-slider').oninput=e=>{reliefScale=Number(e.target.value);document.getElementById('relief-val').textContent=`${reliefScale.toFixed(1)}×`;terrainUniforms.uReliefScale.value=reliefScale;updatePinVisuals();};
  document.getElementById('cloud-slider').oninput=e=>{cloudCover=Number(e.target.value);document.getElementById('cloud-val').textContent=`${Math.round(cloudCover*100)}%`;terrainUniforms.uCloudCover.value=cloudUniforms.uCloudCover.value=cloudCover;};
  document.getElementById('sun-slider').oninput=e=>{sunAngleDeg=Number(e.target.value);updateSun();};
  document.getElementById('btn-clouds').onclick=e=>{showClouds=!showClouds;cloudMesh.visible=showClouds;e.currentTarget.classList.toggle('active',showClouds);};
  document.getElementById('btn-borders').onclick=e=>{showBorders=!showBorders;terrainUniforms.uBorderGlow.value=showBorders?1:0;e.currentTarget.classList.toggle('active',showBorders);};
  document.getElementById('btn-landmarks').onclick=e=>{showLandmarks=!showLandmarks;landmarkGroup.visible=showLandmarks&&surfaceMode==='battleworld';e.currentTarget.classList.toggle('active',showLandmarks);};
  document.getElementById('btn-currents').onclick=e=>{showCurrents=!showCurrents;if(currentsGroup)currentsGroup.visible=showCurrents&&surfaceMode!=='earth';e.currentTarget.classList.toggle('active',showCurrents);};
  document.getElementById('btn-bloom').onclick=e=>{showBloom=!showBloom;e.currentTarget.classList.toggle('active',showBloom);showToast(showBloom?'Selective Bloom ON':'Selective Bloom OFF');};
  document.getElementById('btn-patrols').onclick=e=>{showPatrols=!showPatrols;if(patrolGroup)patrolGroup.visible=showPatrols&&surfaceMode!=='earth';e.currentTarget.classList.toggle('active',showPatrols);};
  document.getElementById('btn-pop-rings').onclick=e=>{showPopRings=!showPopRings;updatePinVisuals();e.currentTarget.classList.toggle('active',showPopRings);};
  document.getElementById('btn-faction-heat').onclick=e=>{showFactionHeatmap=!showFactionHeatmap;if(showFactionHeatmap)paintFactionHeatmap(textures);terrainUniforms.uFactionHeat.value=showFactionHeatmap?1:0;updatePinVisuals();e.currentTarget.classList.toggle('active',showFactionHeatmap);};
  document.getElementById('btn-subterranean').onclick=()=>setSubterranean(!showSubterranean);
  document.getElementById('btn-weather').onclick=e=>{showWeather=!showWeather;weatherGroup.visible=auroraGroup.visible=showWeather&&surfaceMode!=='earth';e.currentTarget.classList.toggle('active',showWeather);};
  document.getElementById('btn-breach').onclick=()=>toggleShieldBreach();
  document.getElementById('btn-autorotate').onclick=e=>{autoRotate=!autoRotate;e.currentTarget.classList.toggle('active',autoRotate);};
  document.getElementById('btn-sound').onclick=e=>{const on=SFX.toggle();e.currentTarget.classList.toggle('active',on);if(on)SFX.playAmbientBiome(selectedDomain?.biome||'alpine');else SFX.stopAmbient();};
  document.getElementById('btn-photo').onclick=togglePhotoMode;
  document.getElementById('btn-reset').onclick=()=>{stopFlyover();stopTour();SFX.playWhoosh();flyAnim={startDir:camera.position.clone().normalize(),endDir:new THREE.Vector3(0.32,1.05,3.30).normalize(),startDist:camera.position.length(),endDist:3.38,peakBoost:0.25,startTime:performance.now(),duration:750};};
  document.getElementById('btn-skip-intro').onclick=endIncursion;
  document.getElementById('btn-zoom-in').onclick=()=>camera.position.setLength(Math.max(1.24,camera.position.length()*0.82));
  document.getElementById('btn-zoom-out').onclick=()=>camera.position.setLength(Math.min(5.2,camera.position.length()*1.22));
  document.getElementById('btn-compass').onclick=()=>{flyAnim={startDir:camera.position.clone().normalize(),endDir:new THREE.Vector3(0,0.42,0.9).normalize(),startDist:camera.position.length(),endDist:2.85,peakBoost:0.22,startTime:performance.now(),duration:680};};

  const sIn=document.getElementById('domain-search'), sRes=document.getElementById('search-results');
  const runSearch=q=>{
    const qu=q.trim().toLowerCase();
    const doms=DOMAINS.filter(d=>!qu||d.name.toLowerCase().includes(qu)||d.biome.toLowerCase().includes(qu)).slice(0,8);
    const facs=qu?FACTIONS.filter(f=>f.name.toLowerCase().includes(qu)||f.short.toLowerCase().includes(qu)).slice(0,3):[];
    const cits=qu?Registry.searchCitizens(qu).slice(0,4):[];
    sRes.innerHTML=[
      ...doms.map(d=>`<button data-sid="${d.id}" class="w-full text-left px-3 py-1.5 hover:bg-white/10 flex justify-between text-xs"><span class="text-white">#${d.num} ${escapeHTML(d.name)}</span><span class="text-[9px] font-mono-tech text-slate-400">${d.biome.toUpperCase()}</span></button>`),
      ...facs.map(f=>`<button data-fid="${f.id}" class="w-full text-left px-3 py-1.5 hover:bg-white/10 flex justify-between text-xs border-t border-white/5"><span style="color:${f.color}" class="font-semibold">${escapeHTML(f.short)}</span><span class="text-[9px] font-mono-tech text-slate-400">FACTION</span></button>`),
      ...cits.map(c=>`<button data-sid="${c.domainId}" class="w-full text-left px-3 py-1.5 hover:bg-white/10 flex justify-between text-xs border-t border-white/5"><span class="font-mono-tech ${c.isCanon?'text-amber-200':'text-emerald-300 font-bold'}">${escapeHTML(c.display)}</span><span class="text-[9px] text-slate-300">${escapeHTML(DOMAIN_BY_ID.get(c.domainId)?.name||'')}</span></button>`)
    ].join('')||'<div class="px-3 py-2 text-xs text-slate-400">No matches</div>';
    sRes.querySelectorAll('button').forEach(b=>b.onclick=()=>{if(b.dataset.fid){const f=FACTION_BY_ID.get(b.dataset.fid), dm=DOMAIN_BY_ID.get(f?.homes?.[0]); if(dm)selectDomain(dm,true);}else{const dm=DOMAIN_BY_ID.get(b.dataset.sid); if(dm)selectDomain(dm,true);} sIn.value='';sRes.classList.add('hidden');});
    sRes.classList.remove('hidden');
  };
  sIn.onfocus=()=>runSearch(sIn.value); sIn.oninput=()=>runSearch(sIn.value);

  document.getElementById('btn-census-toggle').onclick=()=>openCensusModal('overview');
  document.getElementById('btn-close-census').onclick=()=>{document.getElementById('census-modal').classList.add('hidden');if(currentAppView==='census'&&typeof setAppView==='function')setAppView('globe');};
  document.getElementById('census-scope-all').onclick=()=>{censusScope='all';document.getElementById('census-scope-all').classList.add('active');document.getElementById('census-scope-live').classList.remove('active');renderCensusBody();};
  document.getElementById('census-scope-live').onclick=()=>{censusScope='live';document.getElementById('census-scope-live').classList.add('active');document.getElementById('census-scope-all').classList.remove('active');renderCensusBody();};
  document.querySelectorAll('[data-ctab]').forEach(b=>b.onclick=()=>{censusTab=b.dataset.ctab;document.querySelectorAll('[data-ctab]').forEach(x=>x.classList.toggle('active',x===b));renderCensusBody();});
  document.getElementById('cmd-input').oninput=e=>renderCmdResults(e.target.value);
  document.getElementById('cmd-modal').onclick=e=>{if(e.target.id==='cmd-modal')closeCmdPalette();};
  document.addEventListener('keydown', e => {
    const typing=['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName);
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openCmdPalette();return;}
    if(e.key==='Escape'){document.getElementById('feedback-modal')?.classList.add('hidden');if(typeof isTourOrWelcomeOpen==='function'&&isTourOrWelcomeOpen()){closeWelcomeModal(true);endOnboardTour(true);return;}if(typeof interceptorActive!=='undefined'&&interceptorActive){stopInterceptor(false);return;}document.getElementById('herodle-modal')?.classList.add('hidden');document.getElementById('connections-modal')?.classList.add('hidden');document.getElementById('interceptor-modal')?.classList.add('hidden');closeCmdPalette();stopQTimer();stopChronicle();document.getElementById('quiz-modal').classList.add('hidden');document.getElementById('hometown-modal').classList.add('hidden');document.getElementById('dilemma-modal').classList.add('hidden');document.getElementById('census-modal').classList.add('hidden');document.getElementById('decode-modal').classList.add('hidden');if(typeof setAppView==='function')setAppView('globe');else closeAllDrawers();return;}
    if(!typing&&e.key==='/'){e.preventDefault();openCmdPalette();}
    if(!typing&&e.key.toLowerCase()==='h') togglePhotoMode();
  });
  initRoute();
}

function applyDeepLinks() {
  const p=new URLSearchParams(location.search);
  if(p.get('view')==='census') openCensusModal('overview');
  if(p.get('view')==='passport') openPassportHub('card');
  if(p.get('view')==='quiz') openQuizModal(p.get('track')==='world'?'world':(p.get('track')==='mystery'?'mystery':'marvel'));
  if(p.get('view')==='mystery') openQuizModal('mystery');
  if(p.get('view')==='hometown') openHometownModal();
  if(p.get('view')==='story') openChronicle();
  if(p.get('view')==='dilemma') openDilemmaModal();
  if(p.get('view')==='expedition') openExpeditionCard();
  const dom=p.get('domain'); if(dom){const d=DOMAIN_BY_ID.get(dom);if(d)selectDomain(d,true);}
  const cit=p.get('citizen'); if(cit){const r=Registry.getCitizen(cit);if(r){const d=DOMAIN_BY_ID.get(r.domainId);if(d)selectDomain(d,true);}}
}
function dismissLoading(runIntro=true) {
  const ov=document.getElementById('loading-overlay'); if(!ov||ov.dataset.done)return;
  ov.dataset.done='1'; ov.style.opacity='0';
  setTimeout(()=>{ov.remove(); if(runIntro){const hasDL=/[?&](domain|citizen|view)=/.test(location.search); if(hasDL)applyDeepLinks(); else if(renderer&&incursionGroup)startIncursion();}},340);
}

/* ============================================================================
   BATTLEWORLD v2 — GUIDE DIRECTORY, LIVE WAR, INCURSION, DUELS & SHEET UX
============================================================================ */
// [extracted to ES module: /^const GUIDE_ITEMS = \[/]
// GUIDE_BY_ID -> data/guide.js

// Expand Passport Card Frames
const CARD_FRAMES = [
  { id:'standard', label:'Standard', req:'Unlocked', unlocked:()=>true, cls:'' },
  { id:'doom-gold', label:'Doom Gold', req:'3d Streak or 500 XP', unlocked:()=>Registry.state.streak>=3||Registry.state.xp>=500, cls:'frame-doom-gold' },
  { id:'void-violet', label:'Void Violet', req:'7d Streak or 1000 XP', unlocked:()=>Registry.state.streak>=7||Registry.state.xp>=1000, cls:'frame-void-violet' },
  { id:'prism', label:'Multiverse Prism', req:'2000 XP or 5 Relics', unlocked:()=>Registry.state.xp>=2000||Registry.state.relics.length>=5, cls:'frame-prism' },
];

// Live backend state caches
let liveWarData = null;
let liveIncursionData = null;
let gTrack = 'fast', gSelectedId = null, gShowSpoiler = false;
let currentAppView = 'globe';
let homeBeaconGroup = null, incursionRingGroup = null, fxPool = null, signalRings = null, invSheet = null, updatesInbox = null, warArena = null, siegeArena = null;

async function fetchLiveWar() {
  try {
    const r = await fetch('/api/war');
    const j = await r.json();
    if (j.ok) {
      liveWarData = j;
      const ds = document.getElementById('desk-season');
      if (ds) {
        const hrs = Math.max(0, Math.floor((j.endsAt - Date.now()) / 3600000));
        const days = Math.floor(hrs / 24);
        const top = j.standings?.[0];
        const tf = top ? FACTION_BY_ID.get(top.factionId) : null;
        ds.textContent = `${j.seasonKey} · ${tf?tf.short+' Leads':'War Live'} · ${days}d ${hrs%24}h left`;
      }
    }
  } catch (e) {}
}

async function fetchLiveIncursion() {
  try {
    const headers = {};
    const tok = Registry.getToken?.();
    if (tok) headers['Authorization'] = 'Bearer ' + tok;
    const r = await fetch('/api/incursion', { headers });
    const j = await r.json();
    if (j.ok) {
      liveIncursionData = j;
      const dom = DOMAIN_BY_ID.get(j.domainId);
      const lbl = document.getElementById('ic-chip-label');
      const pct = document.getElementById('ic-chip-pct');
      if (lbl) lbl.textContent = j.solvedByMe ? `Incursion Stabilized · ${dom?dom.name:j.domainId}` : `Incursion: ${dom?dom.name:j.domainId}`;
      if (pct) pct.textContent = `${j.pct}%`;
      buildLiveGlobeBeacons();
    }
  } catch (e) {}
}

async function contributeWar(points = 25, domainId = null) {
  const tok = Registry.getToken?.();
  if (!tok) return;
  try {
    await fetch('/api/war/contribute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok },
      body: JSON.stringify({ points, domainId: domainId || Registry.state.homeDomain || 'doomstadt' }),
    });
    fetchLiveWar();
  } catch (e) {}
}

async function solveDailyIncursion() {
  const tok = Registry.getToken?.();
  if (!tok) { showToast('Sign in with your PIN first to join the global defense!'); setAppView('passport'); return; }
  const r = await fetch('/api/incursion/solve', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok },
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { showToast(j.error || 'Could not record defense.'); return; }
  if (!j.alreadySolved) {
    Registry.state.xp += 120;
    Registry.save();
    SFX.playChord();
    showToast('★ Global Incursion Stabilized! +120 XP & +100 War Pts', true);
  } else {
    showToast('Already stabilized today — return tomorrow UTC!');
  }
  await fetchLiveIncursion();
  await fetchLiveWar();
  updateAvatarUI();
  if (document.getElementById('play-hub')?.classList.contains('open')) renderPlayHub();
  if (document.getElementById('war-hub')?.classList.contains('open')) renderWarHub();
}

function buildLiveGlobeBeacons() {
  if (!scene) return;
  if (homeBeaconGroup) scene.remove(homeBeaconGroup);
  if (incursionRingGroup) scene.remove(incursionRingGroup);
  homeBeaconGroup = new THREE.Group();
  incursionRingGroup = new THREE.Group();

  // Personal golden Home Beacon
  const homeId = Registry.state.homeDomain || Registry.state.hometownDomain;
  if (homeId && DOMAIN_BY_ID.has(homeId)) {
    const hd = DOMAIN_BY_ID.get(homeId);
    const pos = latLonToVec3(hd.lat, hd.lon, getPinRadius(hd.lat, hd.lon) + 0.012);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.042, 0.056, 32),
      new THREE.MeshBasicMaterial({ color: '#fde047', side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthWrite: false })
    );
    ring.position.copy(pos); ring.lookAt(pos.clone().multiplyScalar(2));
    homeBeaconGroup.add(ring);
  }

  // Daily Global Incursion flaring crimson ring
  if (liveIncursionData?.domainId && DOMAIN_BY_ID.has(liveIncursionData.domainId)) {
    const idm = DOMAIN_BY_ID.get(liveIncursionData.domainId);
    const pos = latLonToVec3(idm.lat, idm.lon, getPinRadius(idm.lat, idm.lon) + 0.014);
    const col = liveIncursionData.solvedByMe ? '#34d399' : '#fb7185';
    const r1 = new THREE.Mesh(
      new THREE.RingGeometry(0.058, 0.072, 36),
      new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false })
    );
    r1.position.copy(pos); r1.lookAt(pos.clone().multiplyScalar(2));
    incursionRingGroup.add(r1);
  }
  scene.add(homeBeaconGroup, incursionRingGroup);
}

function updateAvatarUI() {
  const st = Registry.state;
  const initEl = document.getElementById('app-avatar-initials');
  const dotEl = document.getElementById('app-avatar-dot');
  if (initEl) {
    if (st.onboarded && st.citizenId) initEl.textContent = st.citizenId.slice(0, 2).toUpperCase();
    else initEl.innerHTML = '<svg class="w-4 h-4 text-emerald-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
  }
  if (dotEl) {
    const fac = FACTION_BY_ID.get(st.confirmedFaction);
    dotEl.style.background = st.onboarded && fac ? fac.color : '#fde047';
  }
}

function closeAllSheets() {
  ['passport-hub','voyager-card','guide-drawer','play-hub','war-hub'].forEach(id => {
    const el = document.getElementById(id); if (el) el.classList.replace('open','closed');
  });
  document.getElementById('controls-drawer')?.classList.add('hidden');
  document.getElementById('explore-drawer')?.classList.add('hidden');
  document.getElementById('expedition-card')?.classList.add('hidden');
  document.getElementById('census-modal')?.classList.add('hidden');
  document.getElementById('fab-layers')?.classList.remove('active');
}

function setAppView(view) {
  currentAppView = view;
  document.querySelectorAll('[data-appview]').forEach(b => b.classList.toggle('active', b.dataset.appview === view));
  closeAllSheets();
  if (view === 'guide') {
    document.getElementById('guide-drawer').classList.replace('closed','open');
    renderGuideSheet();
  } else if (view === 'play') {
    document.getElementById('play-hub').classList.replace('closed','open');
    renderPlayHub();
  } else if (view === 'war') {
    document.getElementById('war-hub').classList.replace('closed','open');
    renderWarHub();
    fetchLiveWar(); fetchLiveIncursion();
  } else if (view === 'census') {
    openCensusModal('overview');
  } else if (view === 'passport') {
    openPassportHub('card');
  }
}

/* --- Watch & Read Order Resource Directory --- */
// [extracted to ES module: /^function collectPrereqChain\(/]

function isGuideWatched(id) {
  const arr = Registry.state.guideWatched || [];
  return Array.isArray(arr) && arr.includes(id);
}
function toggleGuideWatched(id) {
  if (!Array.isArray(Registry.state.guideWatched)) Registry.state.guideWatched = [];
  const has = Registry.state.guideWatched.includes(id);
  if (has) Registry.state.guideWatched = Registry.state.guideWatched.filter(x => x !== id);
  else {
    Registry.state.guideWatched.push(id);
    Registry.state.xp += 15;
    showToast('✓ Progress synced (+15 XP)', true);
    contributeWar(15);
  }
  Registry.save();
  renderGuideSheet();
}

function renderGuideSheet() {
  const bar = document.getElementById('guide-track-bar');
  const prog = document.getElementById('guide-progress-wrap');
  const body = document.getElementById('guide-body');
  const titleEl = document.getElementById('guide-header-title');
  if (!body) return;

  if (gSelectedId && GUIDE_BY_ID.has(gSelectedId)) {
    const item = GUIDE_BY_ID.get(gSelectedId);
    bar.classList.add('hidden');
    body.scrollTop = 0;
    titleEl.textContent = item.title;
    const chain = collectPrereqChain(item.id);
    const watched = isGuideWatched(item.id);
    const nexts = (item.leadsTo || []).map(id => GUIDE_BY_ID.get(id)).filter(Boolean);
    const realms = (item.realms || []).map(id => DOMAIN_BY_ID.get(id)).filter(Boolean);
    const typeColor = item.type==='Movie'?'text-emerald-300 border-emerald-400/40 bg-emerald-500/15':(item.type==='Series'?'text-sky-300 border-sky-400/40 bg-sky-500/15':'text-amber-300 border-amber-400/40 bg-amber-500/15');
    prog.innerHTML = `<div class="flex items-center justify-between gap-2">
      <button id="btn-guide-back" class="text-[11px] font-semibold text-emerald-300 hover:text-white flex items-center gap-1">← Back to List</button>
      <button id="btn-guide-toggle-watch" class="px-3 py-1.5 rounded-xl text-[11px] font-bold border ${watched?'bg-emerald-500/25 border-emerald-400 text-emerald-200':'bg-white/8 border-white/20 text-slate-200'}">${watched?'✓ Completed':'Mark Watched / Read'}</button>
    </div>`;
    body.innerHTML = `
      <div class="ge-card rounded-2xl p-4 space-y-2.5">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-[9.5px] font-mono-tech font-bold px-2 py-0.5 rounded-full border ${typeColor}">${item.type.toUpperCase()}</span>
          <span class="text-[9.5px] font-mono-tech px-2 py-0.5 rounded-full bg-white/8 text-slate-300">${item.year}</span>
          <span class="text-[9.5px] font-mono-tech px-2 py-0.5 rounded-full bg-white/8 text-amber-200">${item.phase}</span>
        </div>
        <h3 class="font-display text-lg font-bold text-white leading-tight">${escapeHTML(item.title)}</h3>
        <p class="text-[12px] text-slate-200 leading-relaxed">${escapeHTML(item.summary)}</p>
        <button id="btn-guide-spoiler" class="text-[10.5px] font-semibold text-amber-300 hover:text-amber-200 underline">${gShowSpoiler?'Hide Spoiler Connection':'Show Spoiler Connection'}</button>
        ${gShowSpoiler?`<div class="rounded-xl p-2.5 bg-amber-950/35 border border-amber-400/35 text-[11px] text-amber-100 leading-relaxed">${escapeHTML(item.spoiler)}</div>`:''}
        <div class="flex flex-wrap gap-1.5 pt-1">
          ${(item.links||[]).map(l=>`<a href="${l.url}" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-[10.5px] font-semibold text-slate-100">${escapeHTML(l.label)} ↗</a>`).join('')}
        </div>
      </div>

      <div class="ge-card rounded-2xl p-4 space-y-2">
        <div class="text-[10px] font-mono-tech uppercase tracking-wider text-sky-300 font-bold">Watch / Read Before This — Exact Order (${chain.length})</div>
        <div class="space-y-2 pt-1">
          ${chain.map((step, i) => {
            const isCur = step.id === item.id;
            const stDone = isGuideWatched(step.id);
            return `<button data-gopen="${step.id}" class="prereq-step w-full text-left block pb-1 group">
              <span class="prereq-dot ${isCur?'current':(stDone?'done':'')}"></span>
              <div class="flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 border ${isCur?'bg-amber-500/12 border-amber-400/45':'bg-black/35 border-white/8 group-hover:border-sky-400/50'}">
                <div class="min-w-0">
                  <div class="text-[11.5px] font-semibold ${isCur?'text-amber-200':'text-white'} truncate">${i+1}. ${escapeHTML(step.title)}</div>
                  <div class="text-[9.5px] font-mono-tech text-slate-400">${step.year} · ${step.type} · ${step.phase}</div>
                </div>
                <span class="text-[10px] font-mono-tech shrink-0 ${stDone?'text-emerald-300':'text-slate-500'}">${isCur?'THIS':(stDone?'✓':'→')}</span>
              </div>
            </button>`;
          }).join('')}
        </div>
      </div>

      ${nexts.length ? `<div class="ge-card rounded-2xl p-3.5 space-y-2">
        <div class="text-[10px] font-mono-tech uppercase tracking-wider text-emerald-300 font-bold">Leads Into Next</div>
        <div class="flex flex-wrap gap-1.5">
          ${nexts.map(n=>`<button data-gopen="${n.id}" class="px-2.5 py-1.5 rounded-xl bg-emerald-500/12 hover:bg-emerald-500/25 border border-emerald-400/40 text-[11px] font-semibold text-emerald-100">${escapeHTML(n.title)} (${n.year}) →</button>`).join('')}
        </div>
      </div>` : ''}

      ${realms.length ? `<div class="ge-card rounded-2xl p-3.5 space-y-2">
        <div class="text-[10px] font-mono-tech uppercase tracking-wider text-violet-300 font-bold">Connected Realms on the 3D Globe</div>
        <div class="flex flex-wrap gap-1.5">
          ${realms.map(d=>`<button data-gfly="${d.id}" class="px-2.5 py-1.5 rounded-xl bg-violet-500/15 hover:bg-violet-500/30 border border-violet-400/45 text-[11px] font-semibold text-violet-100">Fly to #${d.num} ${escapeHTML(d.name)}</button>`).join('')}
        </div>
      </div>` : ''}
    `;
    document.getElementById('btn-guide-back').onclick = () => { gSelectedId = null; gShowSpoiler = false; renderGuideSheet(); };
    document.getElementById('btn-guide-toggle-watch').onclick = () => toggleGuideWatched(item.id);
    document.getElementById('btn-guide-spoiler').onclick = () => { gShowSpoiler = !gShowSpoiler; renderGuideSheet(); };
    body.querySelectorAll('[data-gopen]').forEach(b => b.onclick = () => { gSelectedId = b.dataset.gopen; gShowSpoiler = false; renderGuideSheet(); });
    body.querySelectorAll('[data-gfly]').forEach(b => b.onclick = () => {
      const dm = DOMAIN_BY_ID.get(b.dataset.gfly);
      if (dm) { setAppView('globe'); selectDomain(dm, true); }
    });
    return;
  }

  bar.classList.remove('hidden');
  bar.querySelectorAll('[data-gtrack]').forEach(b => b.classList.toggle('active', b.dataset.gtrack === gTrack));
  titleEl.textContent = gTrack==='fast'?'Fast Track to Secret Wars':(gTrack==='comics'?'Comics Road to Battleworld':'Full Infinity + Multiverse Saga');
  const list = GUIDE_ITEMS.filter(x => x.tracks.includes(gTrack));
  const doneCount = list.filter(x => isGuideWatched(x.id)).length;
  const pct = list.length ? Math.round((doneCount / list.length) * 100) : 0;

  prog.innerHTML = `<div class="flex items-center justify-between text-[10px] font-mono-tech mb-1.5">
    <span class="text-slate-300">${doneCount} / ${list.length} completed</span>
    <span class="text-emerald-300 font-bold">${pct}% Ready for Secret Wars</span>
  </div>
  <div class="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden"><div class="h-full bg-gradient-to-r from-emerald-400 via-sky-400 to-amber-300 transition-all" style="width:${pct}%"></div></div>`;

  body.innerHTML = `<div class="text-[11px] text-slate-400 pb-1">Tap any movie, series, or comic to see its full watch/read prerequisite order before it.</div>` +
    list.map((it, idx) => {
      const done = isGuideWatched(it.id);
      const tBadge = it.type==='Movie'?'bg-emerald-500/15 text-emerald-300 border-emerald-400/35':(it.type==='Series'?'bg-sky-500/15 text-sky-300 border-sky-400/35':'bg-amber-500/15 text-amber-300 border-amber-400/35');
      return `<div class="guide-card ge-card rounded-2xl p-3 flex items-center gap-3 cursor-pointer" data-gopen="${it.id}">
        <button data-gcheck="${it.id}" class="w-7 h-7 rounded-full border shrink-0 flex items-center justify-center text-xs font-bold ${done?'bg-emerald-500 border-emerald-300 text-slate-950':'border-white/25 bg-black/40 text-transparent hover:border-emerald-400'}" aria-label="Toggle completed">✓</button>
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-1.5 mb-0.5">
            <span class="text-[9px] font-mono-tech text-slate-500 font-bold">#${idx+1}</span>
            <span class="text-[8.5px] font-mono-tech font-bold px-1.5 py-0.5 rounded border ${tBadge}">${it.type.toUpperCase()}</span>
            <span class="text-[9.5px] font-mono-tech text-slate-400">${it.year}</span>
          </div>
          <div class="font-display font-bold text-[13px] text-white truncate">${escapeHTML(it.title)}</div>
          <div class="text-[10.5px] text-slate-400 truncate">${it.prereqs.length?`${it.prereqs.length} prerequisite${it.prereqs.length>1?'s':''} · Tap for order`:'Starting point · No prerequisites'}</div>
        </div>
        <span class="text-slate-500 text-sm shrink-0">›</span>
      </div>`;
    }).join('');

  body.querySelectorAll('[data-gcheck]').forEach(b => b.onclick = (e) => { e.stopPropagation(); toggleGuideWatched(b.dataset.gcheck); });
  body.querySelectorAll('[data-gopen]').forEach(c => c.onclick = () => { gSelectedId = c.dataset.gopen; gShowSpoiler = false; renderGuideSheet(); });
}

/* --- Unified Play & Live Events Hub --- */

/* --- v2.0 Phase 1: Unified Relic Hunt, Investigation Sheet, Play Pillar & War Room --- */
const RELIC_HUNT_KEY = 'bw_relic_hunt_v2';
function loadRelicHuntState() {
  const day = Registry.utcDayKey();
  const s = safeGetJSON(RELIC_HUNT_KEY, null);
  if (s && s.dayKey === day) return s;
  return { dayKey: day, stopIdx: 0, scannedIds: [], done: false, practice: false };
}
function saveRelicHuntState(st) { safeSetJSON(RELIC_HUNT_KEY, st); }

function getCameraAnchorDomain() {
  if (!camera) return DOMAINS[0];
  const { lat, lon } = vec3ToLatLon(camera.position.clone().normalize());
  let best = DOMAINS[0], bestKm = Infinity;
  DOMAINS.forEach(d => { const km = haversineKm(lat, lon, d.lat, d.lon); if (km < bestKm) { bestKm = km; best = d; } });
  return best;
}

function openUnifiedRelicHunt(practice = false) {
  closeAllSheets();
  const day = Registry.utcDayKey();
  const hunt = getDailyRelicHunt(day);
  const st = loadRelicHuntState();
  if (practice) { st.stopIdx = 0; st.scannedIds = []; st.practice = true; saveRelicHuntState(st); }
  const activeStop = hunt.stops[Math.min(2, st.stopIdx)];
  const band = st.stopIdx === 0 ? SIGNAL_BANDS.warm : (st.stopIdx === 1 ? SIGNAL_BANDS.hot : SIGNAL_BANDS.locked);

  // Show concentric 3D signal rings on the globe
  signalRings?.setTarget(activeStop.lat, activeStop.lon, st.stopIdx === 0 ? 'warm' : 'hot');
  flyToDomain(activeStop, 2.35);

  const steps = [
    { label: 'Stop 1/3', state: st.stopIdx > 0 ? 'done' : 'active' },
    { label: 'Stop 2/3', state: st.stopIdx > 1 ? 'done' : (st.stopIdx === 1 ? 'active' : 'pending') },
    { label: 'Stop 3/3', state: st.stopIdx > 2 ? 'done' : (st.stopIdx === 2 ? 'active' : 'pending') },
    { label: st.done && !practice ? 'Decoded' : 'Decode', state: st.done && !practice ? 'done' : 'pending' }
  ];
  const inRing = DOMAINS.filter(d => haversineDistance(activeStop, d) <= band.radiusKm + 1400).map(d => d.id);
  const isFinalStop = st.stopIdx >= 2;
  const objTxt = isFinalStop
    ? `Final signal in ${activeStop.name}! Tap the green "Open Decode Puzzle" button below to solve 3 clues and win +150 Iso-8.`
    : (st.stopIdx === 0
      ? `Tap any realm below (or inside the Amber ring on the globe), then press Scan to check how close you are.`
      : `Signal is HOT! Tap a nearby realm chip below, then press Scan to close in on ${hunt.relic.name}.`);

  invSheet?.open({
    mode: 'relic',
    title: `${hunt.relic.glyph || '◈'} ${hunt.relic.name}`,
    objective: st.done && !practice ? 'Replay for lore — daily +150 Iso-8 already claimed.' : objTxt,
    progressSteps: steps,
    sortMode: 'nearest',
    anchorProvider: () => {
      const lastId = st.scannedIds[st.scannedIds.length - 1];
      return lastId ? (DOMAIN_BY_ID.get(lastId) || activeStop) : activeStop;
    },
    inRingIds: inRing,
    guessedIds: st.scannedIds,
    ctaLabel: isFinalStop ? 'Decode' : 'Scan',
    showCenterBtn: true,
    detent: 'half',
    selectedId: isFinalStop ? activeStop.id : null,
    resultBannerHtml: isFinalStop
      ? `<button type="button" id="btn-rh-open-decode" class="btn-primary w-full min-h-[46px] rounded-xl text-white font-bold text-xs shadow-lg">🔓 Open Decode Puzzle (+150 Iso-8) →</button>`
      : ''
  });
  if (isFinalStop) {
    setTimeout(() => {
      const b = document.getElementById('btn-rh-open-decode');
      if (b) b.onclick = () => handleRelicHuntScan(activeStop);
    }, 60);
  }
}

function handleRelicHuntScan(domain) {
  const day = Registry.utcDayKey();
  const hunt = getDailyRelicHunt(day);
  const st = loadRelicHuntState();
  const target = hunt.stops[Math.min(2, st.stopIdx)];
  if (!st.scannedIds.includes(domain.id)) st.scannedIds.push(domain.id);
  const { km, band } = measureSignalToStop(domain, target);
  const hit = domain.id === target.id || km <= 900;

  if (hit) {
    SFX.playLock?.();
    if (st.stopIdx < 2) {
      st.stopIdx++;
      saveRelicHuntState(st);
      const nextT = hunt.stops[st.stopIdx];
      signalRings?.setTarget(nextT.lat, nextT.lon, 'hot');
      showToast(`✓ Stop ${st.stopIdx}/3 locked! Follow the tighter signal.`, true);
      openUnifiedRelicHunt(false);
    } else {
      signalRings?.setTarget(target.lat, target.lon, 'locked');
      invSheet?.close();
      openRelicDecodePuzzle(hunt.relic, {
        alreadyClaimed: st.done && !st.practice,
        onSolved: (rel) => {
          const already = st.done;
          st.done = true; st.practice = false; st.stopIdx = 3;
          saveRelicHuntState(st);
          if (!already) {
            Registry.claimArtifact(rel);
            Registry.state.xp += 75; Registry.save(); updateNavStatus();
            claimIso8Server('relic_hunt', { relicId: rel.id });
            contributeWar(75, rel.domain);
            showToast(`★ ${rel.name} Vaulted! +150 Iso-8 / XP`, true);
            setTimeout(() => updatesInbox?.maybeShowPushOptInPrompt?.(), 2600);
          }
          signalRings?.hide();
        }
      });
    }
  } else {
    SFX.playSelect();
    saveRelicHuntState(st);
    const map = new Map();
    map.set(domain.id, { label: band.label, color: band.color, icon: band.icon });
    invSheet?.update({
      guessedIds: st.scannedIds,
      statusTagByDomain: map,
      resultBannerHtml: `<div class="rounded-xl px-3 py-2 text-[11px] font-semibold border flex items-center justify-between" style="border-color:${band.color}88;background:${band.color}1a;color:${band.color}"><span>${band.icon} ${band.label}: ${escapeHTML(band.tip)}</span><span class="font-mono-tech">${km.toLocaleString()} km</span></div>`
    });
  }
}

function openDailyMysterySheet() {
  closeAllSheets();
  const day = Registry.utcDayKey(), d = Registry.ensureDay(day), m = d.mystery;
  const target = DOMAIN_BY_ID.get(m.targetId) || DOMAINS[0];
  const tagMap = new Map();
  (m.guesses || []).forEach(g => tagMap.set(g.domainId, { label: `${g.label} · ${g.km.toLocaleString()} km ${g.dir}`, color: g.hex, icon: g.emoji }));

  // ANTI-SPOILER RULE: Nearest sorts strictly from USER'S LAST GUESS (or camera center before guess #1) — NEVER hidden target!
  invSheet?.open({
    mode: 'mystery',
    title: m.won ? `✓ Solved: ${target.name}` : 'Daily Mystery Realm',
    objective: m.won ? `Solved in ${m.guesses.length} guess${m.guesses.length===1?'':'es'}! Share your spoiler-free grid.` : 'Guess today’s hidden realm in 6 tries. Nearest sorts from your last guess.',
    sortMode: 'nearest',
    anchorProvider: () => {
      const last = m.guesses?.[m.guesses.length - 1];
      return last ? (DOMAIN_BY_ID.get(last.domainId) || getCameraAnchorDomain()) : getCameraAnchorDomain();
    },
    guessedIds: (m.guesses || []).map(g => g.domainId),
    statusTagByDomain: tagMap,
    ctaLabel: 'Guess',
    showCenterBtn: false,
    detent: 'half',
    resultBannerHtml: m.won
      ? `<div class="rounded-xl p-2.5 bg-emerald-500/18 border border-emerald-400/50 flex items-center justify-between gap-2 text-[11px]"><span class="text-emerald-100 font-bold">🎉 ${escapeHTML(target.name)} (${m.guesses.length}/6)</span><button type="button" id="inv-myst-share" class="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 font-bold text-[10px]">Copy Grid</button></div>`
      : ''
  });
  setTimeout(() => {
    const sh = document.getElementById('inv-myst-share');
    if (sh) sh.onclick = () => {
      const grid = (m.guesses || []).map(g => g.emoji).join('');
      navigator.clipboard?.writeText(`Battleworld Mystery (${day}) — ${m.guesses.length}/6\n${grid}\nhttps://battle-world.pages.dev/`);
      showToast('Spoiler-free grid copied!');
    };
  }, 50);
}

let _p2Blueprints = [], _p2TerritoryState = null, _p2Rankings = null, _p2Armory = null, _p2SiegeMap = null, _p2Loading = false;
async function loadPhase2WarData() {
  if (_p2Loading) return; _p2Loading = true;
  try {
    const tid = Registry.state.homeDomain || 'manhattan';
    const [bpRes, rkRes, armRes, sgRes] = await Promise.all([
      apiFetch(`/api/territory/blueprints?territoryId=${encodeURIComponent(tid)}`),
      apiFetch('/api/rankings'),
      apiFetch('/api/armory'),
      apiFetch('/api/siege/map'),
    ]);
    if (bpRes.ok && bpRes.data) { _p2Blueprints = bpRes.data.blueprints || []; _p2TerritoryState = bpRes.data.territoryState || null; }
    if (rkRes.ok && rkRes.data) { _p2Rankings = rkRes.data; }
    if (armRes.ok && armRes.data) {
      _p2Armory = armRes.data;
      if (getAuthToken() && typeof armRes.data.iso8Balance === 'number') {
        Registry.state.iso8Balance = armRes.data.iso8Balance;
        Registry.state.xp = Math.max(Registry.state.xp || 0, armRes.data.xp || 0);
        Registry.state.mvpScore = armRes.data.mvpScore ?? Registry.state.mvpScore ?? 0;
        Registry.save();
      }
    }
    if (sgRes.ok && sgRes.data) { _p2SiegeMap = sgRes.data; }
  } catch {} finally { _p2Loading = false; }
}
async function claimIso8Server(activity, extra = {}) {
  if (!getAuthToken()) return null;
  const r = await apiFetch('/api/economy/claim', { method: 'POST', body: { activity, ...extra } });
  if (r.ok && r.data && typeof r.data.iso8Balance === 'number') {
    Registry.state.iso8Balance = r.data.iso8Balance;
    if (typeof r.data.xp === 'number') Registry.state.xp = Math.max(Registry.state.xp || 0, r.data.xp);
    Registry.save();
  }
  return r;
}

function renderWarHub() {
  const iso8Bal = Number(Registry.state.iso8Balance ?? 100);
  renderWarRoomView(document.getElementById('war-body'), {
    liveWarData, liveIncursionData, census: Registry.getCensus(),
    xp: Registry.state.xp || 0,
    mvpScore: Registry.state.mvpScore || 0,
    iso8Balance: iso8Bal,
    homeDomainId: Registry.state.homeDomain || 'manhattan',
    armory: _p2Armory,
    siegeMap: _p2SiegeMap,
    blueprints: _p2Blueprints,
    territoryState: _p2TerritoryState,
    rankings: _p2Rankings,
    onFlyDomain: (dm) => { setAppView('globe'); selectDomain(dm, true); },
    onSolveIncursion: () => solveDailyIncursion(),
    onOpenCensus: () => openCensusModal('overview'),
    onOpenPlay: () => setAppView('play'),
    onOpenSiege: (targetId, mode) => siegeArena?.open(targetId, mode),
    onBuyArmoryItem: async (itemKey) => {
      if (!getAuthToken()) { showToast('Sign in with your Citizen ID first.'); return; }
      const r = await apiFetch('/api/armory/buy', { method: 'POST', body: { itemKey } });
      if (!r.ok) { showToast(r.error || 'Could not unlock item'); return; }
      Registry.state.iso8Balance = r.data.iso8Balance;
      Registry.state.mvpScore = r.data.mvpScore ?? Registry.state.mvpScore ?? 0;
      Registry.save();
      showToast(`★ Unlocked & Equipped ${r.data.item?.label || 'item'}!`, true);
      await loadPhase2WarData(); renderWarHub();
    },
    onEquipArmoryItem: async (itemKey) => {
      const r = await apiFetch('/api/armory/equip', { method: 'POST', body: { itemKey } });
      if (!r.ok) { showToast(r.error || 'Could not equip item'); return; }
      showToast('✓ Equipped in your Siege loadout!');
      await loadPhase2WarData(); renderWarHub();
    },
    onRefundPartials: async () => {
      const r = await apiFetch('/api/armory/refund-partials', { method: 'POST' });
      if (!r.ok) { showToast(r.error || 'Could not refund'); return; }
      Registry.state.iso8Balance = r.data.iso8Balance;
      Registry.save();
      showToast(`◈ Refunded +${r.data.refunded} Iso-8 to your wallet!`, true);
      await loadPhase2WarData(); renderWarHub();
    },
    onFundBlueprint: async (bpKey) => {
      if (!getAuthToken() && !Registry.getToken()) { showToast('Sign in with your Citizen ID to fund blueprints.'); return; }
      const r = await apiFetch('/api/territory/fund', { method: 'POST', body: { blueprintKey: bpKey, amount: 50 } });
      if (!r.ok) { showToast(r.error || 'Could not fund blueprint'); return; }
      Registry.state.iso8Balance = r.data.iso8Balance;
      Registry.state.mvpScore = r.data.mvpScore ?? Registry.state.mvpScore ?? 0;
      _p2Blueprints = r.data.blueprints || _p2Blueprints;
      Registry.save();
      showToast(r.data.newlyArmed ? '★ Shared Team Dome Active!' : `Chipped in +${r.data.amountFunded} Iso-8!`, r.data.newlyArmed);
      await loadPhase2WarData(); renderWarHub();
    },
  });
  if (!_p2Armory || !_p2Blueprints.length) loadPhase2WarData().then(() => { if (document.getElementById('war-hub')?.classList.contains('open')) renderWarHub(); });
}

function applyDeepLinkV2() {
  const p = new URLSearchParams(location.search);
  const patch = p.get('patch');
  if (patch && DOMAIN_BY_ID.has(patch)) { setTimeout(() => selectDomain(DOMAIN_BY_ID.get(patch), true), 900); return; }
  const war = p.get('war');
  if (war === 'live' || war === 'rankings') { setTimeout(() => setAppView('war'), 900); return; }
  const relic = p.get('relic');
  if (relic && RELIC_BY_ID.has(relic)) { setTimeout(() => openUnifiedRelicHunt(false), 900); return; }
  if (p.get('play') === 'daily') { setTimeout(() => setAppView('play'), 900); return; }
  if (p.get('dispatch')) { setTimeout(() => updatesInbox?.open(), 900); return; }
}

function renderPlayHub() {
  const rh = loadRelicHuntState();
  renderPlayPillarView(document.getElementById('play-body'), {
    xp: Registry.state.xp || 0,
    iso8Balance: Number(Registry.state.iso8Balance ?? 100),
    dayState: Registry.ensureDay(),
    relicHuntDone: !!rh.done,
    relicHuntStops: rh.stopIdx || 0,
    interceptorBest: typeof getInterceptorBest === 'function' ? getInterceptorBest() : 0,
    guideWatchedCount: Array.isArray(Registry.state.guideWatched) ? Registry.state.guideWatched.length : 0,
    guideTotalCount: GUIDE_ITEMS.length,
    onOpenMystery: () => openDailyMysterySheet(),
    onOpenTrivia: () => openQuizModal('marvel'),
    onOpenDilemma: () => openDilemmaModal(),
    onOpenRelicHunt: () => openUnifiedRelicHunt(false),
    onOpenGuide: () => setAppView('guide'),
    onOpenHerodle: () => openHerodleModal(false),
    onOpenConnections: () => openConnectionsModal(),
    onOpenInterceptor: () => startInterceptor(),
    onOpenStory: () => { setAppView('globe'); openChronicle(); },
    onCreateDuel: () => createFriendDuel()
  });
  return;
}
function _legacyRenderPlayHubUnused() {
  const body = document.getElementById('play-body');
  if (!body) return;
  const incDom = liveIncursionData?.domainId ? DOMAIN_BY_ID.get(liveIncursionData.domainId) : null;
  const incPct = liveIncursionData?.pct || 0;
  const incSolves = liveIncursionData?.solves || 0;
  const incTarget = liveIncursionData?.target || 25;
  const warTop = (liveWarData?.standings || []).slice(0, 4);
  const warMax = Math.max(1, ...(warTop.map(w => w.totalScore)));

  body.innerHTML = `
    <div class="rounded-2xl p-4 border border-rose-400/45 bg-gradient-to-br from-rose-950/55 via-slate-950/80 to-slate-900/90 space-y-2.5">
      <div class="flex items-center justify-between gap-2">
        <div>
          <div class="text-[9.5px] font-mono-tech uppercase text-rose-300 font-bold tracking-wider">Daily Global Incursion</div>
          <div class="font-display text-base font-bold text-white">${incDom?'#'+incDom.num+' '+escapeHTML(incDom.name):'Scanning rift...'}</div>
        </div>
        <span class="font-mono-tech text-xs font-bold px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-200 border border-rose-400/40">${incPct}%</span>
      </div>
      <div class="w-full h-2 bg-black/55 rounded-full overflow-hidden"><div class="h-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400 transition-all" style="width:${incPct}%"></div></div>
      <div class="text-[10.5px] text-slate-300">${incSolves}/${incTarget} citizens stabilized today’s rift worldwide.</div>
      <div class="grid grid-cols-2 gap-2">
        <button id="btn-play-inc-fly" class="py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-semibold text-white">Fly to Rift</button>
        <button id="btn-play-inc-solve" class="py-2 rounded-xl ${liveIncursionData?.solvedByMe?'bg-emerald-500/20 border border-emerald-400/45 text-emerald-200':'btn-primary text-white'} text-[11px] font-bold">${liveIncursionData?.solvedByMe?'✓ Stabilized':'Stabilize (+120 XP)'}</button>
      </div>
    </div>

    <div class="ge-card rounded-2xl p-4 space-y-2.5 border border-amber-400/30">
      <div class="flex items-center justify-between">
        <div>
          <div class="text-[9.5px] font-mono-tech uppercase text-amber-300 font-bold tracking-wider">Live Faction War Season</div>
          <div class="font-display text-sm font-bold text-white">${liveWarData?.seasonKey||'Current Season'}</div>
        </div>
        <button id="btn-play-open-census" class="text-[10.5px] font-semibold text-emerald-300 hover:text-white">Full Census →</button>
      </div>
      <div class="space-y-2">
        ${warTop.length ? warTop.map((w,i)=>{
          const f = FACTION_BY_ID.get(w.factionId); if (!f) return '';
          const p = Math.max(4, Math.round((w.totalScore / warMax) * 100));
          return `<div class="space-y-0.5"><div class="flex justify-between text-[10.5px]"><span class="font-semibold text-slate-100">#${i+1} ${escapeHTML(f.short)}</span><span class="font-mono-tech text-amber-300">${w.totalScore} pts</span></div><div class="w-full h-1.5 bg-black/50 rounded-full overflow-hidden"><div class="h-full rounded-full" style="width:${p}%;background:${f.color}"></div></div></div>`;
        }).join('') : '<div class="text-[11px] text-slate-400">Loading live faction standings...</div>'}
      </div>
    </div>

    <div class="space-y-1.5">
      <div class="text-[9.5px] font-mono-tech uppercase text-emerald-300 font-bold tracking-wider px-0.5">Featured Marvel Arcade</div>
      <div class="grid grid-cols-1 gap-2">
        <button id="btn-ph-interceptor" class="rounded-2xl p-3.5 text-left flex items-center justify-between gap-3 border border-rose-400/50 bg-gradient-to-r from-rose-950/60 to-slate-900/80 hover:border-rose-300 transition">
          <div class="min-w-0">
            <div class="font-display font-bold text-white text-sm">Incursion Interceptor <span class="text-[9px] font-mono-tech px-1.5 py-0.5 rounded bg-rose-500/30 text-rose-200 ml-1">3D LIVE</span></div>
            <div class="text-[10.5px] text-slate-300">Spin the globe &amp; tap incoming rifts for 45s</div>
          </div>
          <span class="font-mono-tech text-[10px] text-amber-300 font-bold shrink-0">Best ${getInterceptorBest()}</span>
        </button>
        <div class="grid grid-cols-2 gap-2">
          <button id="btn-ph-herodle" class="rounded-2xl p-3 text-left space-y-0.5 border border-emerald-400/40 bg-emerald-950/35 hover:border-emerald-300 transition">
            <div class="font-display font-bold text-white text-sm">Hero-dle <span class="text-[8.5px] font-mono-tech text-emerald-300">NEW</span></div>
            <div class="text-[10px] text-slate-300">Guess the daily canon hero in 6 tries</div>
          </button>
          <button id="btn-ph-conn" class="rounded-2xl p-3 text-left space-y-0.5 border border-amber-400/40 bg-amber-950/30 hover:border-amber-300 transition">
            <div class="font-display font-bold text-white text-sm">Connections <span class="text-[8.5px] font-mono-tech text-amber-300">4×4</span></div>
            <div class="text-[10px] text-slate-300">Group 16 Marvel clues into 4 sets</div>
          </button>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-2 gap-2.5">
      <button id="btn-ph-lore" class="ge-card rounded-2xl p-3.5 text-left space-y-1 hover:border-sky-400/50 transition">
        <div class="font-display font-bold text-white text-sm">Lore Quiz</div>
        <div class="text-[10.5px] text-slate-400">5 daily Marvel Qs + XP</div>
      </button>
      <button id="btn-ph-world" class="ge-card rounded-2xl p-3.5 text-left space-y-1 hover:border-emerald-400/50 transition">
        <div class="font-display font-bold text-white text-sm">World Atlas</div>
        <div class="text-[10.5px] text-slate-400">Real-world geography Qs</div>
      </button>
      <button id="btn-ph-mystery" class="ge-card rounded-2xl p-3.5 text-left space-y-1 hover:border-rose-400/50 transition">
        <div class="font-display font-bold text-white text-sm">Daily Mystery</div>
        <div class="text-[10.5px] text-slate-400">Guess the hidden realm</div>
      </button>
      <button id="btn-ph-dilemma" class="ge-card rounded-2xl p-3.5 text-left space-y-1 hover:border-amber-400/50 transition">
        <div class="font-display font-bold text-white text-sm">Daily Dilemma</div>
        <div class="text-[10.5px] text-slate-400">15-sec survival choice</div>
      </button>
      <button id="btn-ph-story" class="ge-card rounded-2xl p-3.5 text-left space-y-1 hover:border-violet-400/50 transition">
        <div class="font-display font-bold text-white text-sm">Lore Chronicle</div>
        <div class="text-[10.5px] text-slate-400">8-chapter Secret Wars story</div>
      </button>
      <button id="btn-ph-exp" class="ge-card rounded-2xl p-3.5 text-left space-y-1 hover:border-rose-400/50 transition">
        <div class="font-display font-bold text-white text-sm">Expedition</div>
        <div class="text-[10.5px] text-slate-400">3-stop daily relay</div>
      </button>
      <button id="btn-ph-tour" class="ge-card rounded-2xl p-3.5 text-left space-y-1 hover:border-amber-400/50 transition">
        <div class="font-display font-bold text-white text-sm">Guided Tour</div>
        <div class="text-[10.5px] text-slate-400">Auto-fly 5 key landmarks</div>
      </button>
      <button id="btn-ph-radar" class="ge-card rounded-2xl p-3.5 text-left space-y-1 hover:border-purple-400/50 transition">
        <div class="font-display font-bold text-white text-sm">Relic Radar</div>
        <div class="text-[10.5px] text-slate-400">Track 5 relics + anomaly</div>
      </button>
    </div>

    <div class="ge-card rounded-2xl p-3.5 flex items-center justify-between gap-3 border border-sky-400/30">
      <div class="min-w-0">
        <div class="font-display font-bold text-white text-sm">Challenge a Friend</div>
        <div class="text-[10.5px] text-slate-400">Share a live 5-question duel link</div>
      </div>
      <button id="btn-ph-duel" class="px-3.5 py-2 rounded-xl btn-primary text-white text-[11px] font-bold shrink-0">Create Link</button>
    </div>
  `;

  document.getElementById('btn-play-inc-fly').onclick = () => { if (incDom) { setAppView('globe'); selectDomain(incDom, true); } };
  document.getElementById('btn-play-inc-solve').onclick = () => solveDailyIncursion();
  document.getElementById('btn-play-open-census').onclick = () => openCensusModal('overview');
  document.getElementById('btn-ph-interceptor').onclick = () => startInterceptor();
  document.getElementById('btn-ph-herodle').onclick = () => openHerodleModal(false);
  document.getElementById('btn-ph-conn').onclick = () => openConnectionsModal();
  document.getElementById('btn-ph-lore').onclick = () => openQuizModal('marvel');
  document.getElementById('btn-ph-world').onclick = () => openQuizModal('world');
  document.getElementById('btn-ph-mystery').onclick = () => openQuizModal('mystery');
  document.getElementById('btn-ph-dilemma').onclick = () => openDilemmaModal();
  document.getElementById('btn-ph-story').onclick = () => { setAppView('globe'); openChronicle(); };
  document.getElementById('btn-ph-exp').onclick = () => { setAppView('globe'); openExpeditionCard(); };
  document.getElementById('btn-ph-tour').onclick = () => { setAppView('globe'); startTour(); };
  document.getElementById('btn-ph-radar').onclick = () => { setAppView('globe'); document.getElementById('btn-radar-toggle')?.click(); };
  document.getElementById('btn-ph-duel').onclick = () => createFriendDuel();
}

async function createFriendDuel() {
  const tok = Registry.getToken?.();
  if (!tok) { showToast('Sign in with your PIN to create a friend duel!'); setAppView('passport'); return; }
  const d = Registry.ensureDay();
  const qids = d.intel?.qIds || INTEL_MARVEL_BANK.slice(0, 5).map(x => x.id);
  const score = d.intel?.score || Math.min(500, Math.max(100, Registry.state.xp % 600));
  const r = await fetch('/api/duel', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok },
    body: JSON.stringify({ track: 'marvel', qids, score }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { showToast(j.error || 'Could not create duel link.'); return; }
  const shareUrl = `${location.origin}/?duel=${j.duelId}`;
  try { await navigator.clipboard.writeText(shareUrl); showToast(`Duel link copied! (${j.duelId})`, true); }
  catch { prompt('Share this Duel Link with a friend:', shareUrl); }
}

async function openDuelByCode(code) {
  const modal = document.getElementById('duel-modal');
  const body = document.getElementById('duel-body');
  modal.classList.remove('hidden');
  body.innerHTML = '<div class="text-slate-400 text-center py-6">Loading duel challenge...</div>';
  const r = await fetch('/api/duel?id=' + encodeURIComponent(code));
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.duel) { body.innerHTML = `<div class="text-rose-300 text-center py-6">${escapeHTML(j.error||'Duel not found.')}</div>`; return; }
  const d = j.duel;
  document.getElementById('duel-title').textContent = `vs ${d.creatorId}`;
  const qs = d.qids.map(id => INTEL_MARVEL_BANK.find(x => x.id === id) || INTEL_WORLD_BANK.find(x => x.id === id)).filter(Boolean);
  let qi = 0, score = 0;
  const renderStep = () => {
    if (qi >= qs.length) {
      body.innerHTML = '<div class="text-center py-4 text-slate-300">Submitting score...</div>';
      const tok = Registry.getToken?.();
      fetch('/api/duel/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(tok?{Authorization:'Bearer '+tok}:{}) },
        body: JSON.stringify({ duelId: d.duelId, challengerId: Registry.state.citizenId || 'Challenger', score }),
      }).then(x => x.json()).then(res => {
        body.innerHTML = `<div class="text-center space-y-3">
          <div class="text-2xl font-display font-bold ${res.won?'text-emerald-300':'text-amber-300'}">${res.won?'VICTORY!':'GOOD RUN!'}</div>
          <div class="grid grid-cols-2 gap-2 font-mono-tech">
            <div class="ge-card rounded-xl p-3"><div class="text-[9.5px] text-slate-400">YOU</div><div class="text-lg font-bold text-white">${score}</div></div>
            <div class="ge-card rounded-xl p-3"><div class="text-[9.5px] text-slate-400">${escapeHTML(d.creatorId)}</div><div class="text-lg font-bold text-amber-300">${d.creatorScore}</div></div>
          </div>
          <button id="btn-duel-done" class="btn-primary w-full py-2.5 rounded-xl text-white font-bold text-xs">Explore Battleworld</button>
        </div>`;
        document.getElementById('btn-duel-done').onclick = () => modal.classList.add('hidden');
      });
      return;
    }
    const q = qs[qi];
    body.innerHTML = `<div class="space-y-3">
      <div class="flex justify-between text-[10px] font-mono-tech text-amber-300"><span>Q${qi+1}/${qs.length}</span><span>Target: ${d.creatorScore} pts</span></div>
      <div class="font-display font-bold text-sm text-white leading-snug">${escapeHTML(q.q)}</div>
      <div class="space-y-2">${q.opts.map((o,i)=>`<button data-dans="${i}" class="quiz-option w-full text-left p-3 rounded-xl bg-black/45 border border-white/15 text-xs text-slate-100">${escapeHTML(o)}</button>`).join('')}</div>
    </div>`;
    body.querySelectorAll('[data-dans]').forEach(b => b.onclick = () => {
      if (Number(b.dataset.dans) === q.ans) score += 100;
      qi++; renderStep();
    });
  };
  renderStep();
}

// Drag-to-expand / swipe-down-to-close on all mobile bottom sheets
function bindSheetDragGestures() {
  document.querySelectorAll('[data-sheet-handle]').forEach(handle => {
    const id = handle.dataset.sheetHandle;
    const sheet = document.getElementById(id);
    if (!sheet) return;
    let startY = 0, curDelta = 0, dragging = false;
    handle.addEventListener('touchstart', e => { startY = e.touches[0].clientY; curDelta = 0; dragging = true; }, { passive: true });
    handle.addEventListener('touchmove', e => {
      if (!dragging) return;
      curDelta = e.touches[0].clientY - startY;
      if (curDelta > 0) sheet.style.transform = `translateY(${Math.min(curDelta, 320)}px)`;
    }, { passive: true });
    handle.addEventListener('touchend', () => {
      if (!dragging) return; dragging = false; sheet.style.transform = '';
      if (curDelta > 95) { sheet.classList.replace('open','closed'); setAppView('globe'); }
      else if (curDelta < -50 && sheet.classList.contains('sheet-half')) { sheet.classList.replace('sheet-half','sheet-full'); }
      else if (curDelta > 35 && sheet.classList.contains('sheet-full')) { sheet.classList.replace('sheet-full','sheet-half'); }
    });
    handle.addEventListener('click', () => {
      if (sheet.classList.contains('sheet-half')) sheet.classList.replace('sheet-half','sheet-full');
      else if (sheet.classList.contains('sheet-full')) sheet.classList.replace('sheet-full','sheet-half');
    });
  });
}

function bindFlagshipUI() {
  // Reparent #controls-drawer out of hidden legacy #bottom-right-hud so Layers FAB reveals it cleanly
  const legacyCd = document.getElementById('controls-drawer');
  if (legacyCd && legacyCd.parentElement !== document.body) {
    document.body.appendChild(legacyCd);
  }
  document.querySelectorAll('[data-appview]').forEach(b => b.onclick = () => setAppView(b.dataset.appview));
  document.getElementById('app-search-pill').onclick = () => openCmdPalette();
  document.getElementById('app-avatar-btn').onclick = () => setAppView('passport');
  document.getElementById('fab-layers').onclick = () => {
    const cd = document.getElementById('controls-drawer');
    const wasHidden = cd.classList.contains('hidden');
    closeAllSheets();
    if (wasHidden) { cd.classList.remove('hidden'); document.getElementById('fab-layers').classList.add('active'); }
  };
  document.getElementById('fab-north').onclick = () => document.getElementById('btn-compass')?.click();
  document.getElementById('fab-mycity').onclick = () => { closeAllSheets(); openHometownModal(); };
  document.getElementById('fab-feedback').onclick = () => { closeAllSheets(); openFeedbackModal(); };
  document.getElementById('btn-ctrl-feedback')?.addEventListener('click', () => { closeAllSheets(); openFeedbackModal(); });
  document.getElementById('btn-close-feedback')?.addEventListener('click', () => document.getElementById('feedback-modal').classList.add('hidden'));
  document.getElementById('feedback-modal')?.addEventListener('click', e => { if (e.target.id === 'feedback-modal') document.getElementById('feedback-modal').classList.add('hidden'); });
  document.getElementById('app-incursion-chip').onclick = () => setAppView('play');
  document.getElementById('btn-guide-close').onclick = () => setAppView('globe');
  document.getElementById('btn-play-close').onclick = () => setAppView('globe');
  document.getElementById('btn-war-close')?.addEventListener('click', () => setAppView('globe'));
  document.getElementById('btn-updates-bell')?.addEventListener('click', () => updatesInbox?.open());
  invSheet = createInvestigationSheet({
    onPreviewDomain: (dm) => { flyToDomain(dm, 2.35); SFX.playHover(); },
    onCommitDomain: (dm) => {
      const m = invSheet.getMode();
      if (m === 'relic') handleRelicHuntScan(dm);
      else if (m === 'mystery') {
        const r = Registry.submitMysteryGuess(dm.id);
        renderMysteryRingsOnGlobe();
        if (r.won) { SFX.playChord(); claimIso8Server('mystery'); showToast('★ Mystery Solved! +100 Iso-8 / XP', true); }
        else SFX.playSelect();
        updateNavStatus();
        openDailyMysterySheet();
      } else if (m === 'spot') {
        invSheet.close();
        const res = Registry.submitSpotGuess(dm.id);
        if (res.correct) { SFX.playChord(); showToast('★ Spot Challenge! +120 XP', true); }
        else showToast('Close! Try again tomorrow.');
        updateNavStatus();
      }
    },
    onSetViewOffset: (det, open) => applyMobileViewOffset(camera, window.innerWidth, window.innerHeight, det, open),
    onCenterSignal: () => {
      const hunt = getDailyRelicHunt(Registry.utcDayKey());
      const st = loadRelicHuntState();
      const target = hunt.stops[Math.min(2, st.stopIdx)];
      if (target) flyToDomain(target, 2.4);
    },
    onClose: () => { signalRings?.hide(); }
  });
  function spawnWarMissileArc(strike) {
    if (!scene) return;
    const fromDom = DOMAIN_BY_ID.get(strike.from_id);
    const toDom = DOMAIN_BY_ID.get(strike.to_id);
    if (!fromDom || !toDom) return;
    const a = latLonToVec3(fromDom.lat, fromDom.lon, GLOBE_RADIUS + 0.04);
    const b = latLonToVec3(toDom.lat, toDom.lon, GLOBE_RADIUS + 0.04);
    const mid = a.clone().add(b).multiplyScalar(0.5).normalize().multiplyScalar(GLOBE_RADIUS + 0.42);
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const col = strike.affinity === 'mystic' ? 0xc084fc : (strike.affinity === 'cosmic' ? 0xfbbf24 : 0x38bdf8);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(40)), new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.9 }));
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    scene.add(line, orb);
    const start = performance.now(), dur = 3500;
    function anim(now) {
      const t = Math.min(1, (now - start) / dur);
      curve.getPoint(t, orb.position);
      if (t < 1) requestAnimationFrame(anim);
      else { scene.remove(line); scene.remove(orb); line.geometry.dispose(); line.material.dispose(); orb.geometry.dispose(); orb.material.dispose(); }
    }
    requestAnimationFrame(anim);
  }
  warArena = createWarArena({
    getHomeDomainId: () => Registry.state.homeDomain || 'arachnia',
    getBlueprints: () => _p2Blueprints,
    getCitizenKey: () => Registry.state.citizenKey || '',
    onFlyBattlefront: (aId, bId) => {
      const dm = DOMAIN_BY_ID.get(aId) || DOMAIN_BY_ID.get(bId);
      if (dm) { setAppView('globe'); flyToDomain(dm, 2.75); }
    },
    onSpawnMissileArc: (s) => spawnWarMissileArc(s),
    onToast: (msg, gold) => showToast(msg, gold),
    onWarEndedRefresh: () => { loadPhase2WarData().then(() => { if (document.getElementById('war-hub')?.classList.contains('open')) renderWarHub(); }); },
  });
  siegeArena = createSiegeArena({
    getHomeDomainId: () => Registry.state.homeDomain || 'arachnia',
    onFlyBattlefront: (aId, bId) => {
      const dm = DOMAIN_BY_ID.get(bId) || DOMAIN_BY_ID.get(aId);
      if (dm) { flyToDomain(dm, 2.65); }
    },
    onSpawnMissileArc: (s) => spawnWarMissileArc(s),
    onToast: (msg, gold) => showToast(msg, gold),
    onStateChanged: (cit) => {
      if (cit) {
        if (typeof cit.iso8_balance === 'number') Registry.state.iso8Balance = cit.iso8_balance;
        if (typeof cit.xp === 'number') Registry.state.xp = cit.xp;
        if (typeof cit.mvp_score === 'number') Registry.state.mvpScore = cit.mvp_score;
        Registry.save();
      }
      loadPhase2WarData().then(() => { if (document.getElementById('war-hub')?.classList.contains('open')) renderWarHub(); });
    },
  });
  siegeArena.init();
  // Cross-device zero-repeat quiz sync on boot when signed in
  if (getAuthToken()) {
    apiFetch('/api/quiz/seen').then(r => {
      if (r.ok && r.data?.seen) mergeSeenQuizIds(r.data.seen);
    }).catch(() => {});
  }
  warArena.init();
  updatesInbox = createUpdatesInbox({
    isBusyFn: () => {
      if (isTourOrWelcomeOpen()) return true;
      if (!document.getElementById('quiz-modal')?.classList.contains('hidden')) return true;
      if (!document.getElementById('relic-decode-v2')?.classList.contains('hidden')) return true;
      if (document.getElementById('inv-sheet')?.classList.contains('open')) return true;
      return false;
    },
    onDeepLink: (href) => {
      try {
        const u = new URL(href, location.origin);
        history.replaceState({}, '', u.pathname + u.search);
        applyDeepLinkV2();
      } catch {}
    }
  });
  updatesInbox.load({ autoPopup: false });
  setTimeout(() => updatesInbox?.maybeShowAutoPopup?.(), 4500);
  applyDeepLinkV2();
  document.getElementById('btn-close-duel').onclick = () => document.getElementById('duel-modal').classList.add('hidden');
  document.getElementById('btn-close-herodle').onclick = () => document.getElementById('herodle-modal').classList.add('hidden');
  document.getElementById('btn-hdle-random').onclick = () => openHerodleModal(true);
  document.getElementById('btn-close-conn').onclick = () => document.getElementById('connections-modal').classList.add('hidden');
  document.getElementById('btn-conn-next').onclick = () => { connPuzzleIdx = (connPuzzleIdx + 1) % CONNECTIONS_PUZZLES.length; startConnectionsPuzzle(connPuzzleIdx); };
  document.getElementById('btn-int-stop').onclick = () => stopInterceptor(true);
  document.getElementById('btn-int-again').onclick = () => { document.getElementById('interceptor-modal').classList.add('hidden'); startInterceptor(); };
  document.getElementById('btn-int-close').onclick = () => document.getElementById('interceptor-modal').classList.add('hidden');
  document.querySelectorAll('[data-gtrack]').forEach(b => b.onclick = () => { gTrack = b.dataset.gtrack; gSelectedId = null; gShowSpoiler = false; renderGuideSheet(); });
  bindSheetDragGestures();
  updateAvatarUI();

  // Mirror live coords into desktop telemetry pill
  setInterval(() => {
    const src = document.getElementById('telemetry-coords'), dst = document.getElementById('desk-coords');
    if (src && dst) dst.textContent = src.textContent;
  }, 600);

  // Check for ?duel=CODE deep link
  const dp = new URLSearchParams(location.search).get('duel');
  if (dp) setTimeout(() => openDuelByCode(dp), 1200);

  // Load live D1 events
  fetchLiveWar(); fetchLiveIncursion();
  setTimeout(buildLiveGlobeBeacons, 1500);
  bindOnboardTour();
}

/* ==========================================================================
   FIRST-TIME ONBOARDING WELCOME CARD & SPOTLIGHT WALKTHROUGH
========================================================================== */
// ONBOARD_DONE_KEY -> ui/onboarding.js
let otIndex = 0;

// [extracted to ES module: /^const ONBOARD_STEPS = \[/]

// [extracted to ES module: /^function isOnboardDone\(/]
// markOnboardDone -> ui/onboarding.js
function isTourOrWelcomeOpen() {
  const wm = document.getElementById('welcome-modal');
  const ot = document.getElementById('onboard-tour');
  return (wm && !wm.classList.contains('hidden')) || (ot && !ot.classList.contains('hidden'));
}
function pickVisibleTarget(selector) {
  if (!selector) return null;
  const nodes = [...document.querySelectorAll(selector)];
  for (const el of nodes) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.1) continue;
    const r = el.getBoundingClientRect();
    if (r.width >= 10 && r.height >= 10 && r.bottom > 0 && r.right > 0 && r.top < window.innerHeight && r.left < window.innerWidth) {
      return el;
    }
  }
  return null;
}

function maybeShowWelcome() {
  if (Registry.state.onboarded || isOnboardDone()) return;
  const params = new URLSearchParams(location.search);
  if (params.get('duel') || params.get('view')) return;
  if (!document.getElementById('census-modal')?.classList.contains('hidden')) return;
  if (document.getElementById('passport-hub')?.classList.contains('open')) return;
  if (document.getElementById('guide-drawer')?.classList.contains('open')) return;
  if (document.getElementById('play-hub')?.classList.contains('open')) return;
  openWelcomeModal(false);
}

function openWelcomeModal(manual = false) {
  if (manual) closeAllSheets();
  const wm = document.getElementById('welcome-modal');
  if (wm) wm.classList.remove('hidden');
  const passBtn = document.getElementById('btn-wc-passport');
  if (passBtn) passBtn.textContent = Registry.state.onboarded ? 'Open My Passport' : 'Claim Passport';
}
function closeWelcomeModal(markDone = false) {
  document.getElementById('welcome-modal')?.classList.add('hidden');
  if (markDone) markOnboardDone();
}

function startOnboardTour(startIdx = 0) {
  closeWelcomeModal(false);
  closeAllSheets();
  setAppView('globe');
  otIndex = Math.max(0, Math.min(ONBOARD_STEPS.length - 1, startIdx));
  document.getElementById('onboard-tour')?.classList.remove('hidden');
  positionOnboardStep();
}
function endOnboardTour(markDone = true) {
  document.getElementById('onboard-tour')?.classList.add('hidden');
  if (markDone) markOnboardDone();
}

function positionOnboardStep() {
  const tour = document.getElementById('onboard-tour');
  if (!tour || tour.classList.contains('hidden')) return;
  const step = ONBOARD_STEPS[otIndex];
  const spot = document.getElementById('onboard-spot');
  const card = document.getElementById('onboard-card');
  if (!spot || !card || !step) return;

  document.getElementById('ot-kicker').textContent = `Step ${otIndex + 1} of ${ONBOARD_STEPS.length}`;
  document.getElementById('ot-title').textContent = step.title;
  document.getElementById('ot-body').textContent = step.body;
  const dots = document.getElementById('ot-dots');
  dots.innerHTML = ONBOARD_STEPS.map((_, i) => `<span class="ot-dot ${i === otIndex ? 'active' : (i < otIndex ? 'done' : '')}"></span>`).join('');
  document.getElementById('ot-back').style.visibility = otIndex === 0 ? 'hidden' : 'visible';
  const nextBtn = document.getElementById('ot-next');
  const isLast = otIndex === ONBOARD_STEPS.length - 1;
  nextBtn.textContent = isLast ? (Registry.state.onboarded ? 'Done ✓' : (step.finalCta || 'Done ✓')) : 'Next →';

  const target = pickVisibleTarget(step.selector);
  const vw = window.innerWidth, vh = window.innerHeight;
  const pad = 6;
  const cardW = Math.min(336, vw - 24);
  const cardH = Math.max(150, card.offsetHeight || 168);

  if (!target) {
    spot.classList.add('dim-only');
    card.style.left = `${Math.round((vw - cardW) / 2)}px`;
    card.style.top = `${Math.round(Math.max(76, (vh - cardH) / 2))}px`;
    return;
  }

  spot.classList.remove('dim-only');
  const r = target.getBoundingClientRect();
  const sL = Math.max(4, r.left - pad);
  const sT = Math.max(4, r.top - pad);
  const sW = Math.min(vw - 8, r.width + pad * 2);
  const sH = Math.min(vh - 8, r.height + pad * 2);
  const isCircle = Math.abs(r.width - r.height) <= 6 && r.width <= 56;
  spot.style.left = `${Math.round(sL)}px`;
  spot.style.top = `${Math.round(sT)}px`;
  spot.style.width = `${Math.round(sW)}px`;
  spot.style.height = `${Math.round(sH)}px`;
  spot.style.borderRadius = isCircle ? '9999px' : '16px';

  // Auto-place card below or above target so it NEVER overlaps the highlighted element or edges
  const gap = 14;
  let cTop = sT + sH + gap;
  if (cTop + cardH > vh - 14) {
    cTop = sT - cardH - gap;
  }
  if (cTop < 12) {
    cTop = Math.max(12, Math.min(vh - cardH - 12, Math.round((vh - cardH) / 2)));
  }
  let cLeft = Math.round(r.left + r.width / 2 - cardW / 2);
  // On narrow FABs near the right edge, push tooltip left of the button if plenty of vertical overlap
  if (r.left > vw * 0.72 && vw >= 360) {
    cLeft = Math.max(12, Math.min(cLeft, vw - cardW - 12));
  }
  cLeft = Math.max(12, Math.min(vw - cardW - 12, cLeft));
  card.style.left = `${cLeft}px`;
  card.style.top = `${Math.round(cTop)}px`;
}

function bindOnboardTour() {
  document.getElementById('btn-wc-close').onclick = () => closeWelcomeModal(true);
  document.getElementById('btn-wc-skip').onclick = () => closeWelcomeModal(true);
  document.getElementById('btn-wc-tour').onclick = () => startOnboardTour(0);
  document.getElementById('btn-wc-passport').onclick = () => { closeWelcomeModal(true); setAppView('passport'); };
  document.getElementById('welcome-modal').onclick = (e) => { if (e.target.id === 'welcome-modal') closeWelcomeModal(true); };

  document.getElementById('ot-skip').onclick = () => endOnboardTour(true);
  document.getElementById('ot-back').onclick = () => { if (otIndex > 0) { otIndex--; positionOnboardStep(); } };
  document.getElementById('ot-next').onclick = () => {
    if (otIndex < ONBOARD_STEPS.length - 1) {
      otIndex++; positionOnboardStep();
    } else {
      const shouldOpenPassport = !Registry.state.onboarded;
      endOnboardTour(true);
      if (shouldOpenPassport) setAppView('passport');
      else showToast('You are all set — enjoy Battleworld!', true);
    }
  };
  document.getElementById('btn-replay-tour')?.addEventListener('click', () => openWelcomeModal(true));
  document.getElementById('btn-phub-tour')?.addEventListener('click', () => startOnboardTour(0));
  window.addEventListener('resize', () => { if (!document.getElementById('onboard-tour')?.classList.contains('hidden')) positionOnboardStep(); });
  window.addEventListener('orientationchange', () => setTimeout(() => { if (!document.getElementById('onboard-tour')?.classList.contains('hidden')) positionOnboardStep(); }, 250));
}

/* ==========================================================================
   MARVEL ARCADE MINI-GAMES: HERO-DLE · CONNECTIONS 4×4 · INCURSION INTERCEPTOR
========================================================================== */

/* --- 1. HERO-DLE (Battleworld Character Wordle across all 136 Canon Citizens) --- */
const HDLE_KEY = 'bw_herodle_v1';
let hdleTarget = null, hdleGuesses = [], hdleRandomMode = false, hdleWon = false;

function getHerodlePool() {
  return CANON_SEED.map(([name, domainId, factionId]) => {
    const dom = DOMAIN_BY_ID.get(domainId) || DOMAINS[0];
    const fac = FACTION_BY_ID.get(factionId) || FACTIONS[0];
    return { name, domainId, domainName: dom.name, zone: dom.zone, factionId, factionShort: fac.short, source: dom.source, threat: dom.threat };
  });
}
function loadHerodleStore() {
  try { return JSON.parse(localStorage.getItem(HDLE_KEY) || '{}') || {}; } catch { return {}; }
}
function saveHerodleStore(obj) {
  try { localStorage.setItem(HDLE_KEY, JSON.stringify(obj)); } catch {}
}
function getDailyHeroTarget(pool) {
  const day = Registry.utcDayKey();
  const seed = day.split('-').reduce((a, b) => (a * 53 + parseInt(b, 10)) >>> 0, 17);
  return pool[seed % pool.length];
}
function openHerodleModal(randomMode = false) {
  const pool = getHerodlePool();
  hdleRandomMode = randomMode;
  if (randomMode) {
    hdleTarget = pool[Math.floor(Math.random() * pool.length)];
    hdleGuesses = []; hdleWon = false;
  } else {
    const st = loadHerodleStore(), day = Registry.utcDayKey();
    hdleTarget = getDailyHeroTarget(pool);
    if (st.day === day && Array.isArray(st.guesses)) {
      hdleGuesses = st.guesses.map(n => pool.find(p => p.name === n)).filter(Boolean);
      hdleWon = !!st.won;
    } else {
      hdleGuesses = []; hdleWon = false;
    }
  }
  document.getElementById('hdle-kicker').textContent = randomMode ? 'Practice Mode · Random Hero' : `Daily Deduction · ${Registry.utcDayKey()}`;
  document.getElementById('herodle-modal').classList.remove('hidden');
  renderHerodle();
}
function renderHerodle() {
  const body = document.getElementById('hdle-body');
  if (!body || !hdleTarget) return;
  const pool = getHerodlePool();
  const store = loadHerodleStore();
  const over = hdleWon || hdleGuesses.length >= 6;
  const guessedNames = new Set(hdleGuesses.map(g => g.name));

  const rowHtml = g => {
    const dCls = g.domainId === hdleTarget.domainId ? 'hdle-ok' : (g.zone === hdleTarget.zone ? 'hdle-near' : 'hdle-no');
    const zCls = g.zone === hdleTarget.zone ? 'hdle-ok' : 'hdle-no';
    const fCls = g.factionId === hdleTarget.factionId ? 'hdle-ok' : 'hdle-no';
    const sCls = g.source === hdleTarget.source ? 'hdle-ok' : 'hdle-no';
    const tArrow = g.threat === hdleTarget.threat ? '✓' : (g.threat < hdleTarget.threat ? '↑' : '↓');
    const tCls = g.threat === hdleTarget.threat ? 'hdle-ok' : 'hdle-near';
    return `<div class="grid grid-cols-6 gap-1">
      <div class="hdle-cell ${g.name===hdleTarget.name?'hdle-ok':'hdle-no'}"><span class="truncate w-full text-center text-white">${escapeHTML(g.name)}</span></div>
      <div class="hdle-cell ${dCls}"><span class="line-clamp-2">${escapeHTML(g.domainName.replace(/^The /,'').slice(0,12))}</span></div>
      <div class="hdle-cell ${zCls}">${escapeHTML(g.zone)}</div>
      <div class="hdle-cell ${fCls}"><span class="line-clamp-2">${escapeHTML(g.factionShort.slice(0,11))}</span></div>
      <div class="hdle-cell ${sCls}">${escapeHTML(g.source)}</div>
      <div class="hdle-cell ${tCls}"><span class="text-[11px]">${g.threat} ${tArrow}</span></div>
    </div>`;
  };

  const shareGrid = () => {
    const lines = hdleGuesses.map(g => [
      g.domainId===hdleTarget.domainId?'🟩':(g.zone===hdleTarget.zone?'🟨':'⬛'),
      g.zone===hdleTarget.zone?'🟩':'⬛',
      g.factionId===hdleTarget.factionId?'🟩':'⬛',
      g.source===hdleTarget.source?'🟩':'⬛',
      g.threat===hdleTarget.threat?'🟩':'🟨'
    ].join(''));
    return `Battleworld Hero-dle ${hdleRandomMode?'(Random)':Registry.utcDayKey()} ${hdleWon?hdleGuesses.length:'X'}/6\n${lines.join('\n')}\nhttps://battle-world.pages.dev/`;
  };

  body.innerHTML = `
    <div class="flex items-center justify-between text-[10px] font-mono-tech text-slate-300">
      <span>Guesses: <strong class="text-white">${hdleGuesses.length}/6</strong></span>
      <span>Streak: <strong class="text-amber-300">${store.streak || 0}d</strong> · Wins: <strong class="text-emerald-300">${store.wins || 0}</strong></span>
    </div>
    ${!over ? `
      <div class="relative">
        <input id="hdle-input" type="text" placeholder="Type any canon hero (e.g. TonyStark, MilesMorales)..." class="w-full bg-black/60 border border-emerald-400/40 rounded-xl px-3 py-2.5 text-xs text-white placeholder-slate-400 outline-none focus:border-emerald-300" autocomplete="off" />
        <div id="hdle-suggest" class="mt-1.5 max-h-44 overflow-y-auto space-y-1"></div>
      </div>
    ` : `
      <div class="rounded-2xl p-3.5 border text-center space-y-2 ${hdleWon?'bg-emerald-500/15 border-emerald-400/55':'bg-rose-500/12 border-rose-400/45'}">
        <div class="font-display font-bold text-base text-white">${hdleWon?'★ Identified in '+hdleGuesses.length+'/6!':'Answer: '+escapeHTML(hdleTarget.name)}</div>
        <div class="text-[10.5px] text-slate-200">#${DOMAIN_BY_ID.get(hdleTarget.domainId)?.num||''} ${escapeHTML(hdleTarget.domainName)} · ${escapeHTML(hdleTarget.factionShort)} · Threat ${hdleTarget.threat}/5</div>
        <div class="grid grid-cols-2 gap-2">
          <button id="btn-hdle-share" class="btn-primary py-2 rounded-xl text-white text-[11px] font-bold">Copy Emoji Grid</button>
          <button id="btn-hdle-again" class="py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-100 text-[11px] font-semibold">Play Random</button>
        </div>
      </div>
    `}
    <div class="grid grid-cols-6 gap-1 text-[8px] font-mono-tech uppercase text-slate-400 text-center pt-1">
      <span>Hero</span><span>Realm</span><span>Zone</span><span>Faction</span><span>Src</span><span>Threat</span>
    </div>
    <div class="space-y-1">${hdleGuesses.length ? hdleGuesses.map(rowHtml).join('') : '<div class="text-center text-[11px] text-slate-500 py-5">Green = exact match · Amber = same zone or threat ↑/↓</div>'}</div>
  `;

  if (!over) {
    const inp = document.getElementById('hdle-input');
    const sug = document.getElementById('hdle-suggest');
    const drawSug = () => {
      const q = (inp.value || '').trim().toLowerCase();
      const hits = pool.filter(p => !guessedNames.has(p.name) && (!q || p.name.toLowerCase().includes(q) || p.domainName.toLowerCase().includes(q) || p.factionShort.toLowerCase().includes(q))).slice(0, q ? 8 : 6);
      sug.innerHTML = hits.map(h => `<button data-hdleguess="${escapeHTML(h.name)}" class="w-full text-left px-3 py-2 rounded-xl bg-white/5 hover:bg-emerald-500/20 border border-white/8 flex justify-between items-center text-[11px]"><span class="font-semibold text-white">${escapeHTML(h.name)}</span><span class="text-[9.5px] font-mono-tech text-slate-400 truncate ml-2">${escapeHTML(h.factionShort)}</span></button>`).join('') || '<div class="text-[10.5px] text-slate-500 px-2 py-1">No matching hero</div>';
      sug.querySelectorAll('[data-hdleguess]').forEach(b => b.onclick = () => submitHerodleGuess(b.dataset.hdleguess));
    };
    inp.oninput = drawSug;
    drawSug();
  } else {
    document.getElementById('btn-hdle-share').onclick = () => { navigator.clipboard?.writeText(shareGrid()); showToast('Hero-dle grid copied!'); };
    document.getElementById('btn-hdle-again').onclick = () => openHerodleModal(true);
  }
}
function submitHerodleGuess(name) {
  const pool = getHerodlePool();
  const g = pool.find(p => p.name === name);
  if (!g || hdleWon || hdleGuesses.length >= 6) return;
  hdleGuesses.push(g);
  const won = g.name === hdleTarget.name;
  if (won) {
    hdleWon = true;
    SFX.playChord();
    if (!hdleRandomMode) {
      const st = loadHerodleStore(), day = Registry.utcDayKey();
      const alreadyRewarded = st.day === day && st.won;
      st.day = day; st.won = true; st.guesses = hdleGuesses.map(x => x.name);
      if (!alreadyRewarded) {
        st.wins = (st.wins || 0) + 1;
        st.streak = (st.lastWinDay && st.lastWinDay !== day) ? ((st.streak || 0) + 1) : Math.max(1, st.streak || 1);
        st.lastWinDay = day;
        Registry.state.xp += 120; Registry.save(); updateNavStatus();
        contributeWar(60, hdleTarget.domainId);
        showToast('★ Hero-dle Solved! +120 XP & +60 War pts', true);
      }
      saveHerodleStore(st);
    } else {
      Registry.state.xp += 25; Registry.save(); updateNavStatus();
      showToast('★ Solved! +25 XP (Practice)', true);
    }
  } else {
    if (SFX.enabled) SFX.playHover();
    if (!hdleRandomMode) {
      const st = loadHerodleStore();
      st.day = Registry.utcDayKey(); st.won = false; st.guesses = hdleGuesses.map(x => x.name);
      saveHerodleStore(st);
    }
  }
  renderHerodle();
}

/* --- 2. MULTIVERSE CONNECTIONS (8 Verified 4×4 Marvel Word Grids) --- */
// [extracted to ES module: /^const CONNECTIONS_PUZZLES = \[/]
let connPuzzleIdx = 0, connTiles = [], connSelected = [], connSolved = [], connMistakes = 4, connHistory = [], connDone = false, connMsg = '';

function openConnectionsModal() {
  const day = Registry.utcDayKey();
  const seed = day.split('-').reduce((a, b) => (a * 31 + parseInt(b, 10)) >>> 0, 7);
  connPuzzleIdx = seed % CONNECTIONS_PUZZLES.length;
  startConnectionsPuzzle(connPuzzleIdx);
  document.getElementById('connections-modal').classList.remove('hidden');
}
function startConnectionsPuzzle(idx) {
  const pz = CONNECTIONS_PUZZLES[idx];
  connTiles = pz.groups.flatMap(g => g.items.map(text => ({ text, cat: g.cat })));
  for (let i = connTiles.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [connTiles[i], connTiles[j]] = [connTiles[j], connTiles[i]]; }
  connSelected = []; connSolved = []; connMistakes = 4; connHistory = []; connDone = false; connMsg = '';
  document.getElementById('conn-kicker').textContent = `4×4 Word Grid · ${pz.name}`;
  renderConnections();
}
function renderConnections() {
  const body = document.getElementById('conn-body');
  if (!body) return;
  const pz = CONNECTIONS_PUZZLES[connPuzzleIdx];
  const shareText = () => `Battleworld Connections (${pz.name})\n${connHistory.join('\n')}\nhttps://battle-world.pages.dev/`;

  body.innerHTML = `
    <div class="flex items-center justify-between text-[10px] font-mono-tech text-slate-300">
      <span>Group 4 related Marvel clues</span>
      <span class="flex items-center gap-1">Mistakes: ${[0,1,2,3].map(i=>`<span class="w-2.5 h-2.5 rounded-full ${i<connMistakes?'bg-amber-400':'bg-white/15'}"></span>`).join('')}</span>
    </div>
    ${connMsg ? `<div class="text-center text-[11px] font-semibold text-amber-200 bg-amber-500/12 border border-amber-400/35 rounded-xl py-1.5 px-3">${escapeHTML(connMsg)}</div>` : ''}
    <div class="space-y-1.5">
      ${connSolved.map(g => `<div class="rounded-xl p-2.5 text-center border border-black/20" style="background:${g.color};color:#091326"><div class="font-display font-bold text-xs uppercase">${escapeHTML(g.cat)}</div><div class="text-[10.5px] font-semibold">${g.items.map(escapeHTML).join(' · ')}</div></div>`).join('')}
    </div>
    ${connTiles.length ? `<div id="conn-grid" class="grid grid-cols-4 gap-1.5">${connTiles.map((t, i) => `<button data-ctile="${i}" class="conn-tile ${connSelected.includes(i)?'sel':''}">${escapeHTML(t.text)}</button>`).join('')}</div>` : ''}
    ${!connDone ? `
      <div class="grid grid-cols-3 gap-2 pt-1">
        <button id="btn-conn-shuffle" class="py-2 rounded-xl bg-white/8 hover:bg-white/15 border border-white/12 text-[11px] font-semibold text-slate-200">Shuffle</button>
        <button id="btn-conn-clear" class="py-2 rounded-xl bg-white/8 hover:bg-white/15 border border-white/12 text-[11px] font-semibold text-slate-200">Clear</button>
        <button id="btn-conn-submit" class="py-2 rounded-xl ${connSelected.length===4?'btn-primary text-white font-bold':'bg-white/5 text-slate-500 border border-white/10 font-semibold'} text-[11px]" ${connSelected.length===4?'':'disabled'}>Submit</button>
      </div>
    ` : `
      <div class="rounded-2xl p-3 bg-emerald-500/12 border border-emerald-400/40 text-center space-y-2">
        <div class="font-display font-bold text-white text-sm">${connSolved.length===4?'★ Connections Cleared!':'Puzzle Complete'}</div>
        <div class="grid grid-cols-2 gap-2">
          <button id="btn-conn-share" class="btn-primary py-2 rounded-xl text-white text-[11px] font-bold">Copy Emoji Grid</button>
          <button id="btn-conn-replay" class="py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-100 text-[11px] font-semibold">Next Puzzle →</button>
        </div>
      </div>
    `}
  `;

  body.querySelectorAll('[data-ctile]').forEach(b => b.onclick = () => {
    const i = Number(b.dataset.ctile);
    if (connSelected.includes(i)) connSelected = connSelected.filter(x => x !== i);
    else if (connSelected.length < 4) connSelected.push(i);
    connMsg = ''; renderConnections();
  });
  const sh = document.getElementById('btn-conn-shuffle');
  if (sh) sh.onclick = () => {
    for (let i = connTiles.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [connTiles[i], connTiles[j]] = [connTiles[j], connTiles[i]]; }
    connSelected = []; renderConnections();
  };
  const cl = document.getElementById('btn-conn-clear');
  if (cl) cl.onclick = () => { connSelected = []; connMsg = ''; renderConnections(); };
  const sb = document.getElementById('btn-conn-submit');
  if (sb) sb.onclick = () => {
    if (connSelected.length !== 4) return;
    const picked = connSelected.map(i => connTiles[i]);
    const counts = {};
    picked.forEach(p => counts[p.cat] = (counts[p.cat] || 0) + 1);
    const emojiRow = picked.map(p => pz.groups.find(g => g.cat === p.cat)?.emoji || '⬜').join('');
    connHistory.push(emojiRow);
    const maxCnt = Math.max(...Object.values(counts));
    if (maxCnt === 4) {
      const grp = pz.groups.find(g => g.cat === picked[0].cat);
      connSolved.push(grp);
      connTiles = connTiles.filter(t => t.cat !== grp.cat);
      connSelected = []; connMsg = `✓ ${grp.cat}!`;
      SFX.playChord();
      if (connTiles.length === 0) {
        connDone = true;
        Registry.state.xp += 100; Registry.save(); updateNavStatus();
        contributeWar(50);
        showToast('★ Connections Solved! +100 XP & +50 War pts', true);
      }
    } else {
      connMistakes--;
      connMsg = maxCnt === 3 ? 'So close — One away!' : 'Not a matching set — try again.';
      SFX.playAlert();
      if (connMistakes <= 0) {
        connDone = true;
        connSolved = [...pz.groups];
        connTiles = []; connSelected = [];
        connMsg = 'Out of tries — here are the 4 groups!';
      }
    }
    renderConnections();
  };
  const shB = document.getElementById('btn-conn-share');
  if (shB) shB.onclick = () => { navigator.clipboard?.writeText(shareText()); showToast('Connections grid copied!'); };
  const rpB = document.getElementById('btn-conn-replay');
  if (rpB) rpB.onclick = () => { connPuzzleIdx = (connPuzzleIdx + 1) % CONNECTIONS_PUZZLES.length; startConnectionsPuzzle(connPuzzleIdx); };
}

/* --- 3. INCURSION INTERCEPTOR (Live 45-Sec 3D Globe Defense Arcade Game!) --- */
const INT_BEST_KEY = 'bw_interceptor_best_v1';
let interceptorActive = false, interceptorGroup = null, intRifts = [];
let intScore = 0, intCombo = 0, intMaxCombo = 0, intHits = 0, intHearts = 3, intEndTime = 0, intNextSpawn = 0, intIdSeq = 1;

function getInterceptorBest() {
  try { return parseInt(localStorage.getItem(INT_BEST_KEY) || '0', 10) || 0; } catch { return 0; }
}
function startInterceptor() {
  if (!scene || !camera) { showToast('Globe loading — try again in a second.'); return; }
  closeAllSheets();
  document.getElementById('interceptor-modal').classList.add('hidden');
  if (!interceptorGroup) { interceptorGroup = new THREE.Group(); scene.add(interceptorGroup); }
  while (interceptorGroup.children.length) interceptorGroup.remove(interceptorGroup.children[0]);
  intRifts = []; intScore = 0; intCombo = 0; intMaxCombo = 0; intHits = 0; intHearts = 3;
  interceptorActive = true;
  document.body.classList.add('interceptor-active');
  intEndTime = performance.now() + 45000;
  intNextSpawn = performance.now() + 300;
  autoRotate = false;
  document.getElementById('interceptor-hud').classList.remove('hidden');
  updateInterceptorHUD();
  // Spawn 2 initial rifts on the hemisphere currently facing the player!
  spawnInterceptorRift(true);
  spawnInterceptorRift(true);
  showToast('Spin the globe & tap glowing crimson rifts!', true);
}
function spawnInterceptorRift(frontHemisphere = false) {
  if (!interceptorGroup || !camera) return;
  const camDir = camera.position.clone().normalize();
  let dir = camDir.clone();
  for (let i = 0; i < 12; i++) {
    const phi = Math.acos(2 * Math.random() - 1);
    const theta = Math.random() * Math.PI * 2;
    const cand = new THREE.Vector3(Math.sin(phi)*Math.cos(theta), Math.cos(phi), Math.sin(phi)*Math.sin(theta));
    const dot = cand.dot(camDir);
    if (!frontHemisphere || dot > 0.25) { dir = cand; break; }
  }
  const pos = dir.multiplyScalar(GLOBE_RADIUS + 0.085);
  const g = new THREE.Group();
  const id = 'rift_' + (intIdSeq++);
  g.userData.riftId = id;
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 16), new THREE.MeshBasicMaterial({ color: 0xff2e63 }));
  core.userData.riftId = id;
  const hit = new THREE.Mesh(new THREE.SphereGeometry(0.185, 10, 10), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  hit.userData.riftId = id;
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.07, 0.095, 24), new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide, transparent: true, opacity: 0.92 }));
  ring.userData.riftId = id;
  g.add(core, hit, ring);
  g.position.copy(pos);
  g.lookAt(pos.clone().multiplyScalar(2));
  interceptorGroup.add(g);
  intRifts.push({ id, mesh: g, ring, core, born: performance.now(), life: 6800 - Math.min(2200, intHits * 110) });
}
function hitInterceptorRift(id) {
  const idx = intRifts.findIndex(r => r.id === id);
  if (idx === -1) return;
  const r = intRifts[idx];
  interceptorGroup.remove(r.mesh);
  intRifts.splice(idx, 1);
  intHits++; intCombo++; intMaxCombo = Math.max(intMaxCombo, intCombo);
  intScore += 25 * Math.min(5, intCombo);
  try { navigator.vibrate?.(22); } catch {}
  SFX.playChord();
  updateInterceptorHUD();
}
function updateInterceptorHUD() {
  const secs = Math.max(0, Math.ceil((intEndTime - performance.now()) / 1000));
  document.getElementById('int-time').textContent = secs + 's';
  document.getElementById('int-score').textContent = String(intScore);
  const cEl = document.getElementById('int-combo');
  if (intCombo >= 2) { cEl.classList.remove('hidden'); cEl.textContent = '×' + Math.min(5, intCombo); }
  else cEl.classList.add('hidden');
  document.getElementById('int-hearts').textContent = '❤'.repeat(Math.max(0, intHearts)) + '♡'.repeat(Math.max(0, 3 - intHearts));
}
function updateInterceptorFrame(nowMs) {
  if (!interceptorActive) return;
  if (nowMs >= intEndTime || intHearts <= 0) { stopInterceptor(true); return; }
  if (nowMs >= intNextSpawn && intRifts.length < 5) {
    spawnInterceptorRift(Math.random() < 0.65);
    intNextSpawn = nowMs + Math.max(950, 2100 - intHits * 65);
  }
  for (let i = intRifts.length - 1; i >= 0; i--) {
    const r = intRifts[i], age = nowMs - r.born, p = age / r.life;
    r.ring.scale.setScalar(1 + Math.sin(nowMs * 0.012 + i) * 0.25 + p * 0.6);
    r.core.scale.setScalar(0.95 + Math.sin(nowMs * 0.018) * 0.14);
    if (p >= 1) {
      interceptorGroup.remove(r.mesh);
      intRifts.splice(i, 1);
      intHearts--; intCombo = 0;
      try { navigator.vibrate?.([40,30,40]); } catch {}
      SFX.playAlert();
      showToast('⚠ Rift breached the Shield Wall!');
    }
  }
  updateInterceptorHUD();
}
function stopInterceptor(showSummary = true) {
  interceptorActive = false;
  document.body.classList.remove('interceptor-active');
  document.getElementById('interceptor-hud').classList.add('hidden');
  if (interceptorGroup) { while (interceptorGroup.children.length) interceptorGroup.remove(interceptorGroup.children[0]); }
  intRifts = [];
  if (!showSummary) return;
  const best = Math.max(getInterceptorBest(), intScore);
  try { localStorage.setItem(INT_BEST_KEY, String(best)); } catch {}
  const xpGain = Math.min(180, Math.round(intScore * 0.25));
  if (xpGain > 0) {
    Registry.state.xp += xpGain; Registry.save(); updateNavStatus();
    contributeWar(Math.min(120, Math.round(xpGain * 0.6)));
  }
  document.getElementById('int-end-title').textContent = intHearts > 0 ? 'Shield Wall Held!' : 'Shield Breached!';
  document.getElementById('int-end-stats').innerHTML = `
    <div class="ge-card rounded-xl p-3"><div class="text-[9px] font-mono-tech text-slate-400 uppercase">Score</div><div class="font-display font-bold text-amber-300 text-xl">${intScore}</div></div>
    <div class="ge-card rounded-xl p-3"><div class="text-[9px] font-mono-tech text-slate-400 uppercase">Best</div><div class="font-display font-bold text-emerald-300 text-xl">${best}</div></div>
    <div class="ge-card rounded-xl p-3"><div class="text-[9px] font-mono-tech text-slate-400 uppercase">Intercepted</div><div class="font-display font-bold text-sky-300 text-lg">${intHits} rifts</div></div>
    <div class="ge-card rounded-xl p-3"><div class="text-[9px] font-mono-tech text-slate-400 uppercase">Reward</div><div class="font-display font-bold text-emerald-300 text-lg">+${xpGain} XP</div></div>
  `;
  document.getElementById('interceptor-modal').classList.remove('hidden');
}

/* --- 4. SIMPLE STAR & TEXT FEEDBACK (Cloudflare D1) --- */
let fbRating = 5, fbCat = 'idea';
const FB_LABELS = ['', 'Needs work', 'Could be better', 'Pretty good', 'Really great!', 'Love it!'];

function openFeedbackModal() {
  fbRating = 5; fbCat = 'idea';
  document.getElementById('feedback-modal').classList.remove('hidden');
  renderFeedbackForm();
}
function renderFeedbackForm() {
  const body = document.getElementById('fb-body');
  if (!body) return;
  const cats = [
    { id:'idea', label:'Idea' },
    { id:'bug', label:'Bug' },
    { id:'game', label:'Games' },
    { id:'ui', label:'Phone / UI' },
    { id:'general', label:'General' },
  ];
  body.innerHTML = `
    <div class="space-y-2 text-center">
      <div class="text-[11px] font-semibold text-slate-300">How is your experience so far?</div>
      <div class="flex items-center justify-center gap-2">
        ${[1,2,3,4,5].map(n => `<button type="button" data-fbstar="${n}" class="fb-star ${n<=fbRating?'lit':''}" aria-label="${n} stars">★</button>`).join('')}
      </div>
      <div id="fb-star-lbl" class="text-[10.5px] font-mono-tech text-amber-300 font-bold">${FB_LABELS[fbRating]}</div>
    </div>
    <div class="space-y-1.5">
      <div class="text-[9.5px] font-mono-tech uppercase text-slate-400 font-bold">Topic</div>
      <div class="flex flex-wrap gap-1.5">
        ${cats.map(c => `<button type="button" data-fbcat="${c.id}" class="fb-cat ${fbCat===c.id?'active':''}">${c.label}</button>`).join('')}
      </div>
    </div>
    <div class="space-y-1">
      <div class="flex justify-between text-[9.5px] font-mono-tech text-slate-400">
        <span>Your Message</span><span id="fb-char">0/600</span>
      </div>
      <textarea id="fb-msg" rows="4" maxlength="600" placeholder="Tell us what you loved, what broke, or what Marvel game/feature to add next..." class="w-full bg-black/55 border border-white/15 rounded-2xl p-3 text-xs text-white placeholder-slate-400 outline-none focus:border-emerald-400 resize-none"></textarea>
      <div class="text-[9.5px] text-slate-400">Sending as: <strong class="font-mono-tech text-emerald-300">${escapeHTML(Registry.state.citizenId || 'Guest')}</strong></div>
    </div>
    <div id="fb-err" class="hidden text-[10.5px] text-rose-300 font-semibold"></div>
    <button id="btn-fb-submit" class="w-full py-2.5 rounded-2xl btn-primary text-white text-xs font-bold">Send Feedback</button>
  `;
  body.querySelectorAll('[data-fbstar]').forEach(b => b.onclick = () => {
    fbRating = Number(b.dataset.fbstar);
    body.querySelectorAll('[data-fbstar]').forEach(s => s.classList.toggle('lit', Number(s.dataset.fbstar) <= fbRating));
    document.getElementById('fb-star-lbl').textContent = FB_LABELS[fbRating];
  });
  body.querySelectorAll('[data-fbcat]').forEach(b => b.onclick = () => {
    fbCat = b.dataset.fbcat;
    body.querySelectorAll('[data-fbcat]').forEach(x => x.classList.toggle('active', x.dataset.fbcat === fbCat));
  });
  const ta = document.getElementById('fb-msg'), ch = document.getElementById('fb-char');
  ta.oninput = () => { ch.textContent = `${ta.value.length}/600`; };
  document.getElementById('btn-fb-submit').onclick = async () => {
    const btn = document.getElementById('btn-fb-submit'), err = document.getElementById('fb-err');
    const msg = (ta.value || '').trim();
    if (msg.length < 3) { err.textContent = 'Please write at least 3 characters.'; err.classList.remove('hidden'); ta.focus(); return; }
    err.classList.add('hidden'); btn.disabled = true; btn.textContent = 'Sending...';
    const headers = { 'Content-Type': 'application/json' };
    const tok = Registry.getToken?.();
    if (tok) headers.Authorization = 'Bearer ' + tok;
    try {
      const r = await fetch('/api/feedback', {
        method: 'POST', headers,
        body: JSON.stringify({ rating: fbRating, category: fbCat, message: msg, device: `${window.innerWidth<768?'mobile':'desktop'} ${window.innerWidth}x${window.innerHeight}` })
      });
      const j = await r.json();
      if (!r.ok || !j.ok) throw new Error(j.error || 'Could not send feedback.');
      SFX.playChord();
      body.innerHTML = `
        <div class="py-5 text-center space-y-2.5">
          <div class="w-12 h-12 mx-auto rounded-full bg-emerald-500/20 border border-emerald-400/55 flex items-center justify-center text-emerald-300 text-xl">✓</div>
          <div class="font-display text-lg font-bold text-white">Thank you!</div>
          <p class="text-[11.5px] text-slate-300 leading-relaxed">Your ${fbRating}-star note has been saved directly for the Battleworld builder. We really appreciate it!</p>
          <button id="btn-fb-done" class="mt-2 px-5 py-2 rounded-xl btn-primary text-white text-xs font-bold">Back to Globe</button>
        </div>`;
      document.getElementById('btn-fb-done').onclick = () => document.getElementById('feedback-modal').classList.add('hidden');
    } catch (e) {
      btn.disabled = false; btn.textContent = 'Send Feedback';
      err.textContent = e.message || 'Network error — please try again.';
      err.classList.remove('hidden');
    }
  };
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) { stopLoop(); } else { startLoop(); }
});
// Register PWA service worker on production HTTPS only (keeps local testing cache-free!)
if ('serviceWorker' in navigator && location.protocol === 'https:' && !/^(127.0.0.1|localhost)$/.test(location.hostname)) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
}
window.addEventListener('load', async () => {
  const watchdog=setTimeout(()=>dismissLoading(false), 14000);
  try {
    const tex=await buildBattleworldMaps(currentQuality, (pct,msg)=>{const b=document.getElementById('loading-bar'),s=document.getElementById('loading-status');if(b)b.style.width=`${pct}%`;if(s)s.textContent=msg;});
    initScene(tex); bindUI(); bindFlagshipUI(); clearTimeout(watchdog); dismissLoading(true); startLoop();
    Registry.hydrateFromCloud().then(r => { if (r.ok) { updateNavStatus(); updateAvatarUI(); buildLiveGlobeBeacons(); if (isPassportOpen()) renderPassportHub(); paintFactionHeatmap(textures); updatePinVisuals(); buildEasterEggRelics(); renderMysteryRingsOnGlobe(); } }).catch(() => {});
  } catch(err){ clearTimeout(watchdog); console.error('Init error:',err); try{bindUI();}catch(e2){} dismissLoading(false); showToast('Fallback active — Passport & Quizzes ready.'); }
});
  