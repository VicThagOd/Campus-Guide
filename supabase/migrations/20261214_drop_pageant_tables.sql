-- Drop all pageant tables, triggers, and functions from Supabase

DROP TRIGGER IF EXISTS trg_assign_pageant_contestant_code ON public.pageant_contestants;

DROP FUNCTION IF EXISTS public.cast_pageant_vote(UUID, TEXT);
DROP FUNCTION IF EXISTS public.cast_pageant_vote(UUID);
DROP FUNCTION IF EXISTS public.assign_pageant_contestant_code();

DROP TABLE IF EXISTS public.pageant_votes CASCADE;
DROP TABLE IF EXISTS public.pageant_contestants CASCADE;
DROP TABLE IF EXISTS public.pageant_settings CASCADE;
