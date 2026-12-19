-- ============================================================================
-- Development Seed Data (Idempotent — for local / dev database testing only)
-- Do NOT execute against production databases.
-- ============================================================================

INSERT INTO public.organizations (id, name, slug, default_currency, is_active)
VALUES (
  '019b0000-0000-7000-8000-000000000001',
  'Flagship Mobile Retail',
  'flagship-mobile-retail',
  'INR',
  true
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.organization_settings (organization_id, brand_config)
VALUES (
  '019b0000-0000-7000-8000-000000000001',
  '{"name":"ZENO","legalName":"ZENO Mobile Retail & Precision Care"}'::jsonb
)
ON CONFLICT (organization_id) DO NOTHING;

INSERT INTO public.branches (
  id, organization_id, code, name, slug, city, state,
  address_line1, postal_code, phone, email, gstin,
  supports_retail, supports_repairs, supports_buyback,
  supports_pickup, supports_pan_india_shipping, is_warehouse, operating_hours
) VALUES
(
  '019b0000-0000-7000-8000-000000000101',
  '019b0000-0000-7000-8000-000000000001',
  'MUM-BKC',
  'Mumbai Flagship & Care Lounge',
  'mumbai-bkc',
  'Mumbai',
  'Maharashtra',
  'Ground Floor, Trade Centre, Bandra Kurla Complex',
  '400051',
  '+91 22 4000 1001',
  'bkc@example-retail.in',
  '27AAACZ0000A1Z5',
  true, true, true, true, true, false,
  '{"mon_sat":"10:30-21:00","sun":"11:30-20:00"}'::jsonb
),
(
  '019b0000-0000-7000-8000-000000000102',
  '019b0000-0000-7000-8000-000000000001',
  'BLR-IND',
  'Bengaluru Indiranagar Experience & Repair Studio',
  'bengaluru-indiranagar',
  'Bengaluru',
  'Karnataka',
  '100 Feet Road, HAL 2nd Stage, Indiranagar',
  '560038',
  '+91 80 4000 1002',
  'indiranagar@example-retail.in',
  '29AAACZ0000A1Z1',
  true, true, true, true, false, false,
  '{"mon_sat":"10:30-21:00","sun":"11:30-20:00"}'::jsonb
),
(
  '019b0000-0000-7000-8000-000000000103',
  '019b0000-0000-7000-8000-000000000001',
  'MUM-WH1',
  'Central Refurbishment & Dispatch Hub',
  'central-warehouse',
  'Navi Mumbai',
  'Maharashtra',
  'MIDC Logistics Park, Turbhe',
  '400705',
  NULL,
  NULL,
  '27AAACZ0000A1Z5',
  false, true, false, false, true, true,
  '{"mon_sat":"09:00-19:00"}'::jsonb
)
ON CONFLICT (organization_id, code) DO NOTHING;
