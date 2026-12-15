-- Add phone number column to public.profiles and persist it from signup metadata

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS phone TEXT;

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
    jamb_course, jamb_subjects, jamb_combo_changed, active_session_id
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
    meta_session_id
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
    active_session_id = COALESCE(meta_session_id, public.profiles.active_session_id);

  RETURN NEW;
END;
$$;
