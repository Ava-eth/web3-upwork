ALTER TABLE public.freelancer_trust_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_trust_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trust_score_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verifications ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.freelancer_trust_scores TO authenticated;
GRANT ALL ON public.freelancer_trust_scores TO service_role;
CREATE POLICY "Freelancers read own trust score"
  ON public.freelancer_trust_scores
  FOR SELECT
  TO authenticated
  USING (freelancer_address = auth.uid()::text);

GRANT SELECT ON public.milestones TO authenticated;
GRANT ALL ON public.milestones TO service_role;
CREATE POLICY "Milestones readable by job participants"
  ON public.milestones
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.jobs
      WHERE jobs.id = milestones.job_id
        AND (jobs.client_address = auth.uid()::text
          OR EXISTS (
            SELECT 1 FROM public.proposals
            WHERE proposals.job_id = jobs.id
              AND proposals.freelancer_address = auth.uid()::text
          ))
    )
  );

GRANT SELECT ON public.organization_trust_scores TO authenticated;
GRANT ALL ON public.organization_trust_scores TO service_role;
CREATE POLICY "Org owners read own trust score"
  ON public.organization_trust_scores
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.organisations
      WHERE organisations.id = organization_trust_scores.organization_id
        AND organisations.owner_address = auth.uid()::text
    )
  );

GRANT SELECT ON public.portfolio_items TO authenticated;
GRANT ALL ON public.portfolio_items TO service_role;
CREATE POLICY "Freelancers read own portfolio"
  ON public.portfolio_items
  FOR SELECT
  TO authenticated
  USING (freelancer_address = auth.uid()::text);

GRANT SELECT ON public.trust_score_history TO authenticated;
GRANT ALL ON public.trust_score_history TO service_role;
CREATE POLICY "Trust score history readable by entity owner"
  ON public.trust_score_history
  FOR SELECT
  TO authenticated
  USING (
    (entity_type = 'freelancer' AND entity_id = auth.uid()::text)
    OR (entity_type = 'organization' AND EXISTS (
      SELECT 1 FROM public.organisations WHERE organisations.id::text = entity_id AND organisations.owner_address = auth.uid()::text
    ))
  );

GRANT SELECT ON public.verifications TO authenticated;
GRANT ALL ON public.verifications TO service_role;
CREATE POLICY "Users read own verifications"
  ON public.verifications
  FOR SELECT
  TO authenticated
  USING (user_address = auth.uid()::text);