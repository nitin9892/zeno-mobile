import { getViewerContext } from "@/lib/auth/dal";
import { getMergedDeviceCatalog } from "@/features/catalogue/device-catalog";
import { getBuybackBranches } from "@/features/exchange/queries";
import { ExchangeClient } from "./exchange-client";

export const dynamic = "force-dynamic";

export default async function ExchangePage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const sp = await searchParams;
  const [branches, deviceCatalog, viewer] = await Promise.all([
    getBuybackBranches(),
    getMergedDeviceCatalog(),
    getViewerContext(),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface-ivory)]">
        <div className="grid items-center lg:grid-cols-12">
          <div className="p-6 sm:p-8 lg:col-span-7">
            <h1 className="text-3xl font-semibold tracking-tight">Device Exchange &amp; Buyback</h1>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              Submit your smartphone specifications and photographs for a verified branch inspection, review your custom valuation quote, or track an existing request.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs text-[var(--text-secondary)]">
              <span className="rounded-lg bg-[var(--surface-card)] px-2.5 py-1 font-medium">
                1. Share Phone Details &amp; Photos
              </span>
              <span className="rounded-lg bg-[var(--surface-card)] px-2.5 py-1 font-medium">
                2. Physical Branch Inspection
              </span>
              <span className="rounded-lg bg-[var(--surface-card)] px-2.5 py-1 font-medium">
                3. Accept Offer or Upgrade
              </span>
            </div>
          </div>
          <div className="relative h-48 overflow-hidden lg:col-span-5 lg:h-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/exchange-upgrade.jpg"
              alt="Smartphone upgrade and buyback showcase"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </div>

      <ExchangeClient
        branches={branches}
        deviceCatalog={deviceCatalog}
        initialCode={sp.code?.trim().toUpperCase() ?? ""}
        defaultName={viewer?.fullName}
        defaultEmail={viewer?.email}
      />
    </div>
  );
}
