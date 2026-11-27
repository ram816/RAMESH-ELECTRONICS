-- ============================================================================
-- Migration 0003: Indexes, Triggers & Atomic Stock Reconciliation Functions
-- ============================================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'profiles', 'products', 'customers', 'orders', 'repair_bookings', 'presenter_videos'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      tbl, tbl
    );
  END LOOP;
END $$;

-- Performance & Lookup Indexes
CREATE INDEX IF NOT EXISTS idx_products_category_published ON public.products (category, is_published);
CREATE INDEX IF NOT EXISTS idx_products_brand ON public.products (brand);
CREATE INDEX IF NOT EXISTS idx_orders_customer_phone ON public.orders (customer_phone);
CREATE INDEX IF NOT EXISTS idx_orders_gateway_order_id ON public.orders (gateway_order_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders (status, payment_status);
CREATE INDEX IF NOT EXISTS idx_repairs_status ON public.repair_bookings (status);
CREATE INDEX IF NOT EXISTS idx_repairs_customer_phone ON public.repair_bookings (customer_phone);
CREATE INDEX IF NOT EXISTS idx_presenter_videos_sku_lang ON public.presenter_videos (sku, language, status);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_otp_challenges_expires_at ON public.otp_challenges (expires_at);

-- Atomic stock decrement used during verified payment reconciliation
CREATE OR REPLACE FUNCTION public.decrement_product_stock_safe(
  p_product_id UUID,
  p_qty INTEGER
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  updated_rows INTEGER;
BEGIN
  IF p_qty <= 0 THEN
    RETURN FALSE;
  END IF;

  UPDATE public.products
  SET stock_qty = stock_qty - p_qty
  WHERE id = p_product_id
    AND stock_qty >= p_qty;

  GET DIAGNOSTICS updated_rows = ROW_COUNT;
  RETURN updated_rows = 1;
END;
$$;
