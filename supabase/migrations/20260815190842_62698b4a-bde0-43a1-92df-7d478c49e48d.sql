ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS work_unstaking numeric NOT NULL DEFAULT 0;

CREATE TABLE public.work_stake_events (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  address text NOT NULL,
  action text NOT NULL,
  amount numeric NOT NULL,
  unlock_at timestamp with time zone,
  status text NOT NULL DEFAULT 'completed',
  note text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX work_stake_events_address_idx ON public.work_stake_events (lower(address), created_at DESC);

GRANT SELECT, INSERT, UPDATE ON public.work_stake_events TO anon;
GRANT SELECT, INSERT, UPDATE ON public.work_stake_events TO authenticated;
GRANT ALL ON public.work_stake_events TO service_role;

ALTER TABLE public.work_stake_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Stake events are publicly readable"
  ON public.work_stake_events FOR SELECT USING (true);

CREATE POLICY "Anyone can record stake events"
  ON public.work_stake_events FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can update stake events"
  ON public.work_stake_events FOR UPDATE USING (true) WITH CHECK (true);

CREATE TRIGGER work_stake_events_set_updated_at
  BEFORE UPDATE ON public.work_stake_events
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.lowercase_stake_address()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  NEW.address := lower(NEW.address);
  RETURN NEW;
END;
$$;

CREATE TRIGGER work_stake_events_lower_address
  BEFORE INSERT OR UPDATE ON public.work_stake_events
  FOR EACH ROW EXECUTE FUNCTION public.lowercase_stake_address();