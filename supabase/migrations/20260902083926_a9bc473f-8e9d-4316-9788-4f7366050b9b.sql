CREATE TABLE public.referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referee_address text NOT NULL UNIQUE,
  referrer_address text NOT NULL,
  referrer_code text NOT NULL,
  qualified_at timestamptz,
  qualified_label text,
  reward_work numeric NOT NULL DEFAULT 50,
  claimed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (referee_address <> referrer_address)
);
CREATE INDEX referrals_referrer_idx ON public.referrals (referrer_address);
GRANT ALL ON public.referrals TO service_role;
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;