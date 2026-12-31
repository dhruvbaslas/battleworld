// Battleworld v2.2 — Shared Economy, Personal 3-Slot Armory & Siege Math (Zero-Build Leaf Module)
export const ISO8_REWARDS = {
  mystery: { iso8: 100, xp: 100, label: 'Daily Mystery' },
  dilemma: { iso8: 50, xp: 50, label: 'Daily Dilemma' },
  relic_hunt: { iso8: 150, xp: 150, label: 'Relic Hunt Decoded' },
  trivia_cap: { iso8: 20, xp: 20, label: 'Trivia Streak Bonus', dailyCapIso8: 120 },
  incursion: { iso8: 75, xp: 120, label: 'Daily Incursion Stabilized' },
};

// Uniform Blueprint & Shared City Buff costs (IDENTICAL in every city)
export const BLUEPRINT_TEMPLATES = [
  { key: 'patrol_drone', label: 'Iron Patrol Drone', category: 'offense', tier: 1, affinity: 'tech', cost: 100, power: 58, hpBonus: 0 },
  { key: 'hex_bolt', label: 'Darkhold Hex Bolt', category: 'offense', tier: 1, affinity: 'mystic', cost: 125, power: 68, hpBonus: 0 },
  { key: 'repulsor_barrage', label: 'Repulsor Barrage', category: 'offense', tier: 2, affinity: 'tech', cost: 400, power: 95, hpBonus: 0 },
  { key: 'bifrost_strike', label: 'Bifrost Orbital Strike', category: 'offense', tier: 2, affinity: 'mystic', cost: 450, power: 105, hpBonus: 0 },
  { key: 'helicarrier_volley', label: 'Helicarrier Volley', category: 'offense', tier: 3, affinity: 'tech', cost: 750, power: 120, hpBonus: 0 },
  { key: 'gamma_cataclysm', label: 'Gamma Cataclysm', category: 'offense', tier: 3, affinity: 'cosmic', cost: 800, power: 125, hpBonus: 0 },
  { key: 'dome_shield', label: 'Dome Shield Upgrade', category: 'defense', tier: 1, affinity: 'tech', cost: 150, power: 0, hpBonus: 90 },
  { key: 'canon_boost', label: 'Canon Defender Boost', category: 'defense', tier: 2, affinity: 'mystic', cost: 400, power: 0, hpBonus: 120 },
  { key: 'wall_repair', label: 'Wall Repair Kit', category: 'defense', tier: 1, affinity: 'cosmic', cost: 100, power: 0, hpBonus: 60 },
];

// Personal 3-Slot Armory (uniform costs in EVERY city, instant unlock, yours in every Siege!)
export const ARMORY_CATALOG = [
  { key: 'patrol_drone', slot: 'weapon', label: 'Iron Patrol Drone', affinity: 'tech', tier: 1, cost: 100, power: 58, charges: 2, hpBonus: 0, desc: '58 DMG · 2 charges · breaks Mystic charge' },
  { key: 'hex_bolt', slot: 'weapon', label: 'Darkhold Hex Bolt', affinity: 'mystic', tier: 1, cost: 125, power: 68, charges: 2, hpBonus: 0, desc: '68 DMG · 2 charges · breaks Cosmic charge' },
  { key: 'gamma_fist', slot: 'weapon', label: 'Gamma Breaker', affinity: 'cosmic', tier: 1, cost: 150, power: 78, charges: 2, hpBonus: 0, desc: '78 DMG · 2 charges · breaks Tech charge' },
  { key: 'wall_repair', slot: 'shield', label: 'Vibranium Plate', affinity: 'cosmic', tier: 1, cost: 100, power: 0, charges: 0, hpBonus: 60, desc: '+60 Siege HP · Guard reflects +10 DMG' },
  { key: 'dome_shield', slot: 'shield', label: 'Aegis Dome Shield', affinity: 'tech', tier: 1, cost: 150, power: 0, charges: 0, hpBonus: 95, desc: '+95 Siege HP · Guard reflects +15 DMG' },
  { key: 'repulsor_barrage', slot: 'special', label: 'Repulsor Barrage', affinity: 'tech', tier: 2, cost: 250, power: 95, charges: 1, hpBonus: 0, pierce: true, desc: '95 DMG · pierces ALL shield · 1 charge' },
  { key: 'bifrost_strike', slot: 'special', label: 'Bifrost Strike', affinity: 'mystic', tier: 2, cost: 275, power: 105, charges: 1, hpBonus: 0, pierce: true, desc: '105 DMG · pierces ALL shield · 1 charge' },
  { key: 'gamma_cataclysm', slot: 'special', label: 'Gamma Cataclysm', affinity: 'cosmic', tier: 3, cost: 400, power: 125, charges: 1, hpBonus: 0, pierce: true, stun: true, desc: '125 DMG · pierces shield + STUNS boss' },
];
export const ARMORY_BY_KEY = Object.fromEntries(ARMORY_CATALOG.map(i => [i.key, i]));

export const AFFINITY_BEATS = { tech: 'mystic', mystic: 'cosmic', cosmic: 'tech' };
export function affinityMultiplier(atkAffinity, defAffinity, bonus = 1.5) {
  if (AFFINITY_BEATS[atkAffinity] === defAffinity) return bonus;
  if (AFFINITY_BEATS[defAffinity] === atkAffinity) return 0.85;
  return 1.0;
}

export const BOSS_TIERS = new Set(['doomstadt', 'the-shield', 'perfection', 'deadlands', 'the-void', 'beyonder-1984', 'chronopolis']);
export const EASY_TIERS = new Set([
  'marville', 'new-quack-city', 'valley-of-doom', 'king-james', 'spider-island',
  'regency', 'arcadia', 'mutopia', 'far-east', 'utopolis', 'new-mars',
  'savage-land', 'killville', 'westchester', 'monarchy-of-m',
]);

export function getCitySiegeProfile(domainId, { isBounty = false } = {}) {
  let difficulty = 2;
  if (EASY_TIERS.has(domainId)) difficulty = 1;
  else if (BOSS_TIERS.has(domainId)) difficulty = 3;
  const baseHp = difficulty === 1 ? 180 : (difficulty === 2 ? 240 : 320);
  const dmgMin = difficulty === 1 ? 22 : (difficulty === 2 ? 28 : 34);
  const dmgMax = difficulty === 1 ? 36 : (difficulty === 2 ? 44 : 54);
  const rewardIso8 = (difficulty === 1 ? 100 : (difficulty === 2 ? 125 : 175)) + (isBounty ? 50 : 0);
  const rewardXp = (difficulty === 1 ? 150 : (difficulty === 2 ? 185 : 250)) + (isBounty ? 75 : 0);
  return { difficulty, label: difficulty === 1 ? 'Easy' : (difficulty === 2 ? 'Normal' : 'Boss'), stars: '★'.repeat(difficulty), bossMaxHp: baseHp, dmgMin, dmgMax, rewardIso8, rewardXp };
}

export function resolveParryDamage(rawDmg, timing = 'miss') {
  if (timing === 'perfect') return { taken: Math.max(2, Math.round(rawDmg * 0.2)), counter: 25, label: 'PERFECT PARRY!' };
  if (timing === 'block') return { taken: Math.max(4, Math.round(rawDmg * 0.6)), counter: 0, label: 'Blocked (-40%)' };
  return { taken: Math.max(1, Math.round(rawDmg)), counter: 0, label: 'Direct Hit!' };
}

export function computeMvpScore({ iso8Pooled = 0, warDamage = 0, repairs = 0, streak = 0 }) {
  return Math.max(0, Math.round(iso8Pooled + warDamage + repairs + streak * 10));
}

export function pickBalancedTerritory(candidateIds = [], territoryCounts = {}) {
  const unique = [...new Set(candidateIds)].slice(0, 3);
  if (!unique.length) return 'manhattan';
  return unique
    .map((id, idx) => ({ id, count: Number(territoryCounts[id] || 0), idx }))
    .sort((a, b) => a.count - b.count || a.idx - b.idx)[0].id;
}
