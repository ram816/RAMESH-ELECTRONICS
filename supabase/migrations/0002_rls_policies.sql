-- ============================================================================
-- Migration 0002: Row-Level Security (RLS) & Storage Policies
-- Enforces strict server & database authorization so private customer, order,
-- repair, webhook, and audit records are never publicly exposed.
-- ============================================================================

-- Helper: Check whether current authenticated user is owner or staff
CREATE OR REPLACE FUNCTION public.is_admin_or_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role IN ('owner', 'staff')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_owner()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'owner'
  );
$$;

-- Enable RLS on ALL application tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.repair_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.otp_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.presenter_videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.data_deletion_requests ENABLE ROW LEVEL SECURITY;

-- PROFILES
CREATE POLICY profiles_select_own_or_admin ON public.profiles
  FOR SELECT USING (id = auth.uid() OR public.is_admin_or_staff());
CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE USING (id = auth.uid())
  WITH CHECK (id = auth.uid() AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid()));
CREATE POLICY profiles_owner_manage ON public.profiles
  FOR ALL USING (public.is_owner());

-- PRODUCTS (Public can read only published products; admin/staff manage all)
CREATE POLICY products_public_read_published ON public.products
  FOR SELECT USING (is_published = TRUE OR public.is_admin_or_staff());
CREATE POLICY products_admin_write ON public.products
  FOR ALL USING (public.is_admin_or_staff())
  WITH CHECK (public.is_admin_or_staff());

-- CUSTOMERS (Private: only owning authenticated user or admin/staff)
CREATE POLICY customers_read_own_or_admin ON public.customers
  FOR SELECT USING (auth_user_id = auth.uid() OR public.is_admin_or_staff());
CREATE POLICY customers_admin_manage ON public.customers
  FOR ALL USING (public.is_admin_or_staff())
  WITH CHECK (public.is_admin_or_staff());

-- ORDERS (Private: only owning authenticated user or admin/staff; guest access strictly via verified server API)
CREATE POLICY orders_read_own_or_admin ON public.orders
  FOR SELECT USING (auth_user_id = auth.uid() OR public.is_admin_or_staff());
CREATE POLICY orders_admin_manage ON public.orders
  FOR ALL USING (public.is_admin_or_staff())
  WITH CHECK (public.is_admin_or_staff());

-- ORDER ITEMS
CREATE POLICY order_items_read_own_or_admin ON public.order_items
  FOR SELECT USING (
    public.is_admin_or_staff() OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id AND o.auth_user_id = auth.uid()
    )
  );
CREATE POLICY order_items_admin_manage ON public.order_items
  FOR ALL USING (public.is_admin_or_staff())
  WITH CHECK (public.is_admin_or_staff());

-- WEBHOOK EVENTS (Server service-role or owner read-only)
CREATE POLICY webhook_events_owner_read ON public.webhook_events
  FOR SELECT USING (public.is_owner());

-- REPAIR BOOKINGS (Private: never publicly readable; only owning authenticated user or admin/staff)
CREATE POLICY repairs_read_own_or_admin ON public.repair_bookings
  FOR SELECT USING (auth_user_id = auth.uid() OR public.is_admin_or_staff());
CREATE POLICY repairs_admin_manage ON public.repair_bookings
  FOR ALL USING (public.is_admin_or_staff())
  WITH CHECK (public.is_admin_or_staff());

-- OTP CHALLENGES (Service-role only; zero client/public direct access)
CREATE POLICY otp_challenges_deny_all ON public.otp_challenges
  FOR ALL USING (FALSE);

-- PRESENTER VIDEOS (Public reads ONLY published clips; admin/staff manage workflow)
CREATE POLICY presenter_videos_public_published ON public.presenter_videos
  FOR SELECT USING (status = 'published' OR public.is_admin_or_staff());
CREATE POLICY presenter_videos_admin_manage ON public.presenter_videos
  FOR ALL USING (public.is_admin_or_staff())
  WITH CHECK (public.is_admin_or_staff());

-- SHOP MEDIA (Public reads ONLY owner-verified media)
CREATE POLICY shop_media_public_verified ON public.shop_media
  FOR SELECT USING (is_owner_verified = TRUE OR public.is_admin_or_staff());
CREATE POLICY shop_media_admin_manage ON public.shop_media
  FOR ALL USING (public.is_admin_or_staff())
  WITH CHECK (public.is_admin_or_staff());

-- AUDIT LOGS (Append via service-role; read-only for owner/staff; never deletable via RLS)
CREATE POLICY audit_logs_admin_read ON public.audit_logs
  FOR SELECT USING (public.is_admin_or_staff());

-- DATA DELETION REQUESTS
CREATE POLICY deletion_requests_admin_manage ON public.data_deletion_requests
  FOR ALL USING (public.is_admin_or_staff())
  WITH CHECK (public.is_admin_or_staff());
