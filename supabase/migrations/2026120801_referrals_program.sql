-- Migration: 2026120801_referrals_program.sql
-- Purpose:
--   1. Track referred_by on public.profiles.
--   2. Track qualified paid referrals in public.referrals (jamb for jamb, post_utme for post_utme).
--   3. Automatically grant +30 days of access to the referrer for every 5 referred friends who pay (Flutterwave or code).

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS referred_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS public.referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  referred_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  scope TEXT NOT NULL CHECK (scope IN ('jamb', 'post_utme')),
  rewarded BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (referred_user_id, scope)
);

ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own referrals" ON public.referrals;
CREATE POLICY "Users can view their own referrals"
  ON public.referrals
  FOR SELECT
  USING (auth.uid() = referrer_id);

-- Link a newly signed-up user to their referrer by username (idempotent, never overwrites, blocks self-referral)
CREATE OR REPLACE FUNCTION public.register_referral_by_code(p_ref TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_clean TEXT := LOWER(TRIM(COALESCE(p_ref, '')));
  v_referrer UUID;
BEGIN
  IF v_uid IS NULL OR v_clean = '' THEN
    RETURN;
  END IF;

  SELECT id INTO v_referrer
  FROM public.profiles
  WHERE LOWER(username) = v_clean
  LIMIT 1;

  IF v_referrer IS NULL OR v_referrer = v_uid THEN
    RETURN;
  END IF;

  UPDATE public.profiles
  SET referred_by = v_referrer
  WHERE id = v_uid
    AND referred_by IS NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.register_referral_by_code(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.register_referral_by_code(TEXT) TO authenticated;

-- Helper to record a qualified paid referral and grant +30 days per 5 unrewarded referrals
CREATE OR REPLACE FUNCTION public._process_paid_referral(p_referrer UUID, p_referred UUID, p_scope TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_unrewarded_ids UUID[];
  v_cur_exp TIMESTAMPTZ;
  v_new_exp TIMESTAMPTZ;
BEGIN
  IF p_referrer IS NULL OR p_referred IS NULL OR p_referrer = p_referred THEN
    RETURN;
  END IF;

  INSERT INTO public.referrals (referrer_id, referred_user_id, scope)
  VALUES (p_referrer, p_referred, p_scope)
  ON CONFLICT (referred_user_id, scope) DO NOTHING;

  SELECT ARRAY(
    SELECT id FROM public.referrals
    WHERE referrer_id = p_referrer AND scope = p_scope AND rewarded = false
    ORDER BY created_at ASC
    LIMIT 5
  ) INTO v_unrewarded_ids;

  IF array_length(v_unrewarded_ids, 1) = 5 THEN
    UPDATE public.referrals
    SET rewarded = true
    WHERE id = ANY(v_unrewarded_ids);

    SELECT cbt_expires_at INTO v_cur_exp FROM public.user_access WHERE user_id = p_referrer FOR UPDATE;
    v_new_exp := GREATEST(COALESCE(v_cur_exp, now()), now()) + INTERVAL '30 days';
    INSERT INTO public.user_access (user_id, email, pdf_access, cbt_access, cbt_expires_at, updated_at)
    SELECT p.id, p.email, false, true, v_new_exp, now()
    FROM public.profiles p
    WHERE p.id = p_referrer
    ON CONFLICT (user_id) DO UPDATE SET
      cbt_access = true,
      cbt_expires_at = v_new_exp,
      updated_at = now();
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.trg_award_referral_on_paid_access()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_referred_by UUID;
  v_user_type TEXT;
  v_scope TEXT;
BEGIN
  IF NEW.cbt_access IS NOT TRUE THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF COALESCE(OLD.cbt_access, false) = true
       AND NEW.cbt_expires_at IS NOT DISTINCT FROM OLD.cbt_expires_at THEN
      RETURN NEW;
    END IF;
  END IF;

  SELECT referred_by, user_type
  INTO v_referred_by, v_user_type
  FROM public.profiles
  WHERE id = NEW.user_id;

  IF v_referred_by IS NULL THEN
    RETURN NEW;
  END IF;

  v_scope := CASE WHEN LOWER(COALESCE(v_user_type, '')) = 'student' THEN 'post_utme' ELSE 'jamb' END;
  PERFORM public._process_paid_referral(v_referred_by, NEW.user_id, v_scope);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_referral_reward ON public.profiles;
DROP TRIGGER IF EXISTS trg_user_access_referral_reward ON public.user_access;
CREATE TRIGGER trg_user_access_referral_reward
  AFTER INSERT OR UPDATE OF cbt_access, cbt_expires_at ON public.user_access
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_award_referral_on_paid_access();
