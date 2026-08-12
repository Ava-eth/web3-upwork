DROP TABLE IF EXISTS public.email_campaigns CASCADE;
DROP TABLE IF EXISTS public.email_templates CASCADE;

ALTER FUNCTION public.check_badge_tier() SET search_path = public;
ALTER FUNCTION public.check_recovery_status() SET search_path = public;
ALTER FUNCTION public.update_trust_score_timestamp() SET search_path = public;