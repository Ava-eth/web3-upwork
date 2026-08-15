CREATE TABLE IF NOT EXISTS public.appeals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  opened_by text NOT NULL,
  client_address text NOT NULL,
  freelancer_address text,
  appeal_type text NOT NULL DEFAULT 'other',
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'open',
  assigned_admin text,
  resolution text,
  resolution_client_refund_percent numeric,
  resolution_freelancer_payment_percent numeric,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.appeal_evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  appeal_id uuid NOT NULL REFERENCES public.appeals(id) ON DELETE CASCADE,
  submitter_address text NOT NULL,
  title text NOT NULL,
  description text,
  url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.job_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  appeal_id uuid REFERENCES public.appeals(id) ON DELETE SET NULL,
  sender_address text NOT NULL,
  sender_role text NOT NULL DEFAULT 'party',
  body text NOT NULL,
  attachment_url text,
  is_system boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS appeals_job_idx ON public.appeals(job_id);
CREATE INDEX IF NOT EXISTS appeal_evidence_appeal_idx ON public.appeal_evidence(appeal_id);
CREATE INDEX IF NOT EXISTS job_messages_job_idx ON public.job_messages(job_id, created_at);

GRANT ALL ON public.appeals TO service_role;
GRANT ALL ON public.appeal_evidence TO service_role;
GRANT ALL ON public.job_messages TO service_role;

ALTER TABLE public.appeals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appeal_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_messages ENABLE ROW LEVEL SECURITY;

DROP TRIGGER IF EXISTS appeals_set_updated_at ON public.appeals;
CREATE TRIGGER appeals_set_updated_at BEFORE UPDATE ON public.appeals
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();