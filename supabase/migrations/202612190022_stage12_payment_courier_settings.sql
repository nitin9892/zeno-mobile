-- ============================================================================
-- Stage 12 (Canonical): Owner Payment Gateway & Courier Partner Integrations
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.organization_integrations (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (category IN ('payment_gateway', 'courier_partner')),
  provider text NOT NULL,
  display_name text NOT NULL,
  is_enabled boolean NOT NULL DEFAULT false,
  is_default boolean NOT NULL DEFAULT false,
  mode text NOT NULL DEFAULT 'sandbox' CHECK (mode IN ('sandbox', 'live')),
  public_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  encrypted_secrets text,
  secret_hints jsonb NOT NULL DEFAULT '{}'::jsonb,
  last_verified_at timestamptz,
  last_verification_status text NOT NULL DEFAULT 'untested'
    CHECK (last_verification_status IN ('untested', 'valid', 'configured', 'failed')),
  last_verification_message text,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT organization_integrations_org_cat_provider_uq
    UNIQUE (organization_id, category, provider)
);

CREATE INDEX IF NOT EXISTS idx_organization_integrations_org_cat
  ON public.organization_integrations (organization_id, category);

CREATE INDEX IF NOT EXISTS idx_organization_integrations_updated_by
  ON public.organization_integrations (updated_by);

ALTER TABLE public.organization_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_integrations FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.organization_integrations FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.organization_integrations TO authenticated;

CREATE POLICY org_integrations_owner_select ON public.organization_integrations
  FOR SELECT TO authenticated
  USING ((SELECT private.has_org_permission(organization_id, 'settings.manage')));

CREATE POLICY org_integrations_owner_insert ON public.organization_integrations
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.has_org_permission(organization_id, 'settings.manage')));

CREATE POLICY org_integrations_owner_update ON public.organization_integrations
  FOR UPDATE TO authenticated
  USING ((SELECT private.has_org_permission(organization_id, 'settings.manage')))
  WITH CHECK ((SELECT private.has_org_permission(organization_id, 'settings.manage')));

CREATE POLICY org_integrations_owner_delete ON public.organization_integrations
  FOR DELETE TO authenticated
  USING ((SELECT private.has_org_permission(organization_id, 'settings.manage')));

DROP TRIGGER IF EXISTS trg_organization_integrations_updated_at ON public.organization_integrations;
CREATE TRIGGER trg_organization_integrations_updated_at
  BEFORE UPDATE ON public.organization_integrations
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

-- Dedicated audit logger that strips encrypted_secrets so secret blobs never land in audit_logs
CREATE OR REPLACE FUNCTION private.log_integration_audit_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_old jsonb := NULL;
  v_new jsonb := NULL;
  v_org_id uuid;
  v_record_id text;
BEGIN
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    v_old := to_jsonb(OLD) - 'encrypted_secrets';
  END IF;
  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    v_new := to_jsonb(NEW) - 'encrypted_secrets';
  END IF;

  v_org_id := COALESCE(NEW.organization_id, OLD.organization_id);
  v_record_id := COALESCE(NEW.id::text, OLD.id::text, 'unknown');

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
    NULL,
    auth.uid(),
    COALESCE(NULLIF(current_setting('request.jwt.claim.role', true), ''), current_user),
    TG_OP,
    TG_TABLE_NAME,
    v_record_id,
    v_old,
    v_new
  );

  RETURN COALESCE(NEW, OLD);
END;
$$;

REVOKE ALL ON FUNCTION private.log_integration_audit_event() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_audit_organization_integrations ON public.organization_integrations;
CREATE TRIGGER trg_audit_organization_integrations
  AFTER INSERT OR UPDATE OR DELETE ON public.organization_integrations
  FOR EACH ROW EXECUTE FUNCTION private.log_integration_audit_event();

-- Public-safe courier directory table synced automatically from courier_partner rows
CREATE TABLE IF NOT EXISTS public.organization_courier_directory (
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  provider text NOT NULL,
  display_name text NOT NULL,
  is_enabled boolean NOT NULL DEFAULT false,
  is_default boolean NOT NULL DEFAULT false,
  pickup_location_code text NOT NULL DEFAULT '',
  tracking_url_template text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (organization_id, provider)
);

ALTER TABLE public.organization_courier_directory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_courier_directory FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.organization_courier_directory FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.organization_courier_directory TO authenticated;

CREATE POLICY org_courier_dir_member_select ON public.organization_courier_directory
  FOR SELECT TO authenticated
  USING ((SELECT private.is_org_member(organization_id)));

CREATE OR REPLACE FUNCTION private.sync_courier_directory()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.category = 'courier_partner' THEN
      DELETE FROM public.organization_courier_directory
      WHERE organization_id = OLD.organization_id AND provider = OLD.provider;
    END IF;
    RETURN OLD;
  END IF;

  IF NEW.category = 'courier_partner' THEN
    INSERT INTO public.organization_courier_directory (
      organization_id, provider, display_name, is_enabled, is_default,
      pickup_location_code, tracking_url_template, updated_at
    ) VALUES (
      NEW.organization_id,
      NEW.provider,
      NEW.display_name,
      NEW.is_enabled,
      NEW.is_default,
      COALESCE(NEW.public_config->>'pickupLocationCode', ''),
      COALESCE(NEW.public_config->>'trackingUrlTemplate', ''),
      now()
    )
    ON CONFLICT (organization_id, provider) DO UPDATE SET
      display_name = EXCLUDED.display_name,
      is_enabled = EXCLUDED.is_enabled,
      is_default = EXCLUDED.is_default,
      pickup_location_code = EXCLUDED.pickup_location_code,
      tracking_url_template = EXCLUDED.tracking_url_template,
      updated_at = now();
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.sync_courier_directory() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_sync_courier_directory ON public.organization_integrations;
CREATE TRIGGER trg_sync_courier_directory
  AFTER INSERT OR UPDATE OR DELETE ON public.organization_integrations
  FOR EACH ROW EXECUTE FUNCTION private.sync_courier_directory();
