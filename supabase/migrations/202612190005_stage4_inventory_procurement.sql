-- ============================================================================
-- Stage 4: Inventory, Serialized Device Units, Procurement & Stock Transfers
-- ============================================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'device_condition_grade' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.device_condition_grade AS ENUM ('A+', 'A', 'B', 'C');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'device_unit_status' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.device_unit_status AS ENUM (
      'in_stock', 'reserved', 'sold', 'in_transfer', 'quarantined', 'returned'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'purchase_order_status' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.purchase_order_status AS ENUM (
      'draft', 'ordered', 'partially_received', 'received', 'cancelled'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'inventory_movement_type' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.inventory_movement_type AS ENUM (
      'purchase_in', 'sale_out', 'order_reserve', 'order_release',
      'transfer_out', 'transfer_in', 'exchange_in', 'adjustment', 'return_in'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'stock_transfer_status' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.stock_transfer_status AS ENUM (
      'requested', 'approved', 'in_transit', 'received', 'rejected', 'cancelled'
    );
  END IF;
END $$;

-- 1. Suppliers & Purchase Orders
CREATE TABLE IF NOT EXISTS public.suppliers (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  contact_name text,
  phone text,
  email text,
  gstin text,
  address text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS suppliers_org_idx ON public.suppliers (organization_id);

CREATE TABLE IF NOT EXISTS public.purchase_orders (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  supplier_id uuid NOT NULL REFERENCES public.suppliers(id) ON DELETE RESTRICT,
  po_number text NOT NULL,
  status public.purchase_order_status NOT NULL DEFAULT 'ordered',
  notes text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  expected_at timestamptz,
  received_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT purchase_orders_org_num_uq UNIQUE (organization_id, po_number)
);

CREATE INDEX IF NOT EXISTS purchase_orders_org_idx ON public.purchase_orders (organization_id);
CREATE INDEX IF NOT EXISTS purchase_orders_branch_idx ON public.purchase_orders (branch_id);
CREATE INDEX IF NOT EXISTS purchase_orders_supplier_idx ON public.purchase_orders (supplier_id);
CREATE INDEX IF NOT EXISTS purchase_orders_created_by_idx ON public.purchase_orders (created_by) WHERE created_by IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.purchase_items (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  purchase_order_id uuid NOT NULL REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
  variant_id uuid NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  ordered_qty int NOT NULL,
  received_qty int NOT NULL DEFAULT 0,
  unit_cost_paise bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT purchase_items_qty_chk CHECK (ordered_qty > 0 AND received_qty >= 0 AND received_qty <= ordered_qty),
  CONSTRAINT purchase_items_cost_chk CHECK (unit_cost_paise >= 0)
);

CREATE INDEX IF NOT EXISTS purchase_items_org_idx ON public.purchase_items (organization_id);
CREATE INDEX IF NOT EXISTS purchase_items_po_idx ON public.purchase_items (purchase_order_id);
CREATE INDEX IF NOT EXISTS purchase_items_variant_idx ON public.purchase_items (variant_id);

-- 2. Physical Device Units (Public-Safe Attributes; IMEI & Cost Strictly Isolated)
CREATE TABLE IF NOT EXISTS public.device_units (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  variant_id uuid NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  purchase_item_id uuid REFERENCES public.purchase_items(id) ON DELETE SET NULL,
  unit_code text NOT NULL,
  imei_last4 text,
  condition_type public.device_condition_type NOT NULL DEFAULT 'new',
  condition_grade public.device_condition_grade,
  battery_health_verified boolean NOT NULL DEFAULT false,
  battery_health_pct int,
  screen_condition text,
  body_condition text,
  accessories_included jsonb NOT NULL DEFAULT '[]'::jsonb,
  warranty_months int NOT NULL DEFAULT 12,
  selling_price_paise bigint,
  status public.device_unit_status NOT NULL DEFAULT 'in_stock',
  is_listed_online boolean NOT NULL DEFAULT true,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT device_units_org_code_uq UNIQUE (organization_id, unit_code),
  CONSTRAINT device_units_battery_verified_chk CHECK (
    battery_health_pct IS NULL
    OR (battery_health_verified = true AND battery_health_pct BETWEEN 1 AND 100)
  ),
  CONSTRAINT device_units_price_chk CHECK (selling_price_paise IS NULL OR selling_price_paise >= 0),
  CONSTRAINT device_units_warranty_chk CHECK (warranty_months >= 0),
  CONSTRAINT device_units_imei_last4_chk CHECK (imei_last4 IS NULL OR char_length(imei_last4) = 4)
);

CREATE INDEX IF NOT EXISTS device_units_org_idx ON public.device_units (organization_id);
CREATE INDEX IF NOT EXISTS device_units_branch_status_idx ON public.device_units (branch_id, status);
CREATE INDEX IF NOT EXISTS device_units_variant_status_idx ON public.device_units (variant_id, status);
CREATE INDEX IF NOT EXISTS device_units_purchase_item_idx ON public.device_units (purchase_item_id) WHERE purchase_item_id IS NOT NULL;

-- Isolated table for sensitive IMEI / Serial identifiers
CREATE TABLE IF NOT EXISTS public.device_unit_identifiers (
  device_unit_id uuid PRIMARY KEY REFERENCES public.device_units(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  imei_1 text NOT NULL,
  imei_2 text,
  serial_number text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT device_unit_identifiers_org_imei1_uq UNIQUE (organization_id, imei_1)
);

CREATE INDEX IF NOT EXISTS device_unit_identifiers_org_idx ON public.device_unit_identifiers (organization_id);
CREATE INDEX IF NOT EXISTS device_unit_identifiers_branch_idx ON public.device_unit_identifiers (branch_id);

-- Isolated table for supplier / purchase cost per physical unit
CREATE TABLE IF NOT EXISTS public.device_unit_costs (
  device_unit_id uuid PRIMARY KEY REFERENCES public.device_units(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  supplier_id uuid REFERENCES public.suppliers(id) ON DELETE SET NULL,
  purchase_price_paise bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT device_unit_costs_price_chk CHECK (purchase_price_paise >= 0)
);

CREATE INDEX IF NOT EXISTS device_unit_costs_org_idx ON public.device_unit_costs (organization_id);
CREATE INDEX IF NOT EXISTS device_unit_costs_branch_idx ON public.device_unit_costs (branch_id);
CREATE INDEX IF NOT EXISTS device_unit_costs_supplier_idx ON public.device_unit_costs (supplier_id) WHERE supplier_id IS NOT NULL;

-- Allow product_images to attach to individual physical device_units
ALTER TABLE public.product_images
  ADD COLUMN IF NOT EXISTS device_unit_id uuid REFERENCES public.device_units(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS product_images_unit_idx
  ON public.product_images (device_unit_id)
  WHERE device_unit_id IS NOT NULL;

-- 3. Inventory Balances & Append-Only Movements
CREATE TABLE IF NOT EXISTS public.inventory_balances (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  variant_id uuid NOT NULL REFERENCES public.product_variants(id) ON DELETE CASCADE,
  on_hand_qty int NOT NULL DEFAULT 0,
  reserved_qty int NOT NULL DEFAULT 0,
  low_stock_threshold int NOT NULL DEFAULT 2,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT inventory_balances_branch_var_uq UNIQUE (branch_id, variant_id),
  CONSTRAINT inventory_balances_qty_chk CHECK (on_hand_qty >= 0 AND reserved_qty >= 0 AND reserved_qty <= on_hand_qty),
  CONSTRAINT inventory_balances_threshold_chk CHECK (low_stock_threshold >= 0)
);

CREATE INDEX IF NOT EXISTS inventory_balances_org_idx ON public.inventory_balances (organization_id);
CREATE INDEX IF NOT EXISTS inventory_balances_variant_idx ON public.inventory_balances (variant_id);

CREATE TABLE IF NOT EXISTS public.inventory_movements (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  variant_id uuid NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  device_unit_id uuid REFERENCES public.device_units(id) ON DELETE SET NULL,
  movement_type public.inventory_movement_type NOT NULL,
  quantity_delta int NOT NULL,
  before_qty int NOT NULL,
  after_qty int NOT NULL,
  unit_cost_paise bigint,
  reference_type text NOT NULL,
  reference_id text NOT NULL,
  note text,
  actor_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT inventory_movements_delta_chk CHECK (quantity_delta <> 0)
);

CREATE INDEX IF NOT EXISTS inventory_movements_org_idx ON public.inventory_movements (organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS inventory_movements_branch_idx ON public.inventory_movements (branch_id, created_at DESC);
CREATE INDEX IF NOT EXISTS inventory_movements_variant_idx ON public.inventory_movements (variant_id);
CREATE INDEX IF NOT EXISTS inventory_movements_unit_idx ON public.inventory_movements (device_unit_id) WHERE device_unit_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS inventory_movements_actor_idx ON public.inventory_movements (actor_user_id) WHERE actor_user_id IS NOT NULL;

DROP TRIGGER IF EXISTS trg_inventory_movements_immutable ON public.inventory_movements;
CREATE TRIGGER trg_inventory_movements_immutable
  BEFORE UPDATE OR DELETE ON public.inventory_movements
  FOR EACH ROW EXECUTE FUNCTION private.prevent_ledger_mutation();

-- 4. Inter-Branch Stock Transfers
CREATE TABLE IF NOT EXISTS public.stock_transfers (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  transfer_code text NOT NULL,
  from_branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  to_branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  status public.stock_transfer_status NOT NULL DEFAULT 'requested',
  notes text,
  requested_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  dispatched_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  received_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  requested_at timestamptz NOT NULL DEFAULT now(),
  approved_at timestamptz,
  dispatched_at timestamptz,
  received_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT stock_transfers_org_code_uq UNIQUE (organization_id, transfer_code),
  CONSTRAINT stock_transfers_distinct_branches_chk CHECK (from_branch_id <> to_branch_id)
);

CREATE INDEX IF NOT EXISTS stock_transfers_org_idx ON public.stock_transfers (organization_id, requested_at DESC);
CREATE INDEX IF NOT EXISTS stock_transfers_from_idx ON public.stock_transfers (from_branch_id);
CREATE INDEX IF NOT EXISTS stock_transfers_to_idx ON public.stock_transfers (to_branch_id);
CREATE INDEX IF NOT EXISTS stock_transfers_req_by_idx ON public.stock_transfers (requested_by) WHERE requested_by IS NOT NULL;
CREATE INDEX IF NOT EXISTS stock_transfers_app_by_idx ON public.stock_transfers (approved_by) WHERE approved_by IS NOT NULL;
CREATE INDEX IF NOT EXISTS stock_transfers_disp_by_idx ON public.stock_transfers (dispatched_by) WHERE dispatched_by IS NOT NULL;
CREATE INDEX IF NOT EXISTS stock_transfers_rec_by_idx ON public.stock_transfers (received_by) WHERE received_by IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.stock_transfer_items (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  transfer_id uuid NOT NULL REFERENCES public.stock_transfers(id) ON DELETE CASCADE,
  variant_id uuid NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  device_unit_id uuid REFERENCES public.device_units(id) ON DELETE RESTRICT,
  quantity int NOT NULL DEFAULT 1,
  CONSTRAINT stock_transfer_items_qty_chk CHECK (quantity > 0)
);

CREATE INDEX IF NOT EXISTS stock_transfer_items_transfer_idx ON public.stock_transfer_items (transfer_id);
CREATE INDEX IF NOT EXISTS stock_transfer_items_variant_idx ON public.stock_transfer_items (variant_id);
CREATE INDEX IF NOT EXISTS stock_transfer_items_unit_idx ON public.stock_transfer_items (device_unit_id) WHERE device_unit_id IS NOT NULL;

-- Triggers
DROP TRIGGER IF EXISTS trg_suppliers_updated_at ON public.suppliers;
CREATE TRIGGER trg_suppliers_updated_at BEFORE UPDATE ON public.suppliers FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_purchase_orders_updated_at ON public.purchase_orders;
CREATE TRIGGER trg_purchase_orders_updated_at BEFORE UPDATE ON public.purchase_orders FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_purchase_items_updated_at ON public.purchase_items;
CREATE TRIGGER trg_purchase_items_updated_at BEFORE UPDATE ON public.purchase_items FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_device_units_updated_at ON public.device_units;
CREATE TRIGGER trg_device_units_updated_at BEFORE UPDATE ON public.device_units FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_inventory_balances_updated_at ON public.inventory_balances;
CREATE TRIGGER trg_inventory_balances_updated_at BEFORE UPDATE ON public.inventory_balances FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_stock_transfers_updated_at ON public.stock_transfers;
CREATE TRIGGER trg_stock_transfers_updated_at BEFORE UPDATE ON public.stock_transfers FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_audit_device_units ON public.device_units;
CREATE TRIGGER trg_audit_device_units AFTER INSERT OR UPDATE OR DELETE ON public.device_units FOR EACH ROW EXECUTE FUNCTION private.log_audit_event();

DROP TRIGGER IF EXISTS trg_audit_stock_transfers ON public.stock_transfers;
CREATE TRIGGER trg_audit_stock_transfers AFTER INSERT OR UPDATE OR DELETE ON public.stock_transfers FOR EACH ROW EXECUTE FUNCTION private.log_audit_event();

-- 5. RLS & Least-Privilege Grants
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers FORCE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_orders FORCE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_items FORCE ROW LEVEL SECURITY;
ALTER TABLE public.device_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.device_units FORCE ROW LEVEL SECURITY;
ALTER TABLE public.device_unit_identifiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.device_unit_identifiers FORCE ROW LEVEL SECURITY;
ALTER TABLE public.device_unit_costs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.device_unit_costs FORCE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_balances FORCE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_movements FORCE ROW LEVEL SECURITY;
ALTER TABLE public.stock_transfers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_transfers FORCE ROW LEVEL SECURITY;
ALTER TABLE public.stock_transfer_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_transfer_items FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.suppliers, public.purchase_orders, public.purchase_items,
  public.device_units, public.device_unit_identifiers, public.device_unit_costs,
  public.inventory_balances, public.inventory_movements,
  public.stock_transfers, public.stock_transfer_items
  FROM PUBLIC, anon, authenticated;

-- Public storefront can ONLY read safe stock balances & public used device showcase (no IMEIs, no costs)
GRANT SELECT (id, branch_id, variant_id, on_hand_qty, reserved_qty) ON public.inventory_balances TO anon;
GRANT SELECT (
  id, organization_id, branch_id, variant_id, unit_code, condition_type,
  condition_grade, battery_health_verified, battery_health_pct,
  screen_condition, body_condition, accessories_included,
  warranty_months, selling_price_paise, status, is_listed_online
) ON public.device_units TO anon;

GRANT SELECT, INSERT, UPDATE ON public.suppliers, public.purchase_orders, public.purchase_items TO authenticated;
GRANT SELECT ON public.device_units, public.device_unit_identifiers, public.device_unit_costs,
  public.inventory_balances, public.inventory_movements,
  public.stock_transfers, public.stock_transfer_items TO authenticated;

-- Suppliers policies
CREATE POLICY suppliers_select ON public.suppliers
  FOR SELECT TO authenticated
  USING ((SELECT private.has_org_or_branch_permission(organization_id, 'purchases.manage'))
    OR (SELECT private.has_org_or_branch_permission(organization_id, 'inventory.view_cost')));

CREATE POLICY suppliers_insert ON public.suppliers
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.has_org_or_branch_permission(organization_id, 'purchases.manage')));

CREATE POLICY suppliers_update ON public.suppliers
  FOR UPDATE TO authenticated
  USING ((SELECT private.has_org_or_branch_permission(organization_id, 'purchases.manage')))
  WITH CHECK ((SELECT private.has_org_or_branch_permission(organization_id, 'purchases.manage')));

-- Purchase orders & items policies (branch-scoped)
CREATE POLICY purchase_orders_select ON public.purchase_orders
  FOR SELECT TO authenticated
  USING (
    (SELECT private.has_branch_permission(branch_id, 'purchases.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.view_cost'))
  );

CREATE POLICY purchase_orders_insert ON public.purchase_orders
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.has_branch_permission(branch_id, 'purchases.manage')));

CREATE POLICY purchase_orders_update ON public.purchase_orders
  FOR UPDATE TO authenticated
  USING ((SELECT private.has_branch_permission(branch_id, 'purchases.manage')))
  WITH CHECK ((SELECT private.has_branch_permission(branch_id, 'purchases.manage')));

CREATE POLICY purchase_items_select ON public.purchase_items
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.purchase_orders po
      WHERE po.id = purchase_order_id
        AND (
          (SELECT private.has_branch_permission(po.branch_id, 'purchases.manage'))
          OR (SELECT private.has_branch_permission(po.branch_id, 'inventory.view_cost'))
        )
    )
  );

CREATE POLICY purchase_items_insert ON public.purchase_items
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.purchase_orders po
      WHERE po.id = purchase_order_id
        AND (SELECT private.has_branch_permission(po.branch_id, 'purchases.manage'))
    )
  );

CREATE POLICY purchase_items_update ON public.purchase_items
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.purchase_orders po
      WHERE po.id = purchase_order_id
        AND (SELECT private.has_branch_permission(po.branch_id, 'purchases.manage'))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.purchase_orders po
      WHERE po.id = purchase_order_id
        AND (SELECT private.has_branch_permission(po.branch_id, 'purchases.manage'))
    )
  );

-- Device units policies (strictly non-sensitive columns; public sees only listed in-stock units)
CREATE POLICY device_units_anon_select ON public.device_units
  FOR SELECT TO anon
  USING (
    status = 'in_stock'
    AND is_listed_online = true
    AND EXISTS (
      SELECT 1 FROM public.branches b
      WHERE b.id = branch_id AND b.is_active = true AND b.is_warehouse = false
    )
  );

CREATE POLICY device_units_auth_select ON public.device_units
  FOR SELECT TO authenticated
  USING (
    (
      status = 'in_stock'
      AND is_listed_online = true
      AND EXISTS (
        SELECT 1 FROM public.branches b
        WHERE b.id = branch_id AND b.is_active = true AND b.is_warehouse = false
      )
    )
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.read'))
  );

-- Sensitive IMEI & cost tables (zero anon access; branch-permission gated)
CREATE POLICY device_unit_identifiers_select ON public.device_unit_identifiers
  FOR SELECT TO authenticated
  USING ((SELECT private.has_branch_permission(branch_id, 'inventory.view_imei')));

CREATE POLICY device_unit_costs_select ON public.device_unit_costs
  FOR SELECT TO authenticated
  USING ((SELECT private.has_branch_permission(branch_id, 'inventory.view_cost')));

-- Inventory balances & movements
CREATE POLICY inventory_balances_anon_select ON public.inventory_balances
  FOR SELECT TO anon
  USING (
    on_hand_qty > reserved_qty
    AND EXISTS (
      SELECT 1 FROM public.branches b
      WHERE b.id = branch_id AND b.is_active = true AND b.is_warehouse = false
    )
  );

CREATE POLICY inventory_balances_auth_select ON public.inventory_balances
  FOR SELECT TO authenticated
  USING (
    (
      on_hand_qty > reserved_qty
      AND EXISTS (
        SELECT 1 FROM public.branches b
        WHERE b.id = branch_id AND b.is_active = true AND b.is_warehouse = false
      )
    )
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.read'))
  );

CREATE POLICY inventory_movements_select ON public.inventory_movements
  FOR SELECT TO authenticated
  USING ((SELECT private.has_branch_permission(branch_id, 'inventory.read')));

-- Stock transfers & items
CREATE POLICY stock_transfers_select ON public.stock_transfers
  FOR SELECT TO authenticated
  USING (
    (SELECT private.has_branch_permission(from_branch_id, 'inventory.read'))
    OR (SELECT private.has_branch_permission(to_branch_id, 'inventory.read'))
  );

CREATE POLICY stock_transfer_items_select ON public.stock_transfer_items
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.stock_transfers st
      WHERE st.id = transfer_id
        AND (
          (SELECT private.has_branch_permission(st.from_branch_id, 'inventory.read'))
          OR (SELECT private.has_branch_permission(st.to_branch_id, 'inventory.read'))
        )
    )
  );

-- 6. Public Storefront Views (security_invoker = true)
CREATE OR REPLACE VIEW public.storefront_branch_stock_v
WITH (security_invoker = true) AS
SELECT
  ib.branch_id,
  ib.variant_id,
  (ib.on_hand_qty - ib.reserved_qty) AS available_qty
FROM public.inventory_balances ib
JOIN public.branches b ON b.id = ib.branch_id
WHERE b.is_active = true
  AND b.is_warehouse = false
  AND (ib.on_hand_qty - ib.reserved_qty) > 0;

CREATE OR REPLACE VIEW public.storefront_used_units_v
WITH (security_invoker = true) AS
SELECT
  du.id,
  du.unit_code,
  du.branch_id,
  du.variant_id,
  du.condition_type,
  du.condition_grade,
  du.battery_health_verified,
  du.battery_health_pct,
  du.screen_condition,
  du.body_condition,
  du.accessories_included,
  du.warranty_months,
  du.selling_price_paise
FROM public.device_units du
JOIN public.branches b ON b.id = du.branch_id
WHERE du.status = 'in_stock'
  AND du.is_listed_online = true
  AND du.condition_type IN ('refurbished', 'pre_owned')
  AND b.is_active = true
  AND b.is_warehouse = false;

GRANT SELECT ON public.storefront_branch_stock_v, public.storefront_used_units_v TO anon, authenticated;

-- 7. Atomic Transactional Inventory & Transfer RPCs (Authenticated Only)
CREATE OR REPLACE FUNCTION public.receive_purchase_item(
  p_purchase_item_id uuid,
  p_receive_qty int,
  p_imei_1 text DEFAULT NULL,
  p_imei_2 text DEFAULT NULL,
  p_serial_number text DEFAULT NULL,
  p_condition_grade public.device_condition_grade DEFAULT NULL,
  p_battery_verified boolean DEFAULT false,
  p_battery_pct int DEFAULT NULL,
  p_screen_condition text DEFAULT NULL,
  p_body_condition text DEFAULT NULL,
  p_selling_price_paise bigint DEFAULT NULL,
  p_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_pi public.purchase_items%ROWTYPE;
  v_po public.purchase_orders%ROWTYPE;
  v_var public.product_variants%ROWTYPE;
  v_before int;
  v_after int;
  v_unit_id uuid;
  v_unit_code text;
  v_all_received boolean;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_pi FROM public.purchase_items WHERE id = p_purchase_item_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Purchase item not found'; END IF;

  SELECT * INTO v_po FROM public.purchase_orders WHERE id = v_pi.purchase_order_id FOR UPDATE;
  IF v_po.status = 'cancelled' THEN RAISE EXCEPTION 'Cannot receive a cancelled purchase order'; END IF;

  IF NOT private.has_branch_permission(v_po.branch_id, 'purchases.manage') THEN
    RAISE EXCEPTION 'Permission denied for branch purchase receipt';
  END IF;

  SELECT * INTO v_var FROM public.product_variants WHERE id = v_pi.variant_id;
  IF p_receive_qty <= 0 OR (v_pi.received_qty + p_receive_qty) > v_pi.ordered_qty THEN
    RAISE EXCEPTION 'Invalid receive quantity';
  END IF;

  IF v_var.is_serialized THEN
    IF p_receive_qty <> 1 OR NULLIF(trim(COALESCE(p_imei_1, '')), '') IS NULL THEN
      RAISE EXCEPTION 'Serialized devices must be received 1 unit at a time with IMEI-1';
    END IF;

    v_unit_code := 'UNT-' || upper(substring(replace(private.uuid_generate_v7()::text, '-', '') FROM 17 FOR 8));

    INSERT INTO public.device_units (
      organization_id, branch_id, variant_id, purchase_item_id, unit_code,
      imei_last4, condition_type, condition_grade, battery_health_verified,
      battery_health_pct, screen_condition, body_condition, warranty_months,
      selling_price_paise, status, is_listed_online, notes
    ) VALUES (
      v_po.organization_id, v_po.branch_id, v_pi.variant_id, v_pi.id, v_unit_code,
      right(trim(p_imei_1), 4), v_var.condition_type, p_condition_grade,
      COALESCE(p_battery_verified, false),
      CASE WHEN COALESCE(p_battery_verified, false) THEN p_battery_pct ELSE NULL END,
      NULLIF(trim(p_screen_condition), ''), NULLIF(trim(p_body_condition), ''),
      v_var.warranty_months, p_selling_price_paise, 'in_stock', true, NULLIF(trim(p_note), '')
    )
    RETURNING id INTO v_unit_id;

    INSERT INTO public.device_unit_identifiers (
      device_unit_id, organization_id, branch_id, imei_1, imei_2, serial_number
    ) VALUES (
      v_unit_id, v_po.organization_id, v_po.branch_id, trim(p_imei_1),
      NULLIF(trim(p_imei_2), ''), NULLIF(trim(p_serial_number), '')
    );

    INSERT INTO public.device_unit_costs (
      device_unit_id, organization_id, branch_id, supplier_id, purchase_price_paise
    ) VALUES (
      v_unit_id, v_po.organization_id, v_po.branch_id, v_po.supplier_id, v_pi.unit_cost_paise
    );
  END IF;

  INSERT INTO public.inventory_balances (organization_id, branch_id, variant_id, on_hand_qty)
  VALUES (v_po.organization_id, v_po.branch_id, v_pi.variant_id, 0)
  ON CONFLICT (branch_id, variant_id) DO NOTHING;

  SELECT on_hand_qty INTO v_before
  FROM public.inventory_balances
  WHERE branch_id = v_po.branch_id AND variant_id = v_pi.variant_id
  FOR UPDATE;

  v_after := v_before + p_receive_qty;

  UPDATE public.inventory_balances
  SET on_hand_qty = v_after
  WHERE branch_id = v_po.branch_id AND variant_id = v_pi.variant_id;

  INSERT INTO public.inventory_movements (
    organization_id, branch_id, variant_id, device_unit_id,
    movement_type, quantity_delta, before_qty, after_qty,
    unit_cost_paise, reference_type, reference_id, note, actor_user_id
  ) VALUES (
    v_po.organization_id, v_po.branch_id, v_pi.variant_id, v_unit_id,
    'purchase_in', p_receive_qty, v_before, v_after,
    v_pi.unit_cost_paise, 'purchase_order', v_po.id::text, p_note, v_uid
  );

  UPDATE public.purchase_items
  SET received_qty = received_qty + p_receive_qty
  WHERE id = v_pi.id;

  SELECT bool_and(received_qty = ordered_qty) INTO v_all_received
  FROM public.purchase_items
  WHERE purchase_order_id = v_po.id;

  UPDATE public.purchase_orders
  SET status = CASE WHEN v_all_received THEN 'received'::public.purchase_order_status ELSE 'partially_received'::public.purchase_order_status END,
      received_at = CASE WHEN v_all_received THEN now() ELSE received_at END
  WHERE id = v_po.id;

  RETURN jsonb_build_object('unit_id', v_unit_id, 'unit_code', v_unit_code, 'after_qty', v_after);
END;
$$;

CREATE OR REPLACE FUNCTION public.adjust_branch_inventory(
  p_branch_id uuid,
  p_variant_id uuid,
  p_quantity_delta int,
  p_note text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_org_id uuid;
  v_before int;
  v_after int;
  v_reserved int;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF NOT private.has_branch_permission(p_branch_id, 'inventory.adjust') THEN
    RAISE EXCEPTION 'Permission denied for inventory adjustment';
  END IF;
  IF p_quantity_delta = 0 OR NULLIF(trim(COALESCE(p_note, '')), '') IS NULL THEN
    RAISE EXCEPTION 'Non-zero quantity delta and reason note are required';
  END IF;

  SELECT organization_id INTO v_org_id FROM public.branches WHERE id = p_branch_id;
  IF v_org_id IS NULL THEN RAISE EXCEPTION 'Branch not found'; END IF;

  INSERT INTO public.inventory_balances (organization_id, branch_id, variant_id, on_hand_qty)
  VALUES (v_org_id, p_branch_id, p_variant_id, 0)
  ON CONFLICT (branch_id, variant_id) DO NOTHING;

  SELECT on_hand_qty, reserved_qty INTO v_before, v_reserved
  FROM public.inventory_balances
  WHERE branch_id = p_branch_id AND variant_id = p_variant_id
  FOR UPDATE;

  v_after := v_before + p_quantity_delta;
  IF v_after < v_reserved THEN
    RAISE EXCEPTION 'Cannot reduce on-hand stock (%) below reserved quantity (%)', v_after, v_reserved;
  END IF;

  UPDATE public.inventory_balances
  SET on_hand_qty = v_after
  WHERE branch_id = p_branch_id AND variant_id = p_variant_id;

  INSERT INTO public.inventory_movements (
    organization_id, branch_id, variant_id, movement_type,
    quantity_delta, before_qty, after_qty, reference_type, reference_id, note, actor_user_id
  ) VALUES (
    v_org_id, p_branch_id, p_variant_id, 'adjustment',
    p_quantity_delta, v_before, v_after, 'manual_adjustment', p_branch_id::text, trim(p_note), v_uid
  );

  RETURN jsonb_build_object('before_qty', v_before, 'after_qty', v_after);
END;
$$;

CREATE OR REPLACE FUNCTION public.create_stock_transfer(
  p_from_branch_id uuid,
  p_to_branch_id uuid,
  p_variant_id uuid,
  p_quantity int,
  p_device_unit_id uuid DEFAULT NULL,
  p_notes text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_org_id uuid;
  v_to_org_id uuid;
  v_transfer_id uuid;
  v_code text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF NOT (
    private.has_branch_permission(p_from_branch_id, 'transfers.request')
    OR private.has_branch_permission(p_to_branch_id, 'transfers.request')
  ) THEN
    RAISE EXCEPTION 'Permission denied to request transfer';
  END IF;

  SELECT organization_id INTO v_org_id FROM public.branches WHERE id = p_from_branch_id;
  SELECT organization_id INTO v_to_org_id FROM public.branches WHERE id = p_to_branch_id;
  IF v_org_id IS NULL OR v_org_id <> v_to_org_id THEN
    RAISE EXCEPTION 'Transfers must be between active branches of the same organization';
  END IF;

  IF p_device_unit_id IS NOT NULL AND p_quantity <> 1 THEN
    RAISE EXCEPTION 'Serialized unit transfers must have quantity = 1';
  END IF;

  v_code := 'TRF-' || upper(substring(replace(private.uuid_generate_v7()::text, '-', '') FROM 17 FOR 8));

  INSERT INTO public.stock_transfers (
    organization_id, transfer_code, from_branch_id, to_branch_id, status, notes, requested_by
  ) VALUES (
    v_org_id, v_code, p_from_branch_id, p_to_branch_id, 'requested', NULLIF(trim(p_notes), ''), v_uid
  )
  RETURNING id INTO v_transfer_id;

  INSERT INTO public.stock_transfer_items (transfer_id, variant_id, device_unit_id, quantity)
  VALUES (v_transfer_id, p_variant_id, p_device_unit_id, p_quantity);

  RETURN v_transfer_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.transition_stock_transfer(
  p_transfer_id uuid,
  p_action text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_st public.stock_transfers%ROWTYPE;
  v_item RECORD;
  v_before int;
  v_after int;
  v_reserved int;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;

  SELECT * INTO v_st FROM public.stock_transfers WHERE id = p_transfer_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Transfer not found'; END IF;

  IF p_action = 'approve' THEN
    IF v_st.status <> 'requested' THEN RAISE EXCEPTION 'Transfer must be requested before approval'; END IF;
    IF NOT (
      private.has_branch_permission(v_st.from_branch_id, 'transfers.approve')
      OR private.has_branch_permission(v_st.to_branch_id, 'transfers.approve')
    ) THEN
      RAISE EXCEPTION 'Permission denied to approve transfer';
    END IF;
    UPDATE public.stock_transfers SET status = 'approved', approved_by = v_uid, approved_at = now() WHERE id = v_st.id;
    RETURN jsonb_build_object('status', 'approved');

  ELSIF p_action = 'reject' THEN
    IF v_st.status NOT IN ('requested', 'approved') THEN RAISE EXCEPTION 'Cannot reject transfer in current state'; END IF;
    IF NOT (
      private.has_branch_permission(v_st.from_branch_id, 'transfers.approve')
      OR private.has_branch_permission(v_st.to_branch_id, 'transfers.approve')
    ) THEN
      RAISE EXCEPTION 'Permission denied to reject transfer';
    END IF;
    UPDATE public.stock_transfers SET status = 'rejected', approved_by = v_uid WHERE id = v_st.id;
    RETURN jsonb_build_object('status', 'rejected');

  ELSIF p_action = 'dispatch' THEN
    IF v_st.status <> 'approved' THEN RAISE EXCEPTION 'Transfer must be approved before dispatch'; END IF;
    IF NOT private.has_branch_permission(v_st.from_branch_id, 'transfers.execute') THEN
      RAISE EXCEPTION 'Permission denied to dispatch from source branch';
    END IF;

    FOR v_item IN SELECT * FROM public.stock_transfer_items WHERE transfer_id = v_st.id LOOP
      IF v_item.device_unit_id IS NOT NULL THEN
        UPDATE public.device_units
        SET status = 'in_transfer'
        WHERE id = v_item.device_unit_id AND branch_id = v_st.from_branch_id AND status = 'in_stock';
        IF NOT FOUND THEN RAISE EXCEPTION 'Serialized device unit is unavailable at source branch'; END IF;
      END IF;

      SELECT on_hand_qty, reserved_qty INTO v_before, v_reserved
      FROM public.inventory_balances
      WHERE branch_id = v_st.from_branch_id AND variant_id = v_item.variant_id
      FOR UPDATE;

      IF v_before IS NULL OR (v_before - v_reserved) < v_item.quantity THEN
        RAISE EXCEPTION 'Insufficient available stock at source branch';
      END IF;

      v_after := v_before - v_item.quantity;
      UPDATE public.inventory_balances
      SET on_hand_qty = v_after
      WHERE branch_id = v_st.from_branch_id AND variant_id = v_item.variant_id;

      INSERT INTO public.inventory_movements (
        organization_id, branch_id, variant_id, device_unit_id,
        movement_type, quantity_delta, before_qty, after_qty,
        reference_type, reference_id, note, actor_user_id
      ) VALUES (
        v_st.organization_id, v_st.from_branch_id, v_item.variant_id, v_item.device_unit_id,
        'transfer_out', -v_item.quantity, v_before, v_after,
        'stock_transfer', v_st.id::text, v_st.transfer_code, v_uid
      );
    END LOOP;

    UPDATE public.stock_transfers SET status = 'in_transit', dispatched_by = v_uid, dispatched_at = now() WHERE id = v_st.id;
    RETURN jsonb_build_object('status', 'in_transit');

  ELSIF p_action = 'receive' THEN
    IF v_st.status <> 'in_transit' THEN RAISE EXCEPTION 'Transfer must be in transit before receipt'; END IF;
    IF NOT private.has_branch_permission(v_st.to_branch_id, 'transfers.execute') THEN
      RAISE EXCEPTION 'Permission denied to receive at destination branch';
    END IF;

    FOR v_item IN SELECT * FROM public.stock_transfer_items WHERE transfer_id = v_st.id LOOP
      IF v_item.device_unit_id IS NOT NULL THEN
        UPDATE public.device_units
        SET branch_id = v_st.to_branch_id, status = 'in_stock'
        WHERE id = v_item.device_unit_id AND status = 'in_transfer';
        IF NOT FOUND THEN RAISE EXCEPTION 'In-transit device unit not found'; END IF;

        UPDATE public.device_unit_identifiers SET branch_id = v_st.to_branch_id WHERE device_unit_id = v_item.device_unit_id;
        UPDATE public.device_unit_costs SET branch_id = v_st.to_branch_id WHERE device_unit_id = v_item.device_unit_id;
      END IF;

      INSERT INTO public.inventory_balances (organization_id, branch_id, variant_id, on_hand_qty)
      VALUES (v_st.organization_id, v_st.to_branch_id, v_item.variant_id, 0)
      ON CONFLICT (branch_id, variant_id) DO NOTHING;

      SELECT on_hand_qty INTO v_before
      FROM public.inventory_balances
      WHERE branch_id = v_st.to_branch_id AND variant_id = v_item.variant_id
      FOR UPDATE;

      v_after := v_before + v_item.quantity;
      UPDATE public.inventory_balances
      SET on_hand_qty = v_after
      WHERE branch_id = v_st.to_branch_id AND variant_id = v_item.variant_id;

      INSERT INTO public.inventory_movements (
        organization_id, branch_id, variant_id, device_unit_id,
        movement_type, quantity_delta, before_qty, after_qty,
        reference_type, reference_id, note, actor_user_id
      ) VALUES (
        v_st.organization_id, v_st.to_branch_id, v_item.variant_id, v_item.device_unit_id,
        'transfer_in', v_item.quantity, v_before, v_after,
        'stock_transfer', v_st.id::text, v_st.transfer_code, v_uid
      );
    END LOOP;

    UPDATE public.stock_transfers SET status = 'received', received_by = v_uid, received_at = now() WHERE id = v_st.id;
    RETURN jsonb_build_object('status', 'received');
  END IF;

  RAISE EXCEPTION 'Unknown transfer action %', p_action;
END;
$$;

REVOKE ALL ON FUNCTION public.receive_purchase_item(uuid, int, text, text, text, public.device_condition_grade, boolean, int, text, text, bigint, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.adjust_branch_inventory(uuid, uuid, int, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.create_stock_transfer(uuid, uuid, uuid, int, uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.transition_stock_transfer(uuid, text) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.receive_purchase_item(uuid, int, text, text, text, public.device_condition_grade, boolean, int, text, text, bigint, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.adjust_branch_inventory(uuid, uuid, int, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_stock_transfer(uuid, uuid, uuid, int, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.transition_stock_transfer(uuid, text) TO authenticated;
