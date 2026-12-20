"use client";

import * as React from "react";
import Link from "next/link";
import {
  BatteryCharging,
  CheckCircle2,
  GitCompareArrows,
  MapPin,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import { calculateDiscountPercent, formatInrFromPaise } from "@platform/business-logic";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Select,
  buttonVariants,
  cn,
} from "@platform/ui";
import type { CatalogueProductDTO } from "@/features/catalogue/types";
import { addToCartAction } from "@/features/commerce/actions";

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
    product.variants.find((v) => v.totalAvailableQty > 0)?.id ?? product.variants[0]?.id ?? ""
  );

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];

  const defaultBranchId = React.useMemo(() => {
    if (!activeVariant) return branches[0]?.id ?? "";
    const inStockBranch = branches.find((b) =>
      activeVariant.branchStock.some((s) => s.branchId === b.id && s.availableQty > 0)
    );
    return inStockBranch?.id ?? branches[0]?.id ?? "";
  }, [activeVariant, branches]);

  const [selectedBranchId, setSelectedBranchId] = React.useState(defaultBranchId);
  const [quantity, setQuantity] = React.useState(1);
  const [feedback, setFeedback] = React.useState<{ error?: string; success?: string }>({});
  const [isPending, startTransition] = React.useTransition();

  function handleSelectVariant(variantId: string) {
    setSelectedVariantId(variantId);
    const nextVar = product.variants.find((v) => v.id === variantId);
    const inStock = branches.find((b) =>
      nextVar?.branchStock.some((s) => s.branchId === b.id && s.availableQty > 0)
    );
    setSelectedBranchId(inStock?.id ?? branches[0]?.id ?? "");
    setQuantity(1);
    setFeedback({});
  }

  if (!activeVariant) return null;

  const discountPct = calculateDiscountPercent(
    activeVariant.mrpPaise,
    activeVariant.sellingPricePaise
  );

  const matchingUsedUnits = product.usedUnits.filter(
    (u) => u.variantId === activeVariant.id
  );

  const selectedBranchQty =
    activeVariant.branchStock.find((s) => s.branchId === selectedBranchId)?.availableQty ?? 0;

  function handleAddToCart(deviceUnitId?: string, unitBranchId?: string) {
    if (!activeVariant) return;
    setFeedback({});
    startTransition(async () => {
      const res = await addToCartAction({
        variantId: activeVariant.id,
        deviceUnitId,
        branchId: unitBranchId ?? selectedBranchId,
        quantity: deviceUnitId ? 1 : quantity,
      });
      setFeedback(res);
    });
  }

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
                onClick={() => handleSelectVariant(variant.id)}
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
            const isSelected = branch.id === selectedBranchId;
            return (
              <button
                key={branch.id}
                type="button"
                onClick={() => setSelectedBranchId(branch.id)}
                className={cn(
                  "flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer",
                  isSelected
                    ? "border-[var(--accent-champagne)] bg-[var(--surface-ivory)]/70"
                    : "border-[var(--border-subtle)] hover:border-[var(--border-default)]"
                )}
              >
                <div className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-[var(--accent-champagne)]" aria-hidden="true" />
                  <span className="font-medium text-[var(--text-primary)]">{branch.name}</span>
                  <span className="text-[var(--text-muted)]">({branch.city})</span>
                </div>
                <Badge variant={qty > 0 ? "success" : "outline"} className="font-mono">
                  {qty > 0 ? `${qty} ready` : "Unavailable"}
                </Badge>
              </button>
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
                    <div className="flex flex-wrap items-center gap-2">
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

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                    <div className="text-[var(--text-muted)]">
                      <span>Branch: {unit.branchName}</span>
                      {unit.accessoriesIncluded.length > 0 ? (
                        <span> · Includes: {unit.accessoriesIncluded.join(", ")}</span>
                      ) : null}
                    </div>
                    <Button
                      size="sm"
                      variant="signal"
                      disabled={isPending}
                      onClick={() => handleAddToCart(unit.id, unit.branchId)}
                    >
                      <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                      Reserve This Unit
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      ) : null}

      {feedback.error ? <Alert variant="danger">{feedback.error}</Alert> : null}
      {feedback.success ? (
        <Alert variant="success" className="flex flex-wrap items-center justify-between gap-2">
          <span>{feedback.success}</span>
          <Link href="/cart" className={buttonVariants({ variant: "signal", size: "sm" })}>
            Go to Cart →
          </Link>
        </Alert>
      ) : null}

      <Card className="bg-[var(--surface-elevated)]">
        <CardContent className="space-y-4 pt-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Preferred Fulfillment Branch
              </label>
              <Select
                value={selectedBranchId}
                onChange={(e) => setSelectedBranchId(e.target.value)}
                aria-label="Preferred fulfillment branch"
              >
                {branches.map((branch) => {
                  const qty =
                    activeVariant.branchStock.find((s) => s.branchId === branch.id)?.availableQty ?? 0;
                  return (
                    <option key={branch.id} value={branch.id}>
                      {branch.name} ({branch.city}) — {qty > 0 ? `${qty} ready` : "Out of stock"}
                    </option>
                  );
                })}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Quantity
              </label>
              <Select
                value={String(quantity)}
                onChange={(e) => setQuantity(Number(e.target.value))}
                disabled={selectedBranchQty <= 0}
                aria-label="Quantity"
              >
                {Array.from({ length: Math.min(5, Math.max(1, selectedBranchQty)) }, (_, idx) => idx + 1).map(
                  (num) => (
                    <option key={num} value={String(num)}>
                      {num}
                    </option>
                  )
                )}
              </Select>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Button
              variant="signal"
              size="lg"
              className="w-full sm:w-auto"
              disabled={isPending || selectedBranchQty <= 0}
              onClick={() => handleAddToCart()}
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              {selectedBranchQty > 0 ? "Add to Cart" : "Out of Stock at Branch"}
            </Button>
            <div className="flex gap-2">
              <Link
                href="/exchange"
                className={buttonVariants({
                  variant: "outline",
                  size: "md",
                  className: "min-h-[44px] flex-1 sm:flex-initial",
                })}
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Exchange Old Phone
              </Link>
              <Link
                href={`/compare?items=${encodeURIComponent(product.slug)}`}
                className={buttonVariants({
                  variant: "ghost",
                  size: "md",
                  className: "min-h-[44px]",
                })}
              >
                <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
                Compare
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
