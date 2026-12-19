import { Zap } from "lucide-react";
import { Badge } from "@platform/ui";
import { getPublicDealsData } from "@/features/deals/queries";
import { DealsClient } from "./deals-client";

export const dynamic = "force-dynamic";

export default async function DealsPage() {
  const { deals } = await getPublicDealsData();

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge variant="signal">
            <Zap className="h-3 w-3" />
            Live Branch Promotions
          </Badge>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Today&apos;s Deals</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Verified limited-quantity smartphone &amp; accessory drops across eligible physical branches.
          </p>
        </div>
      </div>

      <DealsClient deals={deals} />
    </div>
  );
}
