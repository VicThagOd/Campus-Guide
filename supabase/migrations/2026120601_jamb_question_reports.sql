-- Migration: JAMB Question Reports
-- Allows students to report typos, wrong keys, or formatting glitches during CBT exams.

CREATE TABLE IF NOT EXISTS public.jamb_question_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  user_email text,
  question_id text NOT NULL,
  subject_slug text,
  subject_name text,
  year integer,
  question_text text,
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_jamb_question_reports_created_at
  ON public.jamb_question_reports (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_jamb_question_reports_status
  ON public.jamb_question_reports (status);

ALTER TABLE public.jamb_question_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can insert question reports" ON public.jamb_question_reports;
CREATE POLICY "Anyone can insert question reports"
  ON public.jamb_question_reports
  FOR INSERT
  TO authenticated, anon
  WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can manage question reports" ON public.jamb_question_reports;
CREATE POLICY "Admins can manage question reports"
  ON public.jamb_question_reports
  FOR ALL
  TO authenticated
  USING (
    LOWER(COALESCE(auth.jwt() ->> 'email', '')) = 'onyib4m@gmail.com'
  )
  WITH CHECK (
    LOWER(COALESCE(auth.jwt() ->> 'email', '')) = 'onyib4m@gmail.com'
  );
