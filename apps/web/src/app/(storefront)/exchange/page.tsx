import Link from "next/link";
import { ArrowRight, RefreshCw } from "lucide-react";
import { getViewerContext } from "@/lib/auth/dal";
import { getMergedDeviceCatalog } from "@/features/catalogue/device-catalog";
import { getBuybackBranches } from "@/features/exchange/queries";
import { ExchangeClient } from "./exchange-client";

export const dynamic = "force-dynamic";

export default async function ExchangePage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; brand?: string; model?: string }>;
}) {
  const sp = await searchParams;
  const [branches, deviceCatalog, viewer] = await Promise.all([
    getBuybackBranches(),
    getMergedDeviceCatalog(),
    getViewerContext(),
  ]);

  return (
    <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="zeno-dark-cta-banner overflow-hidden rounded-3xl text-[#f4f0e8]">
        <div className="grid items-center lg:grid-cols-12">
          <div className="p-6 sm:p-8 lg:col-span-7">
            <span className="zeno-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-[#f3dfb4]">
              <RefreshCw className="h-3.5 w-3.5 text-[#f97316]" aria-hidden="true" />
              Instant Trade-In &amp; Buyback
            </span>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Sell or Exchange <span className="text-[#f97316]">Your Phone</span>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-[#d7d2c8]">
              Submit your smartphone specs and photos for a verified Borivali or Dahisar branch inspection, review your custom valuation quote, or track an existing request.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs text-[#f4f0e8]">
              <span className="rounded-full border border-white/15 bg-white/[0.08] px-3 py-1 font-medium">
                1. Share Phone Details &amp; Photos
              </span>
              <span className="rounded-full border border-white/15 bg-white/[0.08] px-3 py-1 font-medium">
                2. Physical Branch Inspection
              </span>
              <span className="rounded-full border border-white/15 bg-white/[0.08] px-3 py-1 font-medium">
                3. Accept Offer or Upgrade
              </span>
            </div>
            <Link
              href="/devices"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#fed7aa] hover:text-white hover:underline"
            >
              <span>Browse full Apple &amp; Samsung device picker</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="relative h-52 overflow-hidden lg:col-span-5 lg:h-full">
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
        initialBrand={sp.brand}
        initialModel={sp.model}
        defaultName={viewer?.fullName}
        defaultEmail={viewer?.email}
      />
    </div>
  );
}
