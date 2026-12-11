-- Migration: 20261211_tammy_rate_limit_and_indexes.sql
-- Purpose:
--   1. Per-user sliding/fixed-window rate limit for Tammy AI Edge Function (prevents Gemini quota drain).
--   2. Index on profiles(last_login_at DESC) for fast 24h/7d active user analytics at scale.

CREATE TABLE IF NOT EXISTS public.tammy_rate_limits (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  window_start TIMESTAMPTZ NOT NULL DEFAULT now(),
  request_count INTEGER NOT NULL DEFAULT 1
);

ALTER TABLE public.tammy_rate_limits ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.check_tammy_rate_limit(
  p_user_id UUID,
  p_limit INTEGER DEFAULT 20,
  p_window_seconds INTEGER DEFAULT 60
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.tammy_rate_limits%ROWTYPE;
BEGIN
  IF p_user_id IS NULL THEN
    RETURN FALSE;
  END IF;

  INSERT INTO public.tammy_rate_limits (user_id, window_start, request_count)
  VALUES (p_user_id, now(), 1)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT * INTO v_row
  FROM public.tammy_rate_limits
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF v_row.window_start + make_interval(secs => p_window_seconds) <= now() THEN
    UPDATE public.tammy_rate_limits
    SET window_start = now(), request_count = 1
    WHERE user_id = p_user_id;
    RETURN TRUE;
  END IF;

  IF v_row.request_count >= p_limit THEN
    RETURN FALSE;
  END IF;

  UPDATE public.tammy_rate_limits
  SET request_count = request_count + 1
  WHERE user_id = p_user_id;

  RETURN TRUE;
END;
$$;

REVOKE ALL ON FUNCTION public.check_tammy_rate_limit(UUID, INTEGER, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_tammy_rate_limit(UUID, INTEGER, INTEGER) TO service_role;

CREATE INDEX IF NOT EXISTS idx_profiles_last_login_at ON public.profiles (last_login_at DESC);
