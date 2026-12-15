-- Admin Attribution Links (?a=slug), completely separate from Student Referrals (?ref=)

CREATE TABLE IF NOT EXISTS public.admin_links (
  slug TEXT PRIMARY KEY CHECK (slug ~ '^[a-z0-9_-]{2,24}$'),
  admin_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_links ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS admin_links_public_select ON public.admin_links;
CREATE POLICY admin_links_public_select
  ON public.admin_links FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS admin_links_auth_insert ON public.admin_links;
CREATE POLICY admin_links_auth_insert
  ON public.admin_links FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS attributed_admin TEXT;

ALTER TABLE public.processed_webhooks
  ADD COLUMN IF NOT EXISTS attributed_admin TEXT,
  ADD COLUMN IF NOT EXISTS amount_paid NUMERIC;

-- First admin attribution wins; nobody can reassign later
CREATE OR REPLACE FUNCTION public.lock_attributed_admin()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.attributed_admin IS NOT NULL THEN
    NEW.attributed_admin := OLD.attributed_admin;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_lock_attributed_admin ON public.profiles;
CREATE TRIGGER trg_lock_attributed_admin
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.lock_attributed_admin();

-- Update handle_new_user() to also resolve admin_slug into profiles.attributed_admin
-- while preserving phone and student referral logic untouched.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  requested_username TEXT;
  meta_name TEXT;
  meta_phone TEXT;
  meta_course TEXT;
  meta_user_type TEXT;
  meta_jamb_course TEXT;
  meta_jamb_subjects TEXT[];
  meta_combo_changed BOOLEAN;
  meta_session_id TEXT;
  meta_attributed_admin TEXT;
BEGIN
  requested_username := LOWER(COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'username'), ''),
    SPLIT_PART(NEW.email, '@', 1)
  ));

  IF EXISTS (SELECT 1 FROM public.profiles WHERE username = requested_username AND id <> NEW.id) THEN
    requested_username := requested_username || '-' || LEFT(NEW.id::text, 6);
  END IF;

  meta_name := NULLIF(TRIM(NEW.raw_user_meta_data ->> 'name'), '');
  meta_phone := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data ->> 'phone', NEW.phone, '')), '');
  meta_course := NULLIF(TRIM(NEW.raw_user_meta_data ->> 'course'), '');
  meta_user_type := NULLIF(TRIM(NEW.raw_user_meta_data ->> 'user_type'), '');
  meta_jamb_course := NULLIF(TRIM(NEW.raw_user_meta_data ->> 'jamb_course'), '');
  meta_session_id := NULLIF(TRIM(NEW.raw_user_meta_data ->> 'active_session_id'), '');
  meta_combo_changed := COALESCE((NEW.raw_user_meta_data ->> 'jamb_combo_changed')::boolean, false);

  SELECT slug INTO meta_attributed_admin
  FROM public.admin_links
  WHERE slug = LOWER(NULLIF(TRIM(NEW.raw_user_meta_data ->> 'admin_slug'), ''))
  LIMIT 1;

  IF jsonb_typeof(NEW.raw_user_meta_data -> 'jamb_subjects') = 'array' THEN
    SELECT COALESCE(ARRAY(
      SELECT jsonb_array_elements_text(NEW.raw_user_meta_data -> 'jamb_subjects')
    ), '{}'::text[])
    INTO meta_jamb_subjects;
  ELSE
    meta_jamb_subjects := NULL;
  END IF;

  INSERT INTO public.profiles (
    id, email, name, phone, username, course, email_opt_in, user_type,
    jamb_course, jamb_subjects, jamb_combo_changed, active_session_id, attributed_admin
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(meta_name, 'Campus Guide User'),
    meta_phone,
    requested_username,
    COALESCE(meta_course, 'Post UTME Candidate'),
    COALESCE((NEW.raw_user_meta_data ->> 'email_opt_in')::boolean, false),
    COALESCE(meta_user_type, 'aspirant'),
    meta_jamb_course,
    COALESCE(meta_jamb_subjects, '{}'::text[]),
    meta_combo_changed,
    meta_session_id,
    meta_attributed_admin
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    name = COALESCE(meta_name, public.profiles.name),
    phone = COALESCE(meta_phone, public.profiles.phone),
    course = COALESCE(meta_course, public.profiles.course),
    email_opt_in = COALESCE((NEW.raw_user_meta_data ->> 'email_opt_in')::boolean, public.profiles.email_opt_in),
    user_type = COALESCE(meta_user_type, public.profiles.user_type),
    jamb_course = COALESCE(meta_jamb_course, public.profiles.jamb_course),
    jamb_subjects = COALESCE(meta_jamb_subjects, public.profiles.jamb_subjects),
    jamb_combo_changed = (public.profiles.jamb_combo_changed OR meta_combo_changed),
    active_session_id = COALESCE(meta_session_id, public.profiles.active_session_id),
    attributed_admin = COALESCE(public.profiles.attributed_admin, meta_attributed_admin);

  RETURN NEW;
END;
$$;

-- Per-admin sales breakdown view
CREATE OR REPLACE VIEW public.admin_sales AS
SELECT
  COALESCE(attributed_admin, 'unattributed') AS admin_slug,
  COUNT(*) AS sales_count,
  COALESCE(SUM(COALESCE(amount_paid, CASE WHEN product_type = 'jamb' THEN 1000 WHEN product_type = 'cbt' THEN 2000 ELSE 1500 END)), 0) AS total_amount
FROM public.processed_webhooks
WHERE product_type IS NOT NULL AND product_type <> 'processing'
GROUP BY COALESCE(attributed_admin, 'unattributed');
