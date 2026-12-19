"use client";

import * as React from "react";
import Link from "next/link";
import { GitCompareArrows, RefreshCw, ShieldCheck, ShoppingBag } from "lucide-react";
import { calculateDiscountPercent, formatInrFromPaise } from "@platform/business-logic";
import { Badge, Card, CardContent, cn, buttonVariants } from "@platform/ui";
import type { CatalogueProductDTO } from "@/features/catalogue/types";

const CONDITION_LABELS: Record<string, string> = {
  new: "Brand New",
  refurbished: "Certified Refurbished",
  pre_owned: "Verified Pre-Owned",
};

export function VariantExplorer({ product }: { product: CatalogueProductDTO }) {
  const [selectedVariantId, setSelectedVariantId] = React.useState(
    product.variants[0]?.id ?? ""
  );

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];

  if (!activeVariant) return null;

  const discountPct = calculateDiscountPercent(
    activeVariant.mrpPaise,
    activeVariant.sellingPricePaise
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="champagne">
          {CONDITION_LABELS[activeVariant.conditionType] ?? activeVariant.conditionType}
        </Badge>
        <Badge variant="outline" className="font-mono">
          SKU: {activeVariant.sku}
        </Badge>
        {activeVariant.warrantyMonths > 0 ? (
          <Badge variant="success">
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            {activeVariant.warrantyMonths}-Month Warranty
          </Badge>
        ) : null}
      </div>

      <div>
        <p className="text-xs font-medium tracking-wider text-[var(--text-muted)] uppercase">
          Price (GST Inclusive)
        </p>
        <div className="mt-1 flex flex-wrap items-baseline gap-3">
          <span className="font-mono text-3xl font-semibold text-[var(--text-primary)] tabular-nums">
            {formatInrFromPaise(activeVariant.sellingPricePaise)}
          </span>
          {activeVariant.mrpPaise > activeVariant.sellingPricePaise ? (
            <>
              <span className="font-mono text-base text-[var(--text-muted)] line-through tabular-nums">
                {formatInrFromPaise(activeVariant.mrpPaise)}
              </span>
              <Badge variant="signal">{discountPct}% savings</Badge>
            </>
          ) : null}
        </div>
      </div>

      <div>
        <p className="mb-2.5 text-xs font-medium tracking-wider text-[var(--text-muted)] uppercase">
          Select Configuration ({product.variants.length})
        </p>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {product.variants.map((variant) => {
            const selected = variant.id === activeVariant.id;
            return (
              <button
                key={variant.id}
                type="button"
                onClick={() => setSelectedVariantId(variant.id)}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors cursor-pointer",
                  selected
                    ? "border-[var(--accent-champagne)] bg-[var(--surface-ivory)]"
                    : "border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--border-strong)]/60"
                )}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {variant.colorHex ? (
                    <span
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                      style={{ backgroundColor: variant.colorHex }}
                    />
                  ) : null}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                      {variant.title}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {CONDITION_LABELS[variant.conditionType] ?? variant.conditionType}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-sm font-semibold text-[var(--text-primary)] tabular-nums shrink-0">
                  {formatInrFromPaise(variant.sellingPricePaise)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <Card className="bg-[var(--surface-elevated)]">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-4">
          <div className="text-xs text-[var(--text-secondary)]">
            Live branch unit stock &amp; online checkout connect in Stages 4 &amp; 5.
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/cart?variant=${encodeURIComponent(activeVariant.sku)}`}
              className={buttonVariants({ variant: "signal", size: "md" })}
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              Cart Preview
            </Link>
            <Link
              href={`/exchange`}
              className={buttonVariants({ variant: "outline", size: "md" })}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Exchange Old Phone
            </Link>
            <Link
              href={`/compare?items=${encodeURIComponent(product.slug)}`}
              className={buttonVariants({ variant: "ghost", size: "md" })}
            >
              <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
              Compare
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
