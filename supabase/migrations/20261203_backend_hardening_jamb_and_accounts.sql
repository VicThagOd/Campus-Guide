-- Migration: 20261203_backend_hardening_jamb_and_accounts.sql
-- Purpose:
--   1. Prevent handle_new_user() trigger from clobbering existing profile name/course/user_type
--      when raw_user_meta_data is updated (e.g., active_session_id or jamb_subjects).
--   2. Persist JAMB onboarding fields & active_session_id on public.profiles.
--   3. Harden jamb_exam_results RLS and refresh get_jamb_daily_leaderboard RPC.

-- 1. Extend public.profiles with JAMB UTME & single-device session fields
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS jamb_course TEXT,
  ADD COLUMN IF NOT EXISTS jamb_subjects TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS jamb_combo_changed BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS active_session_id TEXT;

-- 2. Safe handle_new_user() trigger that preserves existing profile fields on UPDATE
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  requested_username TEXT;
  meta_name TEXT;
  meta_course TEXT;
  meta_user_type TEXT;
  meta_jamb_course TEXT;
  meta_jamb_subjects TEXT[];
  meta_combo_changed BOOLEAN;
  meta_session_id TEXT;
BEGIN
  requested_username := LOWER(COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'username'), ''),
    SPLIT_PART(NEW.email, '@', 1)
  ));

  IF EXISTS (SELECT 1 FROM public.profiles WHERE username = requested_username AND id <> NEW.id) THEN
    requested_username := requested_username || '-' || LEFT(NEW.id::text, 6);
  END IF;

  meta_name := NULLIF(TRIM(NEW.raw_user_meta_data ->> 'name'), '');
  meta_course := NULLIF(TRIM(NEW.raw_user_meta_data ->> 'course'), '');
  meta_user_type := NULLIF(TRIM(NEW.raw_user_meta_data ->> 'user_type'), '');
  meta_jamb_course := NULLIF(TRIM(NEW.raw_user_meta_data ->> 'jamb_course'), '');
  meta_session_id := NULLIF(TRIM(NEW.raw_user_meta_data ->> 'active_session_id'), '');
  meta_combo_changed := COALESCE((NEW.raw_user_meta_data ->> 'jamb_combo_changed')::boolean, false);

  IF jsonb_typeof(NEW.raw_user_meta_data -> 'jamb_subjects') = 'array' THEN
    SELECT COALESCE(ARRAY(
      SELECT jsonb_array_elements_text(NEW.raw_user_meta_data -> 'jamb_subjects')
    ), '{}'::text[])
    INTO meta_jamb_subjects;
  ELSE
    meta_jamb_subjects := NULL;
  END IF;

  INSERT INTO public.profiles (
    id, email, name, username, course, email_opt_in, user_type,
    jamb_course, jamb_subjects, jamb_combo_changed, active_session_id
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(meta_name, 'Campus Guide User'),
    requested_username,
    COALESCE(meta_course, 'Post UTME Candidate'),
    COALESCE((NEW.raw_user_meta_data ->> 'email_opt_in')::boolean, false),
    COALESCE(meta_user_type, 'aspirant'),
    meta_jamb_course,
    COALESCE(meta_jamb_subjects, '{}'::text[]),
    meta_combo_changed,
    meta_session_id
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    name = COALESCE(meta_name, public.profiles.name),
    course = COALESCE(meta_course, public.profiles.course),
    email_opt_in = COALESCE((NEW.raw_user_meta_data ->> 'email_opt_in')::boolean, public.profiles.email_opt_in),
    user_type = COALESCE(meta_user_type, public.profiles.user_type),
    jamb_course = COALESCE(meta_jamb_course, public.profiles.jamb_course),
    jamb_subjects = COALESCE(meta_jamb_subjects, public.profiles.jamb_subjects),
    jamb_combo_changed = (public.profiles.jamb_combo_changed OR meta_combo_changed),
    active_session_id = COALESCE(meta_session_id, public.profiles.active_session_id);

  RETURN NEW;
END;
$$;

-- 3. Ensure jamb_exam_results cannot be read publicly as raw rows (leaderboard RPC handles public access)
DROP POLICY IF EXISTS "Public read for exam results" ON public.jamb_exam_results;

-- 4. Refresh Daily Leaderboard RPC (Africa/Lagos midnight reset, best full_mock per user)
CREATE OR REPLACE FUNCTION public.get_jamb_daily_leaderboard(target_limit INTEGER DEFAULT 50)
RETURNS TABLE (
  rank BIGINT,
  user_id UUID,
  username TEXT,
  name TEXT,
  course TEXT,
  score INTEGER,
  time_spent_seconds INTEGER,
  created_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH today_mocks AS (
    SELECT
      r.user_id,
      r.score,
      r.time_spent_seconds,
      r.created_at,
      p.username,
      p.name,
      COALESCE(NULLIF(TRIM(r.course), ''), p.jamb_course, p.course, 'JAMB Aspirant') AS course,
      ROW_NUMBER() OVER (
        PARTITION BY r.user_id
        ORDER BY r.score DESC, r.time_spent_seconds ASC, r.created_at ASC
      ) AS user_best_rank
    FROM public.jamb_exam_results r
    JOIN public.profiles p ON p.id = r.user_id
    WHERE r.mode = 'full_mock'
      AND r.created_at >= (timezone('Africa/Lagos', now())::date AT TIME ZONE 'Africa/Lagos')
  ),
  ranked_students AS (
    SELECT
      ROW_NUMBER() OVER (ORDER BY score DESC, time_spent_seconds ASC, created_at ASC) AS rank,
      user_id,
      username,
      name,
      course,
      score,
      time_spent_seconds,
      created_at
    FROM today_mocks
    WHERE user_best_rank = 1
  )
  SELECT
    rank,
    user_id,
    username,
    name,
    course,
    score,
    time_spent_seconds,
    created_at
  FROM ranked_students
  ORDER BY rank ASC
  LIMIT LEAST(GREATEST(COALESCE(target_limit, 50), 1), 100);
$$;

GRANT EXECUTE ON FUNCTION public.get_jamb_daily_leaderboard(INTEGER) TO anon, authenticated, service_role;
