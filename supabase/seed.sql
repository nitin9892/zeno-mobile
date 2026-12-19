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

-- ============================================================================
-- Stage 3 Development Catalogue Seed (Categories, Brands, Products & Variants)
-- ============================================================================

INSERT INTO public.categories (id, organization_id, name, slug, sort_order) VALUES
  ('019b0000-0000-7000-8000-000000000201', '019b0000-0000-7000-8000-000000000001', 'Smartphones', 'smartphones', 1),
  ('019b0000-0000-7000-8000-000000000202', '019b0000-0000-7000-8000-000000000001', 'Certified Pre-Owned', 'certified-pre-owned', 2),
  ('019b0000-0000-7000-8000-000000000203', '019b0000-0000-7000-8000-000000000001', 'Accessories & Audio', 'accessories-audio', 3)
ON CONFLICT (organization_id, slug) DO NOTHING;

INSERT INTO public.brands (id, organization_id, name, slug) VALUES
  ('019b0000-0000-7000-8000-000000000301', '019b0000-0000-7000-8000-000000000001', 'Apple', 'apple'),
  ('019b0000-0000-7000-8000-000000000302', '019b0000-0000-7000-8000-000000000001', 'Samsung', 'samsung'),
  ('019b0000-0000-7000-8000-000000000303', '019b0000-0000-7000-8000-000000000001', 'OnePlus', 'oneplus')
ON CONFLICT (organization_id, slug) DO NOTHING;

INSERT INTO public.products (
  id, organization_id, category_id, brand_id, name, slug, model_code,
  product_type, short_summary, description, specs, is_featured, is_active
) VALUES
(
  '019b0000-0000-7000-8000-000000000401',
  '019b0000-0000-7000-8000-000000000001',
  '019b0000-0000-7000-8000-000000000201',
  '019b0000-0000-7000-8000-000000000301',
  'iPhone 15',
  'iphone-15',
  'A3090',
  'smartphone',
  'Dynamic Island, 48MP Main Camera, A16 Bionic, USB-C',
  'Available brand-new sealed and multi-point verified pre-owned across flagship retail branches.',
  '{"display":"6.1-inch Super Retina XDR OLED","chip":"A16 Bionic","camera":"48MP Main + 12MP Ultra Wide","connectivity":"5G, USB-C, MagSafe"}'::jsonb,
  true, true
),
(
  '019b0000-0000-7000-8000-000000000402',
  '019b0000-0000-7000-8000-000000000001',
  '019b0000-0000-7000-8000-000000000201',
  '019b0000-0000-7000-8000-000000000302',
  'Samsung Galaxy S24',
  'samsung-galaxy-s24',
  'SM-S921B',
  'smartphone',
  '6.2-inch Dynamic AMOLED 2X 120Hz, Triple Pro Camera',
  'Compact flagship Android experience with branch-backed warranty and trade-in eligibility.',
  '{"display":"6.2-inch FHD+ Dynamic AMOLED 2X 120Hz","chip":"Exynos 2400","camera":"50MP + 12MP + 10MP 3x Telephoto","battery":"4000 mAh"}'::jsonb,
  true, true
),
(
  '019b0000-0000-7000-8000-000000000403',
  '019b0000-0000-7000-8000-000000000001',
  '019b0000-0000-7000-8000-000000000202',
  '019b0000-0000-7000-8000-000000000301',
  'iPhone 14 Pro (Certified Pre-Owned)',
  'iphone-14-pro-certified-pre-owned',
  'A2890',
  'smartphone',
  '120Hz ProMotion OLED, Stainless Steel, Verified Battery & 32-Point QC',
  'Individually inspected by certified technicians with actual unit photography available in-branch and online.',
  '{"display":"6.1-inch ProMotion 120Hz OLED","chip":"A16 Bionic","camera":"48MP Triple ProRAW","frame":"Surgical-grade Stainless Steel"}'::jsonb,
  true, true
),
(
  '019b0000-0000-7000-8000-000000000404',
  '019b0000-0000-7000-8000-000000000001',
  '019b0000-0000-7000-8000-000000000203',
  '019b0000-0000-7000-8000-000000000301',
  'Apple 20W USB-C Power Adapter',
  'apple-20w-usb-c-adapter',
  'MHJE3HN/A',
  'accessory',
  'Official fast charging adapter for iPhone & USB-C devices',
  'Genuine fast charger stocked across all retail & care branches.',
  '{"output":"20W USB-C Power Delivery","warranty":"12 Months Manufacturer Warranty"}'::jsonb,
  false, true
)
ON CONFLICT (organization_id, slug) DO NOTHING;

INSERT INTO public.product_variants (
  id, organization_id, product_id, sku, title, condition_type,
  storage_label, ram_label, color_name, color_hex, is_serialized,
  mrp_paise, selling_price_paise, gst_rate_bps, is_margin_scheme, warranty_months
) VALUES
(
  '019b0000-0000-7000-8000-000000000501',
  '019b0000-0000-7000-8000-000000000001',
  '019b0000-0000-7000-8000-000000000401',
  'APL-IP15-128-BLK-NEW',
  '128GB · Black · New',
  'new', '128GB', '6GB', 'Black', '#1E2025', true,
  7990000, 7190000, 1800, false, 12
),
(
  '019b0000-0000-7000-8000-000000000502',
  '019b0000-0000-7000-8000-000000000001',
  '019b0000-0000-7000-8000-000000000401',
  'APL-IP15-256-BLU-NEW',
  '256GB · Blue · New',
  'new', '256GB', '6GB', 'Blue', '#C6D4E1', true,
  8990000, 8190000, 1800, false, 12
),
(
  '019b0000-0000-7000-8000-000000000503',
  '019b0000-0000-7000-8000-000000000001',
  '019b0000-0000-7000-8000-000000000401',
  'APL-IP15-128-BLK-RFB',
  '128GB · Black · Refurbished',
  'refurbished', '128GB', '6GB', 'Black', '#1E2025', true,
  7990000, 5690000, 1800, true, 6
),
(
  '019b0000-0000-7000-8000-000000000504',
  '019b0000-0000-7000-8000-000000000001',
  '019b0000-0000-7000-8000-000000000402',
  'SAM-S24-256-GRY-NEW',
  '256GB · Marble Gray · New',
  'new', '256GB', '8GB', 'Marble Gray', '#8F9399', true,
  7999900, 6799900, 1800, false, 12
),
(
  '019b0000-0000-7000-8000-000000000505',
  '019b0000-0000-7000-8000-000000000001',
  '019b0000-0000-7000-8000-000000000403',
  'APL-IP14P-256-PRP-PRE',
  '256GB · Deep Purple · Pre-Owned',
  'pre_owned', '256GB', '6GB', 'Deep Purple', '#574F6B', true,
  12990000, 6490000, 1800, true, 6
),
(
  '019b0000-0000-7000-8000-000000000506',
  '019b0000-0000-7000-8000-000000000001',
  '019b0000-0000-7000-8000-000000000404',
  'APL-ACC-20W-WHT',
  '20W Adapter · White · New',
  'new', NULL, NULL, 'White', '#F5F5F5', false,
  190000, 169900, 1800, false, 12
)
ON CONFLICT (organization_id, sku) DO NOTHING;

-- ============================================================================
-- Stage 4 Development Inventory & Verified Pre-Owned Unit Seed
-- ============================================================================

INSERT INTO public.suppliers (id, organization_id, name, contact_name, phone, gstin) VALUES
  ('019b0000-0000-7000-8000-000000000601', '019b0000-0000-7000-8000-000000000001', 'Apex Telecom Distribution', 'Vikram Mehta', '+91 22 4900 2200', '27AAACA1111A1Z9')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.inventory_balances (id, organization_id, branch_id, variant_id, on_hand_qty, reserved_qty, low_stock_threshold) VALUES
  ('019b0000-0000-7000-8000-000000000701', '019b0000-0000-7000-8000-000000000001', '019b0000-0000-7000-8000-000000000101', '019b0000-0000-7000-8000-000000000501', 4, 0, 2),
  ('019b0000-0000-7000-8000-000000000702', '019b0000-0000-7000-8000-000000000001', '019b0000-0000-7000-8000-000000000102', '019b0000-0000-7000-8000-000000000501', 2, 0, 2),
  ('019b0000-0000-7000-8000-000000000703', '019b0000-0000-7000-8000-000000000001', '019b0000-0000-7000-8000-000000000101', '019b0000-0000-7000-8000-000000000504', 3, 0, 2),
  ('019b0000-0000-7000-8000-000000000704', '019b0000-0000-7000-8000-000000000001', '019b0000-0000-7000-8000-000000000101', '019b0000-0000-7000-8000-000000000505', 1, 0, 1),
  ('019b0000-0000-7000-8000-000000000705', '019b0000-0000-7000-8000-000000000001', '019b0000-0000-7000-8000-000000000101', '019b0000-0000-7000-8000-000000000506', 12, 0, 4),
  ('019b0000-0000-7000-8000-000000000706', '019b0000-0000-7000-8000-000000000001', '019b0000-0000-7000-8000-000000000102', '019b0000-0000-7000-8000-000000000506', 8, 0, 4)
ON CONFLICT (branch_id, variant_id) DO NOTHING;

INSERT INTO public.device_units (
  id, organization_id, branch_id, variant_id, unit_code, imei_last4,
  condition_type, condition_grade, battery_health_verified, battery_health_pct,
  screen_condition, body_condition, accessories_included, warranty_months,
  selling_price_paise, status, is_listed_online
) VALUES (
  '019b0000-0000-7000-8000-000000000801',
  '019b0000-0000-7000-8000-000000000001',
  '019b0000-0000-7000-8000-000000000101',
  '019b0000-0000-7000-8000-000000000505',
  'UNT-IP14P-001',
  '4821',
  'pre_owned',
  'A+',
  true,
  94,
  'Zero micro-scratches',
  'Clean stainless frame, no dents',
  '["Original Box", "Braided USB-C Cable"]'::jsonb,
  6,
  6490000,
  'in_stock',
  true
)
ON CONFLICT (organization_id, unit_code) DO NOTHING;

INSERT INTO public.product_images (
  id, organization_id, product_id, storage_path, alt_text, sort_order, is_primary, device_unit_id
) VALUES
  ('019b0000-0000-7000-8000-000000000901', '019b0000-0000-7000-8000-000000000001', '019b0000-0000-7000-8000-000000000401', '/images/product-iphone-15.jpg', 'iPhone 15 dual-camera smartphone front and rear finish', 1, true, NULL),
  ('019b0000-0000-7000-8000-000000000902', '019b0000-0000-7000-8000-000000000001', '019b0000-0000-7000-8000-000000000402', '/images/product-galaxy-s24.jpg', 'Samsung Galaxy S24 onyx black triple-camera showcase', 1, true, NULL),
  ('019b0000-0000-7000-8000-000000000903', '019b0000-0000-7000-8000-000000000001', '019b0000-0000-7000-8000-000000000403', '/images/product-iphone-14-pro.jpg', 'iPhone 14 Pro Certified Pre-Owned space black studio photo', 1, true, '019b0000-0000-7000-8000-000000000801'),
  ('019b0000-0000-7000-8000-000000000904', '019b0000-0000-7000-8000-000000000001', '019b0000-0000-7000-8000-000000000404', '/images/product-usbc-adapter.jpg', 'Apple 20W USB-C Power Adapter and braided cable', 1, true, NULL)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.device_unit_identifiers (
  device_unit_id, organization_id, branch_id, imei_1, serial_number
) VALUES (
  '019b0000-0000-7000-8000-000000000801',
  '019b0000-0000-7000-8000-000000000001',
  '019b0000-0000-7000-8000-000000000101',
  '359102948574821',
  'F2LZN94821'
)
ON CONFLICT (device_unit_id) DO NOTHING;

INSERT INTO public.device_unit_costs (
  device_unit_id, organization_id, branch_id, supplier_id, purchase_price_paise
) VALUES (
  '019b0000-0000-7000-8000-000000000801',
  '019b0000-0000-7000-8000-000000000001',
  '019b0000-0000-7000-8000-000000000101',
  '019b0000-0000-7000-8000-000000000601',
  5150000
)
ON CONFLICT (device_unit_id) DO NOTHING;
