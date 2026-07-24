
-- ChainHub: Community engagement platform for premium organizations

CREATE TABLE public.chainhub_campaigns (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  owner_address TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'campaign' CHECK (category IN ('campaign','quest','task','bounty','volunteer','ambassador','hackathon','event','mission')),
  banner_url TEXT,
  reward_pool_usdc NUMERIC(12,2) DEFAULT 0,
  reward_summary TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','active','paused','ended')),
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public','private','allowlist')),
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  participant_count INT NOT NULL DEFAULT 0,
  submission_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.chainhub_campaigns TO authenticated, anon;
GRANT ALL ON public.chainhub_campaigns TO service_role;
ALTER TABLE public.chainhub_campaigns ENABLE ROW LEVEL SECURITY;
CREATE POLICY "chainhub_campaigns_read" ON public.chainhub_campaigns FOR SELECT USING (true);
CREATE POLICY "chainhub_campaigns_write" ON public.chainhub_campaigns FOR ALL USING (true) WITH CHECK (true);
CREATE INDEX idx_chainhub_campaigns_org ON public.chainhub_campaigns(organization_id);
CREATE INDEX idx_chainhub_campaigns_status ON public.chainhub_campaigns(status);

CREATE TABLE public.chainhub_tasks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  campaign_id UUID NOT NULL REFERENCES public.chainhub_campaigns(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  contribution_type TEXT NOT NULL DEFAULT 'article' CHECK (contribution_type IN ('video','article','design','github_pr','mobile_app','website','translation','social_post','thread','discord','telegram','tutorial','documentation','bug_report','testing','research','volunteer','other')),
  reward_type TEXT NOT NULL DEFAULT 'usdc' CHECK (reward_type IN ('usdc','token','nft_badge','stars','reputation','xp','role','whitelist','internship','job_invite')),
  reward_amount NUMERIC(12,2) DEFAULT 0,
  reward_metadata JSONB DEFAULT '{}'::jsonb,
  submission_limit INT,
  order_index INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.chainhub_tasks TO authenticated, anon;
GRANT ALL ON public.chainhub_tasks TO service_role;
ALTER TABLE public.chainhub_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "chainhub_tasks_read" ON public.chainhub_tasks FOR SELECT USING (true);
CREATE POLICY "chainhub_tasks_write" ON public.chainhub_tasks FOR ALL USING (true) WITH CHECK (true);
CREATE INDEX idx_chainhub_tasks_campaign ON public.chainhub_tasks(campaign_id);

CREATE TABLE public.chainhub_submissions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  task_id UUID NOT NULL REFERENCES public.chainhub_tasks(id) ON DELETE CASCADE,
  campaign_id UUID NOT NULL REFERENCES public.chainhub_campaigns(id) ON DELETE CASCADE,
  submitter_address TEXT NOT NULL,
  proof_url TEXT,
  proof_text TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  reviewer_notes TEXT,
  reviewer_address TEXT,
  awarded_amount NUMERIC(12,2) DEFAULT 0,
  awarded_reward_type TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.chainhub_submissions TO authenticated, anon;
GRANT ALL ON public.chainhub_submissions TO service_role;
ALTER TABLE public.chainhub_submissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "chainhub_submissions_read" ON public.chainhub_submissions FOR SELECT USING (true);
CREATE POLICY "chainhub_submissions_write" ON public.chainhub_submissions FOR ALL USING (true) WITH CHECK (true);
CREATE INDEX idx_chainhub_submissions_task ON public.chainhub_submissions(task_id);
CREATE INDEX idx_chainhub_submissions_submitter ON public.chainhub_submissions(submitter_address);

CREATE TABLE public.chainhub_reputation (
  address TEXT NOT NULL PRIMARY KEY,
  xp INT NOT NULL DEFAULT 0,
  stars INT NOT NULL DEFAULT 0,
  contribution_score NUMERIC(10,2) NOT NULL DEFAULT 0,
  humanity_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  community_level INT NOT NULL DEFAULT 1,
  tasks_completed INT NOT NULL DEFAULT 0,
  campaigns_joined INT NOT NULL DEFAULT 0,
  endorsements INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.chainhub_reputation TO authenticated, anon;
GRANT ALL ON public.chainhub_reputation TO service_role;
ALTER TABLE public.chainhub_reputation ENABLE ROW LEVEL SECURITY;
CREATE POLICY "chainhub_reputation_read" ON public.chainhub_reputation FOR SELECT USING (true);
CREATE POLICY "chainhub_reputation_write" ON public.chainhub_reputation FOR ALL USING (true) WITH CHECK (true);

CREATE TRIGGER chainhub_campaigns_updated BEFORE UPDATE ON public.chainhub_campaigns FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER chainhub_tasks_updated BEFORE UPDATE ON public.chainhub_tasks FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER chainhub_submissions_updated BEFORE UPDATE ON public.chainhub_submissions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER chainhub_reputation_updated BEFORE UPDATE ON public.chainhub_reputation FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
