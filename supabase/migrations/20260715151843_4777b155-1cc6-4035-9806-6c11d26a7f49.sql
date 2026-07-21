CREATE TABLE public.admin_wallets (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  address text NOT NULL UNIQUE,
  label text,
  added_by text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT ON public.admin_wallets TO anon, authenticated;
GRANT ALL ON public.admin_wallets TO service_role;

ALTER TABLE public.admin_wallets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin wallet list is public read"
  ON public.admin_wallets FOR SELECT
  USING (true);

-- Seed with the existing bootstrap admin so the panel keeps working
INSERT INTO public.admin_wallets (address, label)
VALUES ('0xc928e0e89f1267a5bd7bf900536884441d4b8e30', 'Bootstrap admin')
ON CONFLICT (address) DO NOTHING;