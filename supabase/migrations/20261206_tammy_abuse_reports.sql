-- Migration: 20261206_tammy_abuse_reports.sql
-- Purpose: Log repeated Tammy AI Tutor abuse/misuse violations for Campus Guide Admin review.

CREATE TABLE IF NOT EXISTS public.tammy_abuse_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  user_name TEXT,
  user_email TEXT,
  violation_category TEXT NOT NULL DEFAULT 'abuse',
  message_snippet TEXT NOT NULL,
  strike_count INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewed', 'suspended')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_tammy_abuse_reports_created
  ON public.tammy_abuse_reports (status, created_at DESC);

ALTER TABLE public.tammy_abuse_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can insert own tammy abuse reports" ON public.tammy_abuse_reports;
CREATE POLICY "Users can insert own tammy abuse reports"
  ON public.tammy_abuse_reports
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can manage tammy abuse reports" ON public.tammy_abuse_reports;
CREATE POLICY "Admins can manage tammy abuse reports"
  ON public.tammy_abuse_reports
  FOR ALL
  TO authenticated
  USING (
    LOWER(COALESCE(auth.jwt() ->> 'email', '')) = 'onyib4m@gmail.com'
  )
  WITH CHECK (
    LOWER(COALESCE(auth.jwt() ->> 'email', '')) = 'onyib4m@gmail.com'
  );
