
ALTER TABLE public.jobs
  ADD COLUMN IF NOT EXISTS escrow_state text NOT NULL DEFAULT 'created',
  ADD COLUMN IF NOT EXISTS assigned_freelancer text,
  ADD COLUMN IF NOT EXISTS funded_amount_usdc numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS funding_tx_hash text,
  ADD COLUMN IF NOT EXISTS funded_at timestamptz,
  ADD COLUMN IF NOT EXISTS started_at timestamptz,
  ADD COLUMN IF NOT EXISTS work_submitted_at timestamptz,
  ADD COLUMN IF NOT EXISTS submission_notes text,
  ADD COLUMN IF NOT EXISTS submission_url text,
  ADD COLUMN IF NOT EXISTS rejection_reason text,
  ADD COLUMN IF NOT EXISTS approved_at timestamptz,
  ADD COLUMN IF NOT EXISTS released_at timestamptz,
  ADD COLUMN IF NOT EXISTS release_tx_hash text;

CREATE TABLE IF NOT EXISTS public.escrow_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  from_state text NOT NULL,
  to_state text NOT NULL,
  actor_address text NOT NULL,
  amount_usdc numeric,
  tx_hash text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.escrow_events TO anon, authenticated;
GRANT ALL ON public.escrow_events TO service_role;
ALTER TABLE public.escrow_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "escrow events public read" ON public.escrow_events;
CREATE POLICY "escrow events public read" ON public.escrow_events FOR SELECT USING (true);
DROP POLICY IF EXISTS "escrow events public write" ON public.escrow_events;
CREATE POLICY "escrow events public write" ON public.escrow_events FOR INSERT WITH CHECK (true);

GRANT SELECT, INSERT, UPDATE ON public.milestones TO anon, authenticated;
GRANT ALL ON public.milestones TO service_role;
DROP POLICY IF EXISTS "milestones public read" ON public.milestones;
CREATE POLICY "milestones public read" ON public.milestones FOR SELECT USING (true);
DROP POLICY IF EXISTS "milestones public write" ON public.milestones;
CREATE POLICY "milestones public write" ON public.milestones FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "milestones public update" ON public.milestones;
CREATE POLICY "milestones public update" ON public.milestones FOR UPDATE USING (true) WITH CHECK (true);

CREATE INDEX IF NOT EXISTS escrow_events_job_idx ON public.escrow_events(job_id);
CREATE INDEX IF NOT EXISTS jobs_assigned_freelancer_idx ON public.jobs(assigned_freelancer);
