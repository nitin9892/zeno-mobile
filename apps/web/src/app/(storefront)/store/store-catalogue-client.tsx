"use client";

import * as React from "react";
import Link from "next/link";
import { GitCompareArrows, X } from "lucide-react";
import { EmptyState, buttonVariants } from "@platform/ui";
import { ProductCard } from "@/components/catalogue/product-card";
import type { CatalogueProductDTO } from "@/features/catalogue/types";

export function StoreCatalogueClient({
  products,
}: {
  products: CatalogueProductDTO[];
}) {
  const [compareSlugs, setCompareSlugs] = React.useState<string[]>([]);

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
        title="No matching devices found"
        description="Try clearing one or more brand, condition, storage, or price filters."
        action={
          <Link href="/store" className={buttonVariants({ variant: "outline", size: "md" })}>
            Reset All Filters
          </Link>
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
        <div className="sticky bottom-16 z-30 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#f97316]/50 bg-[#121928]/95 px-4 py-3 text-[var(--text-primary)] shadow-[0_12px_36px_-10px_rgba(249,115,22,0.45)] backdrop-blur-xl">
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
              className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs text-[var(--text-secondary)] hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Clear
            </button>
            <Link
              href={`/compare?items=${encodeURIComponent(compareSlugs.join(","))}`}
              className="inline-flex h-9 items-center rounded-lg bg-[var(--accent-signal)] px-4 text-xs font-medium text-white hover:bg-[#ea580c]"
            >
              Compare Now
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
