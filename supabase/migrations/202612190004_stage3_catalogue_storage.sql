-- ============================================================================
-- Stage 3: Product Catalogue, Variants, Images & Public Storage Bucket
-- ============================================================================

-- Helper for permissions valid via either org membership or any active branch membership in that org
CREATE OR REPLACE FUNCTION private.has_org_or_branch_permission(p_org_id uuid, p_perm text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT private.has_org_permission(p_org_id, p_perm)
  OR EXISTS (
    SELECT 1
    FROM public.branch_memberships bm
    LEFT JOIN public.role_permissions rp
      ON rp.role = bm.role AND rp.permission_key = p_perm
    LEFT JOIN public.branch_membership_permissions bmp
      ON bmp.branch_membership_id = bm.id AND bmp.permission_key = p_perm
    WHERE bm.organization_id = p_org_id
      AND bm.user_id = (SELECT auth.uid())
      AND bm.is_active = true
      AND COALESCE(bmp.effect::text, '') <> 'revoke'
      AND (bmp.effect = 'grant' OR rp.permission_key IS NOT NULL)
  );
$$;

REVOKE ALL ON FUNCTION private.has_org_or_branch_permission(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.has_org_or_branch_permission(uuid, text) TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'product_type' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.product_type AS ENUM ('smartphone', 'accessory', 'tablet', 'audio', 'wearable');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'device_condition_type' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.device_condition_type AS ENUM ('new', 'refurbished', 'pre_owned');
  END IF;
END $$;

-- 1. Categories
CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  parent_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  name text NOT NULL,
  slug text NOT NULL,
  sort_order int NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT categories_org_slug_uq UNIQUE (organization_id, slug)
);

CREATE INDEX IF NOT EXISTS categories_org_idx ON public.categories (organization_id);
CREATE INDEX IF NOT EXISTS categories_parent_idx ON public.categories (parent_id) WHERE parent_id IS NOT NULL;

-- 2. Brands
CREATE TABLE IF NOT EXISTS public.brands (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text NOT NULL,
  logo_path text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT brands_org_slug_uq UNIQUE (organization_id, slug)
);

CREATE INDEX IF NOT EXISTS brands_org_idx ON public.brands (organization_id);

-- 3. Catalogue Products (Model Level — never physical handsets)
CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  brand_id uuid NOT NULL REFERENCES public.brands(id) ON DELETE RESTRICT,
  name text NOT NULL,
  slug text NOT NULL,
  model_code text,
  product_type public.product_type NOT NULL DEFAULT 'smartphone',
  short_summary text,
  description text,
  specs jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_featured boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT products_org_slug_uq UNIQUE (organization_id, slug)
);

CREATE INDEX IF NOT EXISTS products_org_active_idx ON public.products (organization_id, is_active);
CREATE INDEX IF NOT EXISTS products_category_idx ON public.products (category_id);
CREATE INDEX IF NOT EXISTS products_brand_idx ON public.products (brand_id);

-- 4. Product Variants (SKU Level — Storage, Color, Condition Type)
CREATE TABLE IF NOT EXISTS public.product_variants (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  sku text NOT NULL,
  title text NOT NULL,
  condition_type public.device_condition_type NOT NULL DEFAULT 'new',
  storage_label text,
  ram_label text,
  color_name text,
  color_hex text,
  is_serialized boolean NOT NULL DEFAULT true,
  mrp_paise bigint NOT NULL,
  selling_price_paise bigint NOT NULL,
  gst_rate_bps int NOT NULL DEFAULT 1800,
  is_margin_scheme boolean NOT NULL DEFAULT false,
  warranty_months int NOT NULL DEFAULT 12,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT variants_org_sku_uq UNIQUE (organization_id, sku),
  CONSTRAINT variants_mrp_chk CHECK (mrp_paise >= 0),
  CONSTRAINT variants_price_chk CHECK (selling_price_paise >= 0),
  CONSTRAINT variants_gst_chk CHECK (gst_rate_bps BETWEEN 0 AND 2800),
  CONSTRAINT variants_warranty_chk CHECK (warranty_months >= 0)
);

CREATE INDEX IF NOT EXISTS variants_org_idx ON public.product_variants (organization_id);
CREATE INDEX IF NOT EXISTS variants_product_idx ON public.product_variants (product_id);
CREATE INDEX IF NOT EXISTS variants_filter_idx
  ON public.product_variants (organization_id, condition_type, selling_price_paise)
  WHERE is_active = true;

-- 5. Product Images (Catalogue & Variant Photography)
CREATE TABLE IF NOT EXISTS public.product_images (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_id uuid REFERENCES public.product_variants(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  alt_text text NOT NULL,
  sort_order int NOT NULL DEFAULT 0,
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS product_images_org_idx ON public.product_images (organization_id);
CREATE INDEX IF NOT EXISTS product_images_product_idx ON public.product_images (product_id, sort_order);
CREATE INDEX IF NOT EXISTS product_images_variant_idx ON public.product_images (variant_id) WHERE variant_id IS NOT NULL;

-- Triggers
DROP TRIGGER IF EXISTS trg_categories_updated_at ON public.categories;
CREATE TRIGGER trg_categories_updated_at BEFORE UPDATE ON public.categories FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_brands_updated_at ON public.brands;
CREATE TRIGGER trg_brands_updated_at BEFORE UPDATE ON public.brands FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_variants_updated_at ON public.product_variants;
CREATE TRIGGER trg_variants_updated_at BEFORE UPDATE ON public.product_variants FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_audit_products ON public.products;
CREATE TRIGGER trg_audit_products AFTER INSERT OR UPDATE OR DELETE ON public.products FOR EACH ROW EXECUTE FUNCTION private.log_audit_event();

DROP TRIGGER IF EXISTS trg_audit_variants ON public.product_variants;
CREATE TRIGGER trg_audit_variants AFTER INSERT OR UPDATE OR DELETE ON public.product_variants FOR EACH ROW EXECUTE FUNCTION private.log_audit_event();

-- 6. RLS & Grants
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories FORCE ROW LEVEL SECURITY;
ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brands FORCE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products FORCE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants FORCE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.categories, public.brands, public.products, public.product_variants, public.product_images FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.categories, public.brands, public.products, public.product_variants, public.product_images TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories, public.brands, public.products, public.product_variants, public.product_images TO authenticated;

-- Categories policies
CREATE POLICY categories_anon_select ON public.categories
  FOR SELECT TO anon USING (is_active = true);

CREATE POLICY categories_auth_select ON public.categories
  FOR SELECT TO authenticated
  USING (
    is_active = true
    OR (SELECT private.has_org_or_branch_permission(organization_id, 'catalogue.read'))
  );

CREATE POLICY categories_write_insert ON public.categories
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.has_org_or_branch_permission(organization_id, 'catalogue.write')));

CREATE POLICY categories_write_update ON public.categories
  FOR UPDATE TO authenticated
  USING ((SELECT private.has_org_or_branch_permission(organization_id, 'catalogue.write')))
  WITH CHECK ((SELECT private.has_org_or_branch_permission(organization_id, 'catalogue.write')));

CREATE POLICY categories_write_delete ON public.categories
  FOR DELETE TO authenticated
  USING ((SELECT private.has_org_or_branch_permission(organization_id, 'catalogue.write')));

-- Brands policies
CREATE POLICY brands_anon_select ON public.brands
  FOR SELECT TO anon USING (is_active = true);

CREATE POLICY brands_auth_select ON public.brands
  FOR SELECT TO authenticated
  USING (
    is_active = true
    OR (SELECT private.has_org_or_branch_permission(organization_id, 'catalogue.read'))
  );

CREATE POLICY brands_write_insert ON public.brands
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.has_org_or_branch_permission(organization_id, 'catalogue.write')));

CREATE POLICY brands_write_update ON public.brands
  FOR UPDATE TO authenticated
  USING ((SELECT private.has_org_or_branch_permission(organization_id, 'catalogue.write')))
  WITH CHECK ((SELECT private.has_org_or_branch_permission(organization_id, 'catalogue.write')));

CREATE POLICY brands_write_delete ON public.brands
  FOR DELETE TO authenticated
  USING ((SELECT private.has_org_or_branch_permission(organization_id, 'catalogue.write')));

-- Products policies
CREATE POLICY products_anon_select ON public.products
  FOR SELECT TO anon USING (is_active = true);

CREATE POLICY products_auth_select ON public.products
  FOR SELECT TO authenticated
  USING (
    is_active = true
    OR (SELECT private.has_org_or_branch_permission(organization_id, 'catalogue.read'))
  );

CREATE POLICY products_write_insert ON public.products
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.has_org_or_branch_permission(organization_id, 'catalogue.write')));

CREATE POLICY products_write_update ON public.products
  FOR UPDATE TO authenticated
  USING ((SELECT private.has_org_or_branch_permission(organization_id, 'catalogue.write')))
  WITH CHECK ((SELECT private.has_org_or_branch_permission(organization_id, 'catalogue.write')));

CREATE POLICY products_write_delete ON public.products
  FOR DELETE TO authenticated
  USING ((SELECT private.has_org_or_branch_permission(organization_id, 'catalogue.write')));

-- Product variants policies
CREATE POLICY variants_anon_select ON public.product_variants
  FOR SELECT TO anon
  USING (
    is_active = true
    AND EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.is_active = true)
  );

CREATE POLICY variants_auth_select ON public.product_variants
  FOR SELECT TO authenticated
  USING (
    (is_active = true AND EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.is_active = true))
    OR (SELECT private.has_org_or_branch_permission(organization_id, 'catalogue.read'))
  );

CREATE POLICY variants_write_insert ON public.product_variants
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.has_org_or_branch_permission(organization_id, 'catalogue.write')));

CREATE POLICY variants_write_update ON public.product_variants
  FOR UPDATE TO authenticated
  USING ((SELECT private.has_org_or_branch_permission(organization_id, 'catalogue.write')))
  WITH CHECK ((SELECT private.has_org_or_branch_permission(organization_id, 'catalogue.write')));

CREATE POLICY variants_write_delete ON public.product_variants
  FOR DELETE TO authenticated
  USING ((SELECT private.has_org_or_branch_permission(organization_id, 'catalogue.write')));

-- Product images policies
CREATE POLICY product_images_anon_select ON public.product_images
  FOR SELECT TO anon
  USING (
    EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.is_active = true)
  );

CREATE POLICY product_images_auth_select ON public.product_images
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.is_active = true)
    OR (SELECT private.has_org_or_branch_permission(organization_id, 'catalogue.read'))
  );

CREATE POLICY product_images_write_insert ON public.product_images
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.has_org_or_branch_permission(organization_id, 'catalogue.write')));

CREATE POLICY product_images_write_update ON public.product_images
  FOR UPDATE TO authenticated
  USING ((SELECT private.has_org_or_branch_permission(organization_id, 'catalogue.write')))
  WITH CHECK ((SELECT private.has_org_or_branch_permission(organization_id, 'catalogue.write')));

CREATE POLICY product_images_write_delete ON public.product_images
  FOR DELETE TO authenticated
  USING ((SELECT private.has_org_or_branch_permission(organization_id, 'catalogue.write')));

-- 7. Supabase Storage Bucket for Public Catalogue Media
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'public-catalogue',
  'public-catalogue',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY public_catalogue_anon_read ON storage.objects
  FOR SELECT TO anon
  USING (bucket_id = 'public-catalogue');

CREATE POLICY public_catalogue_auth_read ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'public-catalogue');

CREATE POLICY public_catalogue_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'public-catalogue'
    AND (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    AND (SELECT private.has_org_or_branch_permission(((storage.foldername(name))[1])::uuid, 'catalogue.write'))
  );

CREATE POLICY public_catalogue_update ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'public-catalogue'
    AND (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    AND (SELECT private.has_org_or_branch_permission(((storage.foldername(name))[1])::uuid, 'catalogue.write'))
  )
  WITH CHECK (
    bucket_id = 'public-catalogue'
    AND (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    AND (SELECT private.has_org_or_branch_permission(((storage.foldername(name))[1])::uuid, 'catalogue.write'))
  );

CREATE POLICY public_catalogue_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'public-catalogue'
    AND (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    AND (SELECT private.has_org_or_branch_permission(((storage.foldername(name))[1])::uuid, 'catalogue.write'))
  );
