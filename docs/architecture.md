# Platform Architecture

## Overview
This repository hosts a unified multi-branch mobile retail, refurbishment, and repair ecosystem built with:
- **Frontend & BFF**: Next.js (App Router, React 19, TypeScript strict, Tailwind CSS) in `apps/web`
- **Shared Packages**:
  - `packages/config` — Centralized brand, currency, navigation, and tax configuration
  - `packages/types` — Generated Supabase database types, domain models, and RBAC permission keys
  - `packages/validation` — Strict Zod schemas shared across forms, server actions, and API handlers
  - `packages/business-logic` — Deterministic integer-paise money math, GST calculations, repair state machine, and deal eligibility logic
  - `packages/ui` — Accessible design system primitives and multi-theme tokens
- **Backend Platform**: Supabase PostgreSQL (RLS-enforced), Auth, Storage, Realtime, Edge Functions (`supabase/`)
- **Hosting & Scheduling**: Vercel Fluid Compute (Node.js runtime) + Vercel Schedules

## Four Connected Experiences
1. **Customer Storefront (`/`, `/store`, `/product/[slug]`, `/deals`, `/repair`, `/track-repair`, `/exchange`, `/cart`, `/checkout`, `/about`, `/contact`, `/account`)**: Light minimal editorial UI. No account forced for browsing, tracking repairs, or submitting exchanges.
2. **Owner / Admin Dashboard (`/admin/**`)**: Dark-first executive control plane (with optional light toggle) covering consolidated financials, branch management, procurement, transfers, deals, analytics, and immutable audit logs.
3. **Staff Portal (`/staff/**`)**: Mobile-first POS, order fulfillment, customer lookup, branch inventory, repair intake/handover, and quotations, strictly scoped to active branch memberships and per-branch permissions.
4. **Technician Portal (`/technician/**`)**: Focused mobile-first repair bench workspace displaying only assigned jobs, diagnostics, spare parts requests, repair photo uploads, and QC submission—without exposing unrelated customer PII or financials.

## Critical Architectural Invariants
- **Centralized Brand Configuration**: Never hardcode the tentative brand name in UI, PDFs, notifications, or metadata. Read exclusively from `@platform/config` (and runtime `organization_settings`).
- **Integer Money**: All monetary values are stored in PostgreSQL `bigint` as integer **paise** (1 INR = 100 paise). Floating-point arithmetic is banned for financial math.
- **Catalogue vs Physical Devices**: `products` and `product_variants` define catalogue specifications; `device_units` + `device_unit_identifiers` track individual physical handsets with IMEIs, grades, verified battery health, and unit photos.
- **Defense-in-Depth Security**: RLS is enabled and forced on all `public` tables. Authorization relies solely on verified user sessions + relational `organization_memberships`, `branch_memberships`, and `branch_membership_permissions`, never editable `user_metadata`.
