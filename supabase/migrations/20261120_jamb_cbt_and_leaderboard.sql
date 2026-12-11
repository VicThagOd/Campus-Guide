-- Migration: 20261120_jamb_cbt_and_leaderboard.sql
-- Purpose: Schema, indexes, RLS, and daily leaderboard function for JAMB UTME CBT Engine.

-- 1. Create table for storing completed JAMB exam results
CREATE TABLE IF NOT EXISTS public.jamb_exam_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  mode TEXT NOT NULL CHECK (mode IN ('full_mock', 'custom_drill')),
  course TEXT NOT NULL,
  subjects TEXT[] NOT NULL DEFAULT '{}',
  score INTEGER NOT NULL CHECK (score >= 0 AND score <= 400),
  total_questions INTEGER NOT NULL DEFAULT 180,
  correct_count INTEGER NOT NULL DEFAULT 0,
  incorrect_count INTEGER NOT NULL DEFAULT 0,
  unanswered_count INTEGER NOT NULL DEFAULT 0,
  time_spent_seconds INTEGER NOT NULL DEFAULT 0,
  subject_breakdown JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. Indexes for performance and high-frequency leaderboard queries
CREATE INDEX IF NOT EXISTS idx_jamb_results_user ON public.jamb_exam_results (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_jamb_results_leaderboard ON public.jamb_exam_results (mode, created_at DESC, score DESC, time_spent_seconds ASC);

-- 3. Enable Row Level Security
ALTER TABLE public.jamb_exam_results ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policies
-- Users can read their own exam records (private drills & mocks)
DROP POLICY IF EXISTS "Users can select own exam results" ON public.jamb_exam_results;
CREATE POLICY "Users can select own exam results"
  ON public.jamb_exam_results
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Drop overly broad public read policy if it exists; public leaderboard uses SECURITY DEFINER RPC
DROP POLICY IF EXISTS "Public read for exam results" ON public.jamb_exam_results;

-- Authenticated users can insert their own exam results
DROP POLICY IF EXISTS "Users can insert own exam results" ON public.jamb_exam_results;
CREATE POLICY "Users can insert own exam results"
  ON public.jamb_exam_results
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- 5. Daily Leaderboard Function (Nigerian Time: UTC+1 Africa/Lagos)
-- Returns the top ranked students for full mock exams taken today,
-- deduplicated to show each student's best score of the day.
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
    -- Filter strictly for full mock exams completed today in West Africa Time
    SELECT
      r.user_id,
      r.score,
      r.time_spent_seconds,
      r.created_at,
      p.username,
      p.name,
      COALESCE(r.course, p.course, 'JAMB Aspirant') AS course,
      ROW_NUMBER() OVER (
        PARTITION BY r.user_id
        ORDER BY r.score DESC, r.time_spent_seconds ASC
      ) AS user_best_rank
    FROM public.jamb_exam_results r
    JOIN public.profiles p ON p.id = r.user_id
    WHERE r.mode = 'full_mock'
      AND r.created_at >= (timezone('Africa/Lagos', now())::date AT TIME ZONE 'Africa/Lagos')
  ),
  ranked_students AS (
    SELECT
      ROW_NUMBER() OVER (ORDER BY score DESC, time_spent_seconds ASC) AS rank,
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
  LIMIT target_limit;
$$;

-- Grant execution to public and authenticated roles
GRANT EXECUTE ON FUNCTION public.get_jamb_daily_leaderboard(INTEGER) TO anon, authenticated, service_role;
