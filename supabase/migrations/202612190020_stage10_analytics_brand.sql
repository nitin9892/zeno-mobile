-- ============================================================================
-- Stage 10 (Canonical): Public Storefront Brand Sync & Organization Settings Audit
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.storefront_brand_profiles (
  organization_id uuid PRIMARY KEY REFERENCES public.organizations(id) ON DELETE CASCADE,
  brand_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.storefront_brand_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.storefront_brand_profiles FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.storefront_brand_profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.storefront_brand_profiles TO anon, authenticated;

CREATE POLICY storefront_brand_profiles_anon_select ON public.storefront_brand_profiles
  FOR SELECT TO anon USING (true);

CREATE POLICY storefront_brand_profiles_auth_select ON public.storefront_brand_profiles
  FOR SELECT TO authenticated USING (true);

CREATE OR REPLACE FUNCTION private.sync_storefront_brand_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.storefront_brand_profiles (organization_id, brand_config, updated_at)
  VALUES (NEW.organization_id, COALESCE(NEW.brand_config, '{}'::jsonb), now())
  ON CONFLICT (organization_id) DO UPDATE SET
    brand_config = EXCLUDED.brand_config,
    updated_at = now();
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.sync_storefront_brand_profile() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_sync_storefront_brand_profile ON public.organization_settings;
CREATE TRIGGER trg_sync_storefront_brand_profile
  AFTER INSERT OR UPDATE ON public.organization_settings
  FOR EACH ROW EXECUTE FUNCTION private.sync_storefront_brand_profile();

INSERT INTO public.storefront_brand_profiles (organization_id, brand_config, updated_at)
SELECT organization_id, COALESCE(brand_config, '{}'::jsonb), updated_at
FROM public.organization_settings
ON CONFLICT (organization_id) DO UPDATE SET
  brand_config = EXCLUDED.brand_config,
  updated_at = EXCLUDED.updated_at;

DROP TRIGGER IF EXISTS trg_audit_organization_settings ON public.organization_settings;
CREATE TRIGGER trg_audit_organization_settings
  AFTER INSERT OR UPDATE ON public.organization_settings
  FOR EACH ROW EXECUTE FUNCTION private.log_audit_event();
