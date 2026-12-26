CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  timezone VARCHAR(64) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS user_progression (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  routine_day INTEGER NOT NULL DEFAULT 1 CHECK (routine_day >= 1),
  current_streak INTEGER NOT NULL DEFAULT 0 CHECK (current_streak >= 0),
  longest_streak INTEGER NOT NULL DEFAULT 0 CHECK (longest_streak >= 0),
  last_completed_date DATE NULL,
  routine_started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  sudoku_difficulty VARCHAR(20) NOT NULL DEFAULT 'easy',
  visual_memory_obs_sec INTEGER NOT NULL DEFAULT 30,
  color_memory_obs_sec INTEGER NOT NULL DEFAULT 60,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS memory_icons (
  id VARCHAR(64) PRIMARY KEY,
  label VARCHAR(100) NOT NULL,
  icon_key VARCHAR(64) NOT NULL,
  category VARCHAR(50) NOT NULL DEFAULT 'general',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS daily_challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  challenge_date DATE NOT NULL,
  routine_day INTEGER NOT NULL,
  exercise_type VARCHAR(32) NOT NULL CHECK (exercise_type IN ('sudoku', 'visual_memory', 'color_memory')),
  config_hash VARCHAR(128) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed')),
  selection_mode VARCHAR(20) NOT NULL DEFAULT 'deterministic' CHECK (selection_mode IN ('deterministic', 'agent', 'fallback')),
  selection_reason TEXT NULL,
  observation_duration_sec INTEGER NULL,
  payload JSONB NOT NULL,
  session_state JSONB NOT NULL DEFAULT '{}'::jsonb,
  completed_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, challenge_date)
);

CREATE INDEX IF NOT EXISTS idx_daily_challenges_user_date_desc
  ON daily_challenges (user_id, challenge_date DESC);

CREATE INDEX IF NOT EXISTS idx_daily_challenges_user_hash
  ON daily_challenges (user_id, exercise_type, config_hash);

CREATE TABLE IF NOT EXISTS streak_resets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  previous_streak INTEGER NOT NULL,
  previous_routine_day INTEGER NOT NULL,
  reset_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
