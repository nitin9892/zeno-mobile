-- ============================================================================
-- Stage 6: Repair Lifecycle, Diagnostics, Quotations, Spare Parts,
-- Technician Isolation, Private Storage Media & Repair Warranties
-- ============================================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'repair_status' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.repair_status AS ENUM (
      'booking_received',
      'device_received',
      'under_diagnosis',
      'quotation_sent',
      'waiting_for_approval',
      'repair_in_progress',
      'quality_check',
      'ready_for_pickup',
      'delivered',
      'cancelled'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'repair_quotation_status' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.repair_quotation_status AS ENUM (
      'draft', 'sent', 'approved', 'rejected', 'superseded'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'repair_job_status' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.repair_job_status AS ENUM (
      'queued', 'in_progress', 'qc_submitted', 'qc_passed', 'qc_rework'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'part_usage_status' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.part_usage_status AS ENUM ('requested', 'issued', 'returned', 'consumed');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'part_movement_type' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.part_movement_type AS ENUM ('stock_in', 'issue_to_job', 'return_to_stock', 'adjustment');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'repair_photo_stage' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.repair_photo_stage AS ENUM ('intake', 'diagnosis', 'repair', 'qc');
  END IF;
END $$;

-- 1. Issue Catalog (Publicly browsable repair issue categories)
CREATE TABLE IF NOT EXISTS public.repair_issue_catalog (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  slug text NOT NULL,
  title text NOT NULL,
  description text,
  estimated_turnaround_hours int NOT NULL DEFAULT 4 CHECK (estimated_turnaround_hours > 0),
  starting_price_paise bigint NOT NULL DEFAULT 0 CHECK (starting_price_paise >= 0),
  sort_order int NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT repair_issue_catalog_org_slug_uq UNIQUE (organization_id, slug)
);

CREATE INDEX IF NOT EXISTS repair_issue_catalog_org_idx
  ON public.repair_issue_catalog (organization_id, sort_order);

-- 2. Branch Spare Parts & Isolated Part Costs
CREATE TABLE IF NOT EXISTS public.spare_parts (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  part_sku text NOT NULL,
  name text NOT NULL,
  compatible_models text,
  on_hand_qty int NOT NULL DEFAULT 0 CHECK (on_hand_qty >= 0),
  reserved_qty int NOT NULL DEFAULT 0 CHECK (reserved_qty >= 0 AND reserved_qty <= on_hand_qty),
  low_stock_threshold int NOT NULL DEFAULT 3 CHECK (low_stock_threshold >= 0),
  unit_selling_paise bigint NOT NULL DEFAULT 0 CHECK (unit_selling_paise >= 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT spare_parts_branch_sku_uq UNIQUE (branch_id, part_sku)
);

CREATE INDEX IF NOT EXISTS spare_parts_org_idx ON public.spare_parts (organization_id);
CREATE INDEX IF NOT EXISTS spare_parts_branch_idx ON public.spare_parts (branch_id);

CREATE TABLE IF NOT EXISTS public.spare_part_costs (
  spare_part_id uuid PRIMARY KEY REFERENCES public.spare_parts(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  unit_cost_paise bigint NOT NULL CHECK (unit_cost_paise >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS spare_part_costs_org_idx ON public.spare_part_costs (organization_id);
CREATE INDEX IF NOT EXISTS spare_part_costs_branch_idx ON public.spare_part_costs (branch_id);

-- 3. Repair Tickets (Strictly ZERO device passcodes & ZERO financial totals exposed on ticket row)
CREATE TABLE IF NOT EXISTS public.repair_tickets (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  repair_code text NOT NULL,
  device_unit_id uuid REFERENCES public.device_units(id) ON DELETE SET NULL,
  device_brand text NOT NULL,
  device_model text NOT NULL,
  device_color text,
  imei_last4 text,
  issue_category text NOT NULL,
  reported_issue text NOT NULL,
  customer_notes text,
  intake_condition_notes text,
  accessories_left jsonb NOT NULL DEFAULT '[]'::jsonb,
  booking_source text NOT NULL DEFAULT 'online' CHECK (booking_source IN ('online', 'walk_in')),
  status public.repair_status NOT NULL DEFAULT 'booking_received',
  assigned_technician_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_quotation_id uuid,
  payment_status public.payment_status NOT NULL DEFAULT 'pending',
  tracking_phone_hash text NOT NULL,
  booked_at timestamptz NOT NULL DEFAULT now(),
  received_at timestamptz,
  diagnosed_at timestamptz,
  approved_at timestamptz,
  qc_passed_at timestamptz,
  ready_at timestamptz,
  delivered_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT repair_tickets_org_code_uq UNIQUE (organization_id, repair_code),
  CONSTRAINT repair_tickets_imei_last4_chk CHECK (imei_last4 IS NULL OR char_length(imei_last4) = 4)
);

CREATE INDEX IF NOT EXISTS repair_tickets_org_booked_idx ON public.repair_tickets (organization_id, booked_at DESC);
CREATE INDEX IF NOT EXISTS repair_tickets_branch_status_idx ON public.repair_tickets (branch_id, status, booked_at DESC);
CREATE INDEX IF NOT EXISTS repair_tickets_customer_idx ON public.repair_tickets (customer_id);
CREATE INDEX IF NOT EXISTS repair_tickets_tech_idx ON public.repair_tickets (assigned_technician_id, status) WHERE assigned_technician_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS repair_tickets_device_unit_idx ON public.repair_tickets (device_unit_id) WHERE device_unit_id IS NOT NULL;

-- 4. Diagnostics, Quotations & Jobs
CREATE TABLE IF NOT EXISTS public.diagnostics (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  ticket_id uuid NOT NULL REFERENCES public.repair_tickets(id) ON DELETE CASCADE,
  technician_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  findings text NOT NULL,
  recommended_action text,
  estimated_hours numeric(5,1) NOT NULL DEFAULT 2.0 CHECK (estimated_hours > 0),
  is_liquid_damaged boolean NOT NULL DEFAULT false,
  is_power_on boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS diagnostics_org_idx ON public.diagnostics (organization_id);
CREATE INDEX IF NOT EXISTS diagnostics_branch_idx ON public.diagnostics (branch_id);
CREATE INDEX IF NOT EXISTS diagnostics_ticket_idx ON public.diagnostics (ticket_id, created_at DESC);
CREATE INDEX IF NOT EXISTS diagnostics_tech_idx ON public.diagnostics (technician_id);

CREATE TABLE IF NOT EXISTS public.repair_quotations (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  ticket_id uuid NOT NULL REFERENCES public.repair_tickets(id) ON DELETE CASCADE,
  quote_number text NOT NULL,
  status public.repair_quotation_status NOT NULL DEFAULT 'sent',
  gst_rate_bps int NOT NULL DEFAULT 1800 CHECK (gst_rate_bps >= 0 AND gst_rate_bps <= 2800),
  subtotal_paise bigint NOT NULL CHECK (subtotal_paise >= 0),
  tax_paise bigint NOT NULL CHECK (tax_paise >= 0),
  total_paise bigint NOT NULL CHECK (total_paise >= 0),
  customer_decision_note text,
  decided_at timestamptz,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT repair_quotations_org_num_uq UNIQUE (organization_id, quote_number)
);

CREATE INDEX IF NOT EXISTS repair_quotations_org_idx ON public.repair_quotations (organization_id);
CREATE INDEX IF NOT EXISTS repair_quotations_branch_idx ON public.repair_quotations (branch_id);
CREATE INDEX IF NOT EXISTS repair_quotations_ticket_idx ON public.repair_quotations (ticket_id, created_at DESC);
CREATE INDEX IF NOT EXISTS repair_quotations_created_by_idx ON public.repair_quotations (created_by);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'repair_tickets_approved_quote_fkey'
  ) THEN
    ALTER TABLE public.repair_tickets
      ADD CONSTRAINT repair_tickets_approved_quote_fkey
      FOREIGN KEY (approved_quotation_id) REFERENCES public.repair_quotations(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS repair_tickets_approved_quote_idx
  ON public.repair_tickets (approved_quotation_id)
  WHERE approved_quotation_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.repair_quotation_items (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  quotation_id uuid NOT NULL REFERENCES public.repair_quotations(id) ON DELETE CASCADE,
  item_type text NOT NULL CHECK (item_type IN ('labor', 'part')),
  spare_part_id uuid REFERENCES public.spare_parts(id) ON DELETE SET NULL,
  description text NOT NULL,
  quantity int NOT NULL CHECK (quantity > 0),
  unit_price_paise bigint NOT NULL CHECK (unit_price_paise >= 0),
  line_total_paise bigint NOT NULL CHECK (line_total_paise >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS repair_quotation_items_org_idx ON public.repair_quotation_items (organization_id);
CREATE INDEX IF NOT EXISTS repair_quotation_items_quote_idx ON public.repair_quotation_items (quotation_id);
CREATE INDEX IF NOT EXISTS repair_quotation_items_part_idx ON public.repair_quotation_items (spare_part_id) WHERE spare_part_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.repair_jobs (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  ticket_id uuid NOT NULL UNIQUE REFERENCES public.repair_tickets(id) ON DELETE CASCADE,
  technician_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  status public.repair_job_status NOT NULL DEFAULT 'queued',
  bench_notes text,
  qc_notes text,
  started_at timestamptz,
  submitted_qc_at timestamptz,
  qc_reviewed_at timestamptz,
  qc_reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS repair_jobs_org_idx ON public.repair_jobs (organization_id);
CREATE INDEX IF NOT EXISTS repair_jobs_branch_status_idx ON public.repair_jobs (branch_id, status);
CREATE INDEX IF NOT EXISTS repair_jobs_tech_idx ON public.repair_jobs (technician_id, status);
CREATE INDEX IF NOT EXISTS repair_jobs_qc_reviewer_idx ON public.repair_jobs (qc_reviewed_by) WHERE qc_reviewed_by IS NOT NULL;

-- 5. Immutable Status History & Technician Assignment History
CREATE TABLE IF NOT EXISTS public.repair_status_history (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  ticket_id uuid NOT NULL REFERENCES public.repair_tickets(id) ON DELETE CASCADE,
  from_status public.repair_status,
  to_status public.repair_status NOT NULL,
  actor_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_role text,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS repair_status_history_org_idx ON public.repair_status_history (organization_id);
CREATE INDEX IF NOT EXISTS repair_status_history_branch_idx ON public.repair_status_history (branch_id);
CREATE INDEX IF NOT EXISTS repair_status_history_ticket_idx ON public.repair_status_history (ticket_id, created_at ASC);
CREATE INDEX IF NOT EXISTS repair_status_history_actor_idx ON public.repair_status_history (actor_user_id) WHERE actor_user_id IS NOT NULL;

DROP TRIGGER IF EXISTS trg_repair_status_history_immutable ON public.repair_status_history;
CREATE TRIGGER trg_repair_status_history_immutable
  BEFORE UPDATE OR DELETE ON public.repair_status_history
  FOR EACH ROW EXECUTE FUNCTION private.prevent_ledger_mutation();

CREATE TABLE IF NOT EXISTS public.technician_assignments (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  ticket_id uuid NOT NULL REFERENCES public.repair_tickets(id) ON DELETE CASCADE,
  technician_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  assigned_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  is_active boolean NOT NULL DEFAULT true,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  unassigned_at timestamptz
);

CREATE INDEX IF NOT EXISTS tech_assignments_org_idx ON public.technician_assignments (organization_id);
CREATE INDEX IF NOT EXISTS tech_assignments_branch_idx ON public.technician_assignments (branch_id);
CREATE INDEX IF NOT EXISTS tech_assignments_ticket_idx ON public.technician_assignments (ticket_id);
CREATE INDEX IF NOT EXISTS tech_assignments_tech_idx ON public.technician_assignments (technician_id, is_active);
CREATE INDEX IF NOT EXISTS tech_assignments_by_idx ON public.technician_assignments (assigned_by) WHERE assigned_by IS NOT NULL;

-- 6. Part Usage, Append-Only Part Movements & Private Photos
CREATE TABLE IF NOT EXISTS public.part_usage (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  ticket_id uuid NOT NULL REFERENCES public.repair_tickets(id) ON DELETE CASCADE,
  spare_part_id uuid NOT NULL REFERENCES public.spare_parts(id) ON DELETE RESTRICT,
  quantity int NOT NULL CHECK (quantity > 0 AND quantity <= 20),
  unit_selling_paise bigint NOT NULL CHECK (unit_selling_paise >= 0),
  status public.part_usage_status NOT NULL DEFAULT 'requested',
  requested_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  issued_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS part_usage_org_idx ON public.part_usage (organization_id);
CREATE INDEX IF NOT EXISTS part_usage_branch_idx ON public.part_usage (branch_id);
CREATE INDEX IF NOT EXISTS part_usage_ticket_idx ON public.part_usage (ticket_id);
CREATE INDEX IF NOT EXISTS part_usage_part_idx ON public.part_usage (spare_part_id);
CREATE INDEX IF NOT EXISTS part_usage_req_by_idx ON public.part_usage (requested_by);
CREATE INDEX IF NOT EXISTS part_usage_iss_by_idx ON public.part_usage (issued_by) WHERE issued_by IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.part_movements (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  spare_part_id uuid NOT NULL REFERENCES public.spare_parts(id) ON DELETE RESTRICT,
  movement_type public.part_movement_type NOT NULL,
  quantity_delta int NOT NULL CHECK (quantity_delta <> 0),
  before_qty int NOT NULL,
  after_qty int NOT NULL,
  reference_id text NOT NULL,
  note text,
  actor_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS part_movements_org_idx ON public.part_movements (organization_id);
CREATE INDEX IF NOT EXISTS part_movements_branch_idx ON public.part_movements (branch_id, created_at DESC);
CREATE INDEX IF NOT EXISTS part_movements_part_idx ON public.part_movements (spare_part_id);
CREATE INDEX IF NOT EXISTS part_movements_actor_idx ON public.part_movements (actor_user_id) WHERE actor_user_id IS NOT NULL;

DROP TRIGGER IF EXISTS trg_part_movements_immutable ON public.part_movements;
CREATE TRIGGER trg_part_movements_immutable
  BEFORE UPDATE OR DELETE ON public.part_movements
  FOR EACH ROW EXECUTE FUNCTION private.prevent_ledger_mutation();

CREATE TABLE IF NOT EXISTS public.repair_photos (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  ticket_id uuid NOT NULL REFERENCES public.repair_tickets(id) ON DELETE CASCADE,
  photo_stage public.repair_photo_stage NOT NULL DEFAULT 'repair',
  storage_path text NOT NULL,
  caption text,
  uploaded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS repair_photos_org_idx ON public.repair_photos (organization_id);
CREATE INDEX IF NOT EXISTS repair_photos_branch_idx ON public.repair_photos (branch_id);
CREATE INDEX IF NOT EXISTS repair_photos_ticket_idx ON public.repair_photos (ticket_id);
CREATE INDEX IF NOT EXISTS repair_photos_uploaded_by_idx ON public.repair_photos (uploaded_by) WHERE uploaded_by IS NOT NULL;

-- 7. Link Payments & Warranties cleanly to Repair Tickets
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS repair_ticket_id uuid REFERENCES public.repair_tickets(id) ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS payments_repair_idx
  ON public.payments (repair_ticket_id)
  WHERE repair_ticket_id IS NOT NULL;

ALTER TABLE public.payments DROP CONSTRAINT IF EXISTS payments_ref_target_chk;
ALTER TABLE public.payments
  ADD CONSTRAINT payments_ref_target_chk
  CHECK (order_id IS NOT NULL OR sale_id IS NOT NULL OR repair_ticket_id IS NOT NULL);

ALTER TABLE public.warranties
  ADD COLUMN IF NOT EXISTS repair_ticket_id uuid REFERENCES public.repair_tickets(id) ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS warranties_repair_idx
  ON public.warranties (repair_ticket_id)
  WHERE repair_ticket_id IS NOT NULL;

-- 8. Private Helpers & RLS Guards (Non-recursive, Strict Technician Isolation)
CREATE OR REPLACE FUNCTION private.can_technician_access_ticket(p_ticket_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.repair_tickets rt
    WHERE rt.id = p_ticket_id
      AND rt.assigned_technician_id = (SELECT auth.uid())
      AND private.has_branch_permission(rt.branch_id, 'repairs.work')
  );
$$;

CREATE OR REPLACE FUNCTION private.is_ticket_customer(p_ticket_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.repair_tickets rt
    JOIN public.customers c ON c.id = rt.customer_id
    WHERE rt.id = p_ticket_id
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
  ) OR EXISTS (
    SELECT 1 FROM public.repair_tickets rt
    WHERE rt.customer_id = p_customer_id
      AND (SELECT private.has_branch_permission(rt.branch_id, 'customers.read'))
  );
$$;

CREATE OR REPLACE FUNCTION private.require_repair_rpc_context()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF current_setting('app.in_repair_rpc', true) IS DISTINCT FROM '1' THEN
    RAISE EXCEPTION 'Direct mutations on repair ledgers are prohibited; use transactional repair RPCs';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.can_technician_access_ticket(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.is_ticket_customer(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.can_technician_access_ticket(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_ticket_customer(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION private.require_repair_rpc_context() TO authenticated, service_role;

-- Updated-at & Audit Triggers
DROP TRIGGER IF EXISTS trg_repair_issue_catalog_updated_at ON public.repair_issue_catalog;
CREATE TRIGGER trg_repair_issue_catalog_updated_at BEFORE UPDATE ON public.repair_issue_catalog FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();
DROP TRIGGER IF EXISTS trg_spare_parts_updated_at ON public.spare_parts;
CREATE TRIGGER trg_spare_parts_updated_at BEFORE UPDATE ON public.spare_parts FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();
DROP TRIGGER IF EXISTS trg_spare_part_costs_updated_at ON public.spare_part_costs;
CREATE TRIGGER trg_spare_part_costs_updated_at BEFORE UPDATE ON public.spare_part_costs FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();
DROP TRIGGER IF EXISTS trg_repair_tickets_updated_at ON public.repair_tickets;
CREATE TRIGGER trg_repair_tickets_updated_at BEFORE UPDATE ON public.repair_tickets FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();
DROP TRIGGER IF EXISTS trg_diagnostics_updated_at ON public.diagnostics;
CREATE TRIGGER trg_diagnostics_updated_at BEFORE UPDATE ON public.diagnostics FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();
DROP TRIGGER IF EXISTS trg_repair_quotations_updated_at ON public.repair_quotations;
CREATE TRIGGER trg_repair_quotations_updated_at BEFORE UPDATE ON public.repair_quotations FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();
DROP TRIGGER IF EXISTS trg_repair_jobs_updated_at ON public.repair_jobs;
CREATE TRIGGER trg_repair_jobs_updated_at BEFORE UPDATE ON public.repair_jobs FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();
DROP TRIGGER IF EXISTS trg_part_usage_updated_at ON public.part_usage;
CREATE TRIGGER trg_part_usage_updated_at BEFORE UPDATE ON public.part_usage FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_repair_quotations_rpc_guard ON public.repair_quotations;
CREATE TRIGGER trg_repair_quotations_rpc_guard BEFORE INSERT OR UPDATE ON public.repair_quotations FOR EACH ROW EXECUTE FUNCTION private.require_repair_rpc_context();
DROP TRIGGER IF EXISTS trg_repair_quote_items_rpc_guard ON public.repair_quotation_items;
CREATE TRIGGER trg_repair_quote_items_rpc_guard BEFORE INSERT OR UPDATE ON public.repair_quotation_items FOR EACH ROW EXECUTE FUNCTION private.require_repair_rpc_context();
DROP TRIGGER IF EXISTS trg_part_movements_rpc_guard ON public.part_movements;
CREATE TRIGGER trg_part_movements_rpc_guard BEFORE INSERT ON public.part_movements FOR EACH ROW EXECUTE FUNCTION private.require_repair_rpc_context();

DROP TRIGGER IF EXISTS trg_audit_repair_tickets ON public.repair_tickets;
CREATE TRIGGER trg_audit_repair_tickets AFTER INSERT OR UPDATE ON public.repair_tickets FOR EACH ROW EXECUTE FUNCTION private.log_audit_event();
DROP TRIGGER IF EXISTS trg_audit_repair_quotations ON public.repair_quotations;
CREATE TRIGGER trg_audit_repair_quotations AFTER INSERT OR UPDATE ON public.repair_quotations FOR EACH ROW EXECUTE FUNCTION private.log_audit_event();
DROP TRIGGER IF EXISTS trg_audit_part_usage ON public.part_usage;
CREATE TRIGGER trg_audit_part_usage AFTER INSERT OR UPDATE ON public.part_usage FOR EACH ROW EXECUTE FUNCTION private.log_audit_event();

-- 9. RLS & Least-Privilege Grants
ALTER TABLE public.repair_issue_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.repair_issue_catalog FORCE ROW LEVEL SECURITY;
ALTER TABLE public.spare_parts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.spare_parts FORCE ROW LEVEL SECURITY;
ALTER TABLE public.spare_part_costs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.spare_part_costs FORCE ROW LEVEL SECURITY;
ALTER TABLE public.repair_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.repair_tickets FORCE ROW LEVEL SECURITY;
ALTER TABLE public.diagnostics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diagnostics FORCE ROW LEVEL SECURITY;
ALTER TABLE public.repair_quotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.repair_quotations FORCE ROW LEVEL SECURITY;
ALTER TABLE public.repair_quotation_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.repair_quotation_items FORCE ROW LEVEL SECURITY;
ALTER TABLE public.repair_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.repair_jobs FORCE ROW LEVEL SECURITY;
ALTER TABLE public.repair_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.repair_status_history FORCE ROW LEVEL SECURITY;
ALTER TABLE public.technician_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.technician_assignments FORCE ROW LEVEL SECURITY;
ALTER TABLE public.part_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.part_usage FORCE ROW LEVEL SECURITY;
ALTER TABLE public.part_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.part_movements FORCE ROW LEVEL SECURITY;
ALTER TABLE public.repair_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.repair_photos FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.repair_issue_catalog, public.spare_parts, public.spare_part_costs,
  public.repair_tickets, public.diagnostics, public.repair_quotations, public.repair_quotation_items,
  public.repair_jobs, public.repair_status_history, public.technician_assignments,
  public.part_usage, public.part_movements, public.repair_photos
  FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.repair_issue_catalog TO anon, authenticated;
GRANT INSERT, UPDATE ON public.repair_issue_catalog TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.spare_parts, public.spare_part_costs,
  public.repair_tickets, public.diagnostics, public.repair_quotations, public.repair_quotation_items,
  public.repair_jobs, public.technician_assignments, public.part_usage, public.repair_photos TO authenticated;
GRANT SELECT, INSERT ON public.repair_status_history, public.part_movements TO authenticated;

-- Extend Stage 5 Payments & Warranties policies for Repair Handover (single policy per action)
DROP POLICY IF EXISTS payments_auth_select ON public.payments;
CREATE POLICY payments_auth_select ON public.payments
  FOR SELECT TO authenticated
  USING (
    (customer_id IS NOT NULL AND (SELECT private.is_customer_owner(customer_id)))
    OR (SELECT private.has_org_permission(organization_id, 'finance.view'))
    OR (SELECT private.has_branch_permission(branch_id, 'finance.view'))
    OR (SELECT private.has_branch_permission(branch_id, 'pos.create_sale'))
    OR (SELECT private.has_branch_permission(branch_id, 'orders.read'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.handover'))
  );

DROP POLICY IF EXISTS payments_auth_insert ON public.payments;
CREATE POLICY payments_auth_insert ON public.payments
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'pos.create_sale'))
    OR (SELECT private.has_branch_permission(branch_id, 'orders.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.handover'))
  );

DROP POLICY IF EXISTS warranties_auth_select ON public.warranties;
CREATE POLICY warranties_auth_select ON public.warranties
  FOR SELECT TO authenticated
  USING (
    (SELECT private.is_customer_owner(customer_id))
    OR (SELECT private.has_org_permission(organization_id, 'orders.read'))
    OR (SELECT private.has_branch_permission(branch_id, 'orders.read'))
    OR (SELECT private.has_branch_permission(branch_id, 'pos.create_sale'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.handover'))
  );

DROP POLICY IF EXISTS warranties_auth_insert ON public.warranties;
CREATE POLICY warranties_auth_insert ON public.warranties
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'pos.create_sale'))
    OR (SELECT private.has_branch_permission(branch_id, 'orders.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.handover'))
  );

-- Repair Issue Catalog policies
CREATE POLICY repair_issue_catalog_anon_select ON public.repair_issue_catalog
  FOR SELECT TO anon USING (is_active = true);

CREATE POLICY repair_issue_catalog_auth_select ON public.repair_issue_catalog
  FOR SELECT TO authenticated
  USING (
    is_active = true
    OR (SELECT private.has_org_or_branch_permission(organization_id, 'repairs.intake'))
  );

CREATE POLICY repair_issue_catalog_auth_write ON public.repair_issue_catalog
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.has_org_permission(organization_id, 'settings.manage')));

CREATE POLICY repair_issue_catalog_auth_update ON public.repair_issue_catalog
  FOR UPDATE TO authenticated
  USING ((SELECT private.has_org_permission(organization_id, 'settings.manage')))
  WITH CHECK ((SELECT private.has_org_permission(organization_id, 'settings.manage')));

-- Spare Parts & Isolated Costs policies
CREATE POLICY spare_parts_auth_select ON public.spare_parts
  FOR SELECT TO authenticated
  USING (
    (SELECT private.has_org_permission(organization_id, 'inventory.read'))
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.read'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.work'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.quote'))
  );

CREATE POLICY spare_parts_auth_insert ON public.spare_parts
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'inventory.adjust'))
    OR (SELECT private.has_branch_permission(branch_id, 'purchases.manage'))
  );

CREATE POLICY spare_parts_auth_update ON public.spare_parts
  FOR UPDATE TO authenticated
  USING (
    (SELECT private.has_branch_permission(branch_id, 'inventory.adjust'))
    OR (SELECT private.has_branch_permission(branch_id, 'purchases.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.qc'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
  )
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'inventory.adjust'))
    OR (SELECT private.has_branch_permission(branch_id, 'purchases.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.qc'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
  );

CREATE POLICY spare_part_costs_auth_select ON public.spare_part_costs
  FOR SELECT TO authenticated
  USING (
    (SELECT private.has_org_permission(organization_id, 'inventory.view_cost'))
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.view_cost'))
  );

CREATE POLICY spare_part_costs_auth_insert ON public.spare_part_costs
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'inventory.adjust'))
    OR (SELECT private.has_branch_permission(branch_id, 'purchases.manage'))
  );

CREATE POLICY spare_part_costs_auth_update ON public.spare_part_costs
  FOR UPDATE TO authenticated
  USING ((SELECT private.has_branch_permission(branch_id, 'inventory.adjust')))
  WITH CHECK ((SELECT private.has_branch_permission(branch_id, 'inventory.adjust')));

-- Repair Tickets policies (Technician sees strictly assigned tickets only)
CREATE POLICY repair_tickets_auth_select ON public.repair_tickets
  FOR SELECT TO authenticated
  USING (
    (SELECT private.is_customer_owner(customer_id))
    OR (SELECT private.has_org_permission(organization_id, 'repairs.intake'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.quote'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.qc'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.handover'))
    OR (
      assigned_technician_id = (SELECT auth.uid())
      AND (SELECT private.has_branch_permission(branch_id, 'repairs.work'))
    )
  );

CREATE POLICY repair_tickets_auth_insert ON public.repair_tickets
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.has_branch_permission(branch_id, 'repairs.intake')));

CREATE POLICY repair_tickets_auth_update ON public.repair_tickets
  FOR UPDATE TO authenticated
  USING (
    (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.quote'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.qc'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.handover'))
    OR (
      assigned_technician_id = (SELECT auth.uid())
      AND (SELECT private.has_branch_permission(branch_id, 'repairs.work'))
    )
  )
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.quote'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.qc'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.handover'))
    OR (
      assigned_technician_id = (SELECT auth.uid())
      AND (SELECT private.has_branch_permission(branch_id, 'repairs.work'))
    )
  );

-- Diagnostics policies
CREATE POLICY diagnostics_auth_select ON public.diagnostics
  FOR SELECT TO authenticated
  USING (
    (SELECT private.is_ticket_customer(ticket_id))
    OR (SELECT private.can_technician_access_ticket(ticket_id))
    OR (SELECT private.has_org_permission(organization_id, 'repairs.intake'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.quote'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.qc'))
  );

CREATE POLICY diagnostics_auth_insert ON public.diagnostics
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.can_technician_access_ticket(ticket_id))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.qc'))
  );

-- Repair Quotations & Items (HIDDEN from technician-only users!)
CREATE POLICY repair_quotations_auth_select ON public.repair_quotations
  FOR SELECT TO authenticated
  USING (
    (SELECT private.is_ticket_customer(ticket_id))
    OR (SELECT private.has_org_permission(organization_id, 'repairs.quote'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.quote'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.handover'))
    OR (SELECT private.has_branch_permission(branch_id, 'finance.view'))
  );

CREATE POLICY repair_quotations_auth_insert ON public.repair_quotations
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.has_branch_permission(branch_id, 'repairs.quote')));

CREATE POLICY repair_quotations_auth_update ON public.repair_quotations
  FOR UPDATE TO authenticated
  USING (
    (SELECT private.has_branch_permission(branch_id, 'repairs.quote'))
    OR (SELECT private.is_ticket_customer(ticket_id))
  )
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'repairs.quote'))
    OR (SELECT private.is_ticket_customer(ticket_id))
  );

CREATE POLICY repair_quote_items_auth_select ON public.repair_quotation_items
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.repair_quotations q WHERE q.id = quotation_id));

CREATE POLICY repair_quote_items_auth_insert ON public.repair_quotation_items
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.repair_quotations q WHERE q.id = quotation_id));

-- Repair Jobs policies
CREATE POLICY repair_jobs_auth_select ON public.repair_jobs
  FOR SELECT TO authenticated
  USING (
    (SELECT private.can_technician_access_ticket(ticket_id))
    OR (SELECT private.has_org_permission(organization_id, 'repairs.intake'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.qc'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.quote'))
  );

CREATE POLICY repair_jobs_auth_insert ON public.repair_jobs
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.qc'))
  );

CREATE POLICY repair_jobs_auth_update ON public.repair_jobs
  FOR UPDATE TO authenticated
  USING (
    (SELECT private.can_technician_access_ticket(ticket_id))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.qc'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
  )
  WITH CHECK (
    (SELECT private.can_technician_access_ticket(ticket_id))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.qc'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
  );

-- Status History policies
CREATE POLICY repair_status_history_auth_select ON public.repair_status_history
  FOR SELECT TO authenticated
  USING (
    (SELECT private.is_ticket_customer(ticket_id))
    OR (SELECT private.can_technician_access_ticket(ticket_id))
    OR (SELECT private.has_org_permission(organization_id, 'repairs.intake'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.quote'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.qc'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.handover'))
  );

CREATE POLICY repair_status_history_auth_insert ON public.repair_status_history
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.can_technician_access_ticket(ticket_id))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.quote'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.qc'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.handover'))
  );

-- Technician Assignments policies
CREATE POLICY tech_assignments_auth_select ON public.technician_assignments
  FOR SELECT TO authenticated
  USING (
    technician_id = (SELECT auth.uid())
    OR (SELECT private.has_org_permission(organization_id, 'staff.view'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.qc'))
  );

CREATE POLICY tech_assignments_auth_insert ON public.technician_assignments
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.qc'))
  );

CREATE POLICY tech_assignments_auth_update ON public.technician_assignments
  FOR UPDATE TO authenticated
  USING (
    (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.qc'))
  )
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.qc'))
  );

-- Part Usage & Part Movements policies
CREATE POLICY part_usage_auth_select ON public.part_usage
  FOR SELECT TO authenticated
  USING (
    (SELECT private.can_technician_access_ticket(ticket_id))
    OR (SELECT private.has_org_permission(organization_id, 'repairs.intake'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.read'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.qc'))
  );

CREATE POLICY part_usage_auth_insert ON public.part_usage
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.can_technician_access_ticket(ticket_id))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
  );

CREATE POLICY part_usage_auth_update ON public.part_usage
  FOR UPDATE TO authenticated
  USING (
    (SELECT private.has_branch_permission(branch_id, 'inventory.adjust'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.qc'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
  )
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'inventory.adjust'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.qc'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
  );

CREATE POLICY part_movements_auth_select ON public.part_movements
  FOR SELECT TO authenticated
  USING (
    (SELECT private.has_org_permission(organization_id, 'inventory.read'))
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.read'))
  );

CREATE POLICY part_movements_auth_insert ON public.part_movements
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'inventory.adjust'))
    OR (SELECT private.has_branch_permission(branch_id, 'purchases.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.qc'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
  );

-- Repair Photos policies
CREATE POLICY repair_photos_auth_select ON public.repair_photos
  FOR SELECT TO authenticated
  USING (
    (SELECT private.is_ticket_customer(ticket_id))
    OR (SELECT private.can_technician_access_ticket(ticket_id))
    OR (SELECT private.has_org_permission(organization_id, 'repairs.intake'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.qc'))
  );

CREATE POLICY repair_photos_auth_insert ON public.repair_photos
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.can_technician_access_ticket(ticket_id))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.qc'))
  );

-- 10. Private Storage Bucket for Repair & Operational Media
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'private-operations',
  'private-operations',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY private_ops_storage_select ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'private-operations'
    AND (storage.foldername(name))[2] ~ '^[0-9a-fA-F-]{36}$'
    AND (
      (SELECT private.has_branch_permission(((storage.foldername(name))[2])::uuid, 'repairs.intake'))
      OR (SELECT private.has_branch_permission(((storage.foldername(name))[2])::uuid, 'repairs.work'))
      OR (SELECT private.has_branch_permission(((storage.foldername(name))[2])::uuid, 'repairs.qc'))
      OR (SELECT private.has_branch_permission(((storage.foldername(name))[2])::uuid, 'exchange.inspect'))
    )
  );

CREATE POLICY private_ops_storage_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'private-operations'
    AND (storage.foldername(name))[2] ~ '^[0-9a-fA-F-]{36}$'
    AND (
      (SELECT private.has_branch_permission(((storage.foldername(name))[2])::uuid, 'repairs.intake'))
      OR (SELECT private.has_branch_permission(((storage.foldername(name))[2])::uuid, 'repairs.work'))
      OR (SELECT private.has_branch_permission(((storage.foldername(name))[2])::uuid, 'repairs.qc'))
      OR (SELECT private.has_branch_permission(((storage.foldername(name))[2])::uuid, 'exchange.inspect'))
    )
  );

CREATE POLICY private_ops_storage_update ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'private-operations'
    AND (storage.foldername(name))[2] ~ '^[0-9a-fA-F-]{36}$'
    AND (
      (SELECT private.has_branch_permission(((storage.foldername(name))[2])::uuid, 'repairs.intake'))
      OR (SELECT private.has_branch_permission(((storage.foldername(name))[2])::uuid, 'repairs.work'))
      OR (SELECT private.has_branch_permission(((storage.foldername(name))[2])::uuid, 'repairs.qc'))
      OR (SELECT private.has_branch_permission(((storage.foldername(name))[2])::uuid, 'exchange.inspect'))
    )
  )
  WITH CHECK (
    bucket_id = 'private-operations'
    AND (storage.foldername(name))[2] ~ '^[0-9a-fA-F-]{36}$'
    AND (
      (SELECT private.has_branch_permission(((storage.foldername(name))[2])::uuid, 'repairs.intake'))
      OR (SELECT private.has_branch_permission(((storage.foldername(name))[2])::uuid, 'repairs.work'))
      OR (SELECT private.has_branch_permission(((storage.foldername(name))[2])::uuid, 'repairs.qc'))
      OR (SELECT private.has_branch_permission(((storage.foldername(name))[2])::uuid, 'exchange.inspect'))
    )
  );

-- 11. Transactional Repair RPCs (All SECURITY INVOKER)

-- 11A. Guest / Online Repair Booking (service_role only via repair-portal Edge Function)
CREATE OR REPLACE FUNCTION public.book_repair_service(
  p_branch_id uuid,
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_profile_id uuid,
  p_device_brand text,
  p_device_model text,
  p_device_color text,
  p_imei_last4 text,
  p_issue_category text,
  p_reported_issue text,
  p_customer_notes text DEFAULT NULL,
  p_repair_prefix text DEFAULT 'REP'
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
  v_phone_hash text;
  v_customer_id uuid;
  v_ticket_id uuid;
  v_repair_code text;
  v_clean_prefix text;
BEGIN
  IF current_user NOT IN ('service_role', 'postgres') THEN
    RAISE EXCEPTION 'Unauthorized RPC caller';
  END IF;

  SELECT * INTO v_branch FROM public.branches WHERE id = p_branch_id;
  IF NOT FOUND OR NOT v_branch.is_active OR NOT v_branch.supports_repairs THEN
    RAISE EXCEPTION 'Selected branch does not accept repair bookings';
  END IF;

  v_digits := right(regexp_replace(COALESCE(p_customer_phone, ''), '\D', '', 'g'), 10);
  IF v_digits !~ '^[6-9][0-9]{9}$' THEN
    RAISE EXCEPTION 'Valid 10-digit Indian mobile number is required';
  END IF;
  v_phone := '+91' || v_digits;
  v_phone_hash := encode(extensions.digest(convert_to(v_phone, 'UTF8'), 'sha256'), 'hex');

  PERFORM set_config('app.in_repair_rpc', '1', true);

  INSERT INTO public.customers (
    organization_id, profile_id, primary_branch_id, full_name, phone, email
  ) VALUES (
    v_branch.organization_id, p_profile_id, v_branch.id,
    trim(p_customer_name), v_phone, NULLIF(trim(COALESCE(p_customer_email, '')), '')
  )
  ON CONFLICT (organization_id, phone) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        email = COALESCE(EXCLUDED.email, public.customers.email),
        profile_id = COALESCE(public.customers.profile_id, EXCLUDED.profile_id)
  RETURNING id INTO v_customer_id;

  v_clean_prefix := COALESCE(NULLIF(upper(regexp_replace(COALESCE(p_repair_prefix, 'REP'), '[^A-Z0-9]', '', 'g')), ''), 'REP');
  v_repair_code := v_clean_prefix || '-' || to_char(now(), 'YYMMDD') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', '') FROM 1 FOR 5));

  INSERT INTO public.repair_tickets (
    organization_id, branch_id, customer_id, repair_code,
    device_brand, device_model, device_color, imei_last4,
    issue_category, reported_issue, customer_notes,
    booking_source, status, tracking_phone_hash
  ) VALUES (
    v_branch.organization_id, v_branch.id, v_customer_id, v_repair_code,
    trim(p_device_brand), trim(p_device_model),
    NULLIF(trim(COALESCE(p_device_color, '')), ''),
    NULLIF(trim(COALESCE(p_imei_last4, '')), ''),
    trim(p_issue_category), trim(p_reported_issue),
    NULLIF(trim(COALESCE(p_customer_notes, '')), ''),
    'online', 'booking_received', v_phone_hash
  )
  RETURNING id INTO v_ticket_id;

  INSERT INTO public.repair_status_history (
    organization_id, branch_id, ticket_id, from_status, to_status,
    actor_user_id, actor_role, note
  ) VALUES (
    v_branch.organization_id, v_branch.id, v_ticket_id, NULL, 'booking_received',
    p_profile_id, CASE WHEN p_profile_id IS NULL THEN 'guest' ELSE 'customer' END,
    'Online repair booking submitted for ' || trim(p_device_brand) || ' ' || trim(p_device_model)
  );

  RETURN jsonb_build_object(
    'ticket_id', v_ticket_id,
    'repair_code', v_repair_code,
    'branch_name', v_branch.name,
    'branch_city', v_branch.city,
    'status', 'booking_received'
  );
END;
$$;

-- 11B. Customer Decision on Repair Quotation (service_role only via repair-portal Edge Function)
CREATE OR REPLACE FUNCTION public.decide_repair_quotation_service(
  p_repair_code text,
  p_phone text,
  p_quotation_id uuid,
  p_decision text,
  p_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_digits text;
  v_phone_hash text;
  v_ticket public.repair_tickets%ROWTYPE;
  v_quote public.repair_quotations%ROWTYPE;
BEGIN
  IF current_user NOT IN ('service_role', 'postgres') THEN
    RAISE EXCEPTION 'Unauthorized RPC caller';
  END IF;

  IF p_decision NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'Decision must be approved or rejected';
  END IF;

  v_digits := right(regexp_replace(COALESCE(p_phone, ''), '\D', '', 'g'), 10);
  IF v_digits !~ '^[6-9][0-9]{9}$' THEN
    RAISE EXCEPTION 'Valid 10-digit Indian mobile number required';
  END IF;
  v_phone_hash := encode(extensions.digest(convert_to('+91' || v_digits, 'UTF8'), 'sha256'), 'hex');

  SELECT * INTO v_ticket
  FROM public.repair_tickets
  WHERE repair_code = upper(trim(p_repair_code))
    AND tracking_phone_hash = v_phone_hash
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Repair ticket verification failed';
  END IF;

  SELECT * INTO v_quote
  FROM public.repair_quotations
  WHERE id = p_quotation_id AND ticket_id = v_ticket.id
  FOR UPDATE;

  IF NOT FOUND OR v_quote.status NOT IN ('sent') THEN
    RAISE EXCEPTION 'Quotation is no longer awaiting customer decision';
  END IF;

  PERFORM set_config('app.in_repair_rpc', '1', true);

  UPDATE public.repair_quotations
  SET status = p_decision::public.repair_quotation_status,
      customer_decision_note = NULLIF(trim(COALESCE(p_note, '')), ''),
      decided_at = now()
  WHERE id = v_quote.id;

  IF p_decision = 'approved' THEN
    UPDATE public.repair_tickets
    SET approved_quotation_id = v_quote.id,
        approved_at = now(),
        status = 'repair_in_progress'
    WHERE id = v_ticket.id;

    UPDATE public.repair_jobs
    SET status = 'in_progress', started_at = COALESCE(started_at, now())
    WHERE ticket_id = v_ticket.id;

    INSERT INTO public.repair_status_history (
      organization_id, branch_id, ticket_id, from_status, to_status, actor_role, note
    ) VALUES (
      v_ticket.organization_id, v_ticket.branch_id, v_ticket.id,
      v_ticket.status, 'repair_in_progress', 'customer',
      'Customer approved quotation ' || v_quote.quote_number || COALESCE(' (' || NULLIF(trim(COALESCE(p_note, '')), '') || ')', '')
    );
  ELSE
    INSERT INTO public.repair_status_history (
      organization_id, branch_id, ticket_id, from_status, to_status, actor_role, note
    ) VALUES (
      v_ticket.organization_id, v_ticket.branch_id, v_ticket.id,
      v_ticket.status, v_ticket.status, 'customer',
      'Customer declined quotation ' || v_quote.quote_number || COALESCE(' (' || NULLIF(trim(COALESCE(p_note, '')), '') || ')', '')
    );
  END IF;

  RETURN jsonb_build_object(
    'ticket_id', v_ticket.id,
    'decision', p_decision,
    'next_status', CASE WHEN p_decision = 'approved' THEN 'repair_in_progress' ELSE v_ticket.status::text END
  );
END;
$$;

REVOKE ALL ON FUNCTION public.book_repair_service(
  uuid, text, text, text, uuid, text, text, text, text, text, text, text, text
) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.decide_repair_quotation_service(text, text, uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.book_repair_service(
  uuid, text, text, text, uuid, text, text, text, text, text, text, text, text
) TO service_role;
GRANT EXECUTE ON FUNCTION public.decide_repair_quotation_service(text, text, uuid, text, text) TO service_role;

-- 11C. Staff Intake / Check-in (SECURITY INVOKER)
CREATE OR REPLACE FUNCTION public.intake_repair_device(
  p_branch_id uuid,
  p_ticket_id uuid DEFAULT NULL,
  p_customer_name text DEFAULT NULL,
  p_customer_phone text DEFAULT NULL,
  p_device_brand text DEFAULT NULL,
  p_device_model text DEFAULT NULL,
  p_issue_category text DEFAULT NULL,
  p_reported_issue text DEFAULT NULL,
  p_imei_last4 text DEFAULT NULL,
  p_intake_condition_notes text DEFAULT NULL,
  p_accessories_left jsonb DEFAULT '[]'::jsonb,
  p_assigned_technician_id uuid DEFAULT NULL,
  p_repair_prefix text DEFAULT 'REP'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_branch public.branches%ROWTYPE;
  v_ticket public.repair_tickets%ROWTYPE;
  v_customer_id uuid;
  v_digits text;
  v_phone text;
  v_phone_hash text;
  v_ticket_id uuid;
  v_repair_code text;
  v_clean_prefix text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF NOT private.has_branch_permission(p_branch_id, 'repairs.intake') THEN
    RAISE EXCEPTION 'Missing repairs.intake permission for branch';
  END IF;

  SELECT * INTO v_branch FROM public.branches WHERE id = p_branch_id;
  IF NOT FOUND OR NOT v_branch.is_active THEN
    RAISE EXCEPTION 'Active branch required';
  END IF;

  PERFORM set_config('app.in_repair_rpc', '1', true);

  IF p_ticket_id IS NOT NULL THEN
    SELECT * INTO v_ticket FROM public.repair_tickets WHERE id = p_ticket_id FOR UPDATE;
    IF NOT FOUND OR v_ticket.branch_id <> p_branch_id THEN
      RAISE EXCEPTION 'Repair ticket not found at this branch';
    END IF;
    IF v_ticket.status <> 'booking_received' THEN
      RAISE EXCEPTION 'Only online bookings awaiting drop-off can undergo initial intake';
    END IF;

    UPDATE public.repair_tickets
    SET status = 'device_received',
        received_at = now(),
        intake_condition_notes = trim(p_intake_condition_notes),
        accessories_left = COALESCE(p_accessories_left, '[]'::jsonb),
        imei_last4 = COALESCE(NULLIF(trim(COALESCE(p_imei_last4, '')), ''), imei_last4),
        assigned_technician_id = COALESCE(p_assigned_technician_id, assigned_technician_id)
    WHERE id = v_ticket.id;

    INSERT INTO public.repair_status_history (
      organization_id, branch_id, ticket_id, from_status, to_status,
      actor_user_id, actor_role, note
    ) VALUES (
      v_branch.organization_id, p_branch_id, v_ticket.id, 'booking_received', 'device_received',
      v_uid, 'staff', trim(p_intake_condition_notes)
    );

    v_ticket_id := v_ticket.id;
    v_repair_code := v_ticket.repair_code;
  ELSE
    IF NULLIF(trim(COALESCE(p_customer_name, '')), '') IS NULL OR NULLIF(trim(COALESCE(p_customer_phone, '')), '') IS NULL THEN
      RAISE EXCEPTION 'Customer name and mobile are required for walk-in repair intake';
    END IF;

    v_digits := right(regexp_replace(p_customer_phone, '\D', '', 'g'), 10);
    IF v_digits !~ '^[6-9][0-9]{9}$' THEN RAISE EXCEPTION 'Valid 10-digit Indian mobile required'; END IF;
    v_phone := '+91' || v_digits;
    v_phone_hash := encode(extensions.digest(convert_to(v_phone, 'UTF8'), 'sha256'), 'hex');

    v_customer_id := private.resolve_customer_for_branch(p_branch_id, p_customer_name, v_phone, NULL, NULL, NULL);
    v_clean_prefix := COALESCE(NULLIF(upper(regexp_replace(COALESCE(p_repair_prefix, 'REP'), '[^A-Z0-9]', '', 'g')), ''), 'REP');
    v_repair_code := v_clean_prefix || '-' || to_char(now(), 'YYMMDD') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', '') FROM 1 FOR 5));

    INSERT INTO public.repair_tickets (
      organization_id, branch_id, customer_id, repair_code,
      device_brand, device_model, imei_last4, issue_category, reported_issue,
      intake_condition_notes, accessories_left, booking_source,
      status, assigned_technician_id, tracking_phone_hash, received_at
    ) VALUES (
      v_branch.organization_id, p_branch_id, v_customer_id, v_repair_code,
      trim(p_device_brand), trim(p_device_model),
      NULLIF(trim(COALESCE(p_imei_last4, '')), ''),
      COALESCE(NULLIF(trim(COALESCE(p_issue_category, '')), ''), 'General Inspection'),
      trim(p_reported_issue), trim(p_intake_condition_notes),
      COALESCE(p_accessories_left, '[]'::jsonb), 'walk_in',
      'device_received', p_assigned_technician_id, v_phone_hash, now()
    )
    RETURNING id INTO v_ticket_id;

    INSERT INTO public.repair_status_history (
      organization_id, branch_id, ticket_id, from_status, to_status,
      actor_user_id, actor_role, note
    ) VALUES (
      v_branch.organization_id, p_branch_id, v_ticket_id, NULL, 'device_received',
      v_uid, 'staff', 'Walk-in device intake: ' || trim(p_intake_condition_notes)
    );
  END IF;

  IF p_assigned_technician_id IS NOT NULL THEN
    UPDATE public.technician_assignments
    SET is_active = false, unassigned_at = now()
    WHERE ticket_id = v_ticket_id AND is_active = true;

    INSERT INTO public.technician_assignments (
      organization_id, branch_id, ticket_id, technician_id, assigned_by, is_active
    ) VALUES (
      v_branch.organization_id, p_branch_id, v_ticket_id, p_assigned_technician_id, v_uid, true
    );

    INSERT INTO public.repair_jobs (
      organization_id, branch_id, ticket_id, technician_id, status
    ) VALUES (
      v_branch.organization_id, p_branch_id, v_ticket_id, p_assigned_technician_id, 'queued'
    )
    ON CONFLICT (ticket_id) DO UPDATE
      SET technician_id = EXCLUDED.technician_id;
  END IF;

  RETURN jsonb_build_object('ticket_id', v_ticket_id, 'repair_code', v_repair_code);
END;
$$;

-- 11D. Assign Technician RPC (SECURITY INVOKER)
CREATE OR REPLACE FUNCTION public.assign_repair_technician(
  p_ticket_id uuid,
  p_technician_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_ticket public.repair_tickets%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;

  SELECT * INTO v_ticket FROM public.repair_tickets WHERE id = p_ticket_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Ticket not found'; END IF;

  IF NOT (
    private.has_branch_permission(v_ticket.branch_id, 'repairs.intake')
    OR private.has_branch_permission(v_ticket.branch_id, 'repairs.qc')
  ) THEN
    RAISE EXCEPTION 'Missing permission to assign repair technicians';
  END IF;

  UPDATE public.repair_tickets SET assigned_technician_id = p_technician_id WHERE id = v_ticket.id;

  UPDATE public.technician_assignments
  SET is_active = false, unassigned_at = now()
  WHERE ticket_id = v_ticket.id AND is_active = true;

  INSERT INTO public.technician_assignments (
    organization_id, branch_id, ticket_id, technician_id, assigned_by, is_active
  ) VALUES (
    v_ticket.organization_id, v_ticket.branch_id, v_ticket.id, p_technician_id, v_uid, true
  );

  INSERT INTO public.repair_jobs (
    organization_id, branch_id, ticket_id, technician_id, status
  ) VALUES (
    v_ticket.organization_id, v_ticket.branch_id, v_ticket.id, p_technician_id,
    CASE WHEN v_ticket.status = 'repair_in_progress' THEN 'in_progress'::public.repair_job_status ELSE 'queued'::public.repair_job_status END
  )
  ON CONFLICT (ticket_id) DO UPDATE
    SET technician_id = EXCLUDED.technician_id;

  RETURN jsonb_build_object('ticket_id', v_ticket.id, 'technician_id', p_technician_id);
END;
$$;

-- 11E. Technician Diagnosis Submission (SECURITY INVOKER)
CREATE OR REPLACE FUNCTION public.submit_repair_diagnosis(
  p_ticket_id uuid,
  p_findings text,
  p_recommended_action text DEFAULT NULL,
  p_estimated_hours numeric DEFAULT 2.0,
  p_is_liquid_damaged boolean DEFAULT false,
  p_is_power_on boolean DEFAULT true
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_ticket public.repair_tickets%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;

  SELECT * INTO v_ticket FROM public.repair_tickets WHERE id = p_ticket_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Ticket not found'; END IF;

  IF NOT (
    (v_ticket.assigned_technician_id = v_uid AND private.has_branch_permission(v_ticket.branch_id, 'repairs.work'))
    OR private.has_branch_permission(v_ticket.branch_id, 'repairs.qc')
  ) THEN
    RAISE EXCEPTION 'Only the assigned technician or bench QC lead may submit diagnostics';
  END IF;

  IF v_ticket.status NOT IN ('device_received', 'under_diagnosis') THEN
    RAISE EXCEPTION 'Ticket must be received or under diagnosis before logging diagnosis';
  END IF;

  INSERT INTO public.diagnostics (
    organization_id, branch_id, ticket_id, technician_id,
    findings, recommended_action, estimated_hours, is_liquid_damaged, is_power_on
  ) VALUES (
    v_ticket.organization_id, v_ticket.branch_id, v_ticket.id, v_uid,
    trim(p_findings), NULLIF(trim(COALESCE(p_recommended_action, '')), ''),
    p_estimated_hours, COALESCE(p_is_liquid_damaged, false), COALESCE(p_is_power_on, true)
  );

  IF v_ticket.status = 'device_received' THEN
    UPDATE public.repair_tickets SET status = 'under_diagnosis', diagnosed_at = now() WHERE id = v_ticket.id;
    INSERT INTO public.repair_status_history (
      organization_id, branch_id, ticket_id, from_status, to_status,
      actor_user_id, actor_role, note
    ) VALUES (
      v_ticket.organization_id, v_ticket.branch_id, v_ticket.id, 'device_received', 'under_diagnosis',
      v_uid, 'technician', trim(p_findings)
    );
  END IF;

  RETURN jsonb_build_object('ticket_id', v_ticket.id, 'status', 'under_diagnosis');
END;
$$;

-- 11F. Generate & Send Customer Quotation (SECURITY INVOKER)
CREATE OR REPLACE FUNCTION public.create_repair_quotation(
  p_ticket_id uuid,
  p_items jsonb,
  p_gst_rate_bps int DEFAULT 1800,
  p_notes text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_ticket public.repair_tickets%ROWTYPE;
  v_quote_id uuid;
  v_quote_num text;
  v_item RECORD;
  v_subtotal bigint := 0;
  v_tax bigint := 0;
  v_total bigint := 0;
  v_line_total bigint;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;

  SELECT * INTO v_ticket FROM public.repair_tickets WHERE id = p_ticket_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Ticket not found'; END IF;

  IF NOT private.has_branch_permission(v_ticket.branch_id, 'repairs.quote') THEN
    RAISE EXCEPTION 'Missing repairs.quote permission';
  END IF;

  IF v_ticket.status NOT IN ('under_diagnosis', 'quotation_sent', 'waiting_for_approval', 'device_received') THEN
    RAISE EXCEPTION 'Cannot generate quotation in current status %', v_ticket.status;
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'At least one quote line is required';
  END IF;

  PERFORM set_config('app.in_repair_rpc', '1', true);

  UPDATE public.repair_quotations
  SET status = 'superseded'
  WHERE ticket_id = v_ticket.id AND status IN ('draft', 'sent');

  v_quote_num := 'QTE-' || to_char(now(), 'YYMMDD') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', '') FROM 1 FOR 5));

  INSERT INTO public.repair_quotations (
    organization_id, branch_id, ticket_id, quote_number, status,
    gst_rate_bps, subtotal_paise, tax_paise, total_paise, created_by, notes
  ) VALUES (
    v_ticket.organization_id, v_ticket.branch_id, v_ticket.id, v_quote_num, 'sent',
    p_gst_rate_bps, 0, 0, 0, v_uid, NULLIF(trim(COALESCE(p_notes, '')), '')
  )
  RETURNING id INTO v_quote_id;

  FOR v_item IN
    SELECT
      (x->>'item_type')::text AS item_type,
      NULLIF(x->>'spare_part_id', '')::uuid AS spare_part_id,
      (x->>'description')::text AS description,
      (x->>'quantity')::int AS quantity,
      (x->>'unit_price_paise')::bigint AS unit_price_paise
    FROM jsonb_array_elements(p_items) AS x
  LOOP
    IF v_item.quantity IS NULL OR v_item.quantity <= 0 OR v_item.unit_price_paise < 0 THEN
      RAISE EXCEPTION 'Invalid quote item price or quantity';
    END IF;
    v_line_total := v_item.quantity * v_item.unit_price_paise;
    v_subtotal := v_subtotal + v_line_total;

    INSERT INTO public.repair_quotation_items (
      organization_id, quotation_id, item_type, spare_part_id,
      description, quantity, unit_price_paise, line_total_paise
    ) VALUES (
      v_ticket.organization_id, v_quote_id, v_item.item_type, v_item.spare_part_id,
      trim(v_item.description), v_item.quantity, v_item.unit_price_paise, v_line_total
    );
  END LOOP;

  v_tax := ROUND((v_subtotal::numeric * p_gst_rate_bps) / 10000)::bigint;
  v_total := v_subtotal + v_tax;

  UPDATE public.repair_quotations
  SET subtotal_paise = v_subtotal, tax_paise = v_tax, total_paise = v_total
  WHERE id = v_quote_id;

  UPDATE public.repair_tickets
  SET status = 'waiting_for_approval'
  WHERE id = v_ticket.id;

  INSERT INTO public.repair_status_history (
    organization_id, branch_id, ticket_id, from_status, to_status,
    actor_user_id, actor_role, note
  ) VALUES
    (v_ticket.organization_id, v_ticket.branch_id, v_ticket.id, v_ticket.status, 'quotation_sent',
     v_uid, 'staff', 'Quotation ' || v_quote_num || ' prepared'),
    (v_ticket.organization_id, v_ticket.branch_id, v_ticket.id, 'quotation_sent', 'waiting_for_approval',
     v_uid, 'staff', 'Awaiting customer approval on ' || v_quote_num);

  RETURN jsonb_build_object('quotation_id', v_quote_id, 'quote_number', v_quote_num, 'total_paise', v_total);
END;
$$;

-- 11G. Issue Requested Spare Part to Repair Job (SECURITY INVOKER)
CREATE OR REPLACE FUNCTION public.issue_repair_spare_part(
  p_part_usage_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_usage public.part_usage%ROWTYPE;
  v_part public.spare_parts%ROWTYPE;
  v_before int;
  v_after int;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;

  SELECT * INTO v_usage FROM public.part_usage WHERE id = p_part_usage_id FOR UPDATE;
  IF NOT FOUND OR v_usage.status <> 'requested' THEN
    RAISE EXCEPTION 'Spare part request not found or already processed';
  END IF;

  IF NOT (
    private.has_branch_permission(v_usage.branch_id, 'inventory.adjust')
    OR private.has_branch_permission(v_usage.branch_id, 'repairs.qc')
    OR private.has_branch_permission(v_usage.branch_id, 'repairs.intake')
  ) THEN
    RAISE EXCEPTION 'Missing permission to issue branch spare parts';
  END IF;

  SELECT * INTO v_part FROM public.spare_parts WHERE id = v_usage.spare_part_id FOR UPDATE;
  IF NOT FOUND OR (v_part.on_hand_qty - v_part.reserved_qty) < v_usage.quantity THEN
    RAISE EXCEPTION 'Insufficient spare part stock at branch for %', COALESCE(v_part.name, 'Part');
  END IF;

  v_before := v_part.on_hand_qty;
  v_after := v_before - v_usage.quantity;

  PERFORM set_config('app.in_repair_rpc', '1', true);

  UPDATE public.spare_parts SET on_hand_qty = v_after WHERE id = v_part.id;
  UPDATE public.part_usage SET status = 'issued', issued_by = v_uid WHERE id = v_usage.id;

  INSERT INTO public.part_movements (
    organization_id, branch_id, spare_part_id, movement_type,
    quantity_delta, before_qty, after_qty, reference_id, note, actor_user_id
  ) VALUES (
    v_usage.organization_id, v_usage.branch_id, v_part.id, 'issue_to_job',
    -v_usage.quantity, v_before, v_after, v_usage.ticket_id::text,
    'Issued to repair job', v_uid
  );

  RETURN jsonb_build_object('part_usage_id', v_usage.id, 'after_qty', v_after);
END;
$$;

-- 11H. Technician Progress & Submit for Quality Check (SECURITY INVOKER)
CREATE OR REPLACE FUNCTION public.submit_repair_for_qc(
  p_ticket_id uuid,
  p_bench_notes text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_ticket public.repair_tickets%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;

  SELECT * INTO v_ticket FROM public.repair_tickets WHERE id = p_ticket_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Ticket not found'; END IF;

  IF NOT (
    (v_ticket.assigned_technician_id = v_uid AND private.has_branch_permission(v_ticket.branch_id, 'repairs.work'))
    OR private.has_branch_permission(v_ticket.branch_id, 'repairs.qc')
  ) THEN
    RAISE EXCEPTION 'Only the assigned technician may submit job for QC';
  END IF;

  IF v_ticket.status <> 'repair_in_progress' OR v_ticket.approved_quotation_id IS NULL THEN
    RAISE EXCEPTION 'Repair must be approved and in progress before submitting for quality inspection';
  END IF;

  UPDATE public.repair_jobs
  SET status = 'qc_submitted', bench_notes = trim(p_bench_notes), submitted_qc_at = now()
  WHERE ticket_id = v_ticket.id;

  UPDATE public.part_usage SET status = 'consumed'
  WHERE ticket_id = v_ticket.id AND status = 'issued';

  UPDATE public.repair_tickets SET status = 'quality_check' WHERE id = v_ticket.id;

  INSERT INTO public.repair_status_history (
    organization_id, branch_id, ticket_id, from_status, to_status,
    actor_user_id, actor_role, note
  ) VALUES (
    v_ticket.organization_id, v_ticket.branch_id, v_ticket.id, 'repair_in_progress', 'quality_check',
    v_uid, 'technician', trim(p_bench_notes)
  );

  RETURN jsonb_build_object('ticket_id', v_ticket.id, 'status', 'quality_check');
END;
$$;

-- 11I. Quality Check Approval / Rework (SECURITY INVOKER)
CREATE OR REPLACE FUNCTION public.review_repair_quality_check(
  p_ticket_id uuid,
  p_passed boolean,
  p_qc_notes text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_ticket public.repair_tickets%ROWTYPE;
  v_next_status public.repair_status;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;

  SELECT * INTO v_ticket FROM public.repair_tickets WHERE id = p_ticket_id FOR UPDATE;
  IF NOT FOUND OR v_ticket.status <> 'quality_check' THEN
    RAISE EXCEPTION 'Ticket is not awaiting quality check';
  END IF;

  IF NOT private.has_branch_permission(v_ticket.branch_id, 'repairs.qc') THEN
    RAISE EXCEPTION 'Missing repairs.qc permission';
  END IF;

  IF p_passed THEN
    v_next_status := 'ready_for_pickup';
    UPDATE public.repair_jobs
    SET status = 'qc_passed', qc_notes = trim(p_qc_notes), qc_reviewed_at = now(), qc_reviewed_by = v_uid
    WHERE ticket_id = v_ticket.id;

    UPDATE public.repair_tickets
    SET status = 'ready_for_pickup', qc_passed_at = now(), ready_at = now()
    WHERE id = v_ticket.id;
  ELSE
    v_next_status := 'repair_in_progress';
    UPDATE public.repair_jobs
    SET status = 'qc_rework', qc_notes = trim(p_qc_notes), qc_reviewed_at = now(), qc_reviewed_by = v_uid
    WHERE ticket_id = v_ticket.id;

    UPDATE public.repair_tickets SET status = 'repair_in_progress' WHERE id = v_ticket.id;
  END IF;

  INSERT INTO public.repair_status_history (
    organization_id, branch_id, ticket_id, from_status, to_status,
    actor_user_id, actor_role, note
  ) VALUES (
    v_ticket.organization_id, v_ticket.branch_id, v_ticket.id, 'quality_check', v_next_status,
    v_uid, 'qc_lead', trim(p_qc_notes)
  );

  RETURN jsonb_build_object('ticket_id', v_ticket.id, 'status', v_next_status);
END;
$$;

-- 11J. Payment Collection, Repair Delivery & 90-Day Warranty Issuance (SECURITY INVOKER)
CREATE OR REPLACE FUNCTION public.complete_repair_handover(
  p_ticket_id uuid,
  p_payment_method public.payment_method,
  p_amount_paise bigint,
  p_provider_ref text DEFAULT NULL,
  p_warranty_days int DEFAULT 90,
  p_warranty_prefix text DEFAULT 'WRN'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_ticket public.repair_tickets%ROWTYPE;
  v_warranty_num text;
  v_clean_prefix text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;

  SELECT * INTO v_ticket FROM public.repair_tickets WHERE id = p_ticket_id FOR UPDATE;
  IF NOT FOUND OR v_ticket.status <> 'ready_for_pickup' THEN
    RAISE EXCEPTION 'Ticket must pass quality check and be ready for pickup before handover';
  END IF;

  IF NOT private.has_branch_permission(v_ticket.branch_id, 'repairs.handover') THEN
    RAISE EXCEPTION 'Missing repairs.handover permission';
  END IF;

  IF p_payment_method NOT IN ('cash', 'upi', 'card', 'bank_transfer') THEN
    RAISE EXCEPTION 'Invalid repair handover payment method';
  END IF;

  PERFORM set_config('app.in_commerce_rpc', '1', true);

  IF p_amount_paise > 0 THEN
    INSERT INTO public.payments (
      organization_id, branch_id, customer_id, repair_ticket_id,
      method, status, amount_paise, provider, provider_ref, recorded_by
    ) VALUES (
      v_ticket.organization_id, v_ticket.branch_id, v_ticket.customer_id, v_ticket.id,
      p_payment_method, 'captured', p_amount_paise, 'manual',
      NULLIF(trim(COALESCE(p_provider_ref, '')), ''), v_uid
    );
  END IF;

  IF p_warranty_days > 0 THEN
    v_clean_prefix := COALESCE(NULLIF(upper(regexp_replace(COALESCE(p_warranty_prefix, 'WRN'), '[^A-Z0-9]', '', 'g')), ''), 'WRN');
    v_warranty_num := v_clean_prefix || '-' || upper(substring(replace(gen_random_uuid()::text, '-', '') FROM 1 FOR 8));

    INSERT INTO public.warranties (
      organization_id, branch_id, customer_id, warranty_number,
      source_type, repair_ticket_id, device_unit_id, device_label, imei_last4,
      coverage_type, duration_months, duration_days, starts_at, ends_at, terms_summary
    ) VALUES (
      v_ticket.organization_id, v_ticket.branch_id, v_ticket.customer_id, v_warranty_num,
      'repair', v_ticket.id, v_ticket.device_unit_id,
      v_ticket.device_brand || ' ' || v_ticket.device_model || ' (' || v_ticket.issue_category || ')',
      v_ticket.imei_last4, 'repair_service', 0, p_warranty_days,
      now(), now() + make_interval(days => p_warranty_days),
      p_warranty_days || '-day workmanship and replaced spare part warranty for repair ticket ' || v_ticket.repair_code || '.'
    );
  END IF;

  UPDATE public.repair_tickets
  SET status = 'delivered',
      payment_status = CASE WHEN p_amount_paise > 0 THEN 'captured'::public.payment_status ELSE payment_status END,
      delivered_at = now()
  WHERE id = v_ticket.id;

  INSERT INTO public.repair_status_history (
    organization_id, branch_id, ticket_id, from_status, to_status,
    actor_user_id, actor_role, note
  ) VALUES (
    v_ticket.organization_id, v_ticket.branch_id, v_ticket.id, 'ready_for_pickup', 'delivered',
    v_uid, 'staff', 'Handover completed' || COALESCE('; warranty ' || v_warranty_num, '')
  );

  RETURN jsonb_build_object(
    'ticket_id', v_ticket.id,
    'status', 'delivered',
    'warranty_number', v_warranty_num
  );
END;
$$;

-- 11K. Cancel Repair Ticket RPC (SECURITY INVOKER)
CREATE OR REPLACE FUNCTION public.cancel_repair_ticket(
  p_ticket_id uuid,
  p_reason text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_ticket public.repair_tickets%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;

  SELECT * INTO v_ticket FROM public.repair_tickets WHERE id = p_ticket_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Ticket not found'; END IF;

  IF NOT (
    private.has_branch_permission(v_ticket.branch_id, 'repairs.intake')
    OR private.has_branch_permission(v_ticket.branch_id, 'repairs.handover')
    OR private.has_branch_permission(v_ticket.branch_id, 'repairs.qc')
  ) THEN
    RAISE EXCEPTION 'Missing permission to cancel repair ticket';
  END IF;

  IF v_ticket.status IN ('delivered', 'cancelled') THEN
    RAISE EXCEPTION 'Cannot cancel ticket in status %', v_ticket.status;
  END IF;

  UPDATE public.repair_tickets
  SET status = 'cancelled', cancelled_at = now()
  WHERE id = v_ticket.id;

  INSERT INTO public.repair_status_history (
    organization_id, branch_id, ticket_id, from_status, to_status,
    actor_user_id, actor_role, note
  ) VALUES (
    v_ticket.organization_id, v_ticket.branch_id, v_ticket.id, v_ticket.status, 'cancelled',
    v_uid, 'staff', trim(p_reason)
  );

  RETURN jsonb_build_object('ticket_id', v_ticket.id, 'status', 'cancelled');
END;
$$;

REVOKE ALL ON FUNCTION public.intake_repair_device(
  uuid, uuid, text, text, text, text, text, text, text, text, jsonb, uuid, text
) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.assign_repair_technician(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.submit_repair_diagnosis(uuid, text, text, numeric, boolean, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.create_repair_quotation(uuid, jsonb, int, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.issue_repair_spare_part(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.submit_repair_for_qc(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.review_repair_quality_check(uuid, boolean, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.complete_repair_handover(uuid, public.payment_method, bigint, text, int, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.cancel_repair_ticket(uuid, text) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.intake_repair_device(
  uuid, uuid, text, text, text, text, text, text, text, text, jsonb, uuid, text
) TO authenticated;
GRANT EXECUTE ON FUNCTION public.assign_repair_technician(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_repair_diagnosis(uuid, text, text, numeric, boolean, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_repair_quotation(uuid, jsonb, int, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.issue_repair_spare_part(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_repair_for_qc(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.review_repair_quality_check(uuid, boolean, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_repair_handover(uuid, public.payment_method, bigint, text, int, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_repair_ticket(uuid, text) TO authenticated;

-- 12. Seed Repair Issue Catalog & Sample Spare Parts (Idempotent)
INSERT INTO public.repair_issue_catalog (organization_id, slug, title, description, estimated_turnaround_hours, starting_price_paise, sort_order)
VALUES
  ('019b0000-0000-7000-8000-000000000001', 'display-replacement', 'Display & Touch Glass Replacement', 'OEM-grade OLED/LTPO assembly replacement with TrueTone/calibration check.', 3, 299900, 1),
  ('019b0000-0000-7000-8000-000000000001', 'battery-service', 'Battery Replacement & Calibration', 'High-cycle fresh cell replacement with thermal gasket resealing.', 2, 149900, 2),
  ('019b0000-0000-7000-8000-000000000001', 'charging-port', 'Charging Port & Power IC', 'USB-C / Lightning port cleaning, flex module replacement, or fast-charge IC repair.', 3, 129900, 3),
  ('019b0000-0000-7000-8000-000000000001', 'liquid-damage', 'Liquid Damage Ultrasonic Recovery', 'Precision ultrasonic logic-board cleaning and short-circuit board diagnostics.', 24, 99900, 4),
  ('019b0000-0000-7000-8000-000000000001', 'camera-module', 'Camera Lens & OIS Module', 'Rear sensor/OIS module replacement or sapphire protective lens swap.', 4, 249900, 5),
  ('019b0000-0000-7000-8000-000000000001', 'speaker-audio', 'Earpiece, Speaker & Mic Diagnostics', 'Acoustic mesh restoration and flex audio assembly servicing.', 2, 89900, 6)
ON CONFLICT (organization_id, slug) DO NOTHING;

INSERT INTO public.spare_parts (id, organization_id, branch_id, part_sku, name, compatible_models, on_hand_qty, low_stock_threshold, unit_selling_paise)
VALUES
  ('019b0000-0000-7000-8000-000000000901', '019b0000-0000-7000-8000-000000000001', '019b0000-0000-7000-8000-000000000101', 'PRT-IP15-OLED', 'iPhone 15 OLED Display Assembly', 'iPhone 15', 5, 2, 1690000),
  ('019b0000-0000-7000-8000-000000000902', '019b0000-0000-7000-8000-000000000001', '019b0000-0000-7000-8000-000000000101', 'PRT-IP14P-BAT', 'iPhone 14 Pro OEM Battery Cell', 'iPhone 14 Pro', 8, 3, 449000),
  ('019b0000-0000-7000-8000-000000000903', '019b0000-0000-7000-8000-000000000001', '019b0000-0000-7000-8000-000000000102', 'PRT-S24-USBC', 'Galaxy S24 USB-C Charging Sub-Board', 'Samsung Galaxy S24', 6, 2, 249000)
ON CONFLICT (branch_id, part_sku) DO NOTHING;

INSERT INTO public.spare_part_costs (spare_part_id, organization_id, branch_id, unit_cost_paise)
VALUES
  ('019b0000-0000-7000-8000-000000000901', '019b0000-0000-7000-8000-000000000001', '019b0000-0000-7000-8000-000000000101', 1240000),
  ('019b0000-0000-7000-8000-000000000902', '019b0000-0000-7000-8000-000000000001', '019b0000-0000-7000-8000-000000000101', 270000),
  ('019b0000-0000-7000-8000-000000000903', '019b0000-0000-7000-8000-000000000001', '019b0000-0000-7000-8000-000000000102', 135000)
ON CONFLICT (spare_part_id) DO NOTHING;
