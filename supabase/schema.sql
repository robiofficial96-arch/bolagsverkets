-- =============================================================================
-- Company & Case Registry Portal — Supabase PostgreSQL Schema
-- Run this script in Supabase Dashboard -> SQL Editor.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Companies Table
CREATE TABLE IF NOT EXISTS public.companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_number TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  company_form TEXT NOT NULL DEFAULT 'Aktiebolag',
  status TEXT NOT NULL DEFAULT 'Active'
    CHECK (status IN ('Active', 'Dissolved', 'In Liquidation', 'Deregistered')),
  registration_date DATE NOT NULL,
  registered_office TEXT NOT NULL,
  municipality TEXT,
  county TEXT,
  address TEXT,
  postal_code TEXT,
  city TEXT,
  business_activity TEXT,
  sni_code TEXT,
  share_capital TEXT,
  signatory_power TEXT,
  fiscal_year TEXT,
  latest_update_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_companies_org_upper
  ON public.companies (upper(trim(org_number)));

CREATE INDEX IF NOT EXISTS idx_companies_name_lower
  ON public.companies (lower(name));

CREATE INDEX IF NOT EXISTS idx_companies_updated_at
  ON public.companies (updated_at DESC);

-- 2. Board Members Table
CREATE TABLE IF NOT EXISTS public.board_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL,
  appointed_date DATE,
  resigned_date DATE,
  residence TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_board_members_company_id
  ON public.board_members (company_id);

CREATE INDEX IF NOT EXISTS idx_board_members_name_lower
  ON public.board_members (lower(full_name));

-- 3. Shareholders Table
CREATE TABLE IF NOT EXISTS public.shareholders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  holder_type TEXT NOT NULL DEFAULT 'Person'
    CHECK (holder_type IN ('Person', 'Organization')),
  shares_count INTEGER,
  ownership_percent NUMERIC(5,2),
  voting_percent NUMERIC(5,2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_shareholders_company_id
  ON public.shareholders (company_id);

CREATE INDEX IF NOT EXISTS idx_shareholders_name_lower
  ON public.shareholders (lower(name));

-- 4. Cases Table
CREATE TABLE IF NOT EXISTS public.cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_number TEXT NOT NULL UNIQUE,
  company_id UUID REFERENCES public.companies(id) ON DELETE SET NULL,
  org_number TEXT,
  company_name TEXT NOT NULL,
  case_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'In Progress'
    CHECK (status IN ('Received', 'In Progress', 'Completed', 'Rejected', 'Supplement Requested')),
  submitted_date DATE NOT NULL,
  decision_date DATE,
  summary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_cases_number_upper
  ON public.cases (upper(trim(case_number)));

CREATE INDEX IF NOT EXISTS idx_cases_org_number
  ON public.cases (org_number);

-- 5. Operational Notices Table
CREATE TABLE IF NOT EXISTS public.operational_notices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title_en TEXT NOT NULL,
  title_sv TEXT NOT NULL,
  description_en TEXT NOT NULL,
  description_sv TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'ended'
    CHECK (category IN ('ongoing', 'upcoming', 'ended')),
  notice_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Admin Users Whitelist Table
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'super_admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Portal Branding Settings Table
CREATE TABLE IF NOT EXISTS public.portal_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  brand_name TEXT NOT NULL DEFAULT 'Nordic Registry',
  subtitle_en TEXT NOT NULL DEFAULT 'Search Company Information',
  subtitle_sv TEXT NOT NULL DEFAULT 'Sök företagsinformation',
  header_logo_url TEXT,
  footer_logo_url TEXT,
  contact_phone TEXT NOT NULL DEFAULT '+46 771 000 000',
  contact_email TEXT NOT NULL DEFAULT 'support@example-registry.se',
  contact_address TEXT NOT NULL DEFAULT 'Registry Office, Box 100',
  contact_city TEXT NOT NULL DEFAULT '851 81 Sundsvall',
  pdf_watermark JSONB,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.portal_settings
  ADD COLUMN IF NOT EXISTS pdf_watermark JSONB;

-- 8. Updated-at Triggers
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_companies_updated_at ON public.companies;
CREATE TRIGGER trg_companies_updated_at
  BEFORE UPDATE ON public.companies
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_cases_updated_at ON public.cases;
CREATE TRIGGER trg_cases_updated_at
  BEFORE UPDATE ON public.cases
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_portal_settings_updated_at ON public.portal_settings;
CREATE TRIGGER trg_portal_settings_updated_at
  BEFORE UPDATE ON public.portal_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 9. Admin Authorization Helper
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users
    WHERE user_id = auth.uid()
  );
$$;

-- 10. Row Level Security (RLS)
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.board_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shareholders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.operational_notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_settings ENABLE ROW LEVEL SECURITY;

-- Public Read Policies (Registry Search Portal)
DROP POLICY IF EXISTS "Public can read companies" ON public.companies;
CREATE POLICY "Public can read companies"
  ON public.companies FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public can read board members" ON public.board_members;
CREATE POLICY "Public can read board members"
  ON public.board_members FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public can read shareholders" ON public.shareholders;
CREATE POLICY "Public can read shareholders"
  ON public.shareholders FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public can read cases" ON public.cases;
CREATE POLICY "Public can read cases"
  ON public.cases FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public can read operational notices" ON public.operational_notices;
CREATE POLICY "Public can read operational notices"
  ON public.operational_notices FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public can read portal settings" ON public.portal_settings;
CREATE POLICY "Public can read portal settings"
  ON public.portal_settings FOR SELECT TO anon, authenticated USING (true);

-- Admin Write Policies
DROP POLICY IF EXISTS "Admins manage companies" ON public.companies;
CREATE POLICY "Admins manage companies"
  ON public.companies FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage board members" ON public.board_members;
CREATE POLICY "Admins manage board members"
  ON public.board_members FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage shareholders" ON public.shareholders;
CREATE POLICY "Admins manage shareholders"
  ON public.shareholders FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage cases" ON public.cases;
CREATE POLICY "Admins manage cases"
  ON public.cases FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage operational notices" ON public.operational_notices;
CREATE POLICY "Admins manage operational notices"
  ON public.operational_notices FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage portal settings" ON public.portal_settings;
CREATE POLICY "Admins manage portal settings"
  ON public.portal_settings FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Users check own admin row" ON public.admin_users;
CREATE POLICY "Users check own admin row"
  ON public.admin_users FOR SELECT TO authenticated
  USING (user_id = auth.uid());

INSERT INTO public.portal_settings (id, brand_name, subtitle_en, subtitle_sv)
VALUES ('default', 'Nordic Registry', 'Search Company Information', 'Sök företagsinformation')
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- GRANT ADMIN ACCESS AFTER CREATING YOUR USER IN AUTHENTICATION -> USERS:
--
-- INSERT INTO public.admin_users (user_id, email, role)
-- SELECT id, email, 'super_admin'
-- FROM auth.users
-- WHERE email = 'admin@example.com'
-- ON CONFLICT (user_id) DO NOTHING;
-- =============================================================================
