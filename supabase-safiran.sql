CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS public.safiran_players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  username TEXT UNIQUE,
  password_hash TEXT,
  phone TEXT UNIQUE,
  best_wave INTEGER NOT NULL DEFAULT 0,
  best_score INTEGER NOT NULL DEFAULT 0,
  total_score INTEGER NOT NULL DEFAULT 0,
  utopia_level INTEGER NOT NULL DEFAULT 0,
  save_state JSONB NOT NULL DEFAULT '{}'::jsonb,
  daily_used_seconds INTEGER NOT NULL DEFAULT 0,
  daily_usage_date TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.safiran_players
  ADD COLUMN IF NOT EXISTS username TEXT,
  ADD COLUMN IF NOT EXISTS password_hash TEXT,
  ADD COLUMN IF NOT EXISTS save_state JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS daily_used_seconds INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS daily_usage_date TEXT NOT NULL DEFAULT '';

ALTER TABLE public.safiran_players
  ALTER COLUMN phone DROP NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_safiran_players_username_lower
  ON public.safiran_players (LOWER(username))
  WHERE username IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.safiran_scores (
  id BIGSERIAL PRIMARY KEY,
  player_id UUID NOT NULL REFERENCES public.safiran_players(id) ON DELETE CASCADE,
  wave_reached INTEGER NOT NULL DEFAULT 0,
  score INTEGER NOT NULL DEFAULT 0,
  utopia_level INTEGER NOT NULL DEFAULT 0,
  mode TEXT NOT NULL DEFAULT 'endless',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_safiran_players_best_score ON public.safiran_players (best_score DESC, best_wave DESC);
CREATE INDEX IF NOT EXISTS idx_safiran_scores_created_at ON public.safiran_scores (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_safiran_scores_player_id ON public.safiran_scores (player_id);

GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON TABLE public.safiran_players TO service_role;
GRANT ALL PRIVILEGES ON TABLE public.safiran_scores TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;

REVOKE ALL ON TABLE public.safiran_players FROM anon, authenticated;
REVOKE ALL ON TABLE public.safiran_scores FROM anon, authenticated;

ALTER TABLE public.safiran_players DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.safiran_scores DISABLE ROW LEVEL SECURITY;
