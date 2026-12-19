# Role & Branch Permission Architecture

## Roles
- `owner` (Organization Super Admin): Consolidated access across all branches, settings, financial reports, deals, staff, and audit logs.
- `branch_manager`: Full operational management of assigned branch(es), including branch staff (non-owner), transfers, expenses, repairs, and orders.
- `sales_executive`: Branch POS sales, customer lookup/registration, quotations, repair intake/handover, exchange intake.
- `inventory_manager`: Branch stock management, PO receiving (`device_units` creation), stock transfer dispatch/receipt, spare parts issuance.
- `accountant`: Financial ledgers, payments reconciliation, refunds review, branch expenses, tax/GST reports (no inventory tampering).
- `technician`: Assigned repair tickets/jobs, diagnosis, repair notes, spare part requests, repair photos, QC submission. Blocked from unrelated customer PII, supplier costs, and sales/payment ledgers.
- `customer`: Optional authenticated portal for own orders, repairs, exchanges, and warranties.

## Per-Branch Permission Overrides
An employee can hold different roles and explicit capability overrides at different branches:
1. `organization_memberships` handles org-wide roles (`owner`).
2. `branch_memberships` links `(organization_id, branch_id, user_id, role, is_active)`.
3. `role_permissions` maps each `role` to its default `permission_key` set.
4. `branch_membership_permissions` stores explicit `(branch_membership_id, permission_key, effect)` overrides (`grant` or `revoke`), evaluated uniformly by `private.has_branch_permission(branch_id, permission_key)` inside PostgreSQL RLS and mirrored in TypeScript guards.

## Sensitive Capability & Endpoint Controls
- **Cost & Margin Visibility (`inventory.view_cost`)**: Supplier purchase costs (`device_unit_costs`) and P&L COGS/margin figures in analytics require explicit cost-view permission; unauthorized users cannot view supplier pricing or net unit margins.
- **Campaign & Settings Administration (`deals.manage`, `organization_settings`)**: Campaign creation/banner management (`/admin/deals`) and brand/tax settings (`/admin/settings`) are gated to authorized admin roles and emit `audit_logs` diffs on every mutation.
- **Service-Only Security Functions**: `public.consume_edge_rate_limit` revokes access from `PUBLIC`, `anon`, and `authenticated` and accepts calls exclusively from `service_role` inside hardened Edge Functions.
