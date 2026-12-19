# Core Business Workflows

## 1. Repair Lifecycle (10 States)
1. `booking_received` — Customer submits model, issue, preferred branch, and contact on `/repair` (receives unique `repair_code`; zero device passcodes collected).
2. `device_received` — Branch staff verifies device, records physical intake condition & photos, hands customer intake receipt.
3. `under_diagnosis` — Assigned technician inspects device and logs `diagnostics`.
4. `quotation_sent` — Itemized labor + spare parts quotation generated (`repair_quotations`).
5. `waiting_for_approval` — Customer verifies via `repair_code` + phone verification on `/track-repair` and approves or rejects.
6. `repair_in_progress` — **Blocked until quotation is approved.** Technician consumes issued `spare_parts`, uploads repair progress photos.
7. `quality_check` — Technician submits job for QC inspection.
8. `ready_for_pickup` — QC passed; customer notified.
9. `delivered` — Payment settled, device handed over, eligible `warranties` record generated.
10. `cancelled` — Cancelled prior to completion (e.g., quotation rejected or customer request).

Every status change appends a row to `repair_status_history` inside the same database transaction.

## 2. Daily Deals Lifecycle & Anti-Overselling
- Admin creates campaign (`daily_deals`), links variants/units (`daily_deal_items`) and eligible branches (`daily_deal_branches`), and sets `starts_at`, `ends_at`, and `max_per_customer`. Campaigns publish banners to `public-catalogue`.
- Client countdown timers (`DealCountdown`) are strictly visual and never determine eligibility.
- Online checkout (`place_online_order_service`) and in-store POS (`complete_pos_sale`) execute `private.apply_daily_deal_for_line` with `pg_advisory_xact_lock` in PostgreSQL to verify `now()` against `starts_at`/`ends_at`, branch eligibility, per-customer redemption cap, and remaining deal quota.
- `transition_order_status` releases reserved `daily_deal_redemptions` allocations on cancellation and marks them `redeemed` with `conversion` telemetry in `deal_events` upon delivery.
- `pg_cron` (`sync-daily-deals-status`) and `/api/internal/deals/sync` invoke `sync_daily_deal_statuses` to reconcile scheduled/active/expired campaign windows automatically.

## 3. Exchange & Buyback
- Customer submits model, storage, age, condition, defects, repair history, and photos on `/exchange` (proxied through `/api/exchange` -> `exchange-portal` with signed `private-operations` storage URLs).
- Staff physically inspects device at branch and logs `exchange_valuations` offer.
- Customer or staff/admin confirmation via `approve_exchange_buyback` creates a serialized inventory entry in `device_units` with condition forced to `pre_owned`—devices never enter sellable stock before inspection approval.

## 4. Payments, Webhooks & Outbound Alerts
- Online webhook verification (`/api/webhooks/razorpay`) validates `x-razorpay-signature` via HMAC-SHA256 (`RAZORPAY_WEBHOOK_SECRET`) and fails closed (`503`) if unconfigured.
- In-app notifications stream via Supabase Realtime on `notifications`, alongside optional external dispatch adapters (Resend email, WhatsApp Cloud API, SMS webhook).
