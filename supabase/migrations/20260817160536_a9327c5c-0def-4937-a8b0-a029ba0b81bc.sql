
CREATE OR REPLACE FUNCTION public.enforce_job_poster_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.account_types
    WHERE address = lower(NEW.client_address)
      AND account_type IN ('client','anonymous')
  ) THEN
    RAISE EXCEPTION 'Only client or anonymous accounts can post jobs';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_job_poster_role ON public.jobs;
CREATE TRIGGER enforce_job_poster_role
BEFORE INSERT ON public.jobs
FOR EACH ROW EXECUTE FUNCTION public.enforce_job_poster_role();

CREATE OR REPLACE FUNCTION public.enforce_proposal_bidder_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.account_types
    WHERE address = lower(NEW.freelancer_address)
      AND account_type = 'freelancer'
  ) THEN
    RAISE EXCEPTION 'Only freelancer accounts can submit proposals';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.jobs j
    WHERE j.id = NEW.job_id
      AND lower(j.client_address) = lower(NEW.freelancer_address)
  ) THEN
    RAISE EXCEPTION 'You cannot bid on your own job';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_proposal_bidder_role ON public.proposals;
CREATE TRIGGER enforce_proposal_bidder_role
BEFORE INSERT ON public.proposals
FOR EACH ROW EXECUTE FUNCTION public.enforce_proposal_bidder_role();
