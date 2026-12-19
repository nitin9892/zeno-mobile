"use client";

import * as React from "react";
import Link from "next/link";
import { BatteryCharging, CheckCircle2, GitCompareArrows, MapPin, RefreshCw, ShieldCheck, ShoppingBag } from "lucide-react";
import { calculateDiscountPercent, formatInrFromPaise } from "@platform/business-logic";
import { Badge, Card, CardContent, CardHeader, CardTitle, cn, buttonVariants } from "@platform/ui";
import type { CatalogueProductDTO } from "@/features/catalogue/types";

const CONDITION_LABELS: Record<string, string> = {
  new: "Brand New",
  refurbished: "Certified Refurbished",
  pre_owned: "Verified Pre-Owned",
};

export interface StorefrontBranchInfo {
  id: string;
  code: string;
  name: string;
  city: string;
  supportsPickup: boolean;
}

export function VariantExplorer({
  product,
  branches,
}: {
  product: CatalogueProductDTO;
  branches: StorefrontBranchInfo[];
}) {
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

  const matchingUsedUnits = product.usedUnits.filter(
    (u) => u.variantId === activeVariant.id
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
        <Badge variant={activeVariant.totalAvailableQty > 0 ? "success" : "outline"}>
          {activeVariant.totalAvailableQty > 0
            ? `${activeVariant.totalAvailableQty} Available`
            : "Currently Out of Stock"}
        </Badge>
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
                <div className="flex min-w-0 items-center gap-2.5">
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
                      {variant.totalAvailableQty > 0
                        ? `${variant.totalAvailableQty} in stock`
                        : "Out of stock"}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 font-mono text-sm font-semibold text-[var(--text-primary)] tabular-nums">
                  {formatInrFromPaise(variant.sellingPricePaise)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Branch Availability */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Branch Stock Availability</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {branches.map((branch) => {
            const qty =
              activeVariant.branchStock.find((s) => s.branchId === branch.id)?.availableQty ?? 0;
            return (
              <div
                key={branch.id}
                className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-[var(--accent-champagne)]" aria-hidden="true" />
                  <span className="font-medium text-[var(--text-primary)]">{branch.name}</span>
                  <span className="text-[var(--text-muted)]">({branch.city})</span>
                </div>
                <Badge variant={qty > 0 ? "success" : "outline"} className="font-mono">
                  {qty > 0 ? `${qty} ready` : "Unavailable"}
                </Badge>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Verified Pre-Owned Physical Units Showcase (NO full IMEI exposed) */}
      {matchingUsedUnits.length > 0 ? (
        <div className="space-y-3">
          <p className="text-xs font-medium tracking-wider text-[var(--text-muted)] uppercase">
            Verified Physical Units ({matchingUsedUnits.length})
          </p>
          <div className="grid gap-3">
            {matchingUsedUnits.map((unit) => (
              <Card key={unit.id} className="border-[var(--accent-champagne)]/40 bg-[var(--surface-ivory)]/40">
                <CardContent className="space-y-3 pt-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="champagne" className="font-mono">
                        {unit.unitCode}
                      </Badge>
                      {unit.conditionGrade ? (
                        <Badge variant="success">Grade {unit.conditionGrade}</Badge>
                      ) : null}
                      {unit.batteryHealthVerified && unit.batteryHealthPct !== null ? (
                        <Badge variant="neutral">
                          <BatteryCharging className="h-3 w-3" aria-hidden="true" />
                          Verified Battery {unit.batteryHealthPct}%
                        </Badge>
                      ) : null}
                    </div>
                    <span className="font-mono text-base font-semibold text-[var(--text-primary)] tabular-nums">
                      {formatInrFromPaise(unit.sellingPricePaise ?? activeVariant.sellingPricePaise)}
                    </span>
                  </div>

                  <div className="grid gap-2 text-[var(--text-secondary)] sm:grid-cols-2">
                    {unit.screenCondition ? (
                      <p className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent-champagne)]" />
                        Screen: {unit.screenCondition}
                      </p>
                    ) : null}
                    {unit.bodyCondition ? (
                      <p className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent-champagne)]" />
                        Body: {unit.bodyCondition}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2 text-[var(--text-muted)]">
                    <span>Branch: {unit.branchName}</span>
                    {unit.accessoriesIncluded.length > 0 ? (
                      <span>Includes: {unit.accessoriesIncluded.join(", ")}</span>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      ) : null}

      <Card className="bg-[var(--surface-elevated)]">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-4">
          <div className="text-xs text-[var(--text-secondary)]">
            Online cart &amp; branch pickup checkout activate in Stage 5.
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
              href="/exchange"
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
