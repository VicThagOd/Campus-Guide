-- Migration: 2026121002_separate_jamb_access_and_referral_coupons.sql
-- Purpose:
--   1. Separate JAMB UTME access (jamb_access, jamb_expires_at) from Post-UTME CBT (cbt_access, cbt_expires_at).
--   2. Add referral coupon banking (jamb_coupon_months, cbt_coupon_months) that activates when active sub expires.
--   3. Provide get_my_user_access() RPC to auto-activate due referral coupons on expiry.
--   4. Update get_jamb_daily_leaderboard() to a rolling 24-hour window per submission.

ALTER TABLE public.user_access
  ADD COLUMN IF NOT EXISTS jamb_access BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS jamb_expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS jamb_coupon_months INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS cbt_coupon_months INTEGER NOT NULL DEFAULT 0;

-- Migrate users who unlocked via a JAMB ('jamb') code out of Post-UTME cbt_access
UPDATE public.user_access ua
SET
  jamb_access = TRUE,
  jamb_expires_at = GREATEST(COALESCE(ua.jamb_expires_at, ua.cbt_expires_at), ua.cbt_expires_at),
  cbt_access = CASE
    WHEN EXISTS (
      SELECT 1 FROM public.unlock_codes uc
      WHERE uc.used = TRUE
        AND uc.type = 'cbt'
        AND LOWER(COALESCE(uc.used_by_email, '')) = LOWER(COALESCE(ua.email, ''))
    ) THEN ua.cbt_access
    ELSE FALSE
  END,
  cbt_expires_at = CASE
    WHEN EXISTS (
      SELECT 1 FROM public.unlock_codes uc
      WHERE uc.used = TRUE
        AND uc.type = 'cbt'
        AND LOWER(COALESCE(uc.used_by_email, '')) = LOWER(COALESCE(ua.email, ''))
    ) THEN ua.cbt_expires_at
    ELSE NULL
  END
WHERE ua.cbt_access = TRUE
  AND EXISTS (
    SELECT 1 FROM public.unlock_codes uc
    WHERE uc.used = TRUE
      AND uc.type = 'jamb'
      AND LOWER(COALESCE(uc.used_by_email, '')) = LOWER(COALESCE(ua.email, ''))
  );

-- Update redeem_jamb_unlock_code so 'jamb' codes only grant JAMB access and 'cbt' codes only grant Post-UTME CBT access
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
    RAISE EXCEPTION 'Invalid access code.';
  END IF;

  IF v_row.used THEN
    RAISE EXCEPTION 'This access code has already been used.';
  END IF;

  IF v_row.type = 'jamb' THEN
    SELECT jamb_expires_at INTO v_current_exp FROM public.user_access WHERE user_id = v_uid;
  ELSE
    SELECT cbt_expires_at INTO v_current_exp FROM public.user_access WHERE user_id = v_uid;
  END IF;

  v_new_exp := GREATEST(now(), COALESCE(v_current_exp, now())) + INTERVAL '30 days';

  UPDATE public.unlock_codes
  SET
    used = TRUE,
    used_by_email = COALESCE(NULLIF(v_email, ''), v_uid::text),
    used_at = now(),
    expires_at = v_new_exp
  WHERE id = v_row.id;

  IF v_row.type = 'jamb' THEN
    INSERT INTO public.user_access (user_id, email, pdf_access, cbt_access, jamb_access, jamb_expires_at, updated_at)
    VALUES (v_uid, v_email, FALSE, FALSE, TRUE, v_new_exp, now())
    ON CONFLICT (user_id) DO UPDATE SET
      email = COALESCE(NULLIF(v_email, ''), public.user_access.email),
      jamb_access = TRUE,
      jamb_expires_at = v_new_exp,
      updated_at = now();
  ELSE
    INSERT INTO public.user_access (user_id, email, pdf_access, cbt_access, cbt_expires_at, updated_at)
    VALUES (v_uid, v_email, FALSE, TRUE, v_new_exp, now())
    ON CONFLICT (user_id) DO UPDATE SET
      email = COALESCE(NULLIF(v_email, ''), public.user_access.email),
      cbt_access = TRUE,
      cbt_expires_at = v_new_exp,
      updated_at = now();
  END IF;

  RETURN jsonb_build_object(
    'success', TRUE,
    'expires_at', v_new_exp,
    'code_type', v_row.type
  );
END;
$$;

-- Referral rewards act as a queued 1-month coupon if the referrer currently has an active subscription
CREATE OR REPLACE FUNCTION public._process_paid_referral(p_referrer UUID, p_referred UUID, p_scope TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_unrewarded_ids UUID[];
  v_cur_exp TIMESTAMPTZ;
  v_email TEXT;
BEGIN
  IF p_referrer IS NULL OR p_referred IS NULL OR p_referrer = p_referred THEN
    RETURN;
  END IF;

  INSERT INTO public.referrals (referrer_id, referred_user_id, scope)
  VALUES (p_referrer, p_referred, p_scope)
  ON CONFLICT (referred_user_id, scope) DO NOTHING;

  SELECT ARRAY(
    SELECT id FROM public.referrals
    WHERE referrer_id = p_referrer AND scope = p_scope AND rewarded = FALSE
    ORDER BY created_at ASC
    LIMIT 5
  ) INTO v_unrewarded_ids;

  IF array_length(v_unrewarded_ids, 1) = 5 THEN
    UPDATE public.referrals
    SET rewarded = TRUE
    WHERE id = ANY(v_unrewarded_ids);

    SELECT email INTO v_email FROM public.profiles WHERE id = p_referrer;

    IF p_scope = 'jamb' THEN
      SELECT jamb_expires_at INTO v_cur_exp FROM public.user_access WHERE user_id = p_referrer FOR UPDATE;
      IF v_cur_exp IS NOT NULL AND v_cur_exp > now() THEN
        -- Queue as a coupon to activate when current JAMB subscription expires
        UPDATE public.user_access
        SET jamb_coupon_months = jamb_coupon_months + 1, updated_at = now()
        WHERE user_id = p_referrer;
      ELSE
        INSERT INTO public.user_access (user_id, email, pdf_access, cbt_access, jamb_access, jamb_expires_at, updated_at)
        VALUES (p_referrer, COALESCE(v_email, ''), FALSE, FALSE, TRUE, now() + INTERVAL '30 days', now())
        ON CONFLICT (user_id) DO UPDATE SET
          jamb_access = TRUE,
          jamb_expires_at = now() + INTERVAL '30 days',
          updated_at = now();
      END IF;
    ELSIF p_scope = 'post_utme' THEN
      SELECT cbt_expires_at INTO v_cur_exp FROM public.user_access WHERE user_id = p_referrer FOR UPDATE;
      IF v_cur_exp IS NOT NULL AND v_cur_exp > now() THEN
        -- Queue as a coupon to activate when current Post-UTME subscription expires
        UPDATE public.user_access
        SET cbt_coupon_months = cbt_coupon_months + 1, updated_at = now()
        WHERE user_id = p_referrer;
      ELSE
        INSERT INTO public.user_access (user_id, email, pdf_access, cbt_access, cbt_expires_at, updated_at)
        VALUES (p_referrer, COALESCE(v_email, ''), FALSE, TRUE, now() + INTERVAL '30 days', now())
        ON CONFLICT (user_id) DO UPDATE SET
          cbt_access = TRUE,
          cbt_expires_at = now() + INTERVAL '30 days',
          updated_at = now();
      END IF;
    END IF;
  END IF;
END;
$$;

-- Trigger on user_access covering separated JAMB & Post-UTME columns
CREATE OR REPLACE FUNCTION public.trg_award_referral_on_paid_access()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_referred_by UUID;
BEGIN
  SELECT referred_by INTO v_referred_by FROM public.profiles WHERE id = NEW.user_id;
  IF v_referred_by IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.jamb_access IS TRUE AND (
    TG_OP = 'INSERT'
    OR COALESCE(OLD.jamb_access, FALSE) = FALSE
    OR (NEW.jamb_expires_at IS NOT NULL AND (OLD.jamb_expires_at IS NULL OR NEW.jamb_expires_at > OLD.jamb_expires_at))
  ) THEN
    PERFORM public._process_paid_referral(v_referred_by, NEW.user_id, 'jamb');
  END IF;

  IF NEW.cbt_access IS TRUE AND (
    TG_OP = 'INSERT'
    OR COALESCE(OLD.cbt_access, FALSE) = FALSE
    OR (NEW.cbt_expires_at IS NOT NULL AND (OLD.cbt_expires_at IS NULL OR NEW.cbt_expires_at > OLD.cbt_expires_at))
  ) THEN
    PERFORM public._process_paid_referral(v_referred_by, NEW.user_id, 'post_utme');
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_user_access_referral_reward ON public.user_access;
CREATE TRIGGER trg_user_access_referral_reward
  AFTER INSERT OR UPDATE OF jamb_access, jamb_expires_at, cbt_access, cbt_expires_at ON public.user_access
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_award_referral_on_paid_access();

-- RPC: Read current user's access and automatically activate 1 queued coupon when an active subscription has expired
CREATE OR REPLACE FUNCTION public.get_my_user_access()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_row public.user_access%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object(
      'pdf_access', FALSE,
      'cbt_access', FALSE,
      'cbt_expires_at', NULL,
      'jamb_access', FALSE,
      'jamb_expires_at', NULL,
      'jamb_coupon_months', 0,
      'cbt_coupon_months', 0
    );
  END IF;

  SELECT * INTO v_row FROM public.user_access WHERE user_id = v_uid FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'pdf_access', FALSE,
      'cbt_access', FALSE,
      'cbt_expires_at', NULL,
      'jamb_access', FALSE,
      'jamb_expires_at', NULL,
      'jamb_coupon_months', 0,
      'cbt_coupon_months', 0
    );
  END IF;

  IF v_row.jamb_coupon_months > 0 AND (v_row.jamb_expires_at IS NULL OR v_row.jamb_expires_at <= now()) THEN
    UPDATE public.user_access
    SET
      jamb_access = TRUE,
      jamb_expires_at = now() + INTERVAL '30 days',
      jamb_coupon_months = jamb_coupon_months - 1,
      updated_at = now()
    WHERE user_id = v_uid
    RETURNING * INTO v_row;
  END IF;

  IF v_row.cbt_coupon_months > 0 AND (v_row.cbt_expires_at IS NULL OR v_row.cbt_expires_at <= now()) THEN
    UPDATE public.user_access
    SET
      cbt_access = TRUE,
      cbt_expires_at = now() + INTERVAL '30 days',
      cbt_coupon_months = cbt_coupon_months - 1,
      updated_at = now()
    WHERE user_id = v_uid
    RETURNING * INTO v_row;
  END IF;

  RETURN jsonb_build_object(
    'pdf_access', COALESCE(v_row.pdf_access, FALSE),
    'cbt_access', COALESCE(v_row.cbt_access, FALSE) AND (v_row.cbt_expires_at IS NULL OR v_row.cbt_expires_at > now()),
    'cbt_expires_at', v_row.cbt_expires_at,
    'jamb_access', COALESCE(v_row.jamb_access, FALSE) AND (v_row.jamb_expires_at IS NULL OR v_row.jamb_expires_at > now()),
    'jamb_expires_at', v_row.jamb_expires_at,
    'jamb_coupon_months', COALESCE(v_row.jamb_coupon_months, 0),
    'cbt_coupon_months', COALESCE(v_row.cbt_coupon_months, 0)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_user_access() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_user_access() TO authenticated;

-- Rolling 24-hour leaderboard window (each entry lasts 24 hours from submission)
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
  WITH recent_mocks AS (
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
      AND r.created_at >= (now() - INTERVAL '24 hours')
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
    FROM recent_mocks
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
