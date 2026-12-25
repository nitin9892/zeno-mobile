import { Zap } from "lucide-react";
import { Badge } from "@platform/ui";
import { getPublicDealsData } from "@/features/deals/queries";
import { DealsClient } from "./deals-client";

export const dynamic = "force-dynamic";

export default async function DealsPage() {
  const { deals } = await getPublicDealsData();

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="zeno-dark-cta-banner overflow-hidden rounded-3xl text-[#f4f0e8]">
        <div className="grid items-center lg:grid-cols-12">
          <div className="p-6 sm:p-8 lg:col-span-7">
            <Badge className="border-[#f97316]/40 bg-[#f97316]/20 text-[#fed7aa]">
              <Zap className="h-3 w-3" />
              Live Branch Promotions
            </Badge>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Today&apos;s <span className="text-[#f97316]">Deals</span>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-[#d7d2c8]">
              Verified limited-quantity smartphone &amp; accessory drops across Borivali &amp; Dahisar—locked cleanly at checkout to prevent overselling.
            </p>
          </div>
          <div className="relative h-52 overflow-hidden lg:col-span-5 lg:h-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/deals-banner.jpg"
              alt="Limited time smartphone deals showcase"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </div>

      <DealsClient deals={deals} />
    </div>
  );
}
