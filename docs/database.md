# Database Architecture

## Design Principles
1. **Integer Paise for Money**: Every currency value (`mrp_paise`, `selling_price_paise`, `purchase_price_paise`, `unit_price_paise`, `tax_paise`, `discount_paise`, `amount_paise`) uses PostgreSQL `bigint`.
2. **Catalogue vs Physical Device Units**: `products` and `product_variants` model SKU specifications; `device_units` tracks physical serialized handsets (with condition grade, verified battery health flag, screen/body grade, accessories, warranty, and unit photos).
3. **IMEI & Serial Isolation**: Sensitive identifiers (`imei_1`, `imei_2`, `serial_number`, `imei_hash`) live in `device_unit_identifiers` with strict RLS—never exposed to `anon`, customers, or unrelated branches.
4. **Immutable Ledgers**: `inventory_movements`, `part_movements`, `repair_status_history`, and `audit_logs` are append-only (`BEFORE UPDATE OR DELETE` trigger blocks modifications).
5. **Mandatory RLS & Private Security Helpers**: All tables in `public` enable and force Row Level Security. Helper functions live in the non-exposed `private` schema with `SECURITY DEFINER`, `SET search_path = ''`, and `(SELECT auth.uid())` caching.
6. **Views**: Any view exposed in `public` uses `WITH (security_invoker = true)` and never selects `device_unit_identifiers` or cost prices.
7. **Stage 8–11 Domain & Platform Extensions**:
   - **Exchange & Notifications**: `exchange_requests`, `exchange_valuations`, `warranty_claims`, and Realtime-enabled `notifications` (protected by column-update guards and `approve_exchange_buyback`, which enforces `'pre_owned'` unit condition upon buyback approval).
   - **Daily Deals & Anti-Overselling**: `daily_deals`, `daily_deal_items`, `daily_deal_branches`, `daily_deal_redemptions`, and `deal_events`, synchronized by `pg_cron` (`sync-daily-deals-status`) and atomically enforced inside `private.apply_daily_deal_for_line` using `pg_advisory_xact_lock`.
   - **Brand Profile Sync**: `storefront_brand_profiles` is kept in sync via an `AFTER INSERT OR UPDATE` trigger on `organization_settings`, allowing public storefront rendering without exposing private organization configuration.
   - **Distributed Edge Rate Limiting**: `private.edge_rate_limits` stores fixed-window counters accessed exclusively via `public.consume_edge_rate_limit(p_bucket_key, p_max_hits, p_window_seconds)` (`service_role` execute only).
