import { Zap } from "lucide-react";
import { Badge } from "@platform/ui";
import { getPublicDealsData } from "@/features/deals/queries";
import { DealsClient } from "./deals-client";

export const dynamic = "force-dynamic";

export default async function DealsPage() {
  const { deals } = await getPublicDealsData();

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="overflow-hidden rounded-3xl border border-[#f97316]/35 bg-gradient-to-br from-[#191f32] via-[#111726] to-[#0a0e18] text-[#F4F0E8] shadow-[0_24px_60px_-28px_rgba(249,115,22,0.3)]">
        <div className="grid items-center lg:grid-cols-12">
          <div className="p-6 sm:p-8 lg:col-span-7">
            <Badge variant="signal">
              <Zap className="h-3 w-3" />
              Live Branch Promotions
            </Badge>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight">Today&apos;s Deals</h1>
            <p className="mt-2 max-w-xl text-sm text-[#C4C0B8]">
              Verified limited-quantity smartphone &amp; accessory drops across eligible physical branches—locked cleanly at checkout to prevent overselling.
            </p>
          </div>
          <div className="relative h-48 overflow-hidden lg:col-span-5 lg:h-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/deals-banner.jpg"
              alt="Limited time smartphone and audio deals banner"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </div>

      <DealsClient deals={deals} />
    </div>
  );
}
