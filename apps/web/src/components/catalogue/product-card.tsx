"use client";

import Link from "next/link";
import { ArrowRight, GitCompareArrows, Smartphone } from "lucide-react";
import { calculateDiscountPercent, formatInrFromPaise } from "@platform/business-logic";
import { Badge, Card, CardContent, CardHeader, CardTitle, cn } from "@platform/ui";
import type { CatalogueProductDTO } from "@/features/catalogue/types";

const CONDITION_LABEL: Record<string, string> = {
  new: "Brand New",
  refurbished: "Certified Refurbished",
  pre_owned: "Verified Pre-Owned",
};

export function ProductCard({
  product,
  isCompared,
  onToggleCompare,
}: {
  product: CatalogueProductDTO;
  isCompared?: boolean;
  onToggleCompare?: (slug: string) => void;
}) {
  const primaryImage = product.images[0];
  const leadVariant = product.variants[0];
  const discountPct = leadVariant
    ? calculateDiscountPercent(leadVariant.mrpPaise, leadVariant.sellingPricePaise)
    : 0;

  return (
    <Card className="group flex h-full flex-col overflow-hidden transition-colors hover:border-[var(--accent-champagne)]">
      <Link
        href={`/product/${product.slug}`}
        className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-[var(--surface-ivory)]"
      >
        {primaryImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={primaryImage.publicUrl}
            alt={primaryImage.altText}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex flex-col items-center gap-2 p-6 text-[var(--text-muted)]">
            <Smartphone className="h-12 w-12 stroke-[1.25] text-[var(--accent-champagne)]" aria-hidden="true" />
            <span className="font-mono text-[11px] tracking-wider uppercase">
              {product.brand.name}
            </span>
          </div>
        )}

        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <div className="flex flex-wrap gap-1">
            {product.totalAvailableQty > 0 ? (
              <Badge variant="success" className="bg-[var(--status-success-bg)]/95">
                In Stock ({product.totalAvailableQty})
              </Badge>
            ) : (
              <Badge variant="outline" className="bg-[var(--surface-card)]/90">
                Out of Stock
              </Badge>
            )}
          </div>
          {product.availableConditions.map((cond) => (
            <Badge
              key={cond}
              variant={cond === "new" ? "neutral" : "champagne"}
              className="bg-[var(--surface-card)]/90 backdrop-blur-xs"
            >
              {CONDITION_LABEL[cond] ?? cond}
            </Badge>
          ))}
        </div>

        {discountPct > 0 ? (
          <Badge variant="signal" className="absolute top-3 right-3">
            {discountPct}% off
          </Badge>
        ) : null}
      </Link>

      <CardHeader className="flex-1 pb-3">
        <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
          <span className="font-medium tracking-wider uppercase">{product.brand.name}</span>
          <span>{product.category.name}</span>
        </div>
        <CardTitle className="mt-1 text-lg">
          <Link href={`/product/${product.slug}`} className="hover:underline underline-offset-4">
            {product.name}
          </Link>
        </CardTitle>
        {product.shortSummary ? (
          <p className="line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
            {product.shortSummary}
          </p>
        ) : null}

        {product.availableStorages.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1.5 pt-1">
            {product.availableStorages.map((s) => (
              <span
                key={s}
                className="rounded border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]"
              >
                {s}
              </span>
            ))}
          </div>
        ) : null}
      </CardHeader>

      <CardContent className="flex items-end justify-between gap-3 border-t border-[var(--border-subtle)] pt-3.5">
        <div>
          <p className="text-[11px] text-[var(--text-muted)] uppercase">Starting from</p>
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-lg font-semibold text-[var(--text-primary)] tabular-nums">
              {formatInrFromPaise(product.lowestPricePaise)}
            </span>
            {leadVariant && leadVariant.mrpPaise > leadVariant.sellingPricePaise ? (
              <span className="font-mono text-xs text-[var(--text-muted)] line-through tabular-nums">
                {formatInrFromPaise(leadVariant.mrpPaise)}
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {onToggleCompare ? (
            <button
              type="button"
              onClick={() => onToggleCompare(product.slug)}
              aria-pressed={isCompared}
              aria-label={`Compare ${product.name}`}
              className={cn(
                "inline-flex h-9 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer",
                isCompared
                  ? "border-[var(--accent-champagne)] bg-[var(--surface-ivory)] text-[var(--text-primary)]"
                  : "border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              )}
            >
              <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isCompared ? "Added" : "Compare"}</span>
            </button>
          ) : null}

          <Link
            href={`/product/${product.slug}`}
            aria-label={`View ${product.name}`}
            className="inline-flex h-9 items-center justify-center rounded-lg bg-[var(--accent-primary)] px-3 text-xs font-medium text-[var(--accent-primary-fg)] hover:opacity-90"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
