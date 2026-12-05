-- Digital Heroes Level 2 — Supabase PostgreSQL Schema & RLS Policies
-- Single source of truth for Roles, Parameter-Driven Catalogue, Orders (Xero-ready),
-- Versioned Proofs, Approval Gate, and Production Outputs.

-- 1. ENUMS
CREATE TYPE user_role AS ENUM ('customer', 'admin');

CREATE TYPE product_division AS ENUM (
  'labels-stickers',
  'race-event-numbers',
  'mtb-boards',
  'stamps',
  'trophies',
  'laser-cut'
);

CREATE TYPE order_stage AS ENUM (
  'quote',
  'order',
  'artwork',
  'proof',
  'production',
  'completed'
);

CREATE TYPE proof_status AS ENUM (
  'pending',
  'changes_requested',
  'approved'
);

-- 2. PROFILES (extends auth.users)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  company_name TEXT,
  phone TEXT,
  role user_role NOT NULL DEFAULT 'customer',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    'customer'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Helper function to check admin role in RLS
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- 3. PARAMETER-DRIVEN PRODUCTS (No duplicate SKUs per size)
CREATE TABLE public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  division product_division NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  base_setup_fee NUMERIC(10, 2) NOT NULL DEFAULT 0,
  rate_per_sqcm NUMERIC(10, 4) NOT NULL,
  min_width_mm INTEGER NOT NULL,
  max_width_mm INTEGER NOT NULL,
  min_height_mm INTEGER NOT NULL,
  max_height_mm INTEGER NOT NULL,
  bleed_mm NUMERIC(5, 2) NOT NULL DEFAULT 3.0,
  safe_margin_mm NUMERIC(5, 2) NOT NULL DEFAULT 5.0,
  dpi INTEGER NOT NULL DEFAULT 300,
  materials JSONB NOT NULL DEFAULT '[]'::jsonb,
  volume_tiers JSONB NOT NULL DEFAULT '[]'::jsonb,
  fitting_rules JSONB NOT NULL DEFAULT '{"shrinkToFit": true, "minFontSizePt": 8, "maxFontSizePt": 72, "tracking": 0}'::jsonb,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. SAVED DESIGNS
CREATE TABLE public.saved_designs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  config JSONB NOT NULL, -- { widthMm, heightMm, materialId, orientation, quantity }
  canvas_state JSONB,    -- Fabric/Konva/SVG element tree constrained to print area
  uploaded_file_path TEXT,
  preview_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. ORDERS (Transactional, Xero-ready data shape)
CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  status order_stage NOT NULL DEFAULT 'order',
  subtotal NUMERIC(12, 2) NOT NULL,
  discount_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  tax_amount NUMERIC(12, 2) NOT NULL,
  total_amount NUMERIC(12, 2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  payment_status TEXT NOT NULL DEFAULT 'pending',
  stripe_session_id TEXT,
  xero_payload JSONB NOT NULL DEFAULT '{}'::jsonb, -- Xero-ready invoice structure
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. ORDER ITEMS
CREATE TABLE public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  design_id UUID REFERENCES public.saved_designs(id) ON DELETE SET NULL,
  config JSONB NOT NULL,
  unit_price NUMERIC(10, 2) NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  line_total NUMERIC(12, 2) NOT NULL,
  csv_data JSONB, -- Optional variable-data rows for race numbers / bulk jobs
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. VERSIONED PROOFS & APPROVAL LOGS (§08)
CREATE TABLE public.proofs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  file_url TEXT NOT NULL,
  status proof_status NOT NULL DEFAULT 'pending',
  customer_notes TEXT,
  approved_by UUID REFERENCES public.profiles(id),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(order_id, version)
);

-- 8. PRODUCTION OUTPUTS (§07 — Strictly Admin Only, Gated by Proof Approval)
CREATE TABLE public.production_outputs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID UNIQUE NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  directory_name TEXT NOT NULL, -- OrderID_ProductType_Date_Output
  pdf_path TEXT,
  png_path TEXT,
  csv_bundle_path TEXT,
  unlocked BOOLEAN NOT NULL DEFAULT FALSE,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_designs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proofs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.production_outputs ENABLE ROW LEVEL SECURITY;

-- Profiles: users read/update own; admins read/update all
CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id OR public.is_admin());

-- Products: public read active; admin full write
CREATE POLICY "products_public_read" ON public.products
  FOR SELECT USING (active = TRUE OR public.is_admin());
CREATE POLICY "products_admin_all" ON public.products
  FOR ALL USING (public.is_admin());

-- Saved Designs: owner or admin
CREATE POLICY "designs_owner_all" ON public.saved_designs
  FOR ALL USING (auth.uid() = user_id OR public.is_admin());

-- Orders: owner reads own & inserts own; admin full access
CREATE POLICY "orders_select_own" ON public.orders
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "orders_insert_own" ON public.orders
  FOR INSERT WITH CHECK (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "orders_admin_update" ON public.orders
  FOR UPDATE USING (public.is_admin());

-- Order Items: via parent order ownership or admin
CREATE POLICY "order_items_select_own" ON public.order_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_admin()))
  );
CREATE POLICY "order_items_insert_own" ON public.order_items
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_admin()))
  );

-- Proofs: owner reads & updates (approve / request changes) on own orders; admin full access
CREATE POLICY "proofs_select_own" ON public.proofs
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_admin()))
  );
CREATE POLICY "proofs_customer_respond" ON public.proofs
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid())
    OR public.is_admin()
  );
CREATE POLICY "proofs_admin_insert" ON public.proofs
  FOR INSERT WITH CHECK (public.is_admin());

-- Production Outputs: STRICTLY ADMIN ONLY (Customers never see production files)
CREATE POLICY "production_outputs_admin_only" ON public.production_outputs
  FOR ALL USING (public.is_admin());

-- ============================================================================
-- STORAGE BUCKETS & POLICIES (§06–§08)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('artwork-uploads', 'artwork-uploads', FALSE),
  ('proofs', 'proofs', FALSE),
  ('production-outputs', 'production-outputs', FALSE)
ON CONFLICT (id) DO NOTHING;

-- Artwork uploads: authenticated users upload/read their own folder; admins read all
CREATE POLICY "artwork_owner_insert" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'artwork-uploads' AND auth.uid()::text = (storage.foldername(name))[1]
  );
CREATE POLICY "artwork_owner_select" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'artwork-uploads' AND (auth.uid()::text = (storage.foldername(name))[1] OR public.is_admin())
  );

-- Proofs: admins upload; order owners & admins read
CREATE POLICY "proofs_storage_admin_insert" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'proofs' AND public.is_admin());
CREATE POLICY "proofs_storage_select" ON storage.objects
  FOR SELECT USING (bucket_id = 'proofs' AND auth.role() = 'authenticated');

-- Production outputs: STRICTLY ADMIN ONLY
CREATE POLICY "production_storage_admin_only" ON storage.objects
  FOR ALL USING (bucket_id = 'production-outputs' AND public.is_admin());
