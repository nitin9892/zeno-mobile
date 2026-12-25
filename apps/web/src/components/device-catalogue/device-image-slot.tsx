"use client";

import { cn } from "@platform/ui";

export interface DeviceImageSlotProps {
  brandName: string;
  label: string;
  yearLabel: string;
  assetFilename: string;
  imageUrl?: string;
  size?: "card" | "compact" | "variant";
  className?: string;
}

/**
 * Consistent 4:5 studio frame for device product renders.
 * Renders a lazy-loaded `object-contain` official asset only when the exact
 * model-specific file exists on disk. Otherwise displays a clearly labeled,
 * non-misleading fallback (no emojis, no generic phone silhouettes, no repeated images).
 */
export function DeviceImageSlot({
  brandName,
  label,
  yearLabel,
  assetFilename,
  imageUrl,
  size = "card",
  className,
}: DeviceImageSlotProps) {
  if (imageUrl) {
    return (
      <div
        className={cn(
          "relative flex w-full items-center justify-center overflow-hidden rounded-xl bg-[#f6f4ef]",
          size === "compact" ? "h-12 w-10 shrink-0 rounded-lg" : "aspect-[4/5]",
          className
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={label}
          loading="lazy"
          decoding="async"
          className={cn(
            "h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.04]",
            size === "compact" ? "p-1" : "p-3"
          )}
        />
      </div>
    );
  }

  if (size === "compact") {
    return (
      <div
        aria-hidden="true"
        className={cn(
          "flex h-12 w-10 shrink-0 flex-col items-center justify-center rounded-lg border border-dashed border-[#d8d1c4] bg-[#f6f4ef] px-1 text-center",
          className
        )}
      >
        <span className="font-mono text-[8px] font-semibold tracking-wider text-[#5d6472] uppercase">
          {brandName.slice(0, 3)}
        </span>
        <span className="font-mono text-[8px] text-[#78716c]">{yearLabel.slice(-4)}</span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative flex aspect-[4/5] w-full flex-col items-center justify-between overflow-hidden rounded-xl border border-dashed border-[#ded7ca] bg-gradient-to-b from-[#faf8f4] to-[#f1ede5] p-3 text-center",
        className
      )}
    >
      <div className="flex w-full items-center justify-between text-[10px] font-semibold tracking-wider text-[#5d6472] uppercase">
        <span>{brandName}</span>
        <span className="font-mono tabular-nums">{yearLabel}</span>
      </div>

      <div className="my-auto space-y-1.5 px-1">
        <span className="inline-flex items-center rounded-full border border-[#d8d1c4] bg-white px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-[#434956] uppercase">
          Render pending
        </span>
        <p className="text-[10px] leading-snug text-[#6b7280]">
          Official photo slot
        </p>
      </div>

      <p
        className="w-full truncate font-mono text-[9px] text-[#6b7280]"
        title={`Expected asset: /images/devices/${assetFilename}`}
      >
        {assetFilename}
      </p>
    </div>
  );
}
