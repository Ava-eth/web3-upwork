ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS work_balance numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS work_staked numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS kyc_attestation text,
  ADD COLUMN IF NOT EXISTS kyc_verified_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS kyc_provider text,
  ADD COLUMN IF NOT EXISTS reputation_score numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS badge_tier text NOT NULL DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS guardians jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS recovery_time_lock_hours integer NOT NULL DEFAULT 72,
  ADD COLUMN IF NOT EXISTS recovery_status text NOT NULL DEFAULT 'none';

CREATE OR REPLACE FUNCTION public.check_badge_tier()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.badge_tier NOT IN ('none', 'rising_talent', 'top_rated', 'top_rated_plus') THEN
    RAISE EXCEPTION 'Invalid badge_tier: %', NEW.badge_tier;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_badge_tier ON public.profiles;
CREATE TRIGGER enforce_badge_tier
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.check_badge_tier();

CREATE OR REPLACE FUNCTION public.check_recovery_status()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.recovery_status NOT IN ('none', 'requested', 'contested', 'migrated') THEN
    RAISE EXCEPTION 'Invalid recovery_status: %', NEW.recovery_status;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_recovery_status ON public.profiles;
CREATE TRIGGER enforce_recovery_status
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.check_recovery_status();

CREATE TABLE IF NOT EXISTS public.reputation_history (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    address text NOT NULL REFERENCES public.profiles(address) ON DELETE CASCADE,
    score numeric NOT NULL,
    previous_score numeric NOT NULL DEFAULT 0,
    reason text,
    source_type text NOT NULL DEFAULT 'manual',
    source_id text,
    created_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.reputation_history TO authenticated;
GRANT ALL ON public.reputation_history TO service_role;
GRANT SELECT ON public.reputation_history TO anon;

ALTER TABLE public.reputation_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own reputation history"
  ON public.reputation_history
  FOR SELECT
  TO authenticated
  USING (address = auth.uid()::text);

CREATE POLICY "Public reputation history is readable"
  ON public.reputation_history
  FOR SELECT
  TO anon
  USING (true);

CREATE TABLE IF NOT EXISTS public.kyc_attestations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    address text NOT NULL REFERENCES public.profiles(address) ON DELETE CASCADE,
    provider text NOT NULL,
    provider_id text,
    attestation_hash text NOT NULL,
    status text NOT NULL DEFAULT 'active',
    verified_at timestamp with time zone NOT NULL DEFAULT now(),
    expires_at timestamp with time zone,
    revoked_at timestamp with time zone,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.kyc_attestations TO authenticated;
GRANT ALL ON public.kyc_attestations TO service_role;

ALTER TABLE public.kyc_attestations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own KYC attestations"
  ON public.kyc_attestations
  FOR SELECT
  TO authenticated
  USING (address = auth.uid()::text);

CREATE TABLE IF NOT EXISTS public.recovery_requests (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    address text NOT NULL REFERENCES public.profiles(address) ON DELETE CASCADE,
    old_address text NOT NULL,
    new_address text NOT NULL,
    method text NOT NULL DEFAULT 'kyc',
    status text NOT NULL DEFAULT 'pending',
    requested_at timestamp with time zone NOT NULL DEFAULT now(),
    finalized_at timestamp with time zone,
    contested_at timestamp with time zone,
    contest_reason text,
    reviewer_notes text,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.recovery_requests TO authenticated;
GRANT ALL ON public.recovery_requests TO service_role;

ALTER TABLE public.recovery_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own recovery requests"
  ON public.recovery_requests
  FOR SELECT
  TO authenticated
  USING (address = auth.uid()::text OR old_address = auth.uid()::text OR new_address = auth.uid()::text);