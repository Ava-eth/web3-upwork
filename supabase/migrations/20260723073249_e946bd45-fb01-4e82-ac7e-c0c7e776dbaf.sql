
-- Extend profiles with premium + escrow balance
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_premium boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS escrow_balance_usdc numeric NOT NULL DEFAULT 0;

-- account_types
CREATE TABLE IF NOT EXISTS public.account_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  address text NOT NULL,
  account_type text NOT NULL CHECK (account_type IN ('freelancer','client','anonymous')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (address, account_type)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.account_types TO anon, authenticated;
GRANT ALL ON public.account_types TO service_role;
ALTER TABLE public.account_types ENABLE ROW LEVEL SECURITY;
CREATE POLICY "account_types public read" ON public.account_types FOR SELECT USING (true);
CREATE POLICY "account_types public write" ON public.account_types FOR INSERT WITH CHECK (true);
CREATE POLICY "account_types public delete" ON public.account_types FOR DELETE USING (true);

-- Enforce: a wallet may only have >1 account_type if is_premium = true
CREATE OR REPLACE FUNCTION public.enforce_single_account_type()
RETURNS TRIGGER LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  existing_count int;
  premium boolean;
BEGIN
  SELECT COUNT(*) INTO existing_count FROM public.account_types
    WHERE address = lower(NEW.address) AND account_type <> NEW.account_type;
  IF existing_count > 0 THEN
    SELECT COALESCE(is_premium,false) INTO premium FROM public.profiles WHERE address = lower(NEW.address);
    IF NOT COALESCE(premium,false) THEN
      RAISE EXCEPTION 'Wallet % already has an account type. Upgrade to premium to hold multiple.', NEW.address;
    END IF;
  END IF;
  NEW.address := lower(NEW.address);
  RETURN NEW;
END;
$$;
CREATE TRIGGER enforce_single_account_type_trg
  BEFORE INSERT ON public.account_types
  FOR EACH ROW EXECUTE FUNCTION public.enforce_single_account_type();

-- Organisations
CREATE TABLE IF NOT EXISTS public.organisations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_address text NOT NULL,
  name text NOT NULL,
  slug text UNIQUE,
  website text,
  logo_url text,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.organisations TO anon, authenticated;
GRANT ALL ON public.organisations TO service_role;
ALTER TABLE public.organisations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "orgs read" ON public.organisations FOR SELECT USING (true);
CREATE POLICY "orgs write" ON public.organisations FOR INSERT WITH CHECK (true);
CREATE POLICY "orgs update" ON public.organisations FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "orgs delete" ON public.organisations FOR DELETE USING (true);
CREATE TRIGGER organisations_set_updated_at BEFORE UPDATE ON public.organisations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Client contacts (organisation's own clients)
CREATE TABLE IF NOT EXISTS public.client_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  name text NOT NULL,
  company text,
  email text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.client_contacts TO anon, authenticated;
GRANT ALL ON public.client_contacts TO service_role;
ALTER TABLE public.client_contacts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "client_contacts read" ON public.client_contacts FOR SELECT USING (true);
CREATE POLICY "client_contacts write" ON public.client_contacts FOR INSERT WITH CHECK (true);
CREATE POLICY "client_contacts update" ON public.client_contacts FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "client_contacts delete" ON public.client_contacts FOR DELETE USING (true);
CREATE TRIGGER client_contacts_set_updated_at BEFORE UPDATE ON public.client_contacts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Projects
CREATE TABLE IF NOT EXISTS public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'active',
  budget_usdc numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.projects TO anon, authenticated;
GRANT ALL ON public.projects TO service_role;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "projects read" ON public.projects FOR SELECT USING (true);
CREATE POLICY "projects write" ON public.projects FOR INSERT WITH CHECK (true);
CREATE POLICY "projects update" ON public.projects FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "projects delete" ON public.projects FOR DELETE USING (true);
CREATE TRIGGER projects_set_updated_at BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Team members
CREATE TABLE IF NOT EXISTS public.team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  wallet_address text,
  name text NOT NULL,
  email text,
  role text NOT NULL DEFAULT 'member',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.team_members TO anon, authenticated;
GRANT ALL ON public.team_members TO service_role;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "team_members read" ON public.team_members FOR SELECT USING (true);
CREATE POLICY "team_members write" ON public.team_members FOR INSERT WITH CHECK (true);
CREATE POLICY "team_members update" ON public.team_members FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "team_members delete" ON public.team_members FOR DELETE USING (true);
CREATE TRIGGER team_members_set_updated_at BEFORE UPDATE ON public.team_members
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Builders (external contractors an org has hired)
CREATE TABLE IF NOT EXISTS public.builders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  wallet_address text,
  name text NOT NULL,
  notes text,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.builders TO anon, authenticated;
GRANT ALL ON public.builders TO service_role;
ALTER TABLE public.builders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "builders read" ON public.builders FOR SELECT USING (true);
CREATE POLICY "builders write" ON public.builders FOR INSERT WITH CHECK (true);
CREATE POLICY "builders update" ON public.builders FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "builders delete" ON public.builders FOR DELETE USING (true);
CREATE TRIGGER builders_set_updated_at BEFORE UPDATE ON public.builders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
