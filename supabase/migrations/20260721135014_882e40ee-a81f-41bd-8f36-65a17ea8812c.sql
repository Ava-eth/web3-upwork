
CREATE TABLE public.profiles (
  address TEXT PRIMARY KEY,
  display_name TEXT,
  bio TEXT,
  skills TEXT[] NOT NULL DEFAULT '{}',
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'freelancer',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_address TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  budget_usdc NUMERIC(18,2) NOT NULL DEFAULT 0,
  tags TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX jobs_client_idx ON public.jobs(client_address);
CREATE INDEX jobs_status_idx ON public.jobs(status);

CREATE TABLE public.proposals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  freelancer_address TEXT NOT NULL,
  message TEXT NOT NULL,
  bid_usdc NUMERIC(18,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (job_id, freelancer_address)
);

CREATE INDEX proposals_job_idx ON public.proposals(job_id);
CREATE INDEX proposals_freelancer_idx ON public.proposals(freelancer_address);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO anon, authenticated;
GRANT ALL ON public.profiles TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.jobs TO anon, authenticated;
GRANT ALL ON public.jobs TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.proposals TO anon, authenticated;
GRANT ALL ON public.proposals TO service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proposals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles public read" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "profiles public write" ON public.profiles FOR INSERT WITH CHECK (true);
CREATE POLICY "profiles public update" ON public.profiles FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "jobs public read" ON public.jobs FOR SELECT USING (true);
CREATE POLICY "jobs public write" ON public.jobs FOR INSERT WITH CHECK (true);
CREATE POLICY "jobs public update" ON public.jobs FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "jobs public delete" ON public.jobs FOR DELETE USING (true);

CREATE POLICY "proposals public read" ON public.proposals FOR SELECT USING (true);
CREATE POLICY "proposals public write" ON public.proposals FOR INSERT WITH CHECK (true);
CREATE POLICY "proposals public update" ON public.proposals FOR UPDATE USING (true) WITH CHECK (true);

CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER jobs_updated_at BEFORE UPDATE ON public.jobs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER proposals_updated_at BEFORE UPDATE ON public.proposals
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
