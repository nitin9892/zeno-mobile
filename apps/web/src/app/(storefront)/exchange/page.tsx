import { getViewerContext } from "@/lib/auth/dal";
import { getBuybackBranches } from "@/features/exchange/queries";
import { ExchangeClient } from "./exchange-client";

export const dynamic = "force-dynamic";

export default async function ExchangePage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const sp = await searchParams;
  const [branches, viewer] = await Promise.all([
    getBuybackBranches(),
    getViewerContext(),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Device Exchange &amp; Buyback</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Submit your smartphone specifications and photographs for a verified branch inspection, review your custom valuation quote, or track an existing request.
        </p>
      </div>

      <ExchangeClient
        branches={branches}
        initialCode={sp.code?.trim().toUpperCase() ?? ""}
        defaultName={viewer?.fullName}
        defaultEmail={viewer?.email}
      />
    </div>
  );
}
