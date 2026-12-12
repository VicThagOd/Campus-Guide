-- Migration: 20261212_lock_unlock_codes_insert.sql
-- Purpose: Remove client-side and authenticated INSERT capability on public.unlock_codes
--          so access codes cannot be generated from the frontend or client API.

REVOKE INSERT ON public.unlock_codes FROM anon, authenticated;

DO $$
DECLARE
  v_pol RECORD;
BEGIN
  FOR v_pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'unlock_codes'
      AND cmd IN ('INSERT', 'ALL')
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.unlock_codes', v_pol.policyname);
  END LOOP;
END $$;
