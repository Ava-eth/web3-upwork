ALTER TABLE public.jobs
  ADD COLUMN IF NOT EXISTS bond_usd numeric NOT NULL DEFAULT 0.50,
  ADD COLUMN IF NOT EXISTS posting_fee_work numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS response_deadline_at timestamptz,
  ADD COLUMN IF NOT EXISTS response_window_days integer NOT NULL DEFAULT 14,
  ADD COLUMN IF NOT EXISTS timeout_action text NOT NULL DEFAULT 'auto_release',
  ADD COLUMN IF NOT EXISTS cancel_reason text;

ALTER TABLE public.proposals
  ADD COLUMN IF NOT EXISTS bond_usd numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS bond_burned_work numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS bond_staker_work numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS bond_rebate_work numeric NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.check_job_bond_bounds()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.bond_usd < 0.01 OR NEW.bond_usd > 5.00 THEN
    RAISE EXCEPTION 'Application bond must be between $0.01 and $5.00 (got %)', NEW.bond_usd;
  END IF;
  IF NEW.timeout_action NOT IN ('auto_release','auto_appeal') THEN
    RAISE EXCEPTION 'Invalid timeout_action: %', NEW.timeout_action;
  END IF;
  IF NEW.escrow_state NOT IN ('created','funded','in_progress','submitted','rejected','approved','released','timed_out','disputed','cancelled') THEN
    RAISE EXCEPTION 'Invalid escrow_state: %', NEW.escrow_state;
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS jobs_check_bond_bounds ON public.jobs;
CREATE TRIGGER jobs_check_bond_bounds
BEFORE INSERT OR UPDATE ON public.jobs
FOR EACH ROW EXECUTE FUNCTION public.check_job_bond_bounds();