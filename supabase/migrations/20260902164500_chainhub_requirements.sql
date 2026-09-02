CREATE TABLE IF NOT EXISTS public.chainhub_requirements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.chainhub_campaigns(id) ON DELETE CASCADE,
  task_id uuid REFERENCES public.chainhub_tasks(id) ON DELETE CASCADE,
  type text NOT NULL,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  operator text NOT NULL DEFAULT 'AND',
  is_active boolean NOT NULL DEFAULT true,
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_chainhub_requirements_campaign ON public.chainhub_requirements (campaign_id);
CREATE INDEX IF NOT EXISTS idx_chainhub_requirements_task ON public.chainhub_requirements (task_id);

GRANT ALL ON public.chainhub_requirements TO service_role;
GRANT SELECT ON public.chainhub_requirements TO anon, authenticated;
ALTER TABLE public.chainhub_requirements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access to chainhub requirements"
  ON public.chainhub_requirements FOR SELECT
  USING (true);
