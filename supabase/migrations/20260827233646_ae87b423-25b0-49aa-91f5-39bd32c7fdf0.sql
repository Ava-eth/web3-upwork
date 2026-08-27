ALTER TABLE public.kyc_attestations
  ADD COLUMN IF NOT EXISTS full_name text,
  ADD COLUMN IF NOT EXISTS country text,
  ADD COLUMN IF NOT EXISTS id_type text,
  ADD COLUMN IF NOT EXISTS document_front_url text,
  ADD COLUMN IF NOT EXISTS document_back_url text,
  ADD COLUMN IF NOT EXISTS selfie_url text,
  ADD COLUMN IF NOT EXISTS contact_handle text,
  ADD COLUMN IF NOT EXISTS fee_work numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS rejection_reason text,
  ADD COLUMN IF NOT EXISTS reviewed_by text,
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz;

CREATE INDEX IF NOT EXISTS kyc_attestations_address_created_idx
  ON public.kyc_attestations (address, created_at DESC);
CREATE INDEX IF NOT EXISTS kyc_attestations_status_idx
  ON public.kyc_attestations (status);

GRANT SELECT ON public.kyc_attestations TO authenticated;
GRANT ALL ON public.kyc_attestations TO service_role;