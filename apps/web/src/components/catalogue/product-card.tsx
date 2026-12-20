"use client";

import Link from "next/link";
import {
  ArrowRight,
  BatteryCharging,
  CheckCircle2,
  GitCompareArrows,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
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
  const leadVariant =
    product.variants.find((v) => v.totalAvailableQty > 0) ?? product.variants[0];
  const lowestMrp =
    leadVariant && leadVariant.mrpPaise > product.lowestPricePaise
      ? leadVariant.mrpPaise
      : product.highestMrpPaise > product.lowestPricePaise
        ? product.highestMrpPaise
        : 0;
  const discountPct =
    leadVariant && leadVariant.mrpPaise > leadVariant.sellingPricePaise
      ? calculateDiscountPercent(leadVariant.mrpPaise, leadVariant.sellingPricePaise)
      : lowestMrp > product.lowestPricePaise
        ? calculateDiscountPercent(lowestMrp, product.lowestPricePaise)
        : 0;
  const savingsPaise =
    leadVariant && leadVariant.mrpPaise > leadVariant.sellingPricePaise
      ? leadVariant.mrpPaise - leadVariant.sellingPricePaise
      : 0;

  const maxWarrantyMonths = Math.max(
    0,
    ...product.variants.map((v) => v.warrantyMonths),
    ...product.usedUnits.map((u) => u.warrantyMonths)
  );
  const verifiedBatteryUnit = product.usedUnits.find(
    (u) => u.batteryHealthVerified && u.batteryHealthPct !== null
  );
  const leadGrade = product.usedUnits.find((u) => u.conditionGrade)?.conditionGrade ?? null;
  const hasCertifiedRefurb = product.availableConditions.some(
    (c) => c === "pre_owned" || c === "refurbished"
  );

  const colorSwatches = Array.from(
    new Map(
      product.variants
        .filter((v): v is typeof v & { colorHex: string } => Boolean(v.colorHex))
        .map((v) => [v.colorHex, { hex: v.colorHex, name: v.colorName ?? "Finish" }])
    ).values()
  ).slice(0, 5);

  return (
    <Card className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/[0.09] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#f97316]/55 hover:shadow-[0_18px_46px_-16px_rgba(249,115,22,0.35)]">
      <Link
        href={`/product/${product.slug}`}
        className="relative flex aspect-[16/11] items-center justify-center overflow-hidden bg-gradient-to-b from-[#172236] via-[#111828] to-[#0d1320]"
      >
        {/* Soft studio radial glow behind product frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(249,115,22,0.12),transparent_65%)] opacity-75 transition-opacity duration-300 group-hover:opacity-100"
        />

        {primaryImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={primaryImage.publicUrl}
            alt={primaryImage.altText}
            className="relative z-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="relative z-0 flex flex-col items-center gap-2 p-6 text-[var(--text-muted)]">
            <Smartphone
              className="h-14 w-14 stroke-[1.25] text-[var(--accent-champagne)]"
              aria-hidden="true"
            />
            <span className="font-mono text-[11px] tracking-wider uppercase">
              {product.brand.name}
            </span>
          </div>
        )}

        {/* Bottom blend vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0d1320]/90 via-[#0d1320]/30 to-transparent"
        />

        <div className="absolute top-3.5 left-3.5 z-10 flex flex-wrap gap-1.5 pr-16">
          {product.totalAvailableQty > 0 ? (
            <Badge variant="success" className="backdrop-blur-md">
              In Stock ({product.totalAvailableQty})
            </Badge>
          ) : (
            <Badge variant="outline" className="bg-[#0b101d]/80 backdrop-blur-md">
              Out of Stock
            </Badge>
          )}
          {product.availableConditions.map((cond) => (
            <Badge
              key={cond}
              variant={cond === "new" ? "neutral" : "champagne"}
              className="bg-[#0b101d]/80 backdrop-blur-md"
            >
              {CONDITION_LABEL[cond] ?? cond}
            </Badge>
          ))}
        </div>

        {discountPct > 0 ? (
          <span className="absolute top-3.5 right-3.5 z-10 inline-flex items-center rounded-full bg-gradient-to-r from-[#f97316] to-[#ea580c] px-2.5 py-1 font-mono text-[11px] font-bold text-white shadow-[0_6px_18px_-4px_rgba(249,115,22,0.7)]">
            {discountPct}% OFF
          </span>
        ) : null}
      </Link>

      <CardHeader className="flex-1 gap-2.5 p-5 pb-4">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="font-semibold tracking-[0.12em] text-[var(--accent-champagne)] uppercase">
            {product.brand.name}
          </span>
          <span className="text-[var(--text-muted)]">{product.category.name}</span>
        </div>

        <CardTitle className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
          <Link
            href={`/product/${product.slug}`}
            className="transition-colors hover:text-[#fb923c]"
          >
            {product.name}
          </Link>
        </CardTitle>

        {product.shortSummary ? (
          <p className="line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
            {product.shortSummary}
          </p>
        ) : null}

        {/* Trust Signals Micro-Strip */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1 text-[11px] text-[var(--text-secondary)]">
          {maxWarrantyMonths > 0 ? (
            <span className="inline-flex items-center gap-1 text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {maxWarrantyMonths}-Mo Warranty
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--accent-champagne)]" aria-hidden="true" />
            {hasCertifiedRefurb ? "32-Pt QC Checked" : "Factory Verified"}
          </span>
          {verifiedBatteryUnit ? (
            <span className="inline-flex items-center gap-1 text-[#fb923c]">
              <BatteryCharging className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Battery {verifiedBatteryUnit.batteryHealthPct}%
            </span>
          ) : null}
          {leadGrade ? (
            <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
              Grade {leadGrade}
            </span>
          ) : null}
        </div>

        {/* Storage & Color Finish Swatches */}
        {(product.availableStorages.length > 0 || colorSwatches.length > 0) ? (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5">
            {product.availableStorages.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {product.availableStorages.map((s) => (
                  <span
                    key={s}
                    className="rounded-md border border-white/[0.1] bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]"
                  >
                    {s}
                  </span>
                ))}
              </div>
            ) : <span />}

            {colorSwatches.length > 0 ? (
              <div className="flex items-center gap-1" title="Available finishes">
                {colorSwatches.map((sw) => (
                  <span
                    key={sw.hex}
                    title={sw.name}
                    aria-label={sw.name}
                    className="h-3.5 w-3.5 rounded-full border border-white/25 shadow-inner"
                    style={{ backgroundColor: sw.hex }}
                  />
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </CardHeader>

      <CardContent className="flex items-end justify-between gap-3 border-t border-white/[0.08] px-5 pt-4 pb-5">
        <div>
          <p className="text-[10px] font-medium tracking-wider text-[var(--text-muted)] uppercase">
            Starting from
          </p>
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums">
              {formatInrFromPaise(product.lowestPricePaise)}
            </span>
            {lowestMrp > product.lowestPricePaise ? (
              <span className="font-mono text-xs text-[var(--text-muted)] line-through tabular-nums">
                {formatInrFromPaise(lowestMrp)}
              </span>
            ) : null}
          </div>
          {savingsPaise > 0 ? (
            <p className="mt-0.5 font-mono text-[11px] font-medium text-[#fb923c]">
              Save {formatInrFromPaise(savingsPaise)}
            </p>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          {onToggleCompare ? (
            <button
              type="button"
              onClick={() => onToggleCompare(product.slug)}
              aria-pressed={isCompared}
              aria-label={`Compare ${product.name}`}
              className={cn(
                "inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-all cursor-pointer",
                isCompared
                  ? "border-[#f97316]/60 bg-[#f97316]/15 text-[#fb923c] shadow-[0_0_14px_-4px_rgba(249,115,22,0.5)]"
                  : "border-white/[0.14] bg-white/[0.03] text-[var(--text-secondary)] hover:border-white/30 hover:text-[var(--text-primary)]"
              )}
            >
              <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isCompared ? "Added" : "Compare"}</span>
            </button>
          ) : null}

          <Link
            href={`/product/${product.slug}`}
            aria-label={`View ${product.name}`}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#f97316] to-[#ea580c] px-3.5 text-xs font-semibold text-white shadow-[0_6px_20px_-6px_rgba(249,115,22,0.65)] transition-all hover:brightness-110"
          >
            <span className="hidden sm:inline">View</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
