CREATE TABLE IF NOT EXISTS public.featured_errand_settings (
  id text PRIMARY KEY,
  enabled boolean NOT NULL DEFAULT true,
  slot_count integer NOT NULL DEFAULT 5,
  price_work numeric NOT NULL DEFAULT 50,
  duration_hours integer NOT NULL DEFAULT 24,
  require_kyc boolean NOT NULL DEFAULT false,
  allow_renewal boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.featured_errand_settings TO anon, authenticated;
GRANT ALL ON public.featured_errand_settings TO service_role;
ALTER TABLE public.featured_errand_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "featured_errand_settings_public_read" ON public.featured_errand_settings;
CREATE POLICY "featured_errand_settings_public_read" ON public.featured_errand_settings FOR SELECT USING (true);

INSERT INTO public.featured_errand_settings (id) VALUES ('default') ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.featured_errand_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  address text NOT NULL,
  display_name text,
  avatar_url text,
  tagline text,
  location text,
  rating numeric NOT NULL DEFAULT 5,
  completed_tasks integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'queued',
  queue_position integer,
  started_at timestamptz,
  expires_at timestamptz,
  duration_hours integer NOT NULL DEFAULT 24,
  price_work numeric NOT NULL DEFAULT 50,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.featured_errand_profiles TO anon, authenticated;
GRANT ALL ON public.featured_errand_profiles TO service_role;
ALTER TABLE public.featured_errand_profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "featured_errand_profiles_public_read" ON public.featured_errand_profiles;
CREATE POLICY "featured_errand_profiles_public_read" ON public.featured_errand_profiles FOR SELECT USING (true);
CREATE INDEX IF NOT EXISTS featured_errand_profiles_status_idx ON public.featured_errand_profiles (status, queue_position);
CREATE INDEX IF NOT EXISTS featured_errand_profiles_address_idx ON public.featured_errand_profiles (address);