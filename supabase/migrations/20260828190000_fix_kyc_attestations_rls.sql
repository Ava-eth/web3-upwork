-- Fix KYC attestations RLS for Web3 connected wallets
GRANT SELECT ON public.kyc_attestations TO anon, authenticated;
GRANT ALL ON public.kyc_attestations TO service_role;

ALTER TABLE public.kyc_attestations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "kyc_attestations_public_read" ON public.kyc_attestations;
CREATE POLICY "kyc_attestations_public_read" ON public.kyc_attestations
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "kyc_attestations_public_insert" ON public.kyc_attestations;
CREATE POLICY "kyc_attestations_public_insert" ON public.kyc_attestations
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "kyc_attestations_public_update" ON public.kyc_attestations;
CREATE POLICY "kyc_attestations_public_update" ON public.kyc_attestations
  FOR UPDATE USING (true);
