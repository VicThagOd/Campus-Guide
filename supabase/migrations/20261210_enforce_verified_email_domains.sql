-- Migration: 20261210_enforce_verified_email_domains.sql
-- Purpose: Block bot, throwaway, and unverified email domains at the database auth boundary
--          so direct API signups cannot bypass the frontend email policy.

CREATE OR REPLACE FUNCTION public.is_verified_signup_email(p_email TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_email TEXT := LOWER(TRIM(COALESCE(p_email, '')));
  v_domain TEXT;
  v_allowed_domains CONSTANT TEXT[] := ARRAY[
    'gmail.com',
    'googlemail.com',
    'yahoo.com',
    'yahoo.co.uk',
    'yahoo.fr',
    'ymail.com',
    'outlook.com',
    'hotmail.com',
    'live.com',
    'msn.com',
    'icloud.com',
    'me.com',
    'mac.com',
    'proton.me',
    'protonmail.com',
    'pm.me',
    'zoho.com',
    'aol.com'
  ];
BEGIN
  IF v_email = '' OR v_email LIKE '%..%' THEN
    RETURN FALSE;
  END IF;

  IF v_email !~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$' THEN
    RETURN FALSE;
  END IF;

  v_domain := SPLIT_PART(v_email, '@', 2);

  IF v_domain = ANY(v_allowed_domains) THEN
    RETURN TRUE;
  END IF;

  IF v_domain ~ '^[a-z0-9-]+(\.[a-z0-9-]+)*\.edu\.ng$' THEN
    RETURN TRUE;
  END IF;

  RETURN FALSE;
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_verified_email_domain_on_signup()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.email IS NULL OR NOT public.is_verified_signup_email(NEW.email) THEN
    RAISE EXCEPTION 'Only verified email providers (Gmail, Yahoo, Outlook, iCloud, Proton, Zoho, or .edu.ng) are allowed.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_verified_email_domain ON auth.users;
CREATE TRIGGER trg_enforce_verified_email_domain
  BEFORE INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_verified_email_domain_on_signup();
