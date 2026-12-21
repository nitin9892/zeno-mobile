import { Zap } from "lucide-react";
import { Badge } from "@platform/ui";
import { getPublicDealsData } from "@/features/deals/queries";
import { DealsClient } from "./deals-client";

export const dynamic = "force-dynamic";

export default async function DealsPage() {
  const { deals } = await getPublicDealsData();

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="overflow-hidden rounded-[8px] bg-[#f7f6f6] text-[#201f20]">
        <div className="grid items-center lg:grid-cols-12">
          <div className="p-6 sm:p-8 lg:col-span-7">
            <Badge className="border-transparent bg-[#141314] text-[#fcfcfd]">
              <Zap className="h-3 w-3" />
              Live Branch Promotions
            </Badge>
            <h1 className="mt-3 text-[32px] font-medium tracking-[-0.025em] text-[#201f20]">
              Today&apos;s Deals
            </h1>
            <p className="mt-2 max-w-xl text-[15px] text-[#494949]">
              Verified limited-quantity smartphone &amp; accessory drops across eligible physical branches—locked cleanly at checkout to prevent overselling.
            </p>
          </div>
          <div className="relative h-52 overflow-hidden lg:col-span-5 lg:h-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/editorial-gallery-iphones.jpg"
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
