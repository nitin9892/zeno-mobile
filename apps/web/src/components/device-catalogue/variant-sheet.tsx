"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  RefreshCw,
  ShoppingBag,
  Wrench,
  X,
} from "lucide-react";
import { formatInrFromPaise } from "@platform/business-logic";
import type { DeviceFamilyEntry, DeviceVariantEntry } from "@platform/config";
import { cn } from "@platform/ui";
import { DeviceImageSlot } from "./device-image-slot";

const AVAILABILITY_META: Record<
  DeviceVariantEntry["availability"],
  { label: string; className: string }
> = {
  supported: {
    label: "Care Supported",
    className: "border-[#a7f3d0] bg-[#ecfdf5] text-[#065f46]",
  },
  legacy: {
    label: "Legacy Support",
    className: "border-[#fde68a] bg-[#fffbeb] text-[#92400e]",
  },
  enterprise: {
    label: "Global / Enterprise",
    className: "border-[#bfdbfe] bg-[#eff6ff] text-[#1d4ed8]",
  },
  discontinued: {
    label: "Discontinued Ref.",
    className: "border-[#fecaca] bg-[#fef2f2] text-[#991b1b]",
  },
};

export interface VariantSheetProps {
  family: DeviceFamilyEntry | null;
  selectedVariant: DeviceVariantEntry | null;
  availableImages: Record<string, string>;
  liveStoreProducts: Record<string, { pricePaise: number; slug: string }>;
  minRepairStartingPaise: number | null;
  onSelectVariant: (variant: DeviceVariantEntry) => void;
  onClose: () => void;
}

export function VariantSheet({
  family,
  selectedVariant,
  availableImages,
  liveStoreProducts,
  minRepairStartingPaise,
  onSelectVariant,
  onClose,
}: VariantSheetProps) {
  React.useEffect(() => {
    if (!family) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [family, onClose]);

  if (!family) return null;

  const activeVariant =
    selectedVariant && selectedVariant.familySlug === family.slug
      ? selectedVariant
      : family.variants[0]!;
  const activeStoreMatch =
    liveStoreProducts[activeVariant.variantName.trim().toLowerCase()];
  const activeStatus = AVAILABILITY_META[activeVariant.availability];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="variant-sheet-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#15171b]/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl border border-[#e7e2d8] bg-white shadow-[0_30px_80px_-20px_rgba(21,23,27,0.45)] sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#efeae0] bg-[#faf9f6] px-5 py-4 sm:px-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold tracking-wider text-[#5d6472] uppercase">
              <span className="text-[#c2410c]">{family.brandName}</span>
              <span aria-hidden="true">·</span>
              <span>{family.series}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{family.yearLabel}</span>
            </div>
            <h2
              id="variant-sheet-title"
              className="mt-1 text-xl font-bold tracking-tight text-[#15171b] sm:text-2xl"
            >
              {family.name}{" "}
              <span className="font-normal text-[#5d6472]">
                ({family.variants.length} variant{family.variants.length === 1 ? "" : "s"})
              </span>
            </h2>
            {family.subtitle ? (
              <p className="mt-0.5 text-xs text-[#5d6472]">{family.subtitle}</p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close variant picker"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#d8d1c4] bg-white text-[#15171b] transition-colors hover:border-[#f97316] hover:text-[#c2410c]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Variant Grid */}
        <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-6">
          <p className="mb-3 text-xs font-medium text-[#5d6472]">
            Choose your exact released model variant:
          </p>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {family.variants.map((variant) => {
              const isSelected = activeVariant.id === variant.id;
              const status = AVAILABILITY_META[variant.availability];
              const storeMatch =
                liveStoreProducts[variant.variantName.trim().toLowerCase()];

              return (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => onSelectVariant(variant)}
                  className={cn(
                    "group relative flex cursor-pointer flex-col rounded-2xl border p-2.5 text-left transition-all",
                    isSelected
                      ? "border-[#f97316] bg-[#fff7ed]/60 ring-2 ring-[#f97316]/25"
                      : "border-[#e7e2d8] bg-white hover:-translate-y-0.5 hover:border-[#c9a96e]"
                  )}
                >
                  {isSelected ? (
                    <span
                      aria-hidden="true"
                      className="absolute -top-2 -right-2 z-10 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#f97316] text-white shadow-md ring-2 ring-white"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  ) : null}

                  <DeviceImageSlot
                    brandName={variant.brandName}
                    label={variant.variantName}
                    yearLabel={String(variant.releaseYear)}
                    assetFilename={variant.imageFilename}
                    imageUrl={availableImages[variant.assetSlug]}
                    size="variant"
                  />

                  <div className="mt-2.5 space-y-1 px-0.5">
                    <p className="text-xs font-bold leading-snug text-[#15171b] sm:text-sm">
                      {variant.variantName}
                    </p>
                    <p className="font-mono text-[10px] text-[#5d6472] tabular-nums">
                      {variant.id} · {variant.releaseYear}
                    </p>
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium",
                        status.className
                      )}
                    >
                      {status.label}
                    </span>
                    {storeMatch ? (
                      <p className="font-mono text-[10px] font-semibold text-[#065f46]">
                        In Store · {formatInrFromPaise(storeMatch.pricePaise)}
                      </p>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Sticky Selected Variant Action Footer */}
        <div className="border-t border-[#efeae0] bg-[#faf9f6] px-5 py-4 sm:px-6">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-bold text-[#15171b]">
                  {activeVariant.variantName}
                </p>
                <span
                  className={cn(
                    "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium",
                    activeStatus.className
                  )}
                >
                  {activeStatus.label}
                </span>
              </div>
              <p className="text-xs text-[#5d6472]">
                Model ID: <span className="font-mono">{activeVariant.id}</span> · Asset:{" "}
                <span className="font-mono">{activeVariant.imageFilename}</span>
                {minRepairStartingPaise !== null &&
                activeVariant.availability !== "discontinued" ? (
                  <> · Repairs from {formatInrFromPaise(minRepairStartingPaise)}</>
                ) : null}
              </p>
              {activeVariant.note ? (
                <p className="text-[11px] font-medium text-[#78350f]">
                  {activeVariant.note}
                </p>
              ) : null}
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap">
              {activeVariant.availability !== "discontinued" ? (
                <Link
                  href={`/repair?brand=${encodeURIComponent(
                    activeVariant.brandName
                  )}&model=${encodeURIComponent(activeVariant.variantName)}`}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#f97316] to-[#ea580c] px-5 text-xs font-semibold text-white shadow-[0_8px_20px_-8px_rgba(249,115,22,0.6)] hover:brightness-105"
                >
                  <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Book Repair</span>
                </Link>
              ) : null}

              <Link
                href={`/exchange?brand=${encodeURIComponent(
                  activeVariant.brandName
                )}&model=${encodeURIComponent(activeVariant.variantName)}`}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#15171b] bg-[#15171b] px-4 text-xs font-semibold text-[#f4f0e8] hover:bg-[#23272f]"
              >
                <RefreshCw className="h-3.5 w-3.5 text-[#f97316]" aria-hidden="true" />
                <span>Sell / Exchange</span>
              </Link>

              <Link
                href={
                  activeStoreMatch
                    ? `/product/${activeStoreMatch.slug}`
                    : `/store?brand=${encodeURIComponent(
                        activeVariant.brand
                      )}&q=${encodeURIComponent(activeVariant.variantName)}`
                }
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#d8d1c4] bg-white px-4 text-xs font-semibold text-[#15171b] hover:border-[#f97316]"
              >
                <ShoppingBag className="h-3.5 w-3.5 text-[#c2410c]" aria-hidden="true" />
                <span>{activeStoreMatch ? "View In Store" : "Search Store"}</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
