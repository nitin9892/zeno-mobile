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
    <Card className="group relative flex h-full flex-col overflow-hidden rounded-[8px] border border-[#e0e0df] bg-[#ffffff] transition-colors duration-150 hover:border-[#201f20]">
      <Link
        href={`/product/${product.slug}`}
        className="relative flex aspect-[3/2] items-center justify-center overflow-hidden bg-[#f7f6f6]"
      >
        {primaryImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={primaryImage.publicUrl}
            alt={primaryImage.altText}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex flex-col items-center gap-2 p-6 text-[#606060]">
            <Smartphone className="h-12 w-12 stroke-[1.25] text-[#201f20]" aria-hidden="true" />
            <span className="font-mono text-[11px] tracking-wider uppercase">
              {product.brand.name}
            </span>
          </div>
        )}

        <div className="absolute top-3 left-3 z-10 flex flex-wrap gap-1.5 pr-16">
          {product.totalAvailableQty > 0 ? (
            <Badge className="border-transparent bg-[#141314] text-[#fcfcfd]">
              In Stock ({product.totalAvailableQty})
            </Badge>
          ) : (
            <Badge className="border-[#e0e0df] bg-[#ffffff]/95 text-[#494949]">
              Out of Stock
            </Badge>
          )}
          {product.availableConditions.map((cond) => (
            <Badge
              key={cond}
              className="border-[#e0e0df] bg-[#ffffff]/95 text-[#201f20]"
            >
              {CONDITION_LABEL[cond] ?? cond}
            </Badge>
          ))}
        </div>

        {discountPct > 0 ? (
          <span className="absolute top-3 right-3 z-10 inline-flex items-center rounded-full bg-[#2e5bff] px-2.5 py-1 font-mono text-[11px] font-medium text-[#fcfcfd]">
            {discountPct}% OFF
          </span>
        ) : null}
      </Link>

      <CardHeader className="flex-1 gap-2 p-5 pb-4">
        <div className="flex items-center justify-between gap-2 text-[12px]">
          <span className="font-medium text-[#606060]">{product.brand.name}</span>
          <span className="text-[#606060]">{product.category.name}</span>
        </div>

        <CardTitle className="text-[19px] font-medium tracking-[-0.015em] text-[#201f20]">
          <Link
            href={`/product/${product.slug}`}
            className="transition-colors hover:text-[#2e5bff]"
          >
            {product.name}
          </Link>
        </CardTitle>

        {product.shortSummary ? (
          <p className="line-clamp-2 text-[13px] leading-relaxed text-[#494949]">
            {product.shortSummary}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1 text-[12px] text-[#494949]">
          {maxWarrantyMonths > 0 ? (
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#201f20]" aria-hidden="true" />
              {maxWarrantyMonths}-Mo Warranty
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#201f20]" aria-hidden="true" />
            {hasCertifiedRefurb ? "32-Pt QC" : "Factory Verified"}
          </span>
          {verifiedBatteryUnit ? (
            <span className="inline-flex items-center gap-1">
              <BatteryCharging className="h-3.5 w-3.5 shrink-0 text-[#201f20]" aria-hidden="true" />
              {verifiedBatteryUnit.batteryHealthPct}% Battery
            </span>
          ) : null}
          {leadGrade ? (
            <span className="rounded-full border border-[#e0e0df] bg-[#f7f6f6] px-2 py-0.5 font-mono text-[10px] font-medium text-[#201f20]">
              Grade {leadGrade}
            </span>
          ) : null}
        </div>

        {(product.availableStorages.length > 0 || colorSwatches.length > 0) ? (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {product.availableStorages.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {product.availableStorages.map((s) => (
                  <span
                    key={s}
                    className="rounded-full border border-[#e0e0df] bg-[#f7f6f6] px-2.5 py-0.5 font-mono text-[11px] text-[#494949]"
                  >
                    {s}
                  </span>
                ))}
              </div>
            ) : <span />}

            {colorSwatches.length > 0 ? (
              <div className="flex items-center gap-1.5" title="Available finishes">
                {colorSwatches.map((sw) => (
                  <span
                    key={sw.hex}
                    title={sw.name}
                    aria-label={sw.name}
                    className="h-3.5 w-3.5 rounded-full border border-[#e0e0df]"
                    style={{ backgroundColor: sw.hex }}
                  />
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </CardHeader>

      <CardContent className="flex items-end justify-between gap-3 border-t border-[#e0e0df] px-5 pt-4 pb-5">
        <div>
          <p className="text-[11px] text-[#606060]">Starting from</p>
          <div className="flex items-baseline gap-2">
            <span className="text-[22px] font-medium tracking-[-0.02em] text-[#201f20] tabular-nums">
              {formatInrFromPaise(product.lowestPricePaise)}
            </span>
            {lowestMrp > product.lowestPricePaise ? (
              <span className="text-[12px] text-[#606060] line-through tabular-nums">
                {formatInrFromPaise(lowestMrp)}
              </span>
            ) : null}
          </div>
          {savingsPaise > 0 ? (
            <p className="mt-0.5 text-[12px] font-medium text-[#2e5bff]">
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
                "inline-flex h-10 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer",
                isCompared
                  ? "border-[#201f20] bg-[#141314] text-[#fcfcfd]"
                  : "border-[#e0e0df] bg-[#ffffff] text-[#494949] hover:border-[#201f20] hover:text-[#201f20]"
              )}
            >
              <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isCompared ? "Added" : "Compare"}</span>
            </button>
          ) : null}

          <Link
            href={`/product/${product.slug}`}
            aria-label={`View ${product.name}`}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#2e5bff] px-4 text-xs font-medium text-[#fcfcfd] transition-colors hover:bg-[#244be0]"
          >
            <span className="hidden sm:inline">View</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
