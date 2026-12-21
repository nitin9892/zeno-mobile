import Link from "next/link";
import { CheckCircle2, ShieldCheck, Smartphone } from "lucide-react";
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
    <div className="mx-auto max-w-[1200px] space-y-6 px-6 py-10 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-[8px] bg-[#f7f6f6] p-6 sm:p-8">
        <div className="space-y-2">
          <p className="text-[12px] font-medium text-[#606060]">
            Borivali · Dahisar · Pan-India Stock
          </p>
          <h1 className="text-[32px] leading-[1.1] font-medium tracking-[-0.025em] text-[#201f20] sm:text-[40px]">
            Smartphone &amp; Accessory Store
          </h1>
          <div className="flex flex-wrap gap-x-5 gap-y-1 pt-1 text-[13px] text-[#494949]">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#201f20]" aria-hidden="true" />
              32-Pt QC Checked
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#201f20]" aria-hidden="true" />
              GST Warranty
            </span>
          </div>
        </div>
        <span className="rounded-full border border-[#e0e0df] bg-[#ffffff] px-3.5 py-1.5 font-mono text-xs text-[#494949]">
          {products.length} {products.length === 1 ? "model" : "models"}
        </span>
      </div>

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

      <div className="no-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto pb-1">
        <span className="inline-flex shrink-0 items-center gap-1.5 pr-1 text-xs font-medium text-[#606060]">
          <Smartphone className="h-3.5 w-3.5 text-[#201f20]" aria-hidden="true" />
          Quick:
        </span>
        {quickChips.map((chip) => (
          <Link
            key={chip.label}
            href={chip.href}
            className={cn(
              "inline-flex min-h-[38px] shrink-0 items-center rounded-full border px-4 py-1.5 text-[13px] font-medium transition-colors",
              chip.active
                ? "border-[#2e5bff] bg-[#2e5bff] text-[#fcfcfd]"
                : "border-[#e0e0df] bg-[#ffffff] text-[#494949] hover:border-[#201f20] hover:text-[#201f20]"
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
