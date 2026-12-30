// Battleworld v2.0 — Shared Phase 2 Economy & Blueprint Templates (Zero-Build Leaf Module)
export const ISO8_REWARDS = {
  mystery: { iso8: 100, xp: 100, label: 'Daily Mystery' },
  dilemma: { iso8: 50, xp: 50, label: 'Daily Dilemma' },
  relic_hunt: { iso8: 150, xp: 150, label: 'Relic Hunt Decoded' },
  trivia_cap: { iso8: 20, xp: 20, label: 'Trivia Streak Bonus', dailyCapIso8: 120 },
  incursion: { iso8: 75, xp: 120, label: 'Daily Incursion Stabilized' },
};

export const BLUEPRINT_TEMPLATES = [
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

export const AFFINITY_BEATS = { tech: 'mystic', mystic: 'cosmic', cosmic: 'tech' };
export function affinityMultiplier(atkAffinity, defAffinity, bonus = 1.5) {
  return AFFINITY_BEATS[atkAffinity] === defAffinity ? bonus : 1.0;
}

export function computeMvpScore({ iso8Pooled = 0, warDamage = 0, repairs = 0, streak = 0 }) {
  return Math.max(0, Math.round(iso8Pooled + warDamage + repairs + streak * 10));
}

// Compute balanced top-3 territory assignment from archetype scores & live citizen counts
export function pickBalancedTerritory(candidateIds = [], territoryCounts = {}) {
  const unique = [...new Set(candidateIds)].slice(0, 3);
  if (!unique.length) return 'manhattan';
  return unique
    .map((id, idx) => ({ id, count: Number(territoryCounts[id] || 0), idx }))
    .sort((a, b) => a.count - b.count || a.idx - b.idx)[0].id;
}
