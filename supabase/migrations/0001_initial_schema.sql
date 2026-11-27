-- ============================================================================
-- Migration 0001: Initial Schema for RAMESH ELECTRONICS AND HOME APPLIANCES
-- Target: PostgreSQL 15+ / Supabase
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Enumerations
DO $$ BEGIN
  CREATE TYPE app_role AS ENUM ('customer', 'staff', 'owner');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE order_status AS ENUM (
    'pending_payment', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled', 'refunded'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE payment_status AS ENUM (
    'unpaid', 'pending', 'paid', 'failed', 'refunded'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE repair_status AS ENUM (
    'requested',
    'accepted',
    'scheduled',
    'diagnosis',
    'estimate_approved',
    'repairing',
    'completed',
    'cancelled'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE service_location_type AS ENUM ('shop', 'home');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE video_workflow_status AS ENUM (
    'draft_script',
    'in_review',
    'rendering',
    'uploaded',
    'approved',
    'published',
    'rejected'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE supported_language AS ENUM ('en-IN', 'hi-IN', 'kn-IN');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 1. User Profiles (paired with Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT,
  role app_role NOT NULL DEFAULT 'customer',
  mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  totp_secret_encrypted TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Verified Product Catalogue
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku TEXT UNIQUE NOT NULL,
  model_number TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  name_en TEXT NOT NULL,
  name_hi TEXT NOT NULL,
  name_kn TEXT NOT NULL,
  description_en TEXT NOT NULL,
  description_hi TEXT NOT NULL,
  description_kn TEXT NOT NULL,
  brand TEXT NOT NULL,
  category TEXT NOT NULL,
  hsn_code TEXT NOT NULL DEFAULT '8528',
  mrp_paise INTEGER NOT NULL CHECK (mrp_paise > 0),
  price_paise INTEGER NOT NULL CHECK (price_paise > 0 AND price_paise <= mrp_paise),
  gst_rate_pct NUMERIC(5,2) NOT NULL DEFAULT 18.00 CHECK (gst_rate_pct >= 0 AND gst_rate_pct <= 28),
  stock_qty INTEGER NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  warranty_months INTEGER NOT NULL DEFAULT 12 CHECK (warranty_months >= 0),
  warranty_summary_en TEXT NOT NULL,
  warranty_summary_hi TEXT NOT NULL,
  warranty_summary_kn TEXT NOT NULL,
  verified_specs JSONB NOT NULL DEFAULT '{}'::jsonb,
  country_of_origin TEXT NOT NULL DEFAULT 'India',
  net_quantity TEXT NOT NULL DEFAULT '1 Unit',
  primary_image_url TEXT,
  gallery_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  has_authorized_3d_or_imagery BOOLEAN NOT NULL DEFAULT FALSE,
  owner_verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Customers (Minimum required data + explicit optional marketing consent)
CREATE TABLE IF NOT EXISTS public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  address_line TEXT,
  city TEXT,
  state TEXT,
  pincode TEXT,
  marketing_consent BOOLEAN NOT NULL DEFAULT FALSE,
  marketing_consent_at TIMESTAMPTZ,
  deletion_requested_at TIMESTAMPTZ,
  anonymized_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Orders (No card data or UPI PIN ever stored)
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT UNIQUE NOT NULL,
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  auth_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_email TEXT,
  shipping_address JSONB NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  subtotal_paise INTEGER NOT NULL CHECK (subtotal_paise >= 0),
  discount_paise INTEGER NOT NULL DEFAULT 0 CHECK (discount_paise >= 0),
  shipping_paise INTEGER NOT NULL DEFAULT 0 CHECK (shipping_paise >= 0),
  tax_paise INTEGER NOT NULL DEFAULT 0 CHECK (tax_paise >= 0),
  total_paise INTEGER NOT NULL CHECK (total_paise >= 0),
  status order_status NOT NULL DEFAULT 'pending_payment',
  payment_status payment_status NOT NULL DEFAULT 'unpaid',
  payment_gateway TEXT NOT NULL DEFAULT 'razorpay',
  gateway_order_id TEXT UNIQUE,
  gateway_payment_id TEXT,
  is_sandbox BOOLEAN NOT NULL DEFAULT TRUE,
  access_token_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Order Items
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  sku TEXT NOT NULL,
  product_name TEXT NOT NULL,
  unit_mrp_paise INTEGER NOT NULL,
  unit_price_paise INTEGER NOT NULL,
  gst_rate_pct NUMERIC(5,2) NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  line_total_paise INTEGER NOT NULL
);

-- 6. Payment Webhook Events (Idempotency & Reconciliation Ledger)
CREATE TABLE IF NOT EXISTS public.webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL,
  provider_event_id TEXT UNIQUE NOT NULL,
  event_type TEXT NOT NULL,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  signature_verified BOOLEAN NOT NULL DEFAULT FALSE,
  payload_sha256 TEXT NOT NULL,
  processing_status TEXT NOT NULL DEFAULT 'processed',
  notes TEXT,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Appliance Repair Bookings (Private; never publicly queryable without token + auth/OTP)
CREATE TABLE IF NOT EXISTS public.repair_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tracking_token_hash TEXT UNIQUE NOT NULL,
  tracking_code_hint TEXT NOT NULL,
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  auth_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  service_type service_location_type NOT NULL,
  appliance_category TEXT NOT NULL,
  brand TEXT NOT NULL,
  model_number TEXT NOT NULL,
  fault_description TEXT NOT NULL,
  fault_photo_path TEXT,
  photo_consent BOOLEAN NOT NULL DEFAULT FALSE,
  service_address TEXT,
  preferred_slot TEXT,
  status repair_status NOT NULL DEFAULT 'requested',
  estimate_parts_paise INTEGER CHECK (estimate_parts_paise IS NULL OR estimate_parts_paise >= 0),
  estimate_labor_paise INTEGER CHECK (estimate_labor_paise IS NULL OR estimate_labor_paise >= 0),
  estimate_gst_paise INTEGER CHECK (estimate_gst_paise IS NULL OR estimate_gst_paise >= 0),
  estimate_total_paise INTEGER CHECK (estimate_total_paise IS NULL OR estimate_total_paise >= 0),
  estimate_notes TEXT,
  owner_approved_estimate_at TIMESTAMPTZ,
  customer_approved_estimate_at TIMESTAMPTZ,
  technician_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Server-Side OTP Challenges (Hashed, Expiring, Attempt-Limited)
CREATE TABLE IF NOT EXISTS public.otp_challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scope TEXT NOT NULL,
  target_ref TEXT NOT NULL,
  phone_hash TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 5,
  expires_at TIMESTAMPTZ NOT NULL,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Video Presenter Clips (Separate MP4 + VTT per SKU and Language)
CREATE TABLE IF NOT EXISTS public.presenter_videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  sku TEXT NOT NULL,
  language supported_language NOT NULL,
  character_ref_id TEXT NOT NULL,
  status video_workflow_status NOT NULL DEFAULT 'draft_script',
  duration_sec INTEGER NOT NULL DEFAULT 22 CHECK (duration_sec BETWEEN 15 AND 25),
  aspect_ratio TEXT NOT NULL DEFAULT '9:16' CHECK (aspect_ratio = '9:16'),
  script_hook_0_4s TEXT NOT NULL,
  script_intro_4_9s TEXT NOT NULL,
  script_features_9_19s TEXT NOT NULL,
  script_cta_19_25s TEXT NOT NULL,
  uses_3d_rotation BOOLEAN NOT NULL DEFAULT FALSE,
  authorized_imagery_verified BOOLEAN NOT NULL DEFAULT FALSE,
  mp4_storage_path TEXT,
  vtt_storage_path TEXT,
  provider_name TEXT NOT NULL DEFAULT 'manual',
  provider_job_id TEXT,
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (product_id, language),
  CHECK (NOT uses_3d_rotation OR authorized_imagery_verified)
);

-- 10. Verified Shop Photos & Videos
CREATE TABLE IF NOT EXISTS public.shop_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title_en TEXT NOT NULL,
  title_hi TEXT NOT NULL,
  title_kn TEXT NOT NULL,
  media_type TEXT NOT NULL CHECK (media_type IN ('photo', 'video')),
  storage_path TEXT NOT NULL,
  is_owner_verified BOOLEAN NOT NULL DEFAULT FALSE,
  uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Immutable Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id TEXT,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  ip_address TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Customer Data Deletion Requests (DPDP Act Compliance)
CREATE TABLE IF NOT EXISTS public.data_deletion_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_phone TEXT NOT NULL,
  customer_email TEXT,
  reason TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'rejected')),
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  handled_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL
);
