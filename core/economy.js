// Battleworld v2.3 — Shared Economy, Personal 3-Slot Armory, Daily Retention & Tactical Siege Math (Zero-Build Leaf Module)
export const ISO8_REWARDS = {
  mystery: { iso8: 100, xp: 100, label: 'Daily Mystery' },
  dilemma: { iso8: 50, xp: 50, label: 'Daily Dilemma' },
  relic_hunt: { iso8: 150, xp: 150, label: 'Relic Hunt Decoded' },
  trivia_cap: { iso8: 20, xp: 20, label: 'Trivia Streak Bonus', dailyCapIso8: 120 },
  incursion: { iso8: 75, xp: 120, label: 'Daily Incursion Stabilized' },
  interceptor: { iso8: 75, xp: 100, label: 'Incursion Interceptor' },
  herodle: { iso8: 75, xp: 120, label: 'Daily Hero-dle' },
  connections: { iso8: 75, xp: 100, label: 'Marvel Connections' },
};

export const DAILY_LOGIN_REWARDS = [40, 55, 75, 90, 110, 130, 200];
export const STREAK_FREEZE_COST = 120;
export const MAX_STREAK_FREEZES = 2;

export const DAILY_ORDER_DEFS = [
  { key: 'combat', label: 'Win a Siege or Interceptor (250+)', target: 1, iso8: 50, xp: 75 },
  { key: 'deduction', label: 'Solve Mystery, Relic, Hero-dle, or Connections', target: 1, iso8: 50, xp: 75 },
  { key: 'intel', label: 'Complete Daily Dilemma or Trivia Round', target: 1, iso8: 50, xp: 75 },
];
export const COMMANDER_CHEST_REWARD = { key: 'commander_chest', target: 3, iso8: 100, xp: 150 };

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
  { key: 'wall_repair', slot: 'shield', label: 'Vibranium Plate', affinity: 'cosmic', tier: 1, cost: 100, power: 0, charges: 0, hpBonus: 60, reflectBonus: 10, desc: '+60 Siege HP · Guard reflects +10 DMG' },
  { key: 'dome_shield', slot: 'shield', label: 'Aegis Dome Shield', affinity: 'tech', tier: 1, cost: 150, power: 0, charges: 0, hpBonus: 95, reflectBonus: 15, desc: '+95 Siege HP · Guard reflects +15 DMG' },
  { key: 'repulsor_barrage', slot: 'special', label: 'Repulsor Barrage', affinity: 'tech', tier: 2, cost: 250, power: 95, charges: 1, hpBonus: 0, pierce: true, desc: '95 DMG · pierces ALL shield · 1 charge' },
  { key: 'bifrost_strike', slot: 'special', label: 'Bifrost Strike', affinity: 'mystic', tier: 2, cost: 275, power: 105, charges: 1, hpBonus: 0, pierce: true, desc: '105 DMG · pierces ALL shield · 1 charge' },
  { key: 'gamma_cataclysm', slot: 'special', label: 'Gamma Cataclysm', affinity: 'cosmic', tier: 3, cost: 400, power: 125, charges: 1, hpBonus: 0, pierce: true, stun: true, desc: '125 DMG · pierces shield + STUNS boss' },
];
export const ARMORY_BY_KEY = Object.fromEntries(ARMORY_CATALOG.map(i => [i.key, i]));

export const AFFINITY_BEATS = { tech: 'mystic', mystic: 'cosmic', cosmic: 'tech' };
export const COUNTER_AFFINITY = { mystic: 'tech', cosmic: 'mystic', tech: 'cosmic' };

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

export const BOSS_ARCHETYPES = {
  juggernaut: {
    key: 'juggernaut',
    label: 'Juggernaut',
    desc: 'Heavy armored strikes + shield bashes',
    pattern: ['quick', 'heavy', 'shield_blast', 'heavy', 'double'],
  },
  ritualist: {
    key: 'ritualist',
    label: 'Ritualist',
    desc: 'Arcane shields + charged heavy curses',
    pattern: ['shield_blast', 'heavy', 'quick', 'heavy', 'shield_blast'],
  },
  assassin: {
    key: 'assassin',
    label: 'Assassin',
    desc: 'Multi-hit quick barrages + vulnerable openings',
    pattern: ['double', 'quick', 'heavy', 'double', 'heavy'],
  },
  commander: {
    key: 'commander',
    label: 'Commander',
    desc: 'Summons drone shields + area blasts',
    pattern: ['shield_blast', 'double', 'heavy', 'shield_blast', 'heavy'],
  },
};

export function getBossArchetype(domainId, affinity = 'cosmic') {
  const keys = ['juggernaut', 'ritualist', 'assassin', 'commander'];
  const s = String(domainId || '');
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  if (affinity === 'mystic' && (h % 2 === 0)) return 'ritualist';
  if (affinity === 'tech' && (h % 2 === 0)) return 'commander';
  if (BOSS_TIERS.has(domainId) && affinity === 'cosmic') return 'juggernaut';
  return keys[h % keys.length];
}

export function buildRoundIntent(archetype = 'juggernaut', round = 1, bossHp = 240, bossMaxHp = 240, bossAffinity = 'cosmic') {
  const arch = BOSS_ARCHETYPES[archetype] || BOSS_ARCHETYPES.juggernaut;
  const rIdx = Math.max(0, Math.min(4, (Number(round) || 1) - 1));
  let intentType = arch.pattern[rIdx] || 'quick';
  // If boss drops below 50% HP on R3+, Ritualist/Commander may reinforce
  if (round === 3 && bossHp < bossMaxHp * 0.5 && arch.key === 'ritualist') intentType = 'shield_blast';

  const tierScale = bossMaxHp >= 300 ? 1.25 : (bossMaxHp <= 190 ? 0.85 : 1.0);
  const dmgByType = {
    quick: Math.round(28 * tierScale),
    heavy: Math.round(46 * tierScale),
    shield_blast: Math.round(22 * tierScale),
    double: Math.round(36 * tierScale),
  };
  const bossArmor = intentType === 'shield_blast' ? Math.round(28 * tierScale) : 0;
  const exposedAffinity = COUNTER_AFFINITY[bossAffinity] || 'tech';
  const labels = {
    quick: 'Quick Strike',
    heavy: 'HEAVY BLAST',
    shield_blast: 'Shield Blast',
    double: 'Twin Barrage',
  };
  const hints = {
    quick: 'Brace with Aegis Guard to reflect 50% back!',
    heavy: `Counter with ${exposedAffinity.toUpperCase()} Strike to trigger ⚡ BREAK! (+1 AP next round)`,
    shield_blast: 'Boss charges armor — Focus or Special pierces shields!',
    double: 'Two rapid hits incoming — stack Block or defeat early!',
  };
  return {
    intentType,
    telegraphedDmg: dmgByType[intentType] || 28,
    exposedAffinity,
    bossArmor,
    label: labels[intentType] || 'Quick Strike',
    hint: hints[intentType] || '',
  };
}

export function computeTacticalStrike({
  baseDamage = 36,
  atkAffinity = 'tech',
  bossAffinity = 'cosmic',
  chargeMult = 1.0,
  intelBoost = false,
  overcharged = false,
  dilemmaBuff = null,
  bossShield = 0,
  pierce = false,
  isBreak = false,
  actionType = 'strike',
} = {}) {
  const affMult = affinityMultiplier(atkAffinity, bossAffinity, 1.5);
  const intelMult = intelBoost ? 1.15 : 1.0;
  const dilemmaMult = (dilemmaBuff === 'rebel_strike' && (actionType === 'strike' || actionType === 'weapon')) ? 1.15 : 1.0;
  const ocMult = overcharged ? 2.0 : 1.0;
  const totalMult = affMult * (Number(chargeMult) || 1.0) * intelMult * dilemmaMult * ocMult;
  const rawDamage = Math.max(1, Math.round(baseDamage * totalMult));

  let remainingShield = Math.max(0, Number(bossShield) || 0);
  let shieldDamage = 0;
  let hpDamage = rawDamage;
  if (remainingShield > 0 && !pierce) {
    const absorbRatio = actionType === 'weapon' ? 0.4 : 1.0;
    const maxAbsorb = Math.round(rawDamage * absorbRatio);
    shieldDamage = Math.min(remainingShield, maxAbsorb);
    remainingShield -= shieldDamage;
    hpDamage = Math.max(0, rawDamage - shieldDamage);
  } else if (pierce) {
    shieldDamage = remainingShield;
    remainingShield = 0;
  }

  return {
    rawDamage,
    hpDamage,
    shieldDamage,
    remainingShield,
    multiplier: Number(totalMult.toFixed(2)),
    triggeredBreak: !!isBreak,
  };
}

export function resolveBossTurn({
  telegraphedDmg = 0,
  playerBlock = 0,
  shieldReflectBonus = 0,
  bossStunned = false,
  intentType = 'quick',
} = {}) {
  if (bossStunned) {
    return {
      playerDmgTaken: 0,
      reflectedDmg: 0,
      blockRemaining: Math.max(0, playerBlock),
      stunnedCleared: true,
      nextRoundAp: 4,
      bossArmorAdded: 0,
    };
  }
  const dmg = Math.max(0, Math.round(Number(telegraphedDmg) || 0));
  const blk = Math.max(0, Math.round(Number(playerBlock) || 0));
  const playerDmgTaken = Math.max(0, dmg - blk);
  const reflectedDmg = (blk > 0 && blk >= dmg) ? Math.round(dmg * 0.5) + (Number(shieldReflectBonus) || 0) : 0;
  const bossArmorAdded = intentType === 'shield_blast' ? 28 : 0;
  return {
    playerDmgTaken,
    reflectedDmg,
    blockRemaining: 0,
    stunnedCleared: false,
    nextRoundAp: 3,
    bossArmorAdded,
  };
}

export function computeDailyOrderStatus(rows = [], utcDate = '') {
  const byKey = new Map((rows || []).map(r => [r.order_key, r]));
  const orders = DAILY_ORDER_DEFS.map(def => {
    const row = byKey.get(def.key);
    const progress = Math.min(def.target, Number(row?.progress || 0));
    const claimed = Boolean(row?.claimed);
    const complete = progress >= def.target;
    return {
      orderKey: def.key,
      label: def.label,
      progress,
      target: def.target,
      complete,
      claimed,
      iso8: def.iso8,
      xp: def.xp,
    };
  });
  const completedCount = orders.filter(o => o.complete).length;
  const chestRow = byKey.get('commander_chest');
  const chestClaimed = Boolean(chestRow?.claimed);
  return {
    utcDate,
    orders,
    completedCount,
    chestReady: completedCount >= 3 && !chestClaimed,
    chestClaimed,
    allDone: completedCount >= 3,
  };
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
