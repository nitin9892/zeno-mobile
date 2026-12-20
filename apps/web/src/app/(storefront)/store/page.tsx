import Link from "next/link";
import { CheckCircle2, ShieldCheck, Smartphone, Sparkles } from "lucide-react";
import type { DeviceConditionType } from "@platform/types";
import { getActiveBrandConfig } from "@/lib/settings/brand";
import { getStorefrontCatalogue } from "@/features/catalogue/queries";
import { cn } from "@platform/ui";
import { StoreCatalogueClient } from "./store-catalogue-client";
import { StoreFiltersPanel } from "./store-filters-drawer";

export const dynamic = "force-dynamic";

export default async function StorePage({
  searchParams,
}: {
  searchParams: Promise<{
    brand?: string;
    category?: string;
    condition?: string;
    storage?: string;
    inStock?: string;
    maxPrice?: string;
    q?: string;
  }>;
}) {
  const sp = await searchParams;
  const condition =
    sp.condition === "new" || sp.condition === "refurbished" || sp.condition === "pre_owned"
      ? (sp.condition as DeviceConditionType)
      : undefined;
  const maxPriceRupees = sp.maxPrice ? Number(sp.maxPrice) : undefined;
  const inStockOnly = sp.inStock === "1";

  const [{ products, brands, categories, storages }, brandConfig] = await Promise.all([
    getStorefrontCatalogue({
      brand: sp.brand || undefined,
      category: sp.category || undefined,
      condition,
      storage: sp.storage || undefined,
      inStockOnly,
      maxPriceRupees: Number.isFinite(maxPriceRupees) ? maxPriceRupees : undefined,
      q: sp.q || undefined,
    }),
    getActiveBrandConfig(),
  ]);

  const quickChips = [
    {
      label: "All Devices",
      href: "/store",
      active: !sp.inStock && !condition && !sp.category && !sp.maxPrice && !sp.brand && !sp.storage,
    },
    {
      label: "In Stock Now",
      href: "/store?inStock=1",
      active: inStockOnly && !condition && !sp.brand,
    },
    { label: "Brand New", href: "/store?condition=new", active: condition === "new" },
    {
      label: "Verified Pre-Owned",
      href: "/store?condition=pre_owned",
      active: condition === "pre_owned",
    },
    {
      label: "Under ₹30,000",
      href: "/store?maxPrice=30000",
      active: sp.maxPrice === "30000",
    },
    {
      label: "Under ₹65,000",
      href: "/store?maxPrice=65000",
      active: sp.maxPrice === "65000",
    },
    {
      label: "Smartphones",
      href: "/store?category=smartphones",
      active: sp.category === "smartphones",
    },
    {
      label: "Accessories",
      href: "/store?category=accessories",
      active: sp.category === "accessories",
    },
    ...brands.slice(0, 4).map((b) => ({
      label: b.name,
      href: `/store?brand=${encodeURIComponent(b.slug)}`,
      active: sp.brand === b.slug,
    })),
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Compact Header Strip */}
      <div className="atelier-hero-glow flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-white/[0.09] p-5 sm:p-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#f97316]/35 bg-[#f97316]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#fb923c]">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            <span>Borivali · Dahisar · Pan-India Stock</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">
            Smartphone &amp; Accessory Store
          </h1>
          <div className="flex flex-wrap gap-x-4 gap-y-1 pt-0.5 text-xs text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1 text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              32-Pt QC Checked
            </span>
            <span className="inline-flex items-center gap-1 text-[var(--accent-champagne)]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              GST Warranty
            </span>
          </div>
        </div>
        <span className="rounded-lg border border-white/[0.1] bg-[#0b101d]/70 px-3 py-1 font-mono text-xs text-[var(--text-secondary)]">
          {products.length} {products.length === 1 ? "model" : "models"}
        </span>
      </div>

      {/* Collapsible Filter Bar on Phones + Full Facet Bar on Desktop */}
      <StoreFiltersPanel
        brands={brands}
        categories={categories}
        storages={storages}
        values={{
          q: sp.q,
          brand: sp.brand,
          category: sp.category,
          condition,
          storage: sp.storage,
          maxPrice: sp.maxPrice,
          inStockOnly,
        }}
      />

      {/* Single-Row Thumb-Swipeable Quick Filter Pills */}
      <div className="no-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto pb-1">
        <span className="inline-flex shrink-0 items-center gap-1.5 pr-1 text-xs font-medium text-[var(--text-muted)]">
          <Smartphone className="h-3.5 w-3.5 text-[#f97316]" aria-hidden="true" />
          Quick:
        </span>
        {quickChips.map((chip) => (
          <Link
            key={chip.label}
            href={chip.href}
            className={cn(
              "inline-flex min-h-[38px] shrink-0 items-center rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all",
              chip.active
                ? "border-[#f97316]/60 bg-gradient-to-r from-[#f97316] to-[#ea580c] text-white shadow-[0_6px_18px_-6px_rgba(249,115,22,0.7)]"
                : "border-white/[0.12] bg-[#131b2d]/90 text-[var(--text-secondary)] hover:border-[#f97316]/50 hover:text-white"
            )}
          >
            {chip.label}
          </Link>
        ))}
      </div>

      <StoreCatalogueClient
        products={products}
        supportPhone={brandConfig.contact.supportPhone}
        brandName={brandConfig.name}
      />
    </div>
  );
}
