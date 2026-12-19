-- ============================================================================
-- Stage 8A (Canonical): Customer Portal, Exchange, Warranty Claims & Notifications
-- Tables, Indexes, Helpers, Guards, Strict RLS & Realtime Publication
-- ============================================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'exchange_status' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.exchange_status AS ENUM (
      'submitted',
      'under_inspection',
      'offer_sent',
      'accepted',
      'rejected',
      'completed',
      'cancelled'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'warranty_claim_status' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.warranty_claim_status AS ENUM (
      'submitted', 'reviewing', 'approved', 'resolved', 'rejected'
    );
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.exchange_requests (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  exchange_code text NOT NULL,
  device_brand text NOT NULL,
  device_model text NOT NULL,
  storage_label text NOT NULL,
  device_age_months int NOT NULL CHECK (device_age_months >= 0 AND device_age_months <= 240),
  declared_condition text NOT NULL CHECK (declared_condition IN ('like_new', 'good', 'fair', 'damaged')),
  defects_summary text,
  repair_history text,
  expected_price_paise bigint CHECK (expected_price_paise IS NULL OR expected_price_paise >= 0),
  photo_paths jsonb NOT NULL DEFAULT '[]'::jsonb,
  status public.exchange_status NOT NULL DEFAULT 'submitted',
  admitted_device_unit_id uuid REFERENCES public.device_units(id) ON DELETE SET NULL,
  tracking_phone_hash text NOT NULL,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT exchange_requests_org_code_uq UNIQUE (organization_id, exchange_code)
);

CREATE INDEX IF NOT EXISTS exchange_requests_org_idx ON public.exchange_requests (organization_id, submitted_at DESC);
CREATE INDEX IF NOT EXISTS exchange_requests_branch_status_idx ON public.exchange_requests (branch_id, status, submitted_at DESC);
CREATE INDEX IF NOT EXISTS exchange_requests_customer_idx ON public.exchange_requests (customer_id);
CREATE INDEX IF NOT EXISTS exchange_requests_unit_idx ON public.exchange_requests (admitted_device_unit_id) WHERE admitted_device_unit_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.exchange_valuations (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  request_id uuid NOT NULL REFERENCES public.exchange_requests(id) ON DELETE CASCADE,
  inspector_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  inspection_grade public.device_condition_grade NOT NULL,
  battery_verified boolean NOT NULL DEFAULT false,
  battery_pct int CHECK (battery_pct IS NULL OR (battery_pct BETWEEN 1 AND 100)),
  screen_condition text NOT NULL,
  body_condition text NOT NULL,
  defects_found text,
  inspector_notes text,
  offered_amount_paise bigint NOT NULL CHECK (offered_amount_paise >= 0),
  status text NOT NULL DEFAULT 'offered' CHECK (status IN ('offered', 'accepted', 'declined', 'superseded')),
  customer_responded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS exchange_valuations_org_idx ON public.exchange_valuations (organization_id);
CREATE INDEX IF NOT EXISTS exchange_valuations_branch_idx ON public.exchange_valuations (branch_id);
CREATE INDEX IF NOT EXISTS exchange_valuations_req_idx ON public.exchange_valuations (request_id, created_at DESC);
CREATE INDEX IF NOT EXISTS exchange_valuations_inspector_idx ON public.exchange_valuations (inspector_id);

CREATE TABLE IF NOT EXISTS public.warranty_claims (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  warranty_id uuid NOT NULL REFERENCES public.warranties(id) ON DELETE RESTRICT,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  claim_code text NOT NULL,
  issue_description text NOT NULL,
  status public.warranty_claim_status NOT NULL DEFAULT 'submitted',
  resolution_notes text,
  handled_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT warranty_claims_org_code_uq UNIQUE (organization_id, claim_code)
);

CREATE INDEX IF NOT EXISTS warranty_claims_org_idx ON public.warranty_claims (organization_id, submitted_at DESC);
CREATE INDEX IF NOT EXISTS warranty_claims_branch_idx ON public.warranty_claims (branch_id, status);
CREATE INDEX IF NOT EXISTS warranty_claims_warranty_idx ON public.warranty_claims (warranty_id);
CREATE INDEX IF NOT EXISTS warranty_claims_customer_idx ON public.warranty_claims (customer_id);
CREATE INDEX IF NOT EXISTS warranty_claims_handled_by_idx ON public.warranty_claims (handled_by) WHERE handled_by IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid REFERENCES public.branches(id) ON DELETE CASCADE,
  profile_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  customer_id uuid REFERENCES public.customers(id) ON DELETE CASCADE,
  channel text NOT NULL DEFAULT 'in_app' CHECK (channel IN ('in_app', 'email', 'sms', 'whatsapp')),
  event_type text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_read boolean NOT NULL DEFAULT false,
  delivery_status text NOT NULL DEFAULT 'delivered' CHECK (delivery_status IN ('delivered', 'queued', 'skipped_no_provider')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS notifications_profile_idx ON public.notifications (profile_id, is_read, created_at DESC) WHERE profile_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS notifications_customer_idx ON public.notifications (customer_id, created_at DESC) WHERE customer_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS notifications_branch_idx ON public.notifications (branch_id, created_at DESC) WHERE branch_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS notifications_org_idx ON public.notifications (organization_id, created_at DESC);

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'notifications'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
    END IF;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION private.is_exchange_customer(p_request_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.exchange_requests er
    JOIN public.customers c ON c.id = er.customer_id
    WHERE er.id = p_request_id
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
  ) OR EXISTS (
    SELECT 1 FROM public.exchange_requests er
    WHERE er.customer_id = p_customer_id
      AND (SELECT private.has_branch_permission(er.branch_id, 'customers.read'))
  );
$$;

CREATE OR REPLACE FUNCTION private.require_exchange_rpc_context()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  IF current_user IN ('service_role', 'postgres') THEN
    RETURN NEW;
  END IF;
  IF COALESCE(current_setting('app.in_exchange_rpc', true), '') <> '1' THEN
    RAISE EXCEPTION 'Direct mutation of exchange workflow tables is forbidden; use sanctioned RPCs';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION private.protect_notification_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  IF current_user IN ('service_role', 'postgres') THEN
    RETURN NEW;
  END IF;
  IF NEW.organization_id IS DISTINCT FROM OLD.organization_id
     OR NEW.branch_id IS DISTINCT FROM OLD.branch_id
     OR NEW.profile_id IS DISTINCT FROM OLD.profile_id
     OR NEW.customer_id IS DISTINCT FROM OLD.customer_id
     OR NEW.channel IS DISTINCT FROM OLD.channel
     OR NEW.event_type IS DISTINCT FROM OLD.event_type
     OR NEW.title IS DISTINCT FROM OLD.title
     OR NEW.body IS DISTINCT FROM OLD.body
     OR NEW.metadata IS DISTINCT FROM OLD.metadata
     OR NEW.delivery_status IS DISTINCT FROM OLD.delivery_status THEN
    RAISE EXCEPTION 'Only notification read status may be updated';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.is_exchange_customer(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.is_exchange_customer(uuid) TO authenticated;
REVOKE ALL ON FUNCTION private.require_exchange_rpc_context() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.protect_notification_columns() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_exchange_requests_updated_at ON public.exchange_requests;
CREATE TRIGGER trg_exchange_requests_updated_at BEFORE UPDATE ON public.exchange_requests FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();
DROP TRIGGER IF EXISTS trg_exchange_valuations_updated_at ON public.exchange_valuations;
CREATE TRIGGER trg_exchange_valuations_updated_at BEFORE UPDATE ON public.exchange_valuations FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();
DROP TRIGGER IF EXISTS trg_warranty_claims_updated_at ON public.warranty_claims;
CREATE TRIGGER trg_warranty_claims_updated_at BEFORE UPDATE ON public.warranty_claims FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_guard_exchange_requests ON public.exchange_requests;
CREATE TRIGGER trg_guard_exchange_requests BEFORE UPDATE ON public.exchange_requests FOR EACH ROW EXECUTE FUNCTION private.require_exchange_rpc_context();
DROP TRIGGER IF EXISTS trg_guard_exchange_valuations ON public.exchange_valuations;
CREATE TRIGGER trg_guard_exchange_valuations BEFORE INSERT OR UPDATE ON public.exchange_valuations FOR EACH ROW EXECUTE FUNCTION private.require_exchange_rpc_context();
DROP TRIGGER IF EXISTS trg_guard_warranty_claims ON public.warranty_claims;
CREATE TRIGGER trg_guard_warranty_claims BEFORE INSERT OR UPDATE ON public.warranty_claims FOR EACH ROW EXECUTE FUNCTION private.require_exchange_rpc_context();
DROP TRIGGER IF EXISTS trg_protect_notifications ON public.notifications;
CREATE TRIGGER trg_protect_notifications BEFORE UPDATE ON public.notifications FOR EACH ROW EXECUTE FUNCTION private.protect_notification_columns();

DROP TRIGGER IF EXISTS trg_audit_exchange_requests ON public.exchange_requests;
CREATE TRIGGER trg_audit_exchange_requests AFTER INSERT OR UPDATE ON public.exchange_requests FOR EACH ROW EXECUTE FUNCTION private.log_audit_event();
DROP TRIGGER IF EXISTS trg_audit_exchange_valuations ON public.exchange_valuations;
CREATE TRIGGER trg_audit_exchange_valuations AFTER INSERT OR UPDATE ON public.exchange_valuations FOR EACH ROW EXECUTE FUNCTION private.log_audit_event();
DROP TRIGGER IF EXISTS trg_audit_warranty_claims ON public.warranty_claims;
CREATE TRIGGER trg_audit_warranty_claims AFTER INSERT OR UPDATE ON public.warranty_claims FOR EACH ROW EXECUTE FUNCTION private.log_audit_event();

ALTER TABLE public.exchange_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exchange_requests FORCE ROW LEVEL SECURITY;
ALTER TABLE public.exchange_valuations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exchange_valuations FORCE ROW LEVEL SECURITY;
ALTER TABLE public.warranty_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.warranty_claims FORCE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.exchange_requests, public.exchange_valuations, public.warranty_claims, public.notifications
  FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE ON public.exchange_requests, public.exchange_valuations,
  public.warranty_claims, public.notifications TO authenticated;

ALTER POLICY device_units_write_insert ON public.device_units
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'purchases.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.adjust'))
    OR (SELECT private.has_branch_permission(branch_id, 'exchange.approve'))
  );

ALTER POLICY device_unit_identifiers_write_insert ON public.device_unit_identifiers
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'purchases.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.adjust'))
    OR (SELECT private.has_branch_permission(branch_id, 'exchange.approve'))
  );

ALTER POLICY device_unit_costs_write_insert ON public.device_unit_costs
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'purchases.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'exchange.approve'))
  );

ALTER POLICY inventory_balances_write_insert ON public.inventory_balances
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'purchases.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.adjust'))
    OR (SELECT private.has_branch_permission(branch_id, 'transfers.execute'))
    OR (SELECT private.has_branch_permission(branch_id, 'exchange.approve'))
  );

ALTER POLICY inventory_balances_write_update ON public.inventory_balances
  USING (
    (SELECT private.has_branch_permission(branch_id, 'purchases.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.adjust'))
    OR (SELECT private.has_branch_permission(branch_id, 'transfers.execute'))
    OR (SELECT private.has_branch_permission(branch_id, 'pos.create_sale'))
    OR (SELECT private.has_branch_permission(branch_id, 'orders.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'finance.refund'))
    OR (SELECT private.has_branch_permission(branch_id, 'exchange.approve'))
  )
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'purchases.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.adjust'))
    OR (SELECT private.has_branch_permission(branch_id, 'transfers.execute'))
    OR (SELECT private.has_branch_permission(branch_id, 'pos.create_sale'))
    OR (SELECT private.has_branch_permission(branch_id, 'orders.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'finance.refund'))
    OR (SELECT private.has_branch_permission(branch_id, 'exchange.approve'))
  );

ALTER POLICY inventory_movements_write_insert ON public.inventory_movements
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'purchases.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.adjust'))
    OR (SELECT private.has_branch_permission(branch_id, 'transfers.execute'))
    OR (SELECT private.has_branch_permission(branch_id, 'pos.create_sale'))
    OR (SELECT private.has_branch_permission(branch_id, 'orders.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'finance.refund'))
    OR (SELECT private.has_branch_permission(branch_id, 'exchange.approve'))
  );

DROP POLICY IF EXISTS exchange_requests_auth_select ON public.exchange_requests;
CREATE POLICY exchange_requests_auth_select ON public.exchange_requests
  FOR SELECT TO authenticated
  USING (
    (SELECT private.is_customer_owner(customer_id))
    OR (SELECT private.has_org_permission(organization_id, 'exchange.inspect'))
    OR (SELECT private.has_branch_permission(branch_id, 'exchange.inspect'))
    OR (SELECT private.has_branch_permission(branch_id, 'exchange.approve'))
  );

DROP POLICY IF EXISTS exchange_requests_auth_update ON public.exchange_requests;
CREATE POLICY exchange_requests_auth_update ON public.exchange_requests
  FOR UPDATE TO authenticated
  USING (
    (SELECT private.is_customer_owner(customer_id))
    OR (SELECT private.has_branch_permission(branch_id, 'exchange.inspect'))
    OR (SELECT private.has_branch_permission(branch_id, 'exchange.approve'))
  )
  WITH CHECK (
    (SELECT private.is_customer_owner(customer_id))
    OR (SELECT private.has_branch_permission(branch_id, 'exchange.inspect'))
    OR (SELECT private.has_branch_permission(branch_id, 'exchange.approve'))
  );

DROP POLICY IF EXISTS exchange_valuations_auth_select ON public.exchange_valuations;
CREATE POLICY exchange_valuations_auth_select ON public.exchange_valuations
  FOR SELECT TO authenticated
  USING (
    (SELECT private.is_exchange_customer(request_id))
    OR (SELECT private.has_org_permission(organization_id, 'exchange.inspect'))
    OR (SELECT private.has_branch_permission(branch_id, 'exchange.inspect'))
    OR (SELECT private.has_branch_permission(branch_id, 'exchange.approve'))
  );

DROP POLICY IF EXISTS exchange_valuations_auth_insert ON public.exchange_valuations;
CREATE POLICY exchange_valuations_auth_insert ON public.exchange_valuations
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.has_branch_permission(branch_id, 'exchange.inspect')));

DROP POLICY IF EXISTS exchange_valuations_auth_update ON public.exchange_valuations;
CREATE POLICY exchange_valuations_auth_update ON public.exchange_valuations
  FOR UPDATE TO authenticated
  USING (
    (SELECT private.is_exchange_customer(request_id))
    OR (SELECT private.has_branch_permission(branch_id, 'exchange.inspect'))
  )
  WITH CHECK (
    (SELECT private.is_exchange_customer(request_id))
    OR (SELECT private.has_branch_permission(branch_id, 'exchange.inspect'))
  );

DROP POLICY IF EXISTS warranty_claims_auth_select ON public.warranty_claims;
CREATE POLICY warranty_claims_auth_select ON public.warranty_claims
  FOR SELECT TO authenticated
  USING (
    (SELECT private.is_customer_owner(customer_id))
    OR (SELECT private.has_org_permission(organization_id, 'orders.read'))
    OR (SELECT private.has_branch_permission(branch_id, 'orders.read'))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
  );

DROP POLICY IF EXISTS warranty_claims_auth_insert ON public.warranty_claims;
CREATE POLICY warranty_claims_auth_insert ON public.warranty_claims
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.is_customer_owner(customer_id))
    OR (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
  );

DROP POLICY IF EXISTS warranty_claims_auth_update ON public.warranty_claims;
CREATE POLICY warranty_claims_auth_update ON public.warranty_claims
  FOR UPDATE TO authenticated
  USING (
    (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
    OR (SELECT private.has_branch_permission(branch_id, 'orders.manage'))
  )
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
    OR (SELECT private.has_branch_permission(branch_id, 'orders.manage'))
  );

DROP POLICY IF EXISTS notifications_auth_select ON public.notifications;
CREATE POLICY notifications_auth_select ON public.notifications
  FOR SELECT TO authenticated
  USING (
    profile_id = (SELECT auth.uid())
    OR (customer_id IS NOT NULL AND (SELECT private.is_customer_owner(customer_id)))
    OR (branch_id IS NOT NULL AND (SELECT private.has_branch_permission(branch_id, 'orders.read')))
  );

DROP POLICY IF EXISTS notifications_auth_insert ON public.notifications;
CREATE POLICY notifications_auth_insert ON public.notifications
  FOR INSERT TO authenticated
  WITH CHECK (
    profile_id = (SELECT auth.uid())
    OR (customer_id IS NOT NULL AND (SELECT private.is_customer_owner(customer_id)))
    OR (branch_id IS NOT NULL AND (SELECT private.has_branch_permission(branch_id, 'branches.view')))
  );

DROP POLICY IF EXISTS notifications_auth_update ON public.notifications;
CREATE POLICY notifications_auth_update ON public.notifications
  FOR UPDATE TO authenticated
  USING (
    profile_id = (SELECT auth.uid())
    OR (customer_id IS NOT NULL AND (SELECT private.is_customer_owner(customer_id)))
  )
  WITH CHECK (
    profile_id = (SELECT auth.uid())
    OR (customer_id IS NOT NULL AND (SELECT private.is_customer_owner(customer_id)))
  );
