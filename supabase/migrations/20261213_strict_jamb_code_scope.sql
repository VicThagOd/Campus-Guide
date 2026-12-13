-- Strictly enforce code scope on redeem_jamb_unlock_code so Post-UTME ('cbt') codes
-- cannot be redeemed on the JAMB unlock screen or stacked onto JAMB access.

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
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid access code.';
  END IF;

  IF v_row.type <> 'jamb' THEN
    RAISE EXCEPTION 'This is a Post-UTME code. Please enter a JAMB access code here.';
  END IF;

  IF v_row.used THEN
    RAISE EXCEPTION 'This access code has already been used.';
  END IF;

  SELECT jamb_expires_at INTO v_current_exp FROM public.user_access WHERE user_id = v_uid;
  v_new_exp := GREATEST(now(), COALESCE(v_current_exp, now())) + INTERVAL '30 days';

  UPDATE public.unlock_codes
  SET
    used = TRUE,
    used_by_email = COALESCE(NULLIF(v_email, ''), v_uid::text),
    used_at = now(),
    expires_at = v_new_exp
  WHERE id = v_row.id;

  INSERT INTO public.user_access (user_id, email, pdf_access, cbt_access, jamb_access, jamb_expires_at, updated_at)
  VALUES (v_uid, v_email, FALSE, FALSE, TRUE, v_new_exp, now())
  ON CONFLICT (user_id) DO UPDATE SET
    email = COALESCE(NULLIF(v_email, ''), public.user_access.email),
    jamb_access = TRUE,
    jamb_expires_at = v_new_exp,
    updated_at = now();

  RETURN jsonb_build_object(
    'success', TRUE,
    'expires_at', v_new_exp,
    'code_type', v_row.type
  );
END;
$$;
