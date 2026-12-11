-- Migration: 2026120602_utme_subscriptions_and_codes.sql
-- Purpose:
--   1. Allow 'jamb' code type in public.unlock_codes.
--   2. Seed 4,500 unique CGJ-XXXX-XXXX JAMB access codes (each covers 1 month / 30 days).
--   3. Provide atomic redeem_jamb_unlock_code(p_code) RPC for authenticated students.
--   4. Provide get_utme_admin_metrics() RPC for Campus Guide Admin (paying, active, daily users).

-- 1. Ensure unlock_codes.type allows 'jamb'
DO $$
DECLARE
  v_conname TEXT;
BEGIN
  FOR v_conname IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.unlock_codes'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%type%'
  LOOP
    EXECUTE format('ALTER TABLE public.unlock_codes DROP CONSTRAINT IF EXISTS %I', v_conname);
  END LOOP;

  ALTER TABLE public.unlock_codes
    ADD CONSTRAINT unlock_codes_type_check CHECK (type IN ('cbt', 'pdf', 'jamb'));
EXCEPTION
  WHEN undefined_table THEN
    NULL;
END $$;

-- 2. Seed 4,500 unique CGJ-XXXX-XXXX JAMB codes if fewer than 4,500 exist
DO $$
DECLARE
  v_existing INT;
  v_needed INT;
  v_alphabet TEXT := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  v_code TEXT;
  v_p1 TEXT;
  v_p2 TEXT;
  i INT;
BEGIN
  SELECT COUNT(*) INTO v_existing FROM public.unlock_codes WHERE type = 'jamb';
  v_needed := GREATEST(0, 4500 - COALESCE(v_existing, 0));

  WHILE v_needed > 0 LOOP
    v_p1 := '';
    v_p2 := '';
    FOR i IN 1..4 LOOP
      v_p1 := v_p1 || substr(v_alphabet, floor(random() * 32)::int + 1, 1);
      v_p2 := v_p2 || substr(v_alphabet, floor(random() * 32)::int + 1, 1);
    END LOOP;
    v_code := 'CGJ-' || v_p1 || '-' || v_p2;

    BEGIN
      INSERT INTO public.unlock_codes (code, type, used)
      VALUES (v_code, 'jamb', false);
      v_needed := v_needed - 1;
    EXCEPTION WHEN unique_violation THEN
      -- retry with next random bytes
      NULL;
    END;
  END LOOP;
END $$;

-- 3. Atomic 1-month (30-day) JAMB/CBT access code redemption RPC
CREATE OR REPLACE FUNCTION public.redeem_jamb_unlock_code(p_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_email TEXT := LOWER(COALESCE(auth.jwt() ->> 'email', ''));
  v_clean_code TEXT := UPPER(TRIM(COALESCE(p_code, '')));
  v_row RECORD;
  v_current_exp TIMESTAMPTZ;
  v_new_exp TIMESTAMPTZ;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Please sign in to redeem an access code.';
  END IF;

  IF v_clean_code = '' THEN
    RAISE EXCEPTION 'Please enter a valid access code.';
  END IF;

  SELECT *
  INTO v_row
  FROM public.unlock_codes
  WHERE UPPER(code) = v_clean_code
    AND type IN ('jamb', 'cbt')
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid JAMB access code.';
  END IF;

  IF v_row.used THEN
    RAISE EXCEPTION 'This access code has already been used.';
  END IF;

  SELECT cbt_expires_at
  INTO v_current_exp
  FROM public.user_access
  WHERE user_id = v_uid;

  v_new_exp := GREATEST(now(), COALESCE(v_current_exp, now())) + INTERVAL '30 days';

  UPDATE public.unlock_codes
  SET
    used = true,
    used_by_email = COALESCE(NULLIF(v_email, ''), v_uid::text),
    used_at = now(),
    expires_at = v_new_exp
  WHERE id = v_row.id;

  INSERT INTO public.user_access (user_id, email, pdf_access, cbt_access, cbt_expires_at, updated_at)
  VALUES (v_uid, v_email, false, true, v_new_exp, now())
  ON CONFLICT (user_id) DO UPDATE SET
    email = COALESCE(NULLIF(v_email, ''), public.user_access.email),
    cbt_access = true,
    cbt_expires_at = v_new_exp,
    updated_at = now();

  RETURN jsonb_build_object(
    'success', true,
    'expires_at', v_new_exp,
    'code_type', v_row.type
  );
END;
$$;

REVOKE ALL ON FUNCTION public.redeem_jamb_unlock_code(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.redeem_jamb_unlock_code(TEXT) TO authenticated;

-- 4. Admin UTME metrics RPC (paying, active 7d, daily today, code stock)
CREATE OR REPLACE FUNCTION public.get_utme_admin_metrics()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email TEXT := LOWER(COALESCE(auth.jwt() ->> 'email', ''));
  v_paying INT := 0;
  v_total_users INT := 0;
  v_active_7d INT := 0;
  v_daily_today INT := 0;
  v_attempts_today INT := 0;
  v_jamb_usable INT := 0;
  v_jamb_used INT := 0;
BEGIN
  IF v_email <> 'onyib4m@gmail.com' THEN
    RAISE EXCEPTION 'Admin access required.';
  END IF;

  SELECT COUNT(*) INTO v_paying
  FROM public.user_access
  WHERE cbt_access = true
    AND (cbt_expires_at IS NULL OR cbt_expires_at > now());

  SELECT COUNT(*) INTO v_total_users FROM public.profiles;

  SELECT COUNT(DISTINCT user_id) INTO v_active_7d
  FROM public.jamb_exam_results
  WHERE created_at >= now() - INTERVAL '7 days';

  SELECT COUNT(DISTINCT user_id), COUNT(*)
  INTO v_daily_today, v_attempts_today
  FROM public.jamb_exam_results
  WHERE (created_at AT TIME ZONE 'Africa/Lagos')::date = (now() AT TIME ZONE 'Africa/Lagos')::date;

  SELECT
    COUNT(*) FILTER (WHERE used = false),
    COUNT(*) FILTER (WHERE used = true)
  INTO v_jamb_usable, v_jamb_used
  FROM public.unlock_codes
  WHERE type = 'jamb';

  RETURN jsonb_build_object(
    'paying_users', v_paying,
    'total_users', v_total_users,
    'active_users_7d', v_active_7d,
    'daily_users_today', v_daily_today,
    'daily_attempts_today', v_attempts_today,
    'jamb_codes_usable', v_jamb_usable,
    'jamb_codes_used', v_jamb_used
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_utme_admin_metrics() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_utme_admin_metrics() TO authenticated;
