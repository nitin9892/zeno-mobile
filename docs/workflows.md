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
- Admin creates campaign (`daily_deals`), links variants/units (`daily_deal_items`) and eligible branches (`daily_deal_branches`), and sets `starts_at`, `ends_at`, and `max_per_customer`.
- Client countdown timers are strictly visual.
- Checkout and POS execute `reserve_deal_stock` in PostgreSQL using `SELECT ... FOR UPDATE` on `daily_deal_items` and `inventory_balances` checking `now()` against `starts_at`/`ends_at`, branch eligibility, per-customer cap, and available deal quota.
- Unpaid reservations automatically release via Vercel Schedules after `reserved_until` expiry.

## 3. Exchange & Buyback
- Customer submits model, storage, age, condition, defects, repair history, and photos on `/exchange`.
- Staff physically inspects device at branch and logs `exchange_valuations` offer.
- Device enters `device_units` inventory **only after** inspection approval and customer acceptance.
