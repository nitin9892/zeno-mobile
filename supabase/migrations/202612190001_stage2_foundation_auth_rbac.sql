-- ============================================================================
-- Stage 2: Supabase Foundation, Organizations, Branches, Identity, RBAC & Audit
-- ============================================================================

-- 1. Non-exposed private schema for security helpers & trigger logic
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated;

-- RFC 9562 time-ordered UUIDv7 generator for PostgreSQL 17 (prevents B-tree fragmentation)
CREATE OR REPLACE FUNCTION private.uuid_generate_v7()
RETURNS uuid
LANGUAGE plpgsql
VOLATILE
SET search_path = ''
AS $$
DECLARE
  v_time bytea;
  v_bytes bytea;
BEGIN
  v_time := substring(int8send((extract(epoch FROM clock_timestamp()) * 1000)::bigint) FROM 3 FOR 6);
  v_bytes := overlay(extensions.gen_random_bytes(16) PLACING v_time FROM 1 FOR 6);
  -- Version 7 (0111xxxx) in byte 6
  v_bytes := set_byte(v_bytes, 6, (get_byte(v_bytes, 6) & 15) | 112);
  -- Variant RFC 4122/9562 (10xxxxxx) in byte 8
  v_bytes := set_byte(v_bytes, 8, (get_byte(v_bytes, 8) & 63) | 128);
  RETURN encode(v_bytes, 'hex')::uuid;
END;
$$;

REVOKE ALL ON FUNCTION private.uuid_generate_v7() FROM PUBLIC, anon, authenticated;

-- Generic updated_at trigger helper
CREATE OR REPLACE FUNCTION private.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- Immutability guard for append-only ledger/audit tables
CREATE OR REPLACE FUNCTION private.prevent_ledger_mutation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  RAISE EXCEPTION 'Table %.% is append-only and cannot be %d', TG_TABLE_SCHEMA, TG_TABLE_NAME, lower(TG_OP);
END;
$$;

-- 2. Role & Permission Enumerations
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'app_role' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.app_role AS ENUM (
      'owner',
      'branch_manager',
      'sales_executive',
      'inventory_manager',
      'accountant',
      'technician',
      'customer'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'permission_effect' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.permission_effect AS ENUM ('grant', 'revoke');
  END IF;
END $$;

-- 3. Organizations, Settings & Branches
CREATE TABLE IF NOT EXISTS public.organizations (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  default_currency text NOT NULL DEFAULT 'INR',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT organizations_currency_chk CHECK (char_length(default_currency) = 3)
);

CREATE TABLE IF NOT EXISTS public.organization_settings (
  organization_id uuid PRIMARY KEY REFERENCES public.organizations(id) ON DELETE CASCADE,
  brand_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  gst_config jsonb NOT NULL DEFAULT '{"default_device_gst_bps":1800,"default_repair_gst_bps":1800,"prices_tax_inclusive":true}'::jsonb,
  repair_config jsonb NOT NULL DEFAULT '{"require_otp_for_quote_approval":true,"collect_passcodes":false}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.branches (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  code text NOT NULL,
  name text NOT NULL,
  slug text NOT NULL,
  city text NOT NULL,
  state text NOT NULL,
  address_line1 text NOT NULL,
  address_line2 text,
  postal_code text NOT NULL,
  phone text,
  email text,
  gstin text,
  timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  supports_retail boolean NOT NULL DEFAULT true,
  supports_repairs boolean NOT NULL DEFAULT true,
  supports_buyback boolean NOT NULL DEFAULT true,
  supports_pickup boolean NOT NULL DEFAULT true,
  supports_pan_india_shipping boolean NOT NULL DEFAULT false,
  is_warehouse boolean NOT NULL DEFAULT false,
  operating_hours jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT branches_org_code_uq UNIQUE (organization_id, code),
  CONSTRAINT branches_org_slug_uq UNIQUE (organization_id, slug)
);

CREATE INDEX IF NOT EXISTS branches_org_active_idx
  ON public.branches (organization_id, is_active)
  WHERE is_active = true;

-- 4. Profiles & RBAC Memberships
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  phone text,
  avatar_url text,
  default_organization_id uuid REFERENCES public.organizations(id) ON DELETE SET NULL,
  default_branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS profiles_default_org_idx ON public.profiles (default_organization_id);
CREATE INDEX IF NOT EXISTS profiles_default_branch_idx ON public.profiles (default_branch_id);

CREATE TABLE IF NOT EXISTS public.role_permissions (
  role public.app_role NOT NULL,
  permission_key text NOT NULL,
  description text NOT NULL,
  PRIMARY KEY (role, permission_key)
);

CREATE TABLE IF NOT EXISTS public.organization_memberships (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT org_memberships_role_chk CHECK (role IN ('owner', 'accountant')),
  CONSTRAINT org_memberships_org_user_uq UNIQUE (organization_id, user_id)
);

CREATE INDEX IF NOT EXISTS org_memberships_user_active_idx
  ON public.organization_memberships (user_id, organization_id)
  WHERE is_active = true;

CREATE TABLE IF NOT EXISTS public.branch_memberships (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT branch_memberships_role_chk CHECK (role IN ('branch_manager', 'sales_executive', 'inventory_manager', 'accountant', 'technician')),
  CONSTRAINT branch_memberships_branch_user_uq UNIQUE (branch_id, user_id)
);

CREATE INDEX IF NOT EXISTS branch_memberships_user_active_idx
  ON public.branch_memberships (user_id, branch_id)
  WHERE is_active = true;
CREATE INDEX IF NOT EXISTS branch_memberships_branch_idx ON public.branch_memberships (branch_id);
CREATE INDEX IF NOT EXISTS branch_memberships_org_idx ON public.branch_memberships (organization_id);

CREATE TABLE IF NOT EXISTS public.branch_membership_permissions (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  branch_membership_id uuid NOT NULL REFERENCES public.branch_memberships(id) ON DELETE CASCADE,
  permission_key text NOT NULL,
  effect public.permission_effect NOT NULL,
  granted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT branch_membership_perm_uq UNIQUE (branch_membership_id, permission_key)
);

CREATE INDEX IF NOT EXISTS branch_membership_perm_bm_idx
  ON public.branch_membership_permissions (branch_membership_id);

-- Enforce branch_memberships.organization_id matches branches.organization_id
CREATE OR REPLACE FUNCTION private.sync_branch_membership_org()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_org_id uuid;
BEGIN
  SELECT b.organization_id INTO v_org_id
  FROM public.branches b
  WHERE b.id = NEW.branch_id;

  IF v_org_id IS NULL THEN
    RAISE EXCEPTION 'Branch % not found', NEW.branch_id;
  END IF;

  NEW.organization_id := v_org_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_branch_memberships_sync_org ON public.branch_memberships;
CREATE TRIGGER trg_branch_memberships_sync_org
  BEFORE INSERT OR UPDATE OF branch_id ON public.branch_memberships
  FOR EACH ROW EXECUTE FUNCTION private.sync_branch_membership_org();

-- 5. Immutable Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  organization_id uuid REFERENCES public.organizations(id) ON DELETE SET NULL,
  branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL,
  actor_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_role text,
  action text NOT NULL,
  table_name text NOT NULL,
  record_id text NOT NULL,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS audit_logs_org_created_idx ON public.audit_logs (organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS audit_logs_branch_created_idx ON public.audit_logs (branch_id, created_at DESC);
CREATE INDEX IF NOT EXISTS audit_logs_table_record_idx ON public.audit_logs (table_name, record_id);

DROP TRIGGER IF EXISTS trg_audit_logs_immutable ON public.audit_logs;
CREATE TRIGGER trg_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW EXECUTE FUNCTION private.prevent_ledger_mutation();

CREATE OR REPLACE FUNCTION private.log_audit_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_record_id text;
  v_org_id uuid;
  v_branch_id uuid;
  v_row jsonb;
BEGIN
  v_row := CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE to_jsonb(NEW) END;
  v_record_id := COALESCE(v_row->>'id', v_row->>'organization_id', 'unknown');
  v_org_id := NULLIF(v_row->>'organization_id', '')::uuid;
  IF v_org_id IS NULL AND TG_TABLE_NAME = 'organizations' THEN
    v_org_id := NULLIF(v_row->>'id', '')::uuid;
  END IF;
  v_branch_id := NULLIF(v_row->>'branch_id', '')::uuid;
  IF v_branch_id IS NULL AND TG_TABLE_NAME = 'branches' THEN
    v_branch_id := NULLIF(v_row->>'id', '')::uuid;
  END IF;

  INSERT INTO public.audit_logs (
    organization_id,
    branch_id,
    actor_user_id,
    actor_role,
    action,
    table_name,
    record_id,
    old_data,
    new_data
  ) VALUES (
    v_org_id,
    v_branch_id,
    auth.uid(),
    current_setting('role', true),
    TG_OP,
    TG_TABLE_NAME,
    v_record_id,
    CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN to_jsonb(OLD) ELSE NULL END,
    CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN to_jsonb(NEW) ELSE NULL END
  );

  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Updated-at triggers
DROP TRIGGER IF EXISTS trg_organizations_updated_at ON public.organizations;
CREATE TRIGGER trg_organizations_updated_at BEFORE UPDATE ON public.organizations FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_org_settings_updated_at ON public.organization_settings;
CREATE TRIGGER trg_org_settings_updated_at BEFORE UPDATE ON public.organization_settings FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_branches_updated_at ON public.branches;
CREATE TRIGGER trg_branches_updated_at BEFORE UPDATE ON public.branches FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_org_memberships_updated_at ON public.organization_memberships;
CREATE TRIGGER trg_org_memberships_updated_at BEFORE UPDATE ON public.organization_memberships FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_branch_memberships_updated_at ON public.branch_memberships;
CREATE TRIGGER trg_branch_memberships_updated_at BEFORE UPDATE ON public.branch_memberships FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

-- Audit triggers on core governance tables
DROP TRIGGER IF EXISTS trg_audit_organizations ON public.organizations;
CREATE TRIGGER trg_audit_organizations AFTER INSERT OR UPDATE OR DELETE ON public.organizations FOR EACH ROW EXECUTE FUNCTION private.log_audit_event();

DROP TRIGGER IF EXISTS trg_audit_branches ON public.branches;
CREATE TRIGGER trg_audit_branches AFTER INSERT OR UPDATE OR DELETE ON public.branches FOR EACH ROW EXECUTE FUNCTION private.log_audit_event();

DROP TRIGGER IF EXISTS trg_audit_org_memberships ON public.organization_memberships;
CREATE TRIGGER trg_audit_org_memberships AFTER INSERT OR UPDATE OR DELETE ON public.organization_memberships FOR EACH ROW EXECUTE FUNCTION private.log_audit_event();

DROP TRIGGER IF EXISTS trg_audit_branch_memberships ON public.branch_memberships;
CREATE TRIGGER trg_audit_branch_memberships AFTER INSERT OR UPDATE OR DELETE ON public.branch_memberships FOR EACH ROW EXECUTE FUNCTION private.log_audit_event();

DROP TRIGGER IF EXISTS trg_audit_branch_membership_perms ON public.branch_membership_permissions;
CREATE TRIGGER trg_audit_branch_membership_perms AFTER INSERT OR UPDATE OR DELETE ON public.branch_membership_permissions FOR EACH ROW EXECUTE FUNCTION private.log_audit_event();

-- Auto-create profile on auth.users signup (never reads role from raw_user_meta_data)
CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (
    NEW.id,
    NULLIF(trim(COALESCE(NEW.raw_user_meta_data->>'full_name', '')), '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION private.handle_new_user();

-- 6. Seed Canonical Role Permissions Matrix
INSERT INTO public.role_permissions (role, permission_key, description) VALUES
  -- Owner has full platform control (also short-circuited in RLS helpers)
  ('owner', 'branches.view', 'View all branches'),
  ('owner', 'branches.manage', 'Create and edit branches'),
  ('owner', 'settings.manage', 'Manage organization and brand settings'),
  ('owner', 'staff.view', 'View staff and assignments'),
  ('owner', 'staff.manage', 'Assign staff and manage permissions'),
  ('owner', 'catalogue.read', 'View product catalogue'),
  ('owner', 'catalogue.write', 'Manage products and variants'),
  ('owner', 'inventory.read', 'View branch inventory'),
  ('owner', 'inventory.adjust', 'Adjust stock quantities and grades'),
  ('owner', 'inventory.view_cost', 'View purchase costs and margins'),
  ('owner', 'inventory.view_imei', 'View full IMEI and serial numbers'),
  ('owner', 'purchases.manage', 'Manage suppliers and purchase orders'),
  ('owner', 'transfers.request', 'Request inter-branch transfers'),
  ('owner', 'transfers.approve', 'Approve inter-branch transfers'),
  ('owner', 'transfers.execute', 'Dispatch and receive transfers'),
  ('owner', 'orders.read', 'View orders'),
  ('owner', 'orders.manage', 'Manage order fulfillment'),
  ('owner', 'pos.create_sale', 'Create POS sales'),
  ('owner', 'customers.read', 'View customer profiles'),
  ('owner', 'customers.write', 'Create and update customers'),
  ('owner', 'exchange.inspect', 'Inspect exchange devices'),
  ('owner', 'exchange.approve', 'Approve exchange buyback into stock'),
  ('owner', 'repairs.intake', 'Receive repair devices and intake notes'),
  ('owner', 'repairs.work', 'Diagnose and repair assigned tickets'),
  ('owner', 'repairs.quote', 'Create and send repair quotations'),
  ('owner', 'repairs.qc', 'Approve repair quality checks'),
  ('owner', 'repairs.handover', 'Hand over repaired devices'),
  ('owner', 'deals.read', 'View daily deals'),
  ('owner', 'deals.manage', 'Create and schedule daily deals'),
  ('owner', 'finance.view', 'View payments and financial ledgers'),
  ('owner', 'finance.refund', 'Process payment refunds'),
  ('owner', 'expenses.manage', 'Record and approve expenses'),
  ('owner', 'analytics.view_branch', 'View branch analytics'),
  ('owner', 'analytics.view_org', 'View consolidated organization analytics'),
  ('owner', 'audit.view', 'Read immutable audit logs'),

  -- Branch Manager
  ('branch_manager', 'branches.view', 'View assigned branch'),
  ('branch_manager', 'staff.view', 'View branch staff'),
  ('branch_manager', 'staff.manage', 'Manage non-owner branch staff'),
  ('branch_manager', 'catalogue.read', 'View product catalogue'),
  ('branch_manager', 'inventory.read', 'View branch inventory'),
  ('branch_manager', 'inventory.adjust', 'Adjust branch inventory'),
  ('branch_manager', 'inventory.view_cost', 'View branch purchase costs'),
  ('branch_manager', 'inventory.view_imei', 'View branch IMEIs'),
  ('branch_manager', 'transfers.request', 'Request branch transfers'),
  ('branch_manager', 'transfers.approve', 'Approve branch transfers'),
  ('branch_manager', 'transfers.execute', 'Dispatch and receive branch transfers'),
  ('branch_manager', 'orders.read', 'View branch orders'),
  ('branch_manager', 'orders.manage', 'Manage branch orders'),
  ('branch_manager', 'pos.create_sale', 'Create branch POS sales'),
  ('branch_manager', 'customers.read', 'View branch customers'),
  ('branch_manager', 'customers.write', 'Create/update branch customers'),
  ('branch_manager', 'exchange.inspect', 'Inspect branch exchanges'),
  ('branch_manager', 'exchange.approve', 'Approve branch exchanges into stock'),
  ('branch_manager', 'repairs.intake', 'Intake repair devices'),
  ('branch_manager', 'repairs.work', 'Work on branch repairs'),
  ('branch_manager', 'repairs.quote', 'Send repair quotations'),
  ('branch_manager', 'repairs.qc', 'Approve repair quality checks'),
  ('branch_manager', 'repairs.handover', 'Complete repair handovers'),
  ('branch_manager', 'deals.read', 'View daily deals'),
  ('branch_manager', 'finance.view', 'View branch payments'),
  ('branch_manager', 'expenses.manage', 'Manage branch expenses'),
  ('branch_manager', 'analytics.view_branch', 'View branch analytics'),

  -- Sales Executive
  ('sales_executive', 'branches.view', 'View assigned branch'),
  ('sales_executive', 'catalogue.read', 'View product catalogue'),
  ('sales_executive', 'inventory.read', 'Check branch stock'),
  ('sales_executive', 'inventory.view_imei', 'Verify IMEI during POS sale'),
  ('sales_executive', 'orders.read', 'View branch orders'),
  ('sales_executive', 'orders.manage', 'Process branch pickups'),
  ('sales_executive', 'pos.create_sale', 'Create POS sales'),
  ('sales_executive', 'customers.read', 'Lookup branch customers'),
  ('sales_executive', 'customers.write', 'Create/update customers'),
  ('sales_executive', 'exchange.inspect', 'Log exchange intake inspection'),
  ('sales_executive', 'repairs.intake', 'Receive repair devices'),
  ('sales_executive', 'repairs.quote', 'Generate and send quotations'),
  ('sales_executive', 'repairs.handover', 'Collect payment and handover device'),
  ('sales_executive', 'deals.read', 'View active deals'),

  -- Inventory Manager
  ('inventory_manager', 'branches.view', 'View assigned branch'),
  ('inventory_manager', 'catalogue.read', 'View catalogue'),
  ('inventory_manager', 'catalogue.write', 'Manage catalogue items'),
  ('inventory_manager', 'inventory.read', 'View branch inventory'),
  ('inventory_manager', 'inventory.adjust', 'Adjust branch stock'),
  ('inventory_manager', 'inventory.view_cost', 'View purchase costs'),
  ('inventory_manager', 'inventory.view_imei', 'View branch IMEIs'),
  ('inventory_manager', 'purchases.manage', 'Receive purchase orders'),
  ('inventory_manager', 'transfers.request', 'Request stock transfers'),
  ('inventory_manager', 'transfers.execute', 'Dispatch and receive stock transfers'),
  ('inventory_manager', 'orders.read', 'View orders for fulfillment'),
  ('inventory_manager', 'exchange.approve', 'Admit approved exchanges into stock'),

  -- Accountant
  ('accountant', 'branches.view', 'View assigned branch'),
  ('accountant', 'catalogue.read', 'View catalogue'),
  ('accountant', 'inventory.read', 'View stock valuation'),
  ('accountant', 'inventory.view_cost', 'View purchase costs'),
  ('accountant', 'orders.read', 'Reconcile orders'),
  ('accountant', 'customers.read', 'View billing customer info'),
  ('accountant', 'deals.read', 'View deal discounts'),
  ('accountant', 'finance.view', 'View payments and sales'),
  ('accountant', 'finance.refund', 'Process refunds'),
  ('accountant', 'expenses.manage', 'Audit and approve expenses'),
  ('accountant', 'analytics.view_branch', 'View branch financial reports'),
  ('accountant', 'analytics.view_org', 'View consolidated financial reports'),
  ('accountant', 'audit.view', 'View financial audit trails'),

  -- Technician
  ('technician', 'branches.view', 'View assigned branch'),
  ('technician', 'catalogue.read', 'View device model specifications'),
  ('technician', 'repairs.work', 'Diagnose, update, request parts & submit QC on assigned jobs')
ON CONFLICT (role, permission_key) DO UPDATE SET description = EXCLUDED.description;

-- 7. Security Helper Functions in Private Schema
CREATE OR REPLACE FUNCTION private.is_org_owner(p_org_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_memberships om
    WHERE om.organization_id = p_org_id
      AND om.user_id = (SELECT auth.uid())
      AND om.role = 'owner'
      AND om.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION private.is_org_member(p_org_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_memberships om
    WHERE om.organization_id = p_org_id
      AND om.user_id = (SELECT auth.uid())
      AND om.is_active = true
  ) OR EXISTS (
    SELECT 1
    FROM public.branch_memberships bm
    WHERE bm.organization_id = p_org_id
      AND bm.user_id = (SELECT auth.uid())
      AND bm.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION private.has_org_permission(p_org_id uuid, p_perm text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_memberships om
    LEFT JOIN public.role_permissions rp
      ON rp.role = om.role AND rp.permission_key = p_perm
    WHERE om.organization_id = p_org_id
      AND om.user_id = (SELECT auth.uid())
      AND om.is_active = true
      AND (om.role = 'owner' OR rp.permission_key IS NOT NULL)
  );
$$;

CREATE OR REPLACE FUNCTION private.has_branch_permission(p_branch_id uuid, p_perm text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.branches b
    JOIN public.organization_memberships om
      ON om.organization_id = b.organization_id
    LEFT JOIN public.role_permissions rp
      ON rp.role = om.role AND rp.permission_key = p_perm
    WHERE b.id = p_branch_id
      AND om.user_id = (SELECT auth.uid())
      AND om.is_active = true
      AND (om.role = 'owner' OR rp.permission_key IS NOT NULL)
  ) OR EXISTS (
    SELECT 1
    FROM public.branch_memberships bm
    LEFT JOIN public.role_permissions rp
      ON rp.role = bm.role AND rp.permission_key = p_perm
    LEFT JOIN public.branch_membership_permissions bmp
      ON bmp.branch_membership_id = bm.id AND bmp.permission_key = p_perm
    WHERE bm.branch_id = p_branch_id
      AND bm.user_id = (SELECT auth.uid())
      AND bm.is_active = true
      AND COALESCE(bmp.effect::text, '') <> 'revoke'
      AND (bmp.effect = 'grant' OR rp.permission_key IS NOT NULL)
  );
$$;

CREATE OR REPLACE FUNCTION private.can_view_profile(p_profile_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p_profile_id = (SELECT auth.uid())
  OR EXISTS (
    SELECT 1
    FROM public.branch_memberships target_bm
    WHERE target_bm.user_id = p_profile_id
      AND (
        private.is_org_owner(target_bm.organization_id)
        OR private.has_branch_permission(target_bm.branch_id, 'staff.view')
      )
  )
  OR EXISTS (
    SELECT 1
    FROM public.organization_memberships target_om
    WHERE target_om.user_id = p_profile_id
      AND private.is_org_owner(target_om.organization_id)
  );
$$;

REVOKE ALL ON FUNCTION private.is_org_owner(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.is_org_member(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.has_org_permission(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.has_branch_permission(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.can_view_profile(uuid) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION private.is_org_owner(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_org_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION private.has_org_permission(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION private.has_branch_permission(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION private.can_view_profile(uuid) TO authenticated;

-- 8. Row Level Security & Least-Privilege Grants
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations FORCE ROW LEVEL SECURITY;
ALTER TABLE public.organization_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_settings FORCE ROW LEVEL SECURITY;
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.branches FORCE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles FORCE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions FORCE ROW LEVEL SECURITY;
ALTER TABLE public.organization_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_memberships FORCE ROW LEVEL SECURITY;
ALTER TABLE public.branch_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.branch_memberships FORCE ROW LEVEL SECURITY;
ALTER TABLE public.branch_membership_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.branch_membership_permissions FORCE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs FORCE ROW LEVEL SECURITY;

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated;

-- Explicit minimal table privileges (anon excluded from gstin)
GRANT SELECT (
  id, organization_id, code, name, slug, city, state, address_line1, address_line2,
  postal_code, phone, email, timezone, supports_retail, supports_repairs,
  supports_buyback, supports_pickup, supports_pan_india_shipping, operating_hours,
  is_active, is_warehouse
) ON public.branches TO anon;
GRANT SELECT ON public.organizations, public.organization_settings, public.role_permissions, public.audit_logs TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.branches, public.profiles, public.organization_memberships, public.branch_memberships, public.branch_membership_permissions TO authenticated;
GRANT UPDATE ON public.organizations, public.organization_settings TO authenticated;
GRANT DELETE ON public.branch_membership_permissions, public.branch_memberships, public.organization_memberships TO authenticated;

-- Safe public view for storefront branches (excludes internal GSTIN & warehouse-only records)
CREATE OR REPLACE VIEW public.storefront_branches_v
WITH (security_invoker = true) AS
SELECT
  id,
  organization_id,
  code,
  name,
  slug,
  city,
  state,
  address_line1,
  address_line2,
  postal_code,
  phone,
  email,
  timezone,
  supports_retail,
  supports_repairs,
  supports_buyback,
  supports_pickup,
  supports_pan_india_shipping,
  operating_hours
FROM public.branches
WHERE is_active = true AND is_warehouse = false;

GRANT SELECT ON public.storefront_branches_v TO anon, authenticated;

-- Policies: organizations
CREATE POLICY organizations_member_select ON public.organizations
  FOR SELECT TO authenticated
  USING ((SELECT private.is_org_member(id)));

CREATE POLICY organizations_owner_update ON public.organizations
  FOR UPDATE TO authenticated
  USING ((SELECT private.is_org_owner(id)))
  WITH CHECK ((SELECT private.is_org_owner(id)));

-- Policies: organization_settings
CREATE POLICY org_settings_member_select ON public.organization_settings
  FOR SELECT TO authenticated
  USING ((SELECT private.is_org_member(organization_id)));

CREATE POLICY org_settings_owner_update ON public.organization_settings
  FOR UPDATE TO authenticated
  USING ((SELECT private.has_org_permission(organization_id, 'settings.manage')))
  WITH CHECK ((SELECT private.has_org_permission(organization_id, 'settings.manage')));

-- Policies: branches
CREATE POLICY branches_public_storefront_select ON public.branches
  FOR SELECT TO anon
  USING (is_active = true AND is_warehouse = false);

CREATE POLICY branches_auth_select ON public.branches
  FOR SELECT TO authenticated
  USING (
    (is_active = true AND is_warehouse = false)
    OR (SELECT private.is_org_member(organization_id))
  );

CREATE POLICY branches_owner_insert ON public.branches
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.has_org_permission(organization_id, 'branches.manage')));

CREATE POLICY branches_owner_update ON public.branches
  FOR UPDATE TO authenticated
  USING ((SELECT private.has_org_permission(organization_id, 'branches.manage')))
  WITH CHECK ((SELECT private.has_org_permission(organization_id, 'branches.manage')));

-- Policies: profiles
CREATE POLICY profiles_select ON public.profiles
  FOR SELECT TO authenticated
  USING ((SELECT private.can_view_profile(id)));

CREATE POLICY profiles_insert_self ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = id);

CREATE POLICY profiles_update_self ON public.profiles
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

-- Policies: role_permissions
CREATE POLICY role_permissions_auth_select ON public.role_permissions
  FOR SELECT TO authenticated
  USING (true);

-- Policies: organization_memberships
CREATE POLICY org_memberships_select ON public.organization_memberships
  FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR (SELECT private.is_org_owner(organization_id))
  );

CREATE POLICY org_memberships_owner_insert ON public.organization_memberships
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.is_org_owner(organization_id)));

CREATE POLICY org_memberships_owner_update ON public.organization_memberships
  FOR UPDATE TO authenticated
  USING ((SELECT private.is_org_owner(organization_id)))
  WITH CHECK ((SELECT private.is_org_owner(organization_id)));

CREATE POLICY org_memberships_owner_delete ON public.organization_memberships
  FOR DELETE TO authenticated
  USING (
    (SELECT private.is_org_owner(organization_id))
    AND user_id <> (SELECT auth.uid())
  );

-- Policies: branch_memberships
CREATE POLICY branch_memberships_select ON public.branch_memberships
  FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR (SELECT private.has_branch_permission(branch_id, 'staff.view'))
  );

CREATE POLICY branch_memberships_manage_insert ON public.branch_memberships
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'staff.manage'))
    AND (role <> 'branch_manager' OR (SELECT private.is_org_owner(organization_id)))
  );

CREATE POLICY branch_memberships_manage_update ON public.branch_memberships
  FOR UPDATE TO authenticated
  USING (
    (SELECT private.has_branch_permission(branch_id, 'staff.manage'))
    AND user_id <> (SELECT auth.uid())
  )
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'staff.manage'))
    AND user_id <> (SELECT auth.uid())
    AND (role <> 'branch_manager' OR (SELECT private.is_org_owner(organization_id)))
  );

CREATE POLICY branch_memberships_manage_delete ON public.branch_memberships
  FOR DELETE TO authenticated
  USING (
    (SELECT private.has_branch_permission(branch_id, 'staff.manage'))
    AND user_id <> (SELECT auth.uid())
  );

-- Policies: branch_membership_permissions
CREATE POLICY branch_membership_perms_select ON public.branch_membership_permissions
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.branch_memberships bm
      WHERE bm.id = branch_membership_id
        AND (
          bm.user_id = (SELECT auth.uid())
          OR (SELECT private.has_branch_permission(bm.branch_id, 'staff.view'))
        )
    )
  );

CREATE POLICY branch_membership_perms_insert ON public.branch_membership_permissions
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.branch_memberships bm
      WHERE bm.id = branch_membership_id
        AND bm.user_id <> (SELECT auth.uid())
        AND (SELECT private.has_branch_permission(bm.branch_id, 'staff.manage'))
    )
  );

CREATE POLICY branch_membership_perms_update ON public.branch_membership_permissions
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.branch_memberships bm
      WHERE bm.id = branch_membership_id
        AND bm.user_id <> (SELECT auth.uid())
        AND (SELECT private.has_branch_permission(bm.branch_id, 'staff.manage'))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.branch_memberships bm
      WHERE bm.id = branch_membership_id
        AND bm.user_id <> (SELECT auth.uid())
        AND (SELECT private.has_branch_permission(bm.branch_id, 'staff.manage'))
    )
  );

CREATE POLICY branch_membership_perms_delete ON public.branch_membership_permissions
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.branch_memberships bm
      WHERE bm.id = branch_membership_id
        AND bm.user_id <> (SELECT auth.uid())
        AND (SELECT private.has_branch_permission(bm.branch_id, 'staff.manage'))
    )
  );

-- Policies: audit_logs (read-only via permissions; mutations blocked by trigger)
CREATE POLICY audit_logs_select ON public.audit_logs
  FOR SELECT TO authenticated
  USING (
    (organization_id IS NOT NULL AND (SELECT private.has_org_permission(organization_id, 'audit.view')))
    OR (branch_id IS NOT NULL AND (SELECT private.has_branch_permission(branch_id, 'audit.view')))
  );
