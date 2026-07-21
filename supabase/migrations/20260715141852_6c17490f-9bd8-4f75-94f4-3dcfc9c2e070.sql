
-- Support submissions (fallback when users can't connect)
CREATE TABLE public.support_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text,
  message text,
  wallet_attempted text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT, UPDATE ON public.support_submissions TO anon;
GRANT INSERT, UPDATE ON public.support_submissions TO authenticated;
GRANT ALL ON public.support_submissions TO service_role;
ALTER TABLE public.support_submissions ENABLE ROW LEVEL SECURITY;

-- Anyone can insert a support request (public form)
CREATE POLICY "anyone can submit support"
  ON public.support_submissions FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Allow updating own row within 24h (for autosave draft flow using returned id)
CREATE POLICY "anyone can update recent submission"
  ON public.support_submissions FOR UPDATE
  TO anon, authenticated
  USING (created_at > now() - interval '24 hours')
  WITH CHECK (created_at > now() - interval '24 hours');

-- Email campaigns (managed by admin via service_role in server functions)
CREATE TABLE public.email_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  subject text NOT NULL,
  html text NOT NULL,
  recipients jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'draft',
  sent_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz
);
GRANT ALL ON public.email_campaigns TO service_role;
ALTER TABLE public.email_campaigns ENABLE ROW LEVEL SECURITY;
-- No policies: only service_role (admin server fns) accesses this table.
