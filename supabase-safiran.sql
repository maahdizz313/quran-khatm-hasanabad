-- اجرای این کد در بخش SQL Editor پنل Supabase برای فعال‌سازی ثبت‌نام و رده‌بندی بازی سفیران
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS public.safiran_players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  phone TEXT UNIQUE NOT NULL,
  best_wave INTEGER NOT NULL DEFAULT 0,
  best_score INTEGER NOT NULL DEFAULT 0,
  total_score INTEGER NOT NULL DEFAULT 0,
  utopia_level INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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
