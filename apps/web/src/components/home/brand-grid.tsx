import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export interface BrandTileItem {
  id: string;
  name: string;
  slug: string;
}

const BRAND_STYLE: Record<
  string,
  { accent: string; wordmarkClass: string; badge: string }
> = {
  apple: {
    accent: "text-[#15171b]",
    wordmarkClass: "font-semibold tracking-[-0.03em] text-xl",
    badge: "iPhone",
  },
  samsung: {
    accent: "text-[#1d4ed8]",
    wordmarkClass: "font-bold tracking-[0.06em] uppercase text-sm",
    badge: "Galaxy",
  },
  oneplus: {
    accent: "text-[#dc2626]",
    wordmarkClass: "font-bold tracking-[0.04em] uppercase text-sm",
    badge: "1+ Series",
  },
  google: {
    accent: "text-[#0f766e]",
    wordmarkClass: "font-semibold tracking-[-0.01em] text-lg",
    badge: "Pixel",
  },
  xiaomi: {
    accent: "text-[#ea580c]",
    wordmarkClass: "font-bold tracking-[0.03em] text-base",
    badge: "Redmi / Mi",
  },
  nothing: {
    accent: "text-[#15171b]",
    wordmarkClass: "font-mono font-semibold tracking-[0.16em] uppercase text-xs",
    badge: "Phone (2a)",
  },
  realme: {
    accent: "text-[#b45309]",
    wordmarkClass: "font-bold tracking-[-0.01em] text-base",
    badge: "GT / Narzo",
  },
  vivo: {
    accent: "text-[#2563eb]",
    wordmarkClass: "font-semibold tracking-[0.06em] lowercase text-lg",
    badge: "X / V Series",
  },
};

export function BrandGrid({ brands }: { brands: BrandTileItem[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
      {brands.map((brand) => {
        const style = BRAND_STYLE[brand.slug] ?? {
          accent: "text-[#15171b]",
          wordmarkClass: "font-semibold tracking-tight text-base",
          badge: "Models",
        };

        return (
          <Link
            key={brand.id}
            href={`/store?brand=${encodeURIComponent(brand.slug)}`}
            className="group flex flex-col items-center justify-between rounded-2xl border border-[#e7e2d8] bg-[#ffffff] px-3 py-5 text-center transition-all duration-200 hover:-translate-y-0.5 hover:border-[#f97316] hover:shadow-[0_12px_28px_-14px_rgba(249,115,22,0.35)]"
          >
            <div className="flex h-12 items-center justify-center">
              <span className={`${style.accent} ${style.wordmarkClass} leading-none`}>
                {brand.name}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-1 text-[11px] font-medium text-[#5d6472] transition-colors group-hover:text-[#c2410c]">
              <span>{style.badge}</span>
              <ArrowUpRight className="h-3 w-3 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
            </div>
          </Link>
        );
      })}
    </div>
  );
}
