-- ============================================================================
-- Stage 5: Customers, Carts, Online/Pickup Orders, POS Sales, Payments,
-- Refunds, Expenses, Warranties & Atomic Commerce RPCs
-- ============================================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'order_fulfillment_type' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.order_fulfillment_type AS ENUM ('pickup', 'delivery');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'order_status' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.order_status AS ENUM (
      'pending_payment', 'confirmed', 'packing', 'ready_for_pickup',
      'shipped', 'delivered', 'cancelled', 'refunded'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_status' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.payment_status AS ENUM (
      'pending', 'authorized', 'captured', 'failed', 'partially_refunded', 'refunded'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_method' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.payment_method AS ENUM (
      'cash', 'upi', 'card', 'bank_transfer', 'online_gateway',
      'cash_on_delivery', 'pay_at_branch', 'exchange_credit'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'sale_status' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.sale_status AS ENUM (
      'completed', 'partially_refunded', 'refunded', 'voided'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'expense_category' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.expense_category AS ENUM (
      'rent', 'utilities', 'salaries', 'marketing', 'parts_local', 'logistics', 'maintenance', 'other'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'expense_status' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.expense_status AS ENUM ('recorded', 'approved', 'voided');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'warranty_source_type' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.warranty_source_type AS ENUM ('sale', 'order', 'repair');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'warranty_status' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.warranty_status AS ENUM ('active', 'expired', 'voided', 'claimed');
  END IF;
END $$;

-- 1. Customers & Addresses
CREATE TABLE IF NOT EXISTS public.customers (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  primary_branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL,
  full_name text NOT NULL,
  phone text NOT NULL,
  email text,
  gstin text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT customers_org_phone_uq UNIQUE (organization_id, phone)
);

CREATE INDEX IF NOT EXISTS customers_org_created_idx ON public.customers (organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS customers_branch_idx ON public.customers (primary_branch_id) WHERE primary_branch_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS customers_profile_idx ON public.customers (profile_id) WHERE profile_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.addresses (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  label text NOT NULL DEFAULT 'Home',
  recipient_name text NOT NULL,
  phone text NOT NULL,
  line1 text NOT NULL,
  line2 text,
  city text NOT NULL,
  state text NOT NULL,
  postal_code text NOT NULL,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS addresses_org_idx ON public.addresses (organization_id);
CREATE INDEX IF NOT EXISTS addresses_customer_idx ON public.addresses (customer_id);

-- 2. Shopping Carts (Persisted for authenticated customers / converted checkout audit)
CREATE TABLE IF NOT EXISTS public.carts (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  guest_token_hash text UNIQUE,
  fulfillment_type public.order_fulfillment_type NOT NULL DEFAULT 'delivery',
  preferred_branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'converted', 'abandoned')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS carts_org_idx ON public.carts (organization_id);
CREATE INDEX IF NOT EXISTS carts_profile_idx ON public.carts (profile_id) WHERE profile_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS carts_branch_idx ON public.carts (preferred_branch_id) WHERE preferred_branch_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.cart_items (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  cart_id uuid NOT NULL REFERENCES public.carts(id) ON DELETE CASCADE,
  variant_id uuid NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  device_unit_id uuid REFERENCES public.device_units(id) ON DELETE SET NULL,
  quantity int NOT NULL DEFAULT 1 CHECK (quantity > 0 AND quantity <= 20),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS cart_items_cart_idx ON public.cart_items (cart_id);
CREATE INDEX IF NOT EXISTS cart_items_variant_idx ON public.cart_items (variant_id);
CREATE INDEX IF NOT EXISTS cart_items_unit_idx ON public.cart_items (device_unit_id) WHERE device_unit_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS cart_items_unique_line_idx
  ON public.cart_items (cart_id, variant_id, COALESCE(device_unit_id, '00000000-0000-0000-0000-000000000000'::uuid));

-- 3. Online & Branch-Pickup Orders
CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  order_number text NOT NULL,
  fulfillment_type public.order_fulfillment_type NOT NULL,
  status public.order_status NOT NULL DEFAULT 'confirmed',
  payment_status public.payment_status NOT NULL DEFAULT 'pending',
  payment_method public.payment_method NOT NULL,
  shipping_address jsonb,
  courier_name text,
  tracking_awb text,
  subtotal_paise bigint NOT NULL CHECK (subtotal_paise >= 0),
  discount_paise bigint NOT NULL DEFAULT 0 CHECK (discount_paise >= 0),
  tax_paise bigint NOT NULL DEFAULT 0 CHECK (tax_paise >= 0),
  shipping_paise bigint NOT NULL DEFAULT 0 CHECK (shipping_paise >= 0),
  total_paise bigint NOT NULL CHECK (total_paise >= 0),
  stock_finalized boolean NOT NULL DEFAULT false,
  tracking_token_hash text,
  notes text,
  placed_at timestamptz NOT NULL DEFAULT now(),
  fulfilled_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT orders_org_number_uq UNIQUE (organization_id, order_number)
);

CREATE INDEX IF NOT EXISTS orders_org_placed_idx ON public.orders (organization_id, placed_at DESC);
CREATE INDEX IF NOT EXISTS orders_branch_status_idx ON public.orders (branch_id, status, placed_at DESC);
CREATE INDEX IF NOT EXISTS orders_customer_idx ON public.orders (customer_id);
CREATE INDEX IF NOT EXISTS orders_token_idx ON public.orders (tracking_token_hash) WHERE tracking_token_hash IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  variant_id uuid NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  device_unit_id uuid REFERENCES public.device_units(id) ON DELETE SET NULL,
  title_snapshot text NOT NULL,
  sku_snapshot text NOT NULL,
  quantity int NOT NULL CHECK (quantity > 0),
  unit_price_paise bigint NOT NULL CHECK (unit_price_paise >= 0),
  taxable_paise bigint NOT NULL CHECK (taxable_paise >= 0),
  gst_paise bigint NOT NULL CHECK (gst_paise >= 0),
  gst_rate_bps int NOT NULL CHECK (gst_rate_bps >= 0 AND gst_rate_bps <= 2800),
  line_total_paise bigint NOT NULL CHECK (line_total_paise >= 0),
  warranty_months int NOT NULL DEFAULT 0 CHECK (warranty_months >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS order_items_org_idx ON public.order_items (organization_id);
CREATE INDEX IF NOT EXISTS order_items_order_idx ON public.order_items (order_id);
CREATE INDEX IF NOT EXISTS order_items_variant_idx ON public.order_items (variant_id);
CREATE INDEX IF NOT EXISTS order_items_unit_idx ON public.order_items (device_unit_id) WHERE device_unit_id IS NOT NULL;

-- 4. In-Store POS Sales & Invoices
CREATE TABLE IF NOT EXISTS public.sales (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  invoice_number text NOT NULL,
  cashier_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  status public.sale_status NOT NULL DEFAULT 'completed',
  subtotal_paise bigint NOT NULL CHECK (subtotal_paise >= 0),
  discount_paise bigint NOT NULL DEFAULT 0 CHECK (discount_paise >= 0),
  tax_paise bigint NOT NULL DEFAULT 0 CHECK (tax_paise >= 0),
  total_paise bigint NOT NULL CHECK (total_paise >= 0),
  notes text,
  sold_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT sales_org_invoice_uq UNIQUE (organization_id, invoice_number)
);

CREATE INDEX IF NOT EXISTS sales_org_sold_idx ON public.sales (organization_id, sold_at DESC);
CREATE INDEX IF NOT EXISTS sales_branch_sold_idx ON public.sales (branch_id, sold_at DESC);
CREATE INDEX IF NOT EXISTS sales_customer_idx ON public.sales (customer_id);
CREATE INDEX IF NOT EXISTS sales_order_idx ON public.sales (order_id) WHERE order_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS sales_cashier_idx ON public.sales (cashier_user_id);

CREATE TABLE IF NOT EXISTS public.sale_items (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  sale_id uuid NOT NULL REFERENCES public.sales(id) ON DELETE CASCADE,
  variant_id uuid NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  device_unit_id uuid REFERENCES public.device_units(id) ON DELETE SET NULL,
  title_snapshot text NOT NULL,
  sku_snapshot text NOT NULL,
  unit_code_snapshot text,
  imei_last4_snapshot text,
  quantity int NOT NULL CHECK (quantity > 0),
  unit_price_paise bigint NOT NULL CHECK (unit_price_paise >= 0),
  taxable_paise bigint NOT NULL CHECK (taxable_paise >= 0),
  gst_paise bigint NOT NULL CHECK (gst_paise >= 0),
  gst_rate_bps int NOT NULL CHECK (gst_rate_bps >= 0 AND gst_rate_bps <= 2800),
  line_total_paise bigint NOT NULL CHECK (line_total_paise >= 0),
  warranty_months int NOT NULL DEFAULT 0 CHECK (warranty_months >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS sale_items_org_idx ON public.sale_items (organization_id);
CREATE INDEX IF NOT EXISTS sale_items_sale_idx ON public.sale_items (sale_id);
CREATE INDEX IF NOT EXISTS sale_items_variant_idx ON public.sale_items (variant_id);
CREATE INDEX IF NOT EXISTS sale_items_unit_idx ON public.sale_items (device_unit_id) WHERE device_unit_id IS NOT NULL;

-- 5. Payments, Refunds, Expenses & Warranties
CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  customer_id uuid REFERENCES public.customers(id) ON DELETE RESTRICT,
  order_id uuid REFERENCES public.orders(id) ON DELETE RESTRICT,
  sale_id uuid REFERENCES public.sales(id) ON DELETE RESTRICT,
  method public.payment_method NOT NULL,
  status public.payment_status NOT NULL DEFAULT 'captured',
  amount_paise bigint NOT NULL CHECK (amount_paise > 0),
  provider text NOT NULL DEFAULT 'manual',
  provider_ref text,
  recorded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  paid_at timestamptz NOT NULL DEFAULT now(),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT payments_ref_target_chk CHECK (order_id IS NOT NULL OR sale_id IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS payments_org_paid_idx ON public.payments (organization_id, paid_at DESC);
CREATE INDEX IF NOT EXISTS payments_branch_paid_idx ON public.payments (branch_id, paid_at DESC);
CREATE INDEX IF NOT EXISTS payments_customer_idx ON public.payments (customer_id) WHERE customer_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS payments_order_idx ON public.payments (order_id) WHERE order_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS payments_sale_idx ON public.payments (sale_id) WHERE sale_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS payments_recorded_by_idx ON public.payments (recorded_by) WHERE recorded_by IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.refunds (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  payment_id uuid NOT NULL REFERENCES public.payments(id) ON DELETE RESTRICT,
  order_id uuid REFERENCES public.orders(id) ON DELETE RESTRICT,
  sale_id uuid REFERENCES public.sales(id) ON DELETE RESTRICT,
  amount_paise bigint NOT NULL CHECK (amount_paise > 0),
  reason text NOT NULL,
  method public.payment_method NOT NULL,
  provider_ref text,
  restock_inventory boolean NOT NULL DEFAULT false,
  processed_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  refunded_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS refunds_org_idx ON public.refunds (organization_id, refunded_at DESC);
CREATE INDEX IF NOT EXISTS refunds_branch_idx ON public.refunds (branch_id, refunded_at DESC);
CREATE INDEX IF NOT EXISTS refunds_payment_idx ON public.refunds (payment_id);
CREATE INDEX IF NOT EXISTS refunds_order_idx ON public.refunds (order_id) WHERE order_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS refunds_sale_idx ON public.refunds (sale_id) WHERE sale_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS refunds_processed_by_idx ON public.refunds (processed_by);

CREATE TABLE IF NOT EXISTS public.expenses (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  category public.expense_category NOT NULL,
  title text NOT NULL,
  vendor_name text,
  amount_paise bigint NOT NULL CHECK (amount_paise > 0),
  payment_method public.payment_method NOT NULL,
  expense_date date NOT NULL DEFAULT current_date,
  receipt_ref text,
  notes text,
  recorded_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  approved_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  status public.expense_status NOT NULL DEFAULT 'recorded',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT expenses_payment_method_chk CHECK (payment_method IN ('cash', 'upi', 'card', 'bank_transfer'))
);

CREATE INDEX IF NOT EXISTS expenses_org_date_idx ON public.expenses (organization_id, expense_date DESC);
CREATE INDEX IF NOT EXISTS expenses_branch_date_idx ON public.expenses (branch_id, expense_date DESC);
CREATE INDEX IF NOT EXISTS expenses_recorded_by_idx ON public.expenses (recorded_by);
CREATE INDEX IF NOT EXISTS expenses_approved_by_idx ON public.expenses (approved_by) WHERE approved_by IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.warranties (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  warranty_number text NOT NULL,
  source_type public.warranty_source_type NOT NULL,
  sale_item_id uuid REFERENCES public.sale_items(id) ON DELETE RESTRICT,
  order_item_id uuid REFERENCES public.order_items(id) ON DELETE RESTRICT,
  device_unit_id uuid REFERENCES public.device_units(id) ON DELETE SET NULL,
  variant_id uuid REFERENCES public.product_variants(id) ON DELETE SET NULL,
  device_label text NOT NULL,
  imei_last4 text,
  coverage_type text NOT NULL,
  duration_months int NOT NULL CHECK (duration_months >= 0),
  duration_days int NOT NULL DEFAULT 0 CHECK (duration_days >= 0),
  starts_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz NOT NULL,
  terms_summary text NOT NULL,
  status public.warranty_status NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT warranties_org_number_uq UNIQUE (organization_id, warranty_number)
);

CREATE INDEX IF NOT EXISTS warranties_org_idx ON public.warranties (organization_id, starts_at DESC);
CREATE INDEX IF NOT EXISTS warranties_branch_idx ON public.warranties (branch_id);
CREATE INDEX IF NOT EXISTS warranties_customer_idx ON public.warranties (customer_id);
CREATE INDEX IF NOT EXISTS warranties_sale_item_idx ON public.warranties (sale_item_id) WHERE sale_item_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS warranties_order_item_idx ON public.warranties (order_item_id) WHERE order_item_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS warranties_unit_idx ON public.warranties (device_unit_id) WHERE device_unit_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS warranties_variant_idx ON public.warranties (variant_id) WHERE variant_id IS NOT NULL;

-- 6. Private Helper Functions & Integrity Triggers
GRANT EXECUTE ON FUNCTION private.uuid_generate_v7() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION private.is_customer_owner(p_customer_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.customers c
    WHERE c.id = p_customer_id
      AND c.profile_id = (SELECT auth.uid())
  );
$$;

CREATE OR REPLACE FUNCTION private.staff_has_customer_activity(p_customer_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.customer_id = p_customer_id
      AND (SELECT private.has_branch_permission(o.branch_id, 'customers.read'))
  ) OR EXISTS (
    SELECT 1 FROM public.sales s
    WHERE s.customer_id = p_customer_id
      AND (SELECT private.has_branch_permission(s.branch_id, 'customers.read'))
  );
$$;

CREATE OR REPLACE FUNCTION private.resolve_customer_for_branch(
  p_branch_id uuid,
  p_full_name text,
  p_phone text,
  p_email text DEFAULT NULL,
  p_gstin text DEFAULT NULL,
  p_notes text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_org_id uuid;
  v_digits text;
  v_normalized_phone text;
  v_customer_id uuid;
BEGIN
  IF NOT (
    private.has_branch_permission(p_branch_id, 'customers.write')
    OR private.has_branch_permission(p_branch_id, 'pos.create_sale')
  ) THEN
    RAISE EXCEPTION 'Permission denied to manage customers at this branch';
  END IF;

  SELECT organization_id INTO v_org_id FROM public.branches WHERE id = p_branch_id;
  IF v_org_id IS NULL THEN RAISE EXCEPTION 'Branch not found'; END IF;

  v_digits := right(regexp_replace(COALESCE(p_phone, ''), '\D', '', 'g'), 10);
  IF v_digits !~ '^[6-9][0-9]{9}$' THEN
    RAISE EXCEPTION 'Valid 10-digit Indian mobile number is required';
  END IF;
  v_normalized_phone := '+91' || v_digits;

  INSERT INTO public.customers (
    organization_id, primary_branch_id, full_name, phone, email, gstin, notes
  ) VALUES (
    v_org_id,
    p_branch_id,
    trim(p_full_name),
    v_normalized_phone,
    NULLIF(trim(COALESCE(p_email, '')), ''),
    NULLIF(upper(trim(COALESCE(p_gstin, ''))), ''),
    NULLIF(trim(COALESCE(p_notes, '')), '')
  )
  ON CONFLICT (organization_id, phone) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        email = COALESCE(EXCLUDED.email, public.customers.email),
        gstin = COALESCE(EXCLUDED.gstin, public.customers.gstin),
        notes = COALESCE(EXCLUDED.notes, public.customers.notes)
  RETURNING id INTO v_customer_id;

  RETURN v_customer_id;
END;
$$;

CREATE OR REPLACE FUNCTION private.compute_gst_line(
  p_unit_price_paise bigint,
  p_quantity int,
  p_gst_rate_bps int,
  p_is_margin_scheme boolean,
  p_purchase_price_paise bigint DEFAULT NULL
)
RETURNS TABLE(line_total_paise bigint, taxable_paise bigint, gst_paise bigint)
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
DECLARE
  v_line_total bigint := p_unit_price_paise * p_quantity;
  v_margin bigint;
  v_gst_unit bigint;
  v_taxable bigint;
  v_gst bigint;
BEGIN
  IF p_gst_rate_bps <= 0 THEN
    line_total_paise := v_line_total;
    taxable_paise := v_line_total;
    gst_paise := 0;
    RETURN NEXT;
    RETURN;
  END IF;

  IF p_is_margin_scheme AND p_purchase_price_paise IS NOT NULL THEN
    v_margin := GREATEST(0, p_unit_price_paise - p_purchase_price_paise);
    IF v_margin = 0 THEN
      v_gst := 0;
    ELSE
      v_gst_unit := v_margin - ROUND((v_margin::numeric * 10000) / (10000 + p_gst_rate_bps))::bigint;
      v_gst := v_gst_unit * p_quantity;
    END IF;
    line_total_paise := v_line_total;
    taxable_paise := v_line_total - v_gst;
    gst_paise := v_gst;
    RETURN NEXT;
    RETURN;
  END IF;

  v_taxable := ROUND((v_line_total::numeric * 10000) / (10000 + p_gst_rate_bps))::bigint;
  v_gst := v_line_total - v_taxable;
  line_total_paise := v_line_total;
  taxable_paise := v_taxable;
  gst_paise := v_gst;
  RETURN NEXT;
END;
$$;

CREATE OR REPLACE FUNCTION private.require_commerce_rpc_context()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF current_setting('app.in_commerce_rpc', true) IS DISTINCT FROM '1' THEN
    RAISE EXCEPTION 'Direct mutations on commerce financial ledger tables are prohibited; use transactional RPCs';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION private.prevent_commerce_delete()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  RAISE EXCEPTION 'Deleting committed commerce records on % is prohibited; cancel or issue a refund instead', TG_TABLE_NAME;
END;
$$;

REVOKE ALL ON FUNCTION private.is_customer_owner(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.staff_has_customer_activity(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.resolve_customer_for_branch(uuid, text, text, text, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.compute_gst_line(bigint, int, int, boolean, bigint) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION private.is_customer_owner(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.staff_has_customer_activity(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION private.resolve_customer_for_branch(uuid, text, text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION private.compute_gst_line(bigint, int, int, boolean, bigint) TO authenticated, service_role;

-- Updated-at triggers
DROP TRIGGER IF EXISTS trg_customers_updated_at ON public.customers;
CREATE TRIGGER trg_customers_updated_at BEFORE UPDATE ON public.customers FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();
DROP TRIGGER IF EXISTS trg_addresses_updated_at ON public.addresses;
CREATE TRIGGER trg_addresses_updated_at BEFORE UPDATE ON public.addresses FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();
DROP TRIGGER IF EXISTS trg_carts_updated_at ON public.carts;
CREATE TRIGGER trg_carts_updated_at BEFORE UPDATE ON public.carts FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();
DROP TRIGGER IF EXISTS trg_cart_items_updated_at ON public.cart_items;
CREATE TRIGGER trg_cart_items_updated_at BEFORE UPDATE ON public.cart_items FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();
DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();
DROP TRIGGER IF EXISTS trg_sales_updated_at ON public.sales;
CREATE TRIGGER trg_sales_updated_at BEFORE UPDATE ON public.sales FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();
DROP TRIGGER IF EXISTS trg_expenses_updated_at ON public.expenses;
CREATE TRIGGER trg_expenses_updated_at BEFORE UPDATE ON public.expenses FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

-- RPC guards against direct client price tampering
DROP TRIGGER IF EXISTS trg_orders_rpc_guard ON public.orders;
CREATE TRIGGER trg_orders_rpc_guard BEFORE INSERT OR UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION private.require_commerce_rpc_context();
DROP TRIGGER IF EXISTS trg_order_items_rpc_guard ON public.order_items;
CREATE TRIGGER trg_order_items_rpc_guard BEFORE INSERT OR UPDATE ON public.order_items FOR EACH ROW EXECUTE FUNCTION private.require_commerce_rpc_context();
DROP TRIGGER IF EXISTS trg_sales_rpc_guard ON public.sales;
CREATE TRIGGER trg_sales_rpc_guard BEFORE INSERT OR UPDATE ON public.sales FOR EACH ROW EXECUTE FUNCTION private.require_commerce_rpc_context();
DROP TRIGGER IF EXISTS trg_sale_items_rpc_guard ON public.sale_items;
CREATE TRIGGER trg_sale_items_rpc_guard BEFORE INSERT OR UPDATE ON public.sale_items FOR EACH ROW EXECUTE FUNCTION private.require_commerce_rpc_context();
DROP TRIGGER IF EXISTS trg_payments_rpc_guard ON public.payments;
CREATE TRIGGER trg_payments_rpc_guard BEFORE INSERT OR UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION private.require_commerce_rpc_context();
DROP TRIGGER IF EXISTS trg_refunds_rpc_guard ON public.refunds;
CREATE TRIGGER trg_refunds_rpc_guard BEFORE INSERT OR UPDATE ON public.refunds FOR EACH ROW EXECUTE FUNCTION private.require_commerce_rpc_context();
DROP TRIGGER IF EXISTS trg_warranties_rpc_guard ON public.warranties;
CREATE TRIGGER trg_warranties_rpc_guard BEFORE INSERT OR UPDATE ON public.warranties FOR EACH ROW EXECUTE FUNCTION private.require_commerce_rpc_context();

-- Prevent deletion of financial ledgers
DROP TRIGGER IF EXISTS trg_orders_no_delete ON public.orders;
CREATE TRIGGER trg_orders_no_delete BEFORE DELETE ON public.orders FOR EACH ROW EXECUTE FUNCTION private.prevent_commerce_delete();
DROP TRIGGER IF EXISTS trg_sales_no_delete ON public.sales;
CREATE TRIGGER trg_sales_no_delete BEFORE DELETE ON public.sales FOR EACH ROW EXECUTE FUNCTION private.prevent_commerce_delete();
DROP TRIGGER IF EXISTS trg_payments_no_delete ON public.payments;
CREATE TRIGGER trg_payments_no_delete BEFORE DELETE ON public.payments FOR EACH ROW EXECUTE FUNCTION private.prevent_commerce_delete();
DROP TRIGGER IF EXISTS trg_refunds_no_delete ON public.refunds;
CREATE TRIGGER trg_refunds_no_delete BEFORE DELETE ON public.refunds FOR EACH ROW EXECUTE FUNCTION private.prevent_commerce_delete();
DROP TRIGGER IF EXISTS trg_warranties_no_delete ON public.warranties;
CREATE TRIGGER trg_warranties_no_delete BEFORE DELETE ON public.warranties FOR EACH ROW EXECUTE FUNCTION private.prevent_commerce_delete();

-- Audit logging on commerce & finance tables
DROP TRIGGER IF EXISTS trg_audit_orders ON public.orders;
CREATE TRIGGER trg_audit_orders AFTER INSERT OR UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION private.log_audit_event();
DROP TRIGGER IF EXISTS trg_audit_sales ON public.sales;
CREATE TRIGGER trg_audit_sales AFTER INSERT OR UPDATE ON public.sales FOR EACH ROW EXECUTE FUNCTION private.log_audit_event();
DROP TRIGGER IF EXISTS trg_audit_payments ON public.payments;
CREATE TRIGGER trg_audit_payments AFTER INSERT OR UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION private.log_audit_event();
DROP TRIGGER IF EXISTS trg_audit_refunds ON public.refunds;
CREATE TRIGGER trg_audit_refunds AFTER INSERT OR UPDATE ON public.refunds FOR EACH ROW EXECUTE FUNCTION private.log_audit_event();
DROP TRIGGER IF EXISTS trg_audit_expenses ON public.expenses;
CREATE TRIGGER trg_audit_expenses AFTER INSERT OR UPDATE ON public.expenses FOR EACH ROW EXECUTE FUNCTION private.log_audit_event();
DROP TRIGGER IF EXISTS trg_audit_warranties ON public.warranties;
CREATE TRIGGER trg_audit_warranties AFTER INSERT OR UPDATE ON public.warranties FOR EACH ROW EXECUTE FUNCTION private.log_audit_event();

-- 7. Row Level Security & Least-Privilege Grants
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers FORCE ROW LEVEL SECURITY;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses FORCE ROW LEVEL SECURITY;
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts FORCE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items FORCE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders FORCE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items FORCE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales FORCE ROW LEVEL SECURITY;
ALTER TABLE public.sale_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_items FORCE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments FORCE ROW LEVEL SECURITY;
ALTER TABLE public.refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refunds FORCE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses FORCE ROW LEVEL SECURITY;
ALTER TABLE public.warranties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.warranties FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.customers, public.addresses, public.carts, public.cart_items,
  public.orders, public.order_items, public.sales, public.sale_items,
  public.payments, public.refunds, public.expenses, public.warranties
  FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE ON public.customers, public.addresses, public.carts, public.cart_items TO authenticated;
GRANT DELETE ON public.addresses, public.carts, public.cart_items TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.orders, public.order_items, public.sales, public.sale_items,
  public.payments, public.refunds, public.expenses, public.warranties TO authenticated;

-- Extend Stage 4 inventory write policies for POS / Order fulfillment / Refunds (single policy per operation)
DROP POLICY IF EXISTS device_units_write_update ON public.device_units;
CREATE POLICY device_units_write_update ON public.device_units
  FOR UPDATE TO authenticated
  USING (
    (SELECT private.has_branch_permission(branch_id, 'inventory.adjust'))
    OR (SELECT private.has_branch_permission(branch_id, 'transfers.execute'))
    OR (SELECT private.has_branch_permission(branch_id, 'pos.create_sale'))
    OR (SELECT private.has_branch_permission(branch_id, 'orders.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'finance.refund'))
  )
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'inventory.adjust'))
    OR (SELECT private.has_branch_permission(branch_id, 'transfers.execute'))
    OR (SELECT private.has_branch_permission(branch_id, 'pos.create_sale'))
    OR (SELECT private.has_branch_permission(branch_id, 'orders.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'finance.refund'))
  );

DROP POLICY IF EXISTS inventory_balances_write_update ON public.inventory_balances;
CREATE POLICY inventory_balances_write_update ON public.inventory_balances
  FOR UPDATE TO authenticated
  USING (
    (SELECT private.has_branch_permission(branch_id, 'purchases.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.adjust'))
    OR (SELECT private.has_branch_permission(branch_id, 'transfers.execute'))
    OR (SELECT private.has_branch_permission(branch_id, 'pos.create_sale'))
    OR (SELECT private.has_branch_permission(branch_id, 'orders.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'finance.refund'))
  )
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'purchases.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.adjust'))
    OR (SELECT private.has_branch_permission(branch_id, 'transfers.execute'))
    OR (SELECT private.has_branch_permission(branch_id, 'pos.create_sale'))
    OR (SELECT private.has_branch_permission(branch_id, 'orders.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'finance.refund'))
  );

DROP POLICY IF EXISTS inventory_movements_write_insert ON public.inventory_movements;
CREATE POLICY inventory_movements_write_insert ON public.inventory_movements
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'purchases.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.adjust'))
    OR (SELECT private.has_branch_permission(branch_id, 'transfers.execute'))
    OR (SELECT private.has_branch_permission(branch_id, 'pos.create_sale'))
    OR (SELECT private.has_branch_permission(branch_id, 'orders.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'finance.refund'))
  );

-- Policies: customers
CREATE POLICY customers_auth_select ON public.customers
  FOR SELECT TO authenticated
  USING (
    profile_id = (SELECT auth.uid())
    OR (SELECT private.has_org_permission(organization_id, 'customers.read'))
    OR (primary_branch_id IS NOT NULL AND (SELECT private.has_branch_permission(primary_branch_id, 'customers.read')))
    OR (SELECT private.staff_has_customer_activity(id))
  );

CREATE POLICY customers_auth_insert ON public.customers
  FOR INSERT TO authenticated
  WITH CHECK (
    profile_id = (SELECT auth.uid())
    OR (SELECT private.has_org_permission(organization_id, 'customers.write'))
    OR (primary_branch_id IS NOT NULL AND (SELECT private.has_branch_permission(primary_branch_id, 'customers.write')))
  );

CREATE POLICY customers_auth_update ON public.customers
  FOR UPDATE TO authenticated
  USING (
    profile_id = (SELECT auth.uid())
    OR (SELECT private.has_org_permission(organization_id, 'customers.write'))
    OR (primary_branch_id IS NOT NULL AND (SELECT private.has_branch_permission(primary_branch_id, 'customers.write')))
  )
  WITH CHECK (
    profile_id = (SELECT auth.uid())
    OR (SELECT private.has_org_permission(organization_id, 'customers.write'))
    OR (primary_branch_id IS NOT NULL AND (SELECT private.has_branch_permission(primary_branch_id, 'customers.write')))
  );

-- Policies: addresses
CREATE POLICY addresses_auth_select ON public.addresses
  FOR SELECT TO authenticated
  USING (
    (SELECT private.is_customer_owner(customer_id))
    OR (SELECT private.has_org_permission(organization_id, 'customers.read'))
    OR (SELECT private.staff_has_customer_activity(customer_id))
  );

CREATE POLICY addresses_auth_insert ON public.addresses
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.is_customer_owner(customer_id))
    OR (SELECT private.has_org_permission(organization_id, 'customers.write'))
  );

CREATE POLICY addresses_auth_update ON public.addresses
  FOR UPDATE TO authenticated
  USING (
    (SELECT private.is_customer_owner(customer_id))
    OR (SELECT private.has_org_permission(organization_id, 'customers.write'))
  )
  WITH CHECK (
    (SELECT private.is_customer_owner(customer_id))
    OR (SELECT private.has_org_permission(organization_id, 'customers.write'))
  );

CREATE POLICY addresses_auth_delete ON public.addresses
  FOR DELETE TO authenticated
  USING (
    (SELECT private.is_customer_owner(customer_id))
    OR (SELECT private.has_org_permission(organization_id, 'customers.write'))
  );

-- Policies: carts & cart_items
CREATE POLICY carts_owner_select ON public.carts
  FOR SELECT TO authenticated USING (profile_id = (SELECT auth.uid()));
CREATE POLICY carts_owner_insert ON public.carts
  FOR INSERT TO authenticated WITH CHECK (profile_id = (SELECT auth.uid()));
CREATE POLICY carts_owner_update ON public.carts
  FOR UPDATE TO authenticated USING (profile_id = (SELECT auth.uid())) WITH CHECK (profile_id = (SELECT auth.uid()));
CREATE POLICY carts_owner_delete ON public.carts
  FOR DELETE TO authenticated USING (profile_id = (SELECT auth.uid()));

CREATE POLICY cart_items_owner_select ON public.cart_items
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.profile_id = (SELECT auth.uid())));
CREATE POLICY cart_items_owner_insert ON public.cart_items
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.profile_id = (SELECT auth.uid())));
CREATE POLICY cart_items_owner_update ON public.cart_items
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.profile_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.profile_id = (SELECT auth.uid())));
CREATE POLICY cart_items_owner_delete ON public.cart_items
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.profile_id = (SELECT auth.uid())));

-- Policies: orders & order_items
CREATE POLICY orders_auth_select ON public.orders
  FOR SELECT TO authenticated
  USING (
    (SELECT private.is_customer_owner(customer_id))
    OR (SELECT private.has_org_permission(organization_id, 'orders.read'))
    OR (SELECT private.has_branch_permission(branch_id, 'orders.read'))
  );

CREATE POLICY orders_auth_update ON public.orders
  FOR UPDATE TO authenticated
  USING (
    (SELECT private.has_org_permission(organization_id, 'orders.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'orders.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'finance.refund'))
  )
  WITH CHECK (
    (SELECT private.has_org_permission(organization_id, 'orders.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'orders.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'finance.refund'))
  );

CREATE POLICY order_items_auth_select ON public.order_items
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id));

-- Policies: sales & sale_items
CREATE POLICY sales_auth_select ON public.sales
  FOR SELECT TO authenticated
  USING (
    (SELECT private.is_customer_owner(customer_id))
    OR (SELECT private.has_org_permission(organization_id, 'finance.view'))
    OR (SELECT private.has_branch_permission(branch_id, 'finance.view'))
    OR (SELECT private.has_branch_permission(branch_id, 'pos.create_sale'))
    OR (SELECT private.has_branch_permission(branch_id, 'orders.read'))
  );

CREATE POLICY sales_auth_insert ON public.sales
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'pos.create_sale'))
    OR (SELECT private.has_branch_permission(branch_id, 'orders.manage'))
  );

CREATE POLICY sales_auth_update ON public.sales
  FOR UPDATE TO authenticated
  USING ((SELECT private.has_branch_permission(branch_id, 'finance.refund')))
  WITH CHECK ((SELECT private.has_branch_permission(branch_id, 'finance.refund')));

CREATE POLICY sale_items_auth_select ON public.sale_items
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.sales s WHERE s.id = sale_id));

CREATE POLICY sale_items_auth_insert ON public.sale_items
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.sales s
      WHERE s.id = sale_id
        AND (
          (SELECT private.has_branch_permission(s.branch_id, 'pos.create_sale'))
          OR (SELECT private.has_branch_permission(s.branch_id, 'orders.manage'))
        )
    )
  );

-- Policies: payments
CREATE POLICY payments_auth_select ON public.payments
  FOR SELECT TO authenticated
  USING (
    (customer_id IS NOT NULL AND (SELECT private.is_customer_owner(customer_id)))
    OR (SELECT private.has_org_permission(organization_id, 'finance.view'))
    OR (SELECT private.has_branch_permission(branch_id, 'finance.view'))
    OR (SELECT private.has_branch_permission(branch_id, 'pos.create_sale'))
    OR (SELECT private.has_branch_permission(branch_id, 'orders.read'))
  );

CREATE POLICY payments_auth_insert ON public.payments
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'pos.create_sale'))
    OR (SELECT private.has_branch_permission(branch_id, 'orders.manage'))
  );

CREATE POLICY payments_auth_update ON public.payments
  FOR UPDATE TO authenticated
  USING (
    (SELECT private.has_branch_permission(branch_id, 'finance.refund'))
    OR (SELECT private.has_branch_permission(branch_id, 'orders.manage'))
  )
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'finance.refund'))
    OR (SELECT private.has_branch_permission(branch_id, 'orders.manage'))
  );

-- Policies: refunds
CREATE POLICY refunds_auth_select ON public.refunds
  FOR SELECT TO authenticated
  USING (
    (SELECT private.has_org_permission(organization_id, 'finance.view'))
    OR (SELECT private.has_branch_permission(branch_id, 'finance.view'))
    OR (SELECT private.has_branch_permission(branch_id, 'finance.refund'))
  );

CREATE POLICY refunds_auth_insert ON public.refunds
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.has_branch_permission(branch_id, 'finance.refund')));

-- Policies: expenses
CREATE POLICY expenses_auth_select ON public.expenses
  FOR SELECT TO authenticated
  USING (
    (SELECT private.has_org_permission(organization_id, 'expenses.manage'))
    OR (SELECT private.has_org_permission(organization_id, 'finance.view'))
    OR (SELECT private.has_branch_permission(branch_id, 'expenses.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'finance.view'))
  );

CREATE POLICY expenses_auth_insert ON public.expenses
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.has_branch_permission(branch_id, 'expenses.manage')));

CREATE POLICY expenses_auth_update ON public.expenses
  FOR UPDATE TO authenticated
  USING (
    (SELECT private.has_org_permission(organization_id, 'expenses.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'expenses.manage'))
  )
  WITH CHECK (
    (SELECT private.has_org_permission(organization_id, 'expenses.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'expenses.manage'))
  );

-- Policies: warranties
CREATE POLICY warranties_auth_select ON public.warranties
  FOR SELECT TO authenticated
  USING (
    (SELECT private.is_customer_owner(customer_id))
    OR (SELECT private.has_org_permission(organization_id, 'orders.read'))
    OR (SELECT private.has_branch_permission(branch_id, 'orders.read'))
    OR (SELECT private.has_branch_permission(branch_id, 'pos.create_sale'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
  );

CREATE POLICY warranties_auth_insert ON public.warranties
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'pos.create_sale'))
    OR (SELECT private.has_branch_permission(branch_id, 'orders.manage'))
  );

CREATE POLICY warranties_auth_update ON public.warranties
  FOR UPDATE TO authenticated
  USING ((SELECT private.has_branch_permission(branch_id, 'finance.refund')))
  WITH CHECK ((SELECT private.has_branch_permission(branch_id, 'finance.refund')));

-- 8. Transactional Commerce & POS RPCs (All SECURITY INVOKER)

-- 8A. Service-role-only Online Order Placement RPC (invoked by commerce-checkout Edge Function)
CREATE OR REPLACE FUNCTION public.place_online_order_service(
  p_branch_id uuid,
  p_fulfillment_type public.order_fulfillment_type,
  p_payment_method public.payment_method,
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_profile_id uuid,
  p_shipping_address jsonb,
  p_items jsonb,
  p_tracking_token_hash text,
  p_notes text DEFAULT NULL,
  p_order_prefix text DEFAULT 'ORD'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_branch public.branches%ROWTYPE;
  v_digits text;
  v_phone text;
  v_customer_id uuid;
  v_order_id uuid;
  v_order_number text;
  v_item RECORD;
  v_var RECORD;
  v_prod_name text;
  v_unit public.device_units%ROWTYPE;
  v_unit_warranty int;
  v_unit_price bigint;
  v_purchase_price bigint;
  v_before_on_hand int;
  v_before_reserved int;
  v_avail_before int;
  v_gst RECORD;
  v_subtotal bigint := 0;
  v_tax bigint := 0;
  v_shipping bigint := 0;
  v_total bigint := 0;
  v_item_count int := 0;
  v_title text;
  v_clean_prefix text;
BEGIN
  IF current_user NOT IN ('service_role', 'postgres') THEN
    RAISE EXCEPTION 'Unauthorized RPC caller';
  END IF;

  SELECT * INTO v_branch FROM public.branches WHERE id = p_branch_id;
  IF NOT FOUND OR NOT v_branch.is_active OR v_branch.is_warehouse THEN
    RAISE EXCEPTION 'Selected fulfillment branch is unavailable';
  END IF;

  IF p_fulfillment_type = 'pickup' AND NOT v_branch.supports_pickup THEN
    RAISE EXCEPTION 'Selected branch does not offer store pickup';
  END IF;
  IF p_fulfillment_type = 'delivery' AND NOT v_branch.supports_pan_india_shipping THEN
    RAISE EXCEPTION 'Selected branch does not dispatch Pan-India delivery';
  END IF;
  IF p_fulfillment_type = 'delivery' AND (p_shipping_address IS NULL OR jsonb_typeof(p_shipping_address) <> 'object') THEN
    RAISE EXCEPTION 'Shipping address is required for delivery orders';
  END IF;

  v_digits := right(regexp_replace(COALESCE(p_customer_phone, ''), '\D', '', 'g'), 10);
  IF v_digits !~ '^[6-9][0-9]{9}$' THEN
    RAISE EXCEPTION 'Valid 10-digit Indian mobile number required';
  END IF;
  v_phone := '+91' || v_digits;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Cart cannot be empty';
  END IF;

  PERFORM set_config('app.in_inventory_rpc', '1', true);
  PERFORM set_config('app.in_commerce_rpc', '1', true);

  INSERT INTO public.customers (
    organization_id, profile_id, primary_branch_id, full_name, phone, email
  ) VALUES (
    v_branch.organization_id,
    p_profile_id,
    v_branch.id,
    trim(p_customer_name),
    v_phone,
    NULLIF(trim(COALESCE(p_customer_email, '')), '')
  )
  ON CONFLICT (organization_id, phone) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        email = COALESCE(EXCLUDED.email, public.customers.email),
        profile_id = COALESCE(public.customers.profile_id, EXCLUDED.profile_id)
  RETURNING id INTO v_customer_id;

  IF p_fulfillment_type = 'delivery' THEN
    INSERT INTO public.addresses (
      organization_id, customer_id, label, recipient_name, phone,
      line1, line2, city, state, postal_code, is_default
    ) VALUES (
      v_branch.organization_id,
      v_customer_id,
      'Delivery',
      trim(p_shipping_address->>'recipientName'),
      '+91' || right(regexp_replace(COALESCE(p_shipping_address->>'phone', v_digits), '\D', '', 'g'), 10),
      trim(p_shipping_address->>'line1'),
      NULLIF(trim(COALESCE(p_shipping_address->>'line2', '')), ''),
      trim(p_shipping_address->>'city'),
      trim(p_shipping_address->>'state'),
      trim(p_shipping_address->>'postalCode'),
      false
    );
  END IF;

  v_clean_prefix := COALESCE(NULLIF(upper(regexp_replace(COALESCE(p_order_prefix, 'ORD'), '[^A-Z0-9]', '', 'g')), ''), 'ORD');
  v_order_number := v_clean_prefix || '-' || to_char(now(), 'YYMMDD') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', '') FROM 1 FOR 5));

  INSERT INTO public.orders (
    organization_id, branch_id, customer_id, order_number, fulfillment_type,
    status, payment_status, payment_method, shipping_address,
    subtotal_paise, discount_paise, tax_paise, shipping_paise, total_paise,
    tracking_token_hash, notes
  ) VALUES (
    v_branch.organization_id, v_branch.id, v_customer_id, v_order_number, p_fulfillment_type,
    'confirmed', 'pending', p_payment_method,
    CASE WHEN p_fulfillment_type = 'delivery' THEN p_shipping_address ELSE NULL END,
    0, 0, 0, 0, 0, p_tracking_token_hash, NULLIF(trim(COALESCE(p_notes, '')), '')
  )
  RETURNING id INTO v_order_id;

  -- Deterministic lock order to prevent deadlocks
  FOR v_item IN
    SELECT
      (x->>'variant_id')::uuid AS variant_id,
      NULLIF(x->>'device_unit_id', '')::uuid AS device_unit_id,
      (x->>'quantity')::int AS quantity
    FROM jsonb_array_elements(p_items) AS x
    ORDER BY 1, 2 NULLS FIRST
  LOOP
    IF v_item.quantity IS NULL OR v_item.quantity <= 0 OR v_item.quantity > 20 THEN
      RAISE EXCEPTION 'Invalid line quantity';
    END IF;

    SELECT pv.*, p.name AS product_name INTO v_var
    FROM public.product_variants pv
    JOIN public.products p ON p.id = pv.product_id
    WHERE pv.id = v_item.variant_id AND pv.is_active = true AND p.is_active = true;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product variant is unavailable';
    END IF;

    v_prod_name := v_var.product_name;
    v_purchase_price := NULL;
    v_unit_warranty := NULL;

    IF v_item.device_unit_id IS NOT NULL THEN
      IF v_item.quantity <> 1 THEN
        RAISE EXCEPTION 'Specific serialized device unit must have quantity = 1';
      END IF;
      SELECT * INTO v_unit
      FROM public.device_units
      WHERE id = v_item.device_unit_id
        AND branch_id = v_branch.id
        AND variant_id = v_item.variant_id
      FOR UPDATE;

      IF NOT FOUND OR v_unit.status <> 'in_stock' OR NOT v_unit.is_listed_online THEN
        RAISE EXCEPTION 'Requested physical device unit is no longer available at this branch';
      END IF;

      UPDATE public.device_units SET status = 'reserved' WHERE id = v_unit.id;
      v_unit_price := COALESCE(v_unit.selling_price_paise, v_var.selling_price_paise);
      v_unit_warranty := v_unit.warranty_months;

      SELECT purchase_price_paise INTO v_purchase_price
      FROM public.device_unit_costs WHERE device_unit_id = v_unit.id;
    ELSE
      v_unit_price := v_var.selling_price_paise;
    END IF;

    SELECT on_hand_qty, reserved_qty INTO v_before_on_hand, v_before_reserved
    FROM public.inventory_balances
    WHERE branch_id = v_branch.id AND variant_id = v_item.variant_id
    FOR UPDATE;

    v_avail_before := COALESCE(v_before_on_hand, 0) - COALESCE(v_before_reserved, 0);
    IF v_avail_before < v_item.quantity THEN
      RAISE EXCEPTION 'Insufficient stock at % for % (%)', v_branch.name, v_prod_name, v_var.title;
    END IF;

    UPDATE public.inventory_balances
    SET reserved_qty = reserved_qty + v_item.quantity
    WHERE branch_id = v_branch.id AND variant_id = v_item.variant_id;

    INSERT INTO public.inventory_movements (
      organization_id, branch_id, variant_id, device_unit_id,
      movement_type, quantity_delta, before_qty, after_qty,
      reference_type, reference_id, note, actor_user_id
    ) VALUES (
      v_branch.organization_id, v_branch.id, v_item.variant_id, v_item.device_unit_id,
      'order_reserve', -v_item.quantity, v_avail_before, v_avail_before - v_item.quantity,
      'order', v_order_id::text, v_order_number, p_profile_id
    );

    SELECT * INTO v_gst FROM private.compute_gst_line(
      v_unit_price, v_item.quantity, v_var.gst_rate_bps, v_var.is_margin_scheme, v_purchase_price
    );

    v_title := v_prod_name || ' · ' || v_var.title;

    INSERT INTO public.order_items (
      organization_id, order_id, variant_id, device_unit_id,
      title_snapshot, sku_snapshot, quantity,
      unit_price_paise, taxable_paise, gst_paise, gst_rate_bps,
      line_total_paise, warranty_months
    ) VALUES (
      v_branch.organization_id, v_order_id, v_item.variant_id, v_item.device_unit_id,
      v_title, v_var.sku, v_item.quantity,
      v_unit_price, v_gst.taxable_paise, v_gst.gst_paise, v_var.gst_rate_bps,
      v_gst.line_total_paise, COALESCE(v_unit_warranty, v_var.warranty_months)
    );

    v_subtotal := v_subtotal + v_gst.line_total_paise;
    v_tax := v_tax + v_gst.gst_paise;
    v_item_count := v_item_count + 1;
  END LOOP;

  IF p_fulfillment_type = 'delivery' AND v_subtotal < 500000 THEN
    v_shipping := 19900;
  ELSE
    v_shipping := 0;
  END IF;

  v_total := v_subtotal + v_shipping;

  UPDATE public.orders
  SET subtotal_paise = v_subtotal,
      tax_paise = v_tax,
      shipping_paise = v_shipping,
      total_paise = v_total
  WHERE id = v_order_id;

  IF p_profile_id IS NOT NULL THEN
    UPDATE public.carts
    SET status = 'converted'
    WHERE organization_id = v_branch.organization_id
      AND profile_id = p_profile_id
      AND status = 'active';
  END IF;

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'subtotal_paise', v_subtotal,
    'tax_paise', v_tax,
    'shipping_paise', v_shipping,
    'total_paise', v_total,
    'item_count', v_item_count,
    'branch_name', v_branch.name,
    'branch_city', v_branch.city
  );
END;
$$;

REVOKE ALL ON FUNCTION public.place_online_order_service(
  uuid, public.order_fulfillment_type, public.payment_method, text, text, text, uuid, jsonb, jsonb, text, text, text
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.place_online_order_service(
  uuid, public.order_fulfillment_type, public.payment_method, text, text, text, uuid, jsonb, jsonb, text, text, text
) TO service_role;

-- 8B. Staff POS Sale RPC (SECURITY INVOKER — Split payments + Stock Deduction + Warranties)
CREATE OR REPLACE FUNCTION public.complete_pos_sale(
  p_branch_id uuid,
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_customer_gstin text,
  p_items jsonb,
  p_payments jsonb,
  p_notes text DEFAULT NULL,
  p_invoice_prefix text DEFAULT 'INV',
  p_warranty_prefix text DEFAULT 'WRN'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_branch public.branches%ROWTYPE;
  v_customer_id uuid;
  v_sale_id uuid;
  v_invoice_number text;
  v_clean_inv_prefix text;
  v_clean_wrn_prefix text;
  v_item RECORD;
  v_pay RECORD;
  v_var RECORD;
  v_unit public.device_units%ROWTYPE;
  v_unit_code text;
  v_imei_last4 text;
  v_unit_warranty int;
  v_unit_price bigint;
  v_purchase_price bigint;
  v_on_hand int;
  v_reserved int;
  v_gst RECORD;
  v_sale_item_id uuid;
  v_subtotal bigint := 0;
  v_tax bigint := 0;
  v_paid bigint := 0;
  v_warranty_num text;
  v_warranty_list text[] := ARRAY[]::text[];
  v_wm int;
  v_title text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF NOT private.has_branch_permission(p_branch_id, 'pos.create_sale') THEN
    RAISE EXCEPTION 'Missing pos.create_sale permission for selected branch';
  END IF;

  SELECT * INTO v_branch FROM public.branches WHERE id = p_branch_id;
  IF NOT FOUND OR NOT v_branch.is_active THEN
    RAISE EXCEPTION 'Active branch required for POS sale';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'At least one item is required for POS sale';
  END IF;
  IF p_payments IS NULL OR jsonb_typeof(p_payments) <> 'array' OR jsonb_array_length(p_payments) = 0 THEN
    RAISE EXCEPTION 'At least one payment tranche is required';
  END IF;

  PERFORM set_config('app.in_inventory_rpc', '1', true);
  PERFORM set_config('app.in_commerce_rpc', '1', true);

  v_customer_id := private.resolve_customer_for_branch(
    p_branch_id, p_customer_name, p_customer_phone, p_customer_email, p_customer_gstin
  );

  v_clean_inv_prefix := COALESCE(NULLIF(upper(regexp_replace(COALESCE(p_invoice_prefix, 'INV'), '[^A-Z0-9]', '', 'g')), ''), 'INV');
  v_clean_wrn_prefix := COALESCE(NULLIF(upper(regexp_replace(COALESCE(p_warranty_prefix, 'WRN'), '[^A-Z0-9]', '', 'g')), ''), 'WRN');
  v_invoice_number := v_clean_inv_prefix || '-' || to_char(now(), 'YYMMDD') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', '') FROM 1 FOR 5));

  INSERT INTO public.sales (
    organization_id, branch_id, customer_id, invoice_number, cashier_user_id,
    status, subtotal_paise, discount_paise, tax_paise, total_paise, notes
  ) VALUES (
    v_branch.organization_id, p_branch_id, v_customer_id, v_invoice_number, v_uid,
    'completed', 0, 0, 0, 0, NULLIF(trim(COALESCE(p_notes, '')), '')
  )
  RETURNING id INTO v_sale_id;

  FOR v_item IN
    SELECT
      (x->>'variant_id')::uuid AS variant_id,
      NULLIF(x->>'device_unit_id', '')::uuid AS device_unit_id,
      (x->>'quantity')::int AS quantity
    FROM jsonb_array_elements(p_items) AS x
    ORDER BY 1, 2 NULLS FIRST
  LOOP
    IF v_item.quantity IS NULL OR v_item.quantity <= 0 OR v_item.quantity > 50 THEN
      RAISE EXCEPTION 'Invalid POS item quantity';
    END IF;

    SELECT pv.*, p.name AS product_name INTO v_var
    FROM public.product_variants pv
    JOIN public.products p ON p.id = pv.product_id
    WHERE pv.id = v_item.variant_id
      AND pv.organization_id = v_branch.organization_id
      AND pv.is_active = true;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product variant not found';
    END IF;

    v_purchase_price := NULL;
    v_unit_code := NULL;
    v_imei_last4 := NULL;
    v_unit_warranty := NULL;

    IF v_item.device_unit_id IS NOT NULL THEN
      IF v_item.quantity <> 1 THEN
        RAISE EXCEPTION 'Serialized device sale line must have quantity = 1';
      END IF;
      SELECT * INTO v_unit
      FROM public.device_units
      WHERE id = v_item.device_unit_id
        AND branch_id = p_branch_id
        AND variant_id = v_item.variant_id
      FOR UPDATE;

      IF NOT FOUND OR v_unit.status <> 'in_stock' THEN
        RAISE EXCEPTION 'Selected physical device unit is unavailable at this branch';
      END IF;

      UPDATE public.device_units SET status = 'sold' WHERE id = v_unit.id;
      v_unit_price := COALESCE(v_unit.selling_price_paise, v_var.selling_price_paise);
      v_unit_code := v_unit.unit_code;
      v_imei_last4 := v_unit.imei_last4;
      v_unit_warranty := v_unit.warranty_months;

      IF private.has_branch_permission(p_branch_id, 'inventory.view_cost') THEN
        SELECT purchase_price_paise INTO v_purchase_price
        FROM public.device_unit_costs WHERE device_unit_id = v_unit.id;
      END IF;
    ELSE
      v_unit_price := v_var.selling_price_paise;
    END IF;

    SELECT on_hand_qty, reserved_qty INTO v_on_hand, v_reserved
    FROM public.inventory_balances
    WHERE branch_id = p_branch_id AND variant_id = v_item.variant_id
    FOR UPDATE;

    IF v_on_hand IS NULL OR (v_on_hand - v_reserved) < v_item.quantity THEN
      RAISE EXCEPTION 'Insufficient available stock at branch for % (%)', v_var.product_name, v_var.title;
    END IF;

    UPDATE public.inventory_balances
    SET on_hand_qty = v_on_hand - v_item.quantity
    WHERE branch_id = p_branch_id AND variant_id = v_item.variant_id;

    INSERT INTO public.inventory_movements (
      organization_id, branch_id, variant_id, device_unit_id,
      movement_type, quantity_delta, before_qty, after_qty,
      reference_type, reference_id, note, actor_user_id
    ) VALUES (
      v_branch.organization_id, p_branch_id, v_item.variant_id, v_item.device_unit_id,
      'sale_out', -v_item.quantity, v_on_hand, v_on_hand - v_item.quantity,
      'sale', v_sale_id::text, v_invoice_number, v_uid
    );

    SELECT * INTO v_gst FROM private.compute_gst_line(
      v_unit_price, v_item.quantity, v_var.gst_rate_bps, v_var.is_margin_scheme, v_purchase_price
    );

    v_wm := COALESCE(v_unit_warranty, v_var.warranty_months);
    v_title := v_var.product_name || ' · ' || v_var.title;

    INSERT INTO public.sale_items (
      organization_id, sale_id, variant_id, device_unit_id,
      title_snapshot, sku_snapshot, unit_code_snapshot, imei_last4_snapshot,
      quantity, unit_price_paise, taxable_paise, gst_paise, gst_rate_bps,
      line_total_paise, warranty_months
    ) VALUES (
      v_branch.organization_id, v_sale_id, v_item.variant_id, v_item.device_unit_id,
      v_title, v_var.sku, v_unit_code, v_imei_last4,
      v_item.quantity, v_unit_price, v_gst.taxable_paise, v_gst.gst_paise, v_var.gst_rate_bps,
      v_gst.line_total_paise, v_wm
    )
    RETURNING id INTO v_sale_item_id;

    IF v_wm > 0 THEN
      v_warranty_num := v_clean_wrn_prefix || '-' || upper(substring(replace(gen_random_uuid()::text, '-', '') FROM 1 FOR 8));
      INSERT INTO public.warranties (
        organization_id, branch_id, customer_id, warranty_number,
        source_type, sale_item_id, device_unit_id, variant_id,
        device_label, imei_last4, coverage_type,
        duration_months, starts_at, ends_at, terms_summary
      ) VALUES (
        v_branch.organization_id, p_branch_id, v_customer_id, v_warranty_num,
        'sale', v_sale_item_id, v_item.device_unit_id, v_item.variant_id,
        v_title, v_imei_last4,
        CASE WHEN v_var.condition_type = 'new' THEN 'brand_standard' ELSE 'store_preowned' END,
        v_wm, now(), now() + make_interval(months => v_wm),
        v_wm || '-month warranty covering hardware defects per store warranty terms.'
      );
      v_warranty_list := array_append(v_warranty_list, v_warranty_num);
    END IF;

    v_subtotal := v_subtotal + v_gst.line_total_paise;
    v_tax := v_tax + v_gst.gst_paise;
  END LOOP;

  UPDATE public.sales
  SET subtotal_paise = v_subtotal,
      tax_paise = v_tax,
      total_paise = v_subtotal
  WHERE id = v_sale_id;

  FOR v_pay IN
    SELECT
      (x->>'method')::public.payment_method AS method,
      (x->>'amount_paise')::bigint AS amount_paise,
      NULLIF(trim(COALESCE(x->>'provider_ref', '')), '') AS provider_ref
    FROM jsonb_array_elements(p_payments) AS x
  LOOP
    IF v_pay.method NOT IN ('cash', 'upi', 'card', 'bank_transfer', 'exchange_credit') THEN
      RAISE EXCEPTION 'Invalid POS payment method %', v_pay.method;
    END IF;
    IF v_pay.amount_paise IS NULL OR v_pay.amount_paise <= 0 THEN
      RAISE EXCEPTION 'Each payment tranche must be strictly positive';
    END IF;

    v_paid := v_paid + v_pay.amount_paise;

    INSERT INTO public.payments (
      organization_id, branch_id, customer_id, sale_id,
      method, status, amount_paise, provider, provider_ref, recorded_by
    ) VALUES (
      v_branch.organization_id, p_branch_id, v_customer_id, v_sale_id,
      v_pay.method, 'captured', v_pay.amount_paise, 'manual', v_pay.provider_ref, v_uid
    );
  END LOOP;

  IF v_paid <> v_subtotal THEN
    RAISE EXCEPTION 'Payment total (% paise) must match exact invoice total (% paise)', v_paid, v_subtotal;
  END IF;

  RETURN jsonb_build_object(
    'sale_id', v_sale_id,
    'invoice_number', v_invoice_number,
    'total_paise', v_subtotal,
    'tax_paise', v_tax,
    'warranty_numbers', v_warranty_list
  );
END;
$$;

-- 8C. Order Fulfillment / Transition RPC (SECURITY INVOKER)
CREATE OR REPLACE FUNCTION public.transition_order_status(
  p_order_id uuid,
  p_next_status public.order_status,
  p_courier_name text DEFAULT NULL,
  p_tracking_awb text DEFAULT NULL,
  p_collect_payment_method public.payment_method DEFAULT NULL,
  p_payment_ref text DEFAULT NULL,
  p_note text DEFAULT NULL,
  p_invoice_prefix text DEFAULT 'INV',
  p_warranty_prefix text DEFAULT 'WRN'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_order public.orders%ROWTYPE;
  v_item RECORD;
  v_on_hand int;
  v_reserved int;
  v_avail int;
  v_sale_id uuid;
  v_sale_item_id uuid;
  v_invoice_number text;
  v_warranty_num text;
  v_unit_code text;
  v_imei_last4 text;
  v_clean_inv_prefix text;
  v_clean_wrn_prefix text;
  v_finalize_stock boolean := false;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;

  IF NOT private.has_branch_permission(v_order.branch_id, 'orders.manage') THEN
    RAISE EXCEPTION 'Missing orders.manage permission for order branch';
  END IF;

  -- Enforce fulfillment-aware state machine
  IF NOT (
    (v_order.status = 'pending_payment' AND p_next_status IN ('confirmed', 'packing', 'cancelled'))
    OR (v_order.status = 'confirmed' AND p_next_status IN ('packing', 'cancelled') AND v_order.fulfillment_type = 'delivery')
    OR (v_order.status = 'confirmed' AND p_next_status IN ('packing', 'ready_for_pickup', 'cancelled') AND v_order.fulfillment_type = 'pickup')
    OR (v_order.status = 'packing' AND p_next_status IN ('shipped', 'cancelled') AND v_order.fulfillment_type = 'delivery')
    OR (v_order.status = 'packing' AND p_next_status IN ('ready_for_pickup', 'cancelled') AND v_order.fulfillment_type = 'pickup')
    OR (v_order.status = 'ready_for_pickup' AND p_next_status IN ('delivered', 'cancelled') AND v_order.fulfillment_type = 'pickup')
    OR (v_order.status = 'shipped' AND p_next_status = 'delivered' AND v_order.fulfillment_type = 'delivery')
  ) THEN
    RAISE EXCEPTION 'Invalid order transition from % to % (%)', v_order.status, p_next_status, v_order.fulfillment_type;
  END IF;

  PERFORM set_config('app.in_inventory_rpc', '1', true);
  PERFORM set_config('app.in_commerce_rpc', '1', true);

  IF p_next_status = 'cancelled' THEN
    IF v_order.stock_finalized THEN
      RAISE EXCEPTION 'Cannot cancel an order whose stock has already been dispatched';
    END IF;
    FOR v_item IN SELECT * FROM public.order_items WHERE order_id = v_order.id ORDER BY variant_id LOOP
      SELECT on_hand_qty, reserved_qty INTO v_on_hand, v_reserved
      FROM public.inventory_balances
      WHERE branch_id = v_order.branch_id AND variant_id = v_item.variant_id
      FOR UPDATE;

      v_avail := COALESCE(v_on_hand, 0) - COALESCE(v_reserved, 0);
      UPDATE public.inventory_balances
      SET reserved_qty = GREATEST(0, reserved_qty - v_item.quantity)
      WHERE branch_id = v_order.branch_id AND variant_id = v_item.variant_id;

      IF v_item.device_unit_id IS NOT NULL THEN
        UPDATE public.device_units SET status = 'in_stock'
        WHERE id = v_item.device_unit_id AND status = 'reserved';
      END IF;

      INSERT INTO public.inventory_movements (
        organization_id, branch_id, variant_id, device_unit_id,
        movement_type, quantity_delta, before_qty, after_qty,
        reference_type, reference_id, note, actor_user_id
      ) VALUES (
        v_order.organization_id, v_order.branch_id, v_item.variant_id, v_item.device_unit_id,
        'order_release', v_item.quantity, v_avail, v_avail + v_item.quantity,
        'order', v_order.id::text, COALESCE(p_note, 'Cancelled ' || v_order.order_number), v_uid
      );
    END LOOP;

    UPDATE public.orders
    SET status = 'cancelled', cancelled_at = now(), notes = COALESCE(NULLIF(trim(p_note), ''), notes)
    WHERE id = v_order.id;

    RETURN jsonb_build_object('order_id', v_order.id, 'status', 'cancelled');
  END IF;

  v_finalize_stock := (NOT v_order.stock_finalized) AND p_next_status IN ('shipped', 'delivered');

  IF v_finalize_stock THEN
    FOR v_item IN SELECT * FROM public.order_items WHERE order_id = v_order.id ORDER BY variant_id LOOP
      SELECT on_hand_qty, reserved_qty INTO v_on_hand, v_reserved
      FROM public.inventory_balances
      WHERE branch_id = v_order.branch_id AND variant_id = v_item.variant_id
      FOR UPDATE;

      IF v_on_hand IS NULL OR v_on_hand < v_item.quantity OR v_reserved < v_item.quantity THEN
        RAISE EXCEPTION 'Inventory reservation mismatch while finalizing %', v_item.sku_snapshot;
      END IF;

      UPDATE public.inventory_balances
      SET on_hand_qty = v_on_hand - v_item.quantity,
          reserved_qty = v_reserved - v_item.quantity
      WHERE branch_id = v_order.branch_id AND variant_id = v_item.variant_id;

      IF v_item.device_unit_id IS NOT NULL THEN
        UPDATE public.device_units SET status = 'sold'
        WHERE id = v_item.device_unit_id AND status IN ('reserved', 'in_stock');
      END IF;

      INSERT INTO public.inventory_movements (
        organization_id, branch_id, variant_id, device_unit_id,
        movement_type, quantity_delta, before_qty, after_qty,
        reference_type, reference_id, note, actor_user_id
      ) VALUES (
        v_order.organization_id, v_order.branch_id, v_item.variant_id, v_item.device_unit_id,
        'sale_out', -v_item.quantity, v_on_hand, v_on_hand - v_item.quantity,
        'order', v_order.id::text, 'Dispatched ' || v_order.order_number, v_uid
      );
    END LOOP;
  END IF;

  IF p_next_status = 'delivered' THEN
    IF p_collect_payment_method IS NOT NULL AND v_order.payment_status <> 'paid' THEN
      INSERT INTO public.payments (
        organization_id, branch_id, customer_id, order_id,
        method, status, amount_paise, provider, provider_ref, recorded_by
      ) VALUES (
        v_order.organization_id, v_order.branch_id, v_order.customer_id, v_order.id,
        p_collect_payment_method, 'captured', v_order.total_paise, 'manual',
        NULLIF(trim(COALESCE(p_payment_ref, '')), ''), v_uid
      );
      UPDATE public.orders SET payment_status = 'paid' WHERE id = v_order.id;
    END IF;

    -- Issue sales invoice & warranties if not already created
    SELECT id INTO v_sale_id FROM public.sales WHERE order_id = v_order.id;
    IF v_sale_id IS NULL THEN
      v_clean_inv_prefix := COALESCE(NULLIF(upper(regexp_replace(COALESCE(p_invoice_prefix, 'INV'), '[^A-Z0-9]', '', 'g')), ''), 'INV');
      v_clean_wrn_prefix := COALESCE(NULLIF(upper(regexp_replace(COALESCE(p_warranty_prefix, 'WRN'), '[^A-Z0-9]', '', 'g')), ''), 'WRN');
      v_invoice_number := v_clean_inv_prefix || '-' || to_char(now(), 'YYMMDD') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', '') FROM 1 FOR 5));

      INSERT INTO public.sales (
        organization_id, branch_id, customer_id, order_id, invoice_number,
        cashier_user_id, status, subtotal_paise, discount_paise, tax_paise, total_paise, notes
      ) VALUES (
        v_order.organization_id, v_order.branch_id, v_order.customer_id, v_order.id, v_invoice_number,
        v_uid, 'completed', v_order.subtotal_paise, v_order.discount_paise, v_order.tax_paise, v_order.total_paise,
        'Generated from order ' || v_order.order_number
      )
      RETURNING id INTO v_sale_id;

      FOR v_item IN SELECT * FROM public.order_items WHERE order_id = v_order.id LOOP
        v_unit_code := NULL;
        v_imei_last4 := NULL;
        IF v_item.device_unit_id IS NOT NULL THEN
          SELECT unit_code, imei_last4 INTO v_unit_code, v_imei_last4
          FROM public.device_units WHERE id = v_item.device_unit_id;
        END IF;

        INSERT INTO public.sale_items (
          organization_id, sale_id, variant_id, device_unit_id,
          title_snapshot, sku_snapshot, unit_code_snapshot, imei_last4_snapshot,
          quantity, unit_price_paise, taxable_paise, gst_paise, gst_rate_bps,
          line_total_paise, warranty_months
        ) VALUES (
          v_order.organization_id, v_sale_id, v_item.variant_id, v_item.device_unit_id,
          v_item.title_snapshot, v_item.sku_snapshot, v_unit_code, v_imei_last4,
          v_item.quantity, v_item.unit_price_paise, v_item.taxable_paise, v_item.gst_paise, v_item.gst_rate_bps,
          v_item.line_total_paise, v_item.warranty_months
        )
        RETURNING id INTO v_sale_item_id;

        IF v_item.warranty_months > 0 THEN
          v_warranty_num := v_clean_wrn_prefix || '-' || upper(substring(replace(gen_random_uuid()::text, '-', '') FROM 1 FOR 8));
          INSERT INTO public.warranties (
            organization_id, branch_id, customer_id, warranty_number,
            source_type, sale_item_id, order_item_id, device_unit_id, variant_id,
            device_label, imei_last4, coverage_type,
            duration_months, starts_at, ends_at, terms_summary
          ) VALUES (
            v_order.organization_id, v_order.branch_id, v_order.customer_id, v_warranty_num,
            'order', v_sale_item_id, v_item.id, v_item.device_unit_id, v_item.variant_id,
            v_item.title_snapshot, v_imei_last4, 'retail_order',
            v_item.warranty_months, now(), now() + make_interval(months => v_item.warranty_months),
            v_item.warranty_months || '-month warranty covering hardware defects per store warranty terms.'
          );
        END IF;
      END LOOP;
    END IF;
  END IF;

  UPDATE public.orders
  SET status = p_next_status,
      stock_finalized = CASE WHEN v_finalize_stock THEN true ELSE stock_finalized END,
      courier_name = COALESCE(NULLIF(trim(COALESCE(p_courier_name, '')), ''), courier_name),
      tracking_awb = COALESCE(NULLIF(trim(COALESCE(p_tracking_awb, '')), ''), tracking_awb),
      fulfilled_at = CASE WHEN p_next_status = 'delivered' THEN now() ELSE fulfilled_at END,
      notes = COALESCE(NULLIF(trim(COALESCE(p_note, '')), ''), notes)
  WHERE id = v_order.id;

  RETURN jsonb_build_object('order_id', v_order.id, 'status', p_next_status, 'sale_id', v_sale_id);
END;
$$;

-- 8D. Refund RPC (SECURITY INVOKER)
CREATE OR REPLACE FUNCTION public.create_sale_refund(
  p_payment_id uuid,
  p_amount_paise bigint,
  p_method public.payment_method,
  p_reason text,
  p_provider_ref text DEFAULT NULL,
  p_restock_inventory boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_pay public.payments%ROWTYPE;
  v_already_refunded bigint;
  v_new_refunded bigint;
  v_refund_id uuid;
  v_sale_item RECORD;
  v_on_hand int;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;

  SELECT * INTO v_pay FROM public.payments WHERE id = p_payment_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Payment not found'; END IF;

  IF NOT private.has_branch_permission(v_pay.branch_id, 'finance.refund') THEN
    RAISE EXCEPTION 'Missing finance.refund permission for branch';
  END IF;

  IF v_pay.status NOT IN ('captured', 'partially_refunded') THEN
    RAISE EXCEPTION 'Only captured payments can be refunded';
  END IF;

  IF p_method NOT IN ('cash', 'upi', 'card', 'bank_transfer', 'online_gateway') THEN
    RAISE EXCEPTION 'Invalid refund method';
  END IF;

  SELECT COALESCE(SUM(amount_paise), 0) INTO v_already_refunded
  FROM public.refunds WHERE payment_id = v_pay.id;

  v_new_refunded := v_already_refunded + p_amount_paise;
  IF p_amount_paise <= 0 OR v_new_refunded > v_pay.amount_paise THEN
    RAISE EXCEPTION 'Refund exceeds remaining captured payment amount';
  END IF;

  PERFORM set_config('app.in_inventory_rpc', '1', true);
  PERFORM set_config('app.in_commerce_rpc', '1', true);

  INSERT INTO public.refunds (
    organization_id, branch_id, payment_id, order_id, sale_id,
    amount_paise, reason, method, provider_ref, restock_inventory, processed_by
  ) VALUES (
    v_pay.organization_id, v_pay.branch_id, v_pay.id, v_pay.order_id, v_pay.sale_id,
    p_amount_paise, trim(p_reason), p_method, NULLIF(trim(COALESCE(p_provider_ref, '')), ''),
    COALESCE(p_restock_inventory, false), v_uid
  )
  RETURNING id INTO v_refund_id;

  UPDATE public.payments
  SET status = CASE
    WHEN v_new_refunded = v_pay.amount_paise THEN 'refunded'::public.payment_status
    ELSE 'partially_refunded'::public.payment_status
  END
  WHERE id = v_pay.id;

  IF v_pay.sale_id IS NOT NULL THEN
    UPDATE public.sales
    SET status = CASE
      WHEN v_new_refunded = v_pay.amount_paise THEN 'refunded'::public.sale_status
      ELSE 'partially_refunded'::public.sale_status
    END
    WHERE id = v_pay.sale_id;
  END IF;

  IF p_restock_inventory AND v_pay.sale_id IS NOT NULL THEN
    FOR v_sale_item IN SELECT * FROM public.sale_items WHERE sale_id = v_pay.sale_id ORDER BY variant_id LOOP
      SELECT on_hand_qty INTO v_on_hand
      FROM public.inventory_balances
      WHERE branch_id = v_pay.branch_id AND variant_id = v_sale_item.variant_id
      FOR UPDATE;

      IF v_on_hand IS NOT NULL THEN
        UPDATE public.inventory_balances
        SET on_hand_qty = v_on_hand + v_sale_item.quantity
        WHERE branch_id = v_pay.branch_id AND variant_id = v_sale_item.variant_id;

        IF v_sale_item.device_unit_id IS NOT NULL THEN
          UPDATE public.device_units SET status = 'returned'
          WHERE id = v_sale_item.device_unit_id AND status = 'sold';
        END IF;

        INSERT INTO public.inventory_movements (
          organization_id, branch_id, variant_id, device_unit_id,
          movement_type, quantity_delta, before_qty, after_qty,
          reference_type, reference_id, note, actor_user_id
        ) VALUES (
          v_pay.organization_id, v_pay.branch_id, v_sale_item.variant_id, v_sale_item.device_unit_id,
          'return_in', v_sale_item.quantity, v_on_hand, v_on_hand + v_sale_item.quantity,
          'refund', v_refund_id::text, trim(p_reason), v_uid
        );
      END IF;
    END LOOP;
  END IF;

  RETURN jsonb_build_object('refund_id', v_refund_id, 'total_refunded_paise', v_new_refunded);
END;
$$;

-- 8E. Branch Customer Upsert Helper (SECURITY INVOKER)
CREATE OR REPLACE FUNCTION public.upsert_branch_customer(
  p_branch_id uuid,
  p_full_name text,
  p_phone text,
  p_email text DEFAULT NULL,
  p_gstin text DEFAULT NULL,
  p_notes text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  RETURN private.resolve_customer_for_branch(
    p_branch_id, p_full_name, p_phone, p_email, p_gstin, p_notes
  );
END;
$$;

REVOKE ALL ON FUNCTION public.complete_pos_sale(uuid, text, text, text, text, jsonb, jsonb, text, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.transition_order_status(uuid, public.order_status, text, text, public.payment_method, text, text, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.create_sale_refund(uuid, bigint, public.payment_method, text, text, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.upsert_branch_customer(uuid, text, text, text, text, text) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.complete_pos_sale(uuid, text, text, text, text, jsonb, jsonb, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.transition_order_status(uuid, public.order_status, text, text, public.payment_method, text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_sale_refund(uuid, bigint, public.payment_method, text, text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_branch_customer(uuid, text, text, text, text, text) TO authenticated;
