-- Battleworld v2.2 Additive Migration (ZERO data loss — preserves all 14 live citizens!)
-- Adds: Personal 3-Slot Armory, 5-Round Tactical Siege Battles, Shared City Liberation Bars,
-- Cross-Device Zero-Repeat Quiz tracking, and Conquest Medals.

ALTER TABLE citizens ADD COLUMN seen_quiz_ids_json TEXT DEFAULT '{}';
ALTER TABLE citizens ADD COLUMN loadout_json TEXT DEFAULT '{}';
ALTER TABLE citizens ADD COLUMN conquest_medals INTEGER DEFAULT 0;

CREATE TABLE IF NOT EXISTS personal_armory (
  citizen_key TEXT NOT NULL,
  item_key TEXT NOT NULL,
  unlocked_at INTEGER NOT NULL,
  PRIMARY KEY (citizen_key, item_key)
);

CREATE TABLE IF NOT EXISTS siege_battles (
  id TEXT PRIMARY KEY,
  citizen_key TEXT NOT NULL,
  home_domain_id TEXT NOT NULL,
  target_domain_id TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'attack', -- 'attack' | 'defend' | 'bounty'
  difficulty INTEGER NOT NULL DEFAULT 1, -- 1=Easy, 2=Normal, 3=Boss
  boss_name TEXT NOT NULL,
  boss_affinity TEXT NOT NULL DEFAULT 'cosmic',
  round INTEGER NOT NULL DEFAULT 1,
  max_rounds INTEGER NOT NULL DEFAULT 5,
  player_hp INTEGER NOT NULL,
  player_max_hp INTEGER NOT NULL,
  boss_hp INTEGER NOT NULL,
  boss_max_hp INTEGER NOT NULL,
  boss_shield INTEGER NOT NULL DEFAULT 0,
  boss_stunned INTEGER NOT NULL DEFAULT 0,
  player_charge REAL NOT NULL DEFAULT 1.0,
  boss_intent TEXT NOT NULL DEFAULT 'quick', -- 'quick' | 'heavy' | 'shield'
  pending_enemy_dmg INTEGER NOT NULL DEFAULT 0,
  weapon_charges_json TEXT NOT NULL DEFAULT '{}',
  loadout_json TEXT NOT NULL DEFAULT '{}',
  overcharge_ready INTEGER NOT NULL DEFAULT 0,
  overcharge_used INTEGER NOT NULL DEFAULT 0,
  parries_hit INTEGER NOT NULL DEFAULT 0,
  breaks_landed INTEGER NOT NULL DEFAULT 0,
  damage_dealt INTEGER NOT NULL DEFAULT 0,
  phase TEXT NOT NULL DEFAULT 'player', -- 'player' | 'parry' | 'ended'
  status TEXT NOT NULL DEFAULT 'active', -- 'active' | 'won' | 'lost'
  log_json TEXT NOT NULL DEFAULT '[]',
  reward_iso8 INTEGER NOT NULL DEFAULT 0,
  reward_xp INTEGER NOT NULL DEFAULT 0,
  started_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_siege_cit_status ON siege_battles(citizen_key, status);

CREATE TABLE IF NOT EXISTS sector_liberation (
  season_key TEXT NOT NULL,
  target_domain_id TEXT NOT NULL,
  attacking_domain_id TEXT NOT NULL,
  liberation_pct INTEGER NOT NULL DEFAULT 0,
  wins_count INTEGER NOT NULL DEFAULT 0,
  captured_by_domain TEXT,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (season_key, target_domain_id, attacking_domain_id)
);

CREATE TABLE IF NOT EXISTS siege_contributions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  season_key TEXT NOT NULL,
  target_domain_id TEXT NOT NULL,
  attacking_domain_id TEXT NOT NULL,
  citizen_key TEXT NOT NULL,
  damage_dealt INTEGER NOT NULL DEFAULT 0,
  won INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_siege_contrib_season ON siege_contributions(season_key, target_domain_id);
CREATE INDEX IF NOT EXISTS idx_siege_contrib_cit ON siege_contributions(citizen_key);

CREATE TABLE IF NOT EXISTS revenge_alerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  victim_domain_id TEXT NOT NULL,
  attacker_domain_id TEXT NOT NULL,
  attacker_citizen_id TEXT NOT NULL,
  resolved INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_revenge_victim ON revenge_alerts(victim_domain_id, resolved);

-- Ensure uniform blueprint costs across ALL existing rows (identical in every city)
UPDATE territory_blueprints SET cost_iso8 = 100 WHERE blueprint_key = 'patrol_drone';
UPDATE territory_blueprints SET cost_iso8 = 125 WHERE blueprint_key = 'hex_bolt';
UPDATE territory_blueprints SET cost_iso8 = 100 WHERE blueprint_key = 'wall_repair';
UPDATE territory_blueprints SET cost_iso8 = 150 WHERE blueprint_key = 'dome_shield';
UPDATE territory_blueprints SET cost_iso8 = 400 WHERE blueprint_key = 'repulsor_barrage';
UPDATE territory_blueprints SET cost_iso8 = 450 WHERE blueprint_key = 'bifrost_strike';
UPDATE territory_blueprints SET cost_iso8 = 400 WHERE blueprint_key = 'canon_boost';
UPDATE territory_blueprints SET cost_iso8 = 750 WHERE blueprint_key = 'helicarrier_volley';
UPDATE territory_blueprints SET cost_iso8 = 800 WHERE blueprint_key = 'gamma_cataclysm';
