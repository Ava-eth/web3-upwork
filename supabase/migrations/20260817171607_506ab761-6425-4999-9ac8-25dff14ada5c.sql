-- Custodial in-app wallet
CREATE TABLE public.custodial_wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_address TEXT NOT NULL UNIQUE,
  deposit_address TEXT NOT NULL UNIQUE,
  encrypted_key TEXT NOT NULL,
  label TEXT,
  imported BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT ALL ON public.custodial_wallets TO service_role;
ALTER TABLE public.custodial_wallets ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.custodial_balances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_address TEXT NOT NULL,
  chain_id INTEGER NOT NULL,
  token_symbol TEXT NOT NULL,
  amount NUMERIC NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (owner_address, chain_id, token_symbol)
);
GRANT ALL ON public.custodial_balances TO service_role;
ALTER TABLE public.custodial_balances ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.custodial_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_address TEXT NOT NULL,
  kind TEXT NOT NULL,
  chain_id INTEGER,
  token_symbol TEXT,
  amount NUMERIC NOT NULL DEFAULT 0,
  work_delta NUMERIC NOT NULL DEFAULT 0,
  tx_hash TEXT,
  status TEXT NOT NULL DEFAULT 'completed',
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX custodial_tx_hash_unique ON public.custodial_transactions (tx_hash) WHERE tx_hash IS NOT NULL;
CREATE INDEX custodial_tx_owner_idx ON public.custodial_transactions (owner_address, created_at DESC);
GRANT ALL ON public.custodial_transactions TO service_role;
ALTER TABLE public.custodial_transactions ENABLE ROW LEVEL SECURITY;

-- Application fee ledger link on proposals
ALTER TABLE public.proposals
  ADD COLUMN IF NOT EXISTS fee_work NUMERIC NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS fee_refundable BOOLEAN NOT NULL DEFAULT false;