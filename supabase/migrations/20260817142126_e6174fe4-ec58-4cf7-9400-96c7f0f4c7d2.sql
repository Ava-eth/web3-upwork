CREATE TABLE public.work_swaps (
  id uuid primary key default gen_random_uuid(),
  wallet_address text not null,
  chain_id integer not null,
  token_symbol text not null,
  amount_in numeric not null,
  work_out numeric not null,
  tx_hash text not null unique,
  created_at timestamptz not null default now()
);
CREATE INDEX work_swaps_wallet_idx ON public.work_swaps (lower(wallet_address), created_at desc);
GRANT SELECT ON public.work_swaps TO anon, authenticated;
GRANT ALL ON public.work_swaps TO service_role;
ALTER TABLE public.work_swaps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Swap history is public" ON public.work_swaps FOR SELECT USING (true);