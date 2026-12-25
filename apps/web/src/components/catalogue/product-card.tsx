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
    <Card className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-[#e7e2d8] bg-white shadow-[0_8px_24px_-18px_rgba(21,23,27,0.22)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#f97316] hover:shadow-[0_18px_36px_-18px_rgba(249,115,22,0.28)]">
      <Link
        href={`/product/${product.slug}`}
        className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-gradient-to-b from-[#f4f0e8] to-[#ebe5da]"
      >
        {primaryImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={primaryImage.publicUrl}
            alt={primaryImage.altText}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex flex-col items-center gap-2 p-6 text-[#5d6472]">
            <Smartphone className="h-12 w-12 stroke-[1.3] text-[#15171b]" aria-hidden="true" />
            <span className="font-mono text-[11px] font-semibold tracking-wider uppercase">
              {product.brand.name}
            </span>
          </div>
        )}

        <div className="absolute top-3 left-3 z-10 flex flex-wrap gap-1.5 pr-16">
          {product.totalAvailableQty > 0 ? (
            <Badge className="border-transparent bg-[#059669] text-white">
              In Stock ({product.totalAvailableQty})
            </Badge>
          ) : (
            <Badge className="border-[#d8d1c4] bg-white/95 text-[#434956]">
              Out of Stock
            </Badge>
          )}
          {product.availableConditions.map((cond) => (
            <Badge
              key={cond}
              className="border-[#e7e2d8] bg-white/95 text-[#15171b]"
            >
              {CONDITION_LABEL[cond] ?? cond}
            </Badge>
          ))}
        </div>

        {discountPct > 0 ? (
          <span className="absolute top-3 right-3 z-10 inline-flex items-center rounded-full bg-gradient-to-r from-[#f97316] to-[#ea580c] px-2.5 py-1 font-mono text-[11px] font-bold text-white shadow-sm">
            {discountPct}% OFF
          </span>
        ) : null}
      </Link>

      <CardHeader className="flex-1 gap-2 p-4 pb-3">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="font-semibold tracking-[0.08em] text-[#c2410c] uppercase">
            {product.brand.name}
          </span>
          <span className="text-[#5d6472]">{product.category.name}</span>
        </div>

        <CardTitle className="text-[17px] font-semibold tracking-tight text-[#15171b]">
          <Link
            href={`/product/${product.slug}`}
            className="transition-colors hover:text-[#ea580c]"
          >
            {product.name}
          </Link>
        </CardTitle>

        {product.shortSummary ? (
          <p className="line-clamp-2 text-xs leading-relaxed text-[#434956]">
            {product.shortSummary}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-1 text-[11px] text-[#434956]">
          {maxWarrantyMonths > 0 ? (
            <span className="inline-flex items-center gap-1 font-medium text-[#065f46]">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {maxWarrantyMonths}M Warranty
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#c9a96e]" aria-hidden="true" />
            {hasCertifiedRefurb ? "32-Pt QC" : "Verified"}
          </span>
          {verifiedBatteryUnit ? (
            <span className="inline-flex items-center gap-1 font-medium text-[#c2410c]">
              <BatteryCharging className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {verifiedBatteryUnit.batteryHealthPct}% Bat
            </span>
          ) : null}
          {leadGrade ? (
            <span className="rounded-full border border-[#c9a96e]/50 bg-[#f4f0e8] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#15171b]">
              Grade {leadGrade}
            </span>
          ) : null}
        </div>

        {(product.availableStorages.length > 0 || colorSwatches.length > 0) ? (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {product.availableStorages.length > 0 ? (
              <div className="flex flex-wrap gap-1">
                {product.availableStorages.map((s) => (
                  <span
                    key={s}
                    className="rounded-full border border-[#e7e2d8] bg-[#faf9f6] px-2 py-0.5 font-mono text-[10px] text-[#434956]"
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
                    className="h-3.5 w-3.5 rounded-full border border-[#d8d1c4]"
                    style={{ backgroundColor: sw.hex }}
                  />
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </CardHeader>

      <CardContent className="flex items-end justify-between gap-3 border-t border-[#efeae0] px-4 pt-3.5 pb-4">
        <div>
          <p className="text-[10px] font-medium tracking-wider text-[#5d6472] uppercase">
            Starting from
          </p>
          <div className="flex items-baseline gap-1.5">
            <span className="font-mono text-xl font-bold tracking-tight text-[#15171b] tabular-nums">
              {formatInrFromPaise(product.lowestPricePaise)}
            </span>
            {lowestMrp > product.lowestPricePaise ? (
              <span className="font-mono text-xs text-[#6b7280] line-through tabular-nums">
                {formatInrFromPaise(lowestMrp)}
              </span>
            ) : null}
          </div>
          {savingsPaise > 0 ? (
            <p className="mt-0.5 font-mono text-[11px] font-semibold text-[#c2410c]">
              Save {formatInrFromPaise(savingsPaise)}
            </p>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5">
          {onToggleCompare ? (
            <button
              type="button"
              onClick={() => onToggleCompare(product.slug)}
              aria-pressed={isCompared}
              aria-label={`Compare ${product.name}`}
              className={cn(
                "inline-flex h-9 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition-colors cursor-pointer",
                isCompared
                  ? "border-[#15171b] bg-[#15171b] text-[#f4f0e8]"
                  : "border-[#d8d1c4] bg-white text-[#434956] hover:border-[#f97316]"
              )}
            >
              <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{isCompared ? "Added" : "Compare"}</span>
            </button>
          ) : null}

          <Link
            href={`/product/${product.slug}`}
            aria-label={`View ${product.name}`}
            className="inline-flex h-9 items-center justify-center gap-1 rounded-full bg-gradient-to-r from-[#f97316] to-[#ea580c] px-4 text-xs font-semibold text-white transition-all hover:brightness-105"
          >
            <span>View</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
