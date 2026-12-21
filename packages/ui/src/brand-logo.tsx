import * as React from "react";
import { cn } from "./utils";

export interface BrandLogoProps {
  name: string;
  shortMark?: string;
  subtitle?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function BrandLogo({
  name,
  shortMark,
  subtitle,
  size = "md",
  className,
}: BrandLogoProps) {
  const mark = (shortMark || name.slice(0, 1) || "B").toUpperCase();
  const dimensions =
    size === "sm" ? "h-7 w-7 text-xs" : size === "lg" ? "h-10 w-10 text-base" : "h-8 w-8 text-sm";

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <span
        aria-hidden="true"
        data-slot="brand-mark"
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-md border border-[var(--logo-mark-border,rgba(201,169,110,0.6))] bg-[var(--surface-inverse)] font-mono font-semibold tracking-tight text-[var(--text-inverse)]",
          dimensions
        )}
      >
        {mark}
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-semibold tracking-[0.14em] text-[var(--text-primary)] uppercase",
            size === "sm" ? "text-xs" : size === "lg" ? "text-lg" : "text-sm"
          )}
        >
          {name}
        </span>
        {subtitle ? (
          <span className="mt-1 text-[10px] font-medium tracking-[0.08em] text-[var(--text-muted)] uppercase">
            {subtitle}
          </span>
        ) : null}
      </span>
    </span>
  );
}
