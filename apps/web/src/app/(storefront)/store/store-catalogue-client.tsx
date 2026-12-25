"use client";

import * as React from "react";
import Link from "next/link";
import { GitCompareArrows, MessageCircle, Wrench, X } from "lucide-react";
import { EmptyState, buttonVariants } from "@platform/ui";
import { ProductCard } from "@/components/catalogue/product-card";
import type { CatalogueProductDTO } from "@/features/catalogue/types";

export function StoreCatalogueClient({
  products,
  supportPhone = "",
  brandName = "ZENO",
}: {
  products: CatalogueProductDTO[];
  supportPhone?: string;
  brandName?: string;
}) {
  const [compareSlugs, setCompareSlugs] = React.useState<string[]>([]);
  const waDigits = supportPhone.replace(/\D/g, "");
  const waHref = waDigits
    ? `https://wa.me/${waDigits.length === 10 ? `91${waDigits}` : waDigits}?text=${encodeURIComponent(
        `Hi ${brandName} team, I am looking for a smartphone in stock.`
      )}`
    : null;

  function toggleCompare(slug: string) {
    setCompareSlugs((prev) => {
      if (prev.includes(slug)) {
        return prev.filter((item) => item !== slug);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), slug];
      }
      return [...prev, slug];
    });
  }

  if (products.length === 0) {
    return (
      <EmptyState
        title="No devices listed right now"
        description="Fresh phones and accessories from Borivali & Dahisar are updating. Clear filters or ask us directly on WhatsApp for today's ready stock."
        action={
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {waHref ? (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "signal", size: "md" })}
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Ask Stock on WhatsApp
              </a>
            ) : null}
            <Link href="/repair" className={buttonVariants({ variant: "outline", size: "md" })}>
              <Wrench className="h-4 w-4" aria-hidden="true" />
              Book Repair
            </Link>
            <Link href="/store" className={buttonVariants({ variant: "ghost", size: "md" })}>
              Reset Filters
            </Link>
          </div>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            isCompared={compareSlugs.includes(product.slug)}
            onToggleCompare={toggleCompare}
          />
        ))}
      </div>

      {compareSlugs.length > 0 ? (
        <div className="sticky bottom-16 z-30 flex flex-wrap items-center justify-between gap-3 rounded-full border border-[#c9a96e]/50 bg-[#15171b]/95 px-5 py-3 text-[#f4f0e8] shadow-[0_14px_38px_-12px_rgba(21,23,27,0.6)] backdrop-blur-md md:bottom-20">
          <div className="flex items-center gap-2 text-sm">
            <GitCompareArrows className="h-4 w-4 text-[#f97316]" aria-hidden="true" />
            <span>
              <strong className="font-mono">{compareSlugs.length}</strong> / 4 selected to compare
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCompareSlugs([])}
              className="inline-flex h-9 items-center gap-1 rounded-full px-3 text-xs font-medium text-[#d7d2c8] hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Clear
            </button>
            <Link
              href={`/compare?items=${encodeURIComponent(compareSlugs.join(","))}`}
              className="inline-flex h-9 items-center rounded-full bg-gradient-to-r from-[#f97316] to-[#ea580c] px-5 text-xs font-semibold text-white hover:brightness-110"
            >
              Compare Now
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
