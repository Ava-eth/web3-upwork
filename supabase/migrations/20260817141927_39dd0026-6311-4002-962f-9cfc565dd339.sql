CREATE TABLE public.faucet_claims (
  id uuid primary key default gen_random_uuid(),
  wallet_address text not null,
  ip_address text not null,
  amount_work numeric not null default 1,
  tx_hash text,
  created_at timestamptz not null default now()
);
CREATE INDEX faucet_claims_wallet_idx ON public.faucet_claims (lower(wallet_address), created_at desc);
CREATE INDEX faucet_claims_ip_idx ON public.faucet_claims (ip_address, created_at desc);
GRANT ALL ON public.faucet_claims TO service_role;
ALTER TABLE public.faucet_claims ENABLE ROW LEVEL SECURITY;