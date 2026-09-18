-- ===================================================
-- CarCentric Supabase PostgreSQL Schema & Security RLS
-- ===================================================

-- 1. Create Enums idempotently
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE user_role AS ENUM ('CLIENT', 'INSPECTOR', 'ADMIN');
  ELSE
    ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'ADMIN';
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'order_status') THEN
    CREATE TYPE order_status AS ENUM ('BOOKED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'inspection_tier') THEN
    CREATE TYPE inspection_tier AS ENUM ('STANDARD', 'PRO', 'LUXURY');
  END IF;
END $$;

-- 2. Profiles Table (Extends Supabase Auth users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  role user_role NOT NULL DEFAULT 'CLIENT',
  city TEXT DEFAULT 'Bengaluru',
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ensure profiles constraints don't crash on null or non-unique phones from auth
DO $$ BEGIN
  ALTER TABLE public.profiles ALTER COLUMN phone DROP NOT NULL;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_phone_key;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

-- 3. Inspector Details Table (Active Field Inspectors)
CREATE TABLE IF NOT EXISTS public.inspector_details (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID UNIQUE NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  inspector_id TEXT UNIQUE NOT NULL,
  exp_years INT DEFAULT 5,
  earnings_this_month TEXT DEFAULT '₹0',
  qc_rating TEXT DEFAULT '5.0 ★',
  oem_history TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Inspector Registrations Table (Applicant queue for Admin Review & Approval)
CREATE TABLE IF NOT EXISTS public.inspector_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'Bengaluru',
  exp_years INT NOT NULL DEFAULT 5,
  oem_experience TEXT,
  certifications TEXT,
  certification_pdf_name TEXT,
  certification_pdf_data TEXT,
  specialization TEXT,
  gov_id_type TEXT,
  license_no TEXT,
  aadhaar_no TEXT,
  aadhaar_verified BOOLEAN DEFAULT FALSE,
  aadhaar_ref TEXT,
  tools_owned TEXT[] DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
  admin_notes TEXT,
  assigned_inspector_id TEXT,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Inspection Orders Table
CREATE TABLE IF NOT EXISTS public.inspection_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_no TEXT UNIQUE NOT NULL,
  client_id UUID NOT NULL REFERENCES public.profiles(id),
  inspector_id UUID REFERENCES public.profiles(id),
  vehicle_name TEXT NOT NULL,
  reg_no TEXT NOT NULL,
  vin TEXT,
  city TEXT NOT NULL DEFAULT 'Bengaluru',
  location_pin TEXT NOT NULL,
  seller_phone TEXT NOT NULL,
  tier inspection_tier NOT NULL DEFAULT 'PRO',
  price INT NOT NULL DEFAULT 2999,
  status order_status NOT NULL DEFAULT 'BOOKED',
  health_score INT,
  asking_price TEXT,
  fair_price TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Report Dossiers Table
CREATE TABLE IF NOT EXISTS public.report_dossiers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID UNIQUE NOT NULL REFERENCES public.inspection_orders(id) ON DELETE CASCADE,
  health_score INT NOT NULL DEFAULT 88,
  grade TEXT NOT NULL DEFAULT 'Grade A-',
  paint_micrometer JSONB DEFAULT '{}'::jsonb,
  obd_fault_logs JSONB DEFAULT '{}'::jsonb,
  inspector_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Audit Logs Table (Immutable Security & Compliance History)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL,
  user_id UUID,
  user_role TEXT,
  resource_type TEXT,
  resource_id TEXT,
  ip_address TEXT,
  details JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Active Order Deduplication Indexes (Prevents duplicate active listings of the same vehicle)
CREATE UNIQUE INDEX IF NOT EXISTS idx_active_orders_vin ON public.inspection_orders (vin)
WHERE status IN ('BOOKED', 'IN_PROGRESS') AND vin IS NOT NULL AND vin != '';

CREATE UNIQUE INDEX IF NOT EXISTS idx_active_orders_reg_no ON public.inspection_orders (reg_no)
WHERE status IN ('BOOKED', 'IN_PROGRESS');

-- Add verified mileage audit columns to report_dossiers
DO $$ BEGIN
  ALTER TABLE public.report_dossiers ADD COLUMN IF NOT EXISTS verified_mileage INT;
  ALTER TABLE public.report_dossiers ADD COLUMN IF NOT EXISTS mileage_source TEXT;
  ALTER TABLE public.report_dossiers ADD COLUMN IF NOT EXISTS mileage_verified_at TIMESTAMPTZ;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

-- 8. Enable Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inspector_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inspector_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inspection_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_dossiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- 8. Admin Security Helper Function
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'ADMIN'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 9. RLS Policies
-- Profiles
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR role = 'INSPECTOR');

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

DROP POLICY IF EXISTS "Admin has full access to profiles" ON public.profiles;
CREATE POLICY "Admin has full access to profiles" ON public.profiles
  FOR ALL USING (public.is_admin());

-- Inspector Details
DROP POLICY IF EXISTS "Public inspector details view" ON public.inspector_details;
CREATE POLICY "Public inspector details view" ON public.inspector_details
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Inspectors can manage their details" ON public.inspector_details;
CREATE POLICY "Inspectors can manage their details" ON public.inspector_details
  FOR ALL USING (auth.uid() = profile_id);

DROP POLICY IF EXISTS "Admin has full access to inspector_details" ON public.inspector_details;
CREATE POLICY "Admin has full access to inspector_details" ON public.inspector_details
  FOR ALL USING (public.is_admin());

-- Inspector Registrations
DROP POLICY IF EXISTS "Public applicants can submit registration" ON public.inspector_registrations;
CREATE POLICY "Public applicants can submit registration" ON public.inspector_registrations
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Applicants can view own registration" ON public.inspector_registrations;
CREATE POLICY "Applicants can view own registration" ON public.inspector_registrations
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Admin has full access to inspector_registrations" ON public.inspector_registrations;
CREATE POLICY "Admin has full access to inspector_registrations" ON public.inspector_registrations
  FOR ALL USING (public.is_admin());

-- Inspection Orders (Public Read for shareable verification dossiers, Authenticated Insert/Update)
DROP POLICY IF EXISTS "Clients can view own orders" ON public.inspection_orders;
DROP POLICY IF EXISTS "Anyone can view inspection_orders" ON public.inspection_orders;
CREATE POLICY "Anyone can view inspection_orders" ON public.inspection_orders
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Clients can insert orders" ON public.inspection_orders;
CREATE POLICY "Clients can insert orders" ON public.inspection_orders
  FOR INSERT WITH CHECK (auth.uid() = client_id);

DROP POLICY IF EXISTS "Inspectors can update assigned orders" ON public.inspection_orders;
CREATE POLICY "Inspectors can update assigned orders" ON public.inspection_orders
  FOR UPDATE USING (auth.uid() = inspector_id);

DROP POLICY IF EXISTS "Admin has full access to inspection_orders" ON public.inspection_orders;
CREATE POLICY "Admin has full access to inspection_orders" ON public.inspection_orders
  FOR ALL USING (public.is_admin());

-- Report Dossiers (Public Read for shareable verification dossiers, Inspector/Admin write)
DROP POLICY IF EXISTS "Parties can view report dossiers" ON public.report_dossiers;
DROP POLICY IF EXISTS "Anyone can view report_dossiers" ON public.report_dossiers;
CREATE POLICY "Anyone can view report_dossiers" ON public.report_dossiers
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Inspectors can manage dossiers" ON public.report_dossiers;
CREATE POLICY "Inspectors can manage dossiers" ON public.report_dossiers
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.inspection_orders
      WHERE inspection_orders.id = report_dossiers.order_id
      AND inspection_orders.inspector_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Admin has full access to report_dossiers" ON public.report_dossiers;
CREATE POLICY "Admin has full access to report_dossiers" ON public.report_dossiers
  FOR ALL USING (public.is_admin());

-- Audit Logs RLS Policy (Admins can view, only backend system inserts)
DROP POLICY IF EXISTS "Admin can view audit_logs" ON public.audit_logs;
CREATE POLICY "Admin can view audit_logs" ON public.audit_logs
  FOR SELECT USING (public.is_admin());

-- 10. Automatic Profile Creation Trigger on Supabase Auth Signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_name TEXT;
  v_phone TEXT;
  v_city TEXT;
  v_role user_role := 'CLIENT';
BEGIN
  v_name := COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1), 'CarCentric User');
  v_phone := COALESCE(NEW.raw_user_meta_data->>'phone', NEW.phone, '');
  v_city := COALESCE(NEW.raw_user_meta_data->>'city', 'Bengaluru');

  -- Security Hardening: Admin role CANNOT be assigned via user_metadata from signup requests.
  -- Only the designated system bootstrap admin email is granted ADMIN on creation.
  IF LOWER(NEW.email) = 'admin@carcentric.com' THEN
    BEGIN
      v_role := 'ADMIN'::user_role;
    EXCEPTION WHEN OTHERS THEN
      v_role := 'CLIENT'::user_role;
    END;
  ELSIF LOWER(COALESCE(NEW.raw_user_meta_data->>'role', '')) = 'inspector' THEN
    BEGIN
      v_role := 'INSPECTOR'::user_role;
    EXCEPTION WHEN OTHERS THEN
      v_role := 'CLIENT'::user_role;
    END;
  END IF;

  INSERT INTO public.profiles (id, name, phone, email, role, city)
  VALUES (
    NEW.id,
    v_name,
    NULLIF(v_phone, ''),
    NEW.email,
    v_role,
    v_city
  )
  ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    phone = COALESCE(EXCLUDED.phone, public.profiles.phone),
    email = COALESCE(EXCLUDED.email, public.profiles.email),
    -- Role cannot be overwritten or escalated by client updates
    role = public.profiles.role,
    city = COALESCE(EXCLUDED.city, public.profiles.city),
    updated_at = NOW();

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Fallback so auth.users registration NEVER fails
  RAISE WARNING 'handle_new_user failed: %', SQLERRM;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 11. Automatic Same-Location Field Technician Assignment Trigger
CREATE OR REPLACE FUNCTION public.auto_assign_order_inspector()
RETURNS TRIGGER AS $$
DECLARE
  v_inspector_id UUID;
BEGIN
  -- Only execute auto-assignment if inspector_id is not already provided
  IF NEW.inspector_id IS NULL THEN
    -- Look for an active, approved inspector in the same city with the least active workload
    SELECT p.id INTO v_inspector_id
    FROM public.profiles p
    LEFT JOIN public.inspector_registrations r ON (r.user_id = p.id OR r.email = p.email)
    LEFT JOIN (
      SELECT inspector_id, COUNT(*) AS active_load
      FROM public.inspection_orders
      WHERE status IN ('BOOKED', 'IN_PROGRESS')
      GROUP BY inspector_id
    ) loads ON loads.inspector_id = p.id
    WHERE p.role = 'INSPECTOR'
      AND (r.status IS NULL OR r.status = 'APPROVED')
      AND (
        LOWER(TRIM(p.city)) = LOWER(TRIM(NEW.city))
        OR (LOWER(NEW.city) LIKE '%bengaluru%' AND LOWER(p.city) LIKE '%bengaluru%')
        OR (LOWER(NEW.city) LIKE '%bangalore%' AND LOWER(p.city) LIKE '%bangalore%')
        OR (LOWER(NEW.city) LIKE '%delhi%' AND LOWER(p.city) LIKE '%delhi%')
        OR (LOWER(NEW.city) LIKE '%mumbai%' AND LOWER(p.city) LIKE '%mumbai%')
        OR (LOWER(NEW.city) LIKE '%kochi%' AND LOWER(p.city) LIKE '%kochi%')
        OR (LOWER(NEW.city) LIKE '%hyderabad%' AND LOWER(p.city) LIKE '%hyderabad%')
        OR (LOWER(NEW.city) LIKE '%chennai%' AND LOWER(p.city) LIKE '%chennai%')
        OR (LOWER(NEW.city) LIKE '%pune%' AND LOWER(p.city) LIKE '%pune%')
      )
    ORDER BY COALESCE(loads.active_load, 0) ASC, p.created_at ASC
    LIMIT 1;

    IF v_inspector_id IS NOT NULL THEN
      NEW.inspector_id := v_inspector_id;
    END IF;
  END IF;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'auto_assign_order_inspector failed: %', SQLERRM;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_order_created_auto_assign ON public.inspection_orders;
CREATE TRIGGER on_order_created_auto_assign
  BEFORE INSERT ON public.inspection_orders
  FOR EACH ROW EXECUTE FUNCTION public.auto_assign_order_inspector();

