# Production Deployment & Environment Cutover Guide

## 1. Environment Separation (Dev vs Production)
- **Development (`zeno-dev`, ref `sqfztswedsjpcjzzwceu`)**: Current sandboxed development database & Edge Functions with non-sensitive sample catalogue & branch fixtures.
- **Production (`zeno-prod`)**: Provision a clean separate Supabase project before go-live and apply migrations `202612190001` through `202612190021` plus Edge Functions (`commerce-checkout`, `repair-portal`, `exchange-portal`). Never run development seeds or Playwright tests against `prod`.

## 2. Vercel Configuration (`apps/web` Root Directory)
- Set **Root Directory** to `apps/web` (with monorepo Build Command `cd ../.. && npm run build` or root install).
- Configure Required Environment Variables cleanly per Vercel Environment (`Preview` -> dev, `Production` -> prod):
  - `NEXT_PUBLIC_SITE_URL`
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
  - `TRACKING_TOKEN_SECRET` (minimum 32-char CSPRNG hex)
  - `IMEI_HMAC_SECRET` (minimum 32-char CSPRNG hex)
  - `CRON_SECRET` (for `/api/internal/deals/sync` Vercel Schedule webhook if enabled)
- **Optional External Adapters (Fail Closed When Unset)**:
  - Razorpay Online Gateway: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` -> webhook `/api/webhooks/razorpay` strictly validates HMAC-SHA256.
  - Email (Resend): `RESEND_API_KEY`, `EMAIL_FROM_ADDRESS`
  - WhatsApp Cloud API: `WHATSAPP_API_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`
  - SMS Webhook: `SMS_PROVIDER_API_KEY`, `SMS_PROVIDER_WEBHOOK_URL`

## 3. Supabase Runtime & Storage Setup
- Enable **Leaked Password Protection** (`HaveIBeenPwned`) inside Supabase Auth -> Settings -> Security on Production.
- Create storage buckets on Production (`public-catalogue` public, `private-operations` private) and ensure `pg_cron` extension is enabled for `sync-daily-deals-status`.
- Never expose `SUPABASE_SERVICE_ROLE_KEY` in client components or Next.js browser bundles.

## 4. Security Verification Checklist
- Run `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`, and `npm run test:e2e`.
- Confirm zero Supabase Security Advisor warnings/errors (`get_advisors`).
- Rename the tentative brand anytime from `/admin/settings` (`organization_settings.brand_config`).
