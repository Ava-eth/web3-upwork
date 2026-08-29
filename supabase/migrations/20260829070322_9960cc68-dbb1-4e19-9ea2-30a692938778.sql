CREATE TABLE IF NOT EXISTS public.wns_names (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_address text NOT NULL,
  label text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (label)
);
CREATE INDEX IF NOT EXISTS wns_names_owner_idx ON public.wns_names (owner_address);
GRANT SELECT, INSERT, UPDATE ON public.wns_names TO anon, authenticated;
GRANT ALL ON public.wns_names TO service_role;
ALTER TABLE public.wns_names ENABLE ROW LEVEL SECURITY;
CREATE POLICY "wns names are public" ON public.wns_names FOR SELECT USING (true);
CREATE POLICY "anyone can record a wns name" ON public.wns_names FOR INSERT WITH CHECK (true);
CREATE POLICY "anyone can update wns name owner" ON public.wns_names FOR UPDATE USING (true) WITH CHECK (true);