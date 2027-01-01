-- Battleworld v2.3 Additive Migration (ZERO data loss — preserves all 14 live citizens across 10 cities!)
-- Adds: Streak Freezes, 7-Day Login Bonus, Daily Dilemma Buff, Intel Charges,
-- 3-AP Tactical Command Siege columns, Global Major Orders, City HQ Directives & Daily 3-Order Checklist.

-- Additive columns on citizens
ALTER TABLE citizens ADD COLUMN streak_freezes INTEGER NOT NULL DEFAULT 1;
ALTER TABLE citizens ADD COLUMN last_login_bonus_date TEXT;
ALTER TABLE citizens ADD COLUMN login_bonus_day INTEGER NOT NULL DEFAULT 0;
ALTER TABLE citizens ADD COLUMN daily_dilemma_buff TEXT;
ALTER TABLE citizens ADD COLUMN daily_dilemma_date TEXT;
ALTER TABLE citizens ADD COLUMN intel_buff_charges INTEGER NOT NULL DEFAULT 0;

-- Additive columns on siege_battles (nullable/defaulted for active/old rows)
ALTER TABLE siege_battles ADD COLUMN player_ap INTEGER NOT NULL DEFAULT 3;
ALTER TABLE siege_battles ADD COLUMN player_block INTEGER NOT NULL DEFAULT 0;
ALTER TABLE siege_battles ADD COLUMN boss_archetype TEXT NOT NULL DEFAULT 'juggernaut';
ALTER TABLE siege_battles ADD COLUMN boss_weakness TEXT NOT NULL DEFAULT 'tech';
ALTER TABLE siege_battles ADD COLUMN assist_used INTEGER NOT NULL DEFAULT 0;
ALTER TABLE siege_battles ADD COLUMN tactical_state_json TEXT NOT NULL DEFAULT '{}';

-- Global / Faction Major Orders (async collective campaigns)
CREATE TABLE IF NOT EXISTS major_orders (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  order_type TEXT NOT NULL DEFAULT 'siege_wins', -- 'siege_wins' | 'incursion_clears' | 'sector_hold'
  target_domain_id TEXT,
  goal_count INTEGER NOT NULL DEFAULT 25,
  progress_count INTEGER NOT NULL DEFAULT 0,
  reward_iso8 INTEGER NOT NULL DEFAULT 250,
  reward_medals INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'active', -- 'active' | 'completed' | 'expired'
  starts_at INTEGER NOT NULL,
  ends_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS major_order_contributions (
  order_id TEXT NOT NULL,
  citizen_key TEXT NOT NULL,
  contributions INTEGER NOT NULL DEFAULT 0,
  claimed INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (order_id, citizen_key)
);

-- City HQ Directives (multi-player coordination per territory)
CREATE TABLE IF NOT EXISTS city_directives (
  territory_id TEXT PRIMARY KEY,
  target_domain_id TEXT,
  directive_mode TEXT NOT NULL DEFAULT 'attack', -- 'attack' | 'defend' | 'bounty'
  motto TEXT NOT NULL DEFAULT '',
  updated_by TEXT,
  updated_at INTEGER NOT NULL
);

-- Daily 3-Order Checklist per citizen
CREATE TABLE IF NOT EXISTS daily_orders (
  citizen_key TEXT NOT NULL,
  utc_date TEXT NOT NULL,
  order_key TEXT NOT NULL, -- 'combat' | 'deduction' | 'intel' | 'commander_chest'
  progress INTEGER NOT NULL DEFAULT 0,
  target INTEGER NOT NULL DEFAULT 1,
  claimed INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (citizen_key, utc_date, order_key)
);
