-- Migration: 2026120603_utme_monthly_metrics_rpc.sql
-- Purpose: Return clean UTME admin metrics (currently on JAMB, subscribed this month, subscribed last month, code stock).

CREATE OR REPLACE FUNCTION public.get_utme_admin_metrics()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email TEXT := LOWER(COALESCE(auth.jwt() ->> 'email', ''));
  v_currently_on_jamb INT := 0;
  v_subscribed_this_month INT := 0;
  v_subscribed_last_month INT := 0;
  v_jamb_usable INT := 0;
  v_jamb_used INT := 0;
  v_this_month_start TIMESTAMPTZ := (date_trunc('month', now() AT TIME ZONE 'Africa/Lagos') AT TIME ZONE 'Africa/Lagos');
  v_last_month_start TIMESTAMPTZ := ((date_trunc('month', now() AT TIME ZONE 'Africa/Lagos') - INTERVAL '1 month') AT TIME ZONE 'Africa/Lagos');
BEGIN
  IF v_email <> 'onyib4m@gmail.com' THEN
    RAISE EXCEPTION 'Admin access required.';
  END IF;

  SELECT COUNT(*) INTO v_currently_on_jamb
  FROM public.user_access
  WHERE cbt_access = true
    AND (cbt_expires_at IS NULL OR cbt_expires_at > now());

  SELECT
    (SELECT COUNT(*) FROM public.processed_webhooks WHERE product_type IN ('jamb', 'cbt') AND created_at >= v_this_month_start)
    + (SELECT COUNT(*) FROM public.unlock_codes WHERE type IN ('jamb', 'cbt') AND used = true AND used_at >= v_this_month_start)
  INTO v_subscribed_this_month;

  SELECT
    (SELECT COUNT(*) FROM public.processed_webhooks WHERE product_type IN ('jamb', 'cbt') AND created_at >= v_last_month_start AND created_at < v_this_month_start)
    + (SELECT COUNT(*) FROM public.unlock_codes WHERE type IN ('jamb', 'cbt') AND used = true AND used_at >= v_last_month_start AND used_at < v_this_month_start)
  INTO v_subscribed_last_month;

  SELECT
    COUNT(*) FILTER (WHERE used = false),
    COUNT(*) FILTER (WHERE used = true)
  INTO v_jamb_usable, v_jamb_used
  FROM public.unlock_codes
  WHERE type = 'jamb';

  RETURN jsonb_build_object(
    'currently_on_jamb', v_currently_on_jamb,
    'subscribed_this_month', v_subscribed_this_month,
    'subscribed_last_month', v_subscribed_last_month,
    'jamb_codes_usable', v_jamb_usable,
    'jamb_codes_used', v_jamb_used
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_utme_admin_metrics() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_utme_admin_metrics() TO authenticated;
