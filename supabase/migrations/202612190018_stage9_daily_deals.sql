-- ============================================================================
-- Stage 9A (Canonical): Daily Deals Schema, Atomic Quotas, RLS & Cron
-- Mirrors migrations 202612190030 through 202612190043 applied on zeno-dev.
-- ============================================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'deal_status' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.deal_status AS ENUM ('draft', 'scheduled', 'active', 'paused', 'expired', 'cancelled');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.daily_deals (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  title text NOT NULL,
  slug text NOT NULL,
  subtitle text,
  badge_text text NOT NULL DEFAULT 'Today''s Deal',
  banner_storage_path text,
  status public.deal_status NOT NULL DEFAULT 'scheduled',
  is_featured boolean NOT NULL DEFAULT false,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  max_per_customer int NOT NULL DEFAULT 1 CHECK (max_per_customer >= 1 AND max_per_customer <= 10),
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  cancelled_at timestamptz,
  cancelled_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT daily_deals_window_chk CHECK (ends_at > starts_at),
  CONSTRAINT daily_deals_org_slug_uq UNIQUE (organization_id, slug)
);

CREATE INDEX IF NOT EXISTS daily_deals_org_status_idx ON public.daily_deals (organization_id, status, starts_at DESC);
CREATE INDEX IF NOT EXISTS daily_deals_active_window_idx ON public.daily_deals (status, starts_at, ends_at);
CREATE INDEX IF NOT EXISTS daily_deals_created_by_idx ON public.daily_deals (created_by) WHERE created_by IS NOT NULL;
CREATE INDEX IF NOT EXISTS daily_deals_cancelled_by_idx ON public.daily_deals (cancelled_by) WHERE cancelled_by IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.daily_deal_items (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  deal_id uuid NOT NULL REFERENCES public.daily_deals(id) ON DELETE CASCADE,
  variant_id uuid NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  original_price_paise bigint NOT NULL CHECK (original_price_paise > 0),
  deal_price_paise bigint NOT NULL CHECK (deal_price_paise > 0 AND deal_price_paise < original_price_paise),
  allocated_qty int NOT NULL CHECK (allocated_qty >= 1),
  reserved_qty int NOT NULL DEFAULT 0 CHECK (reserved_qty >= 0),
  redeemed_qty int NOT NULL DEFAULT 0 CHECK (redeemed_qty >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT daily_deal_items_cap_chk CHECK (reserved_qty + redeemed_qty <= allocated_qty),
  CONSTRAINT daily_deal_items_uq UNIQUE (deal_id, variant_id)
);

CREATE INDEX IF NOT EXISTS daily_deal_items_org_idx ON public.daily_deal_items (organization_id);
CREATE INDEX IF NOT EXISTS daily_deal_items_deal_idx ON public.daily_deal_items (deal_id);
CREATE INDEX IF NOT EXISTS daily_deal_items_variant_idx ON public.daily_deal_items (variant_id);

CREATE TABLE IF NOT EXISTS public.daily_deal_branches (
  deal_id uuid NOT NULL REFERENCES public.daily_deals(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  PRIMARY KEY (deal_id, branch_id)
);

CREATE INDEX IF NOT EXISTS daily_deal_branches_branch_idx ON public.daily_deal_branches (branch_id);
CREATE INDEX IF NOT EXISTS daily_deal_branches_org_idx ON public.daily_deal_branches (organization_id);

CREATE TABLE IF NOT EXISTS public.daily_deal_redemptions (
  id uuid PRIMARY KEY DEFAULT private.uuid_generate_v7(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  deal_id uuid NOT NULL REFERENCES public.daily_deals(id) ON DELETE RESTRICT,
  deal_item_id uuid NOT NULL REFERENCES public.daily_deal_items(id) ON DELETE RESTRICT,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  sale_id uuid REFERENCES public.sales(id) ON DELETE SET NULL,
  quantity int NOT NULL CHECK (quantity >= 1),
  unit_original_paise bigint NOT NULL,
  unit_deal_paise bigint NOT NULL,
  status text NOT NULL DEFAULT 'reserved' CHECK (status IN ('reserved', 'redeemed', 'released')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS daily_deal_redemptions_org_idx ON public.daily_deal_redemptions (organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS daily_deal_redemptions_branch_idx ON public.daily_deal_redemptions (branch_id);
CREATE INDEX IF NOT EXISTS daily_deal_redemptions_deal_cust_idx ON public.daily_deal_redemptions (deal_id, customer_id, status);
CREATE INDEX IF NOT EXISTS daily_deal_redemptions_item_idx ON public.daily_deal_redemptions (deal_item_id);
CREATE INDEX IF NOT EXISTS daily_deal_redemptions_order_idx ON public.daily_deal_redemptions (order_id) WHERE order_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS daily_deal_redemptions_sale_idx ON public.daily_deal_redemptions (sale_id) WHERE sale_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.deal_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  deal_id uuid NOT NULL REFERENCES public.daily_deals(id) ON DELETE CASCADE,
  branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL,
  event_type text NOT NULL CHECK (event_type IN ('impression', 'click', 'conversion')),
  session_key text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS deal_events_deal_type_idx ON public.deal_events (deal_id, event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS deal_events_org_idx ON public.deal_events (organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS deal_events_branch_idx ON public.deal_events (branch_id) WHERE branch_id IS NOT NULL;

ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS deal_item_id uuid REFERENCES public.daily_deal_items(id) ON DELETE SET NULL;
ALTER TABLE public.sale_items ADD COLUMN IF NOT EXISTS deal_item_id uuid REFERENCES public.daily_deal_items(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS order_items_deal_item_idx ON public.order_items (deal_item_id) WHERE deal_item_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS sale_items_deal_item_idx ON public.sale_items (deal_item_id) WHERE sale_item_id IS NOT NULL;
