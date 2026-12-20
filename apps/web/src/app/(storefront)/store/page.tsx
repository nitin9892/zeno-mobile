import Link from "next/link";
import { CheckCircle2, Search, ShieldCheck, Smartphone, Sparkles } from "lucide-react";
import type { DeviceConditionType } from "@platform/types";
import { getStorefrontCatalogue } from "@/features/catalogue/queries";
import { Button, Field, Input, Select, buttonVariants, cn } from "@platform/ui";
import { StoreCatalogueClient } from "./store-catalogue-client";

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

  const { products, brands, categories, storages } = await getStorefrontCatalogue({
    brand: sp.brand || undefined,
    category: sp.category || undefined,
    condition,
    storage: sp.storage || undefined,
    inStockOnly,
    maxPriceRupees: Number.isFinite(maxPriceRupees) ? maxPriceRupees : undefined,
    q: sp.q || undefined,
  });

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
    <div className="mx-auto max-w-7xl space-y-7 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header Atelier Strip with Trust Assurance */}
      <div className="atelier-hero-glow flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-white/[0.09] p-6 sm:p-7">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#f97316]/35 bg-[#f97316]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#fb923c]">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            <span>Certified Physical Inventory</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Smartphone &amp; Accessory Store
          </h1>
          <p className="max-w-2xl text-sm text-[var(--text-secondary)]">
            Browse sealed new devices, 32-point verified pre-owned handsets with real condition photos, and official accessories.
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-1 text-xs text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1 text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Branch Pick &amp; Inspect
            </span>
            <span className="inline-flex items-center gap-1 text-[var(--accent-champagne)]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              GST Billed Warranty
            </span>
          </div>
        </div>
        <span className="rounded-lg border border-white/[0.1] bg-[#0b101d]/70 px-3 py-1.5 font-mono text-xs text-[var(--text-secondary)]">
          {products.length} {products.length === 1 ? "model" : "models"} shown
        </span>
      </div>

      {/* Friendly One-Tap Quick Filter Chips */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 pr-1 text-xs font-medium text-[var(--text-muted)]">
          <Smartphone className="h-3.5 w-3.5 text-[#f97316]" aria-hidden="true" />
          Quick filters:
        </span>
        {quickChips.map((chip) => (
          <Link
            key={chip.label}
            href={chip.href}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all",
              chip.active
                ? "border-[#f97316]/60 bg-gradient-to-r from-[#f97316] to-[#ea580c] text-white shadow-[0_6px_18px_-6px_rgba(249,115,22,0.7)]"
                : "border-white/[0.12] bg-[#131b2d]/90 text-[var(--text-secondary)] hover:border-[#f97316]/50 hover:text-white"
            )}
          >
            {chip.label}
          </Link>
        ))}
      </div>

      {/* Refined Scrollable Dropdown Facet Bar */}
      <form
        method="get"
        action="/store"
        className="atelier-surface grid gap-3 rounded-2xl border border-white/[0.08] p-4 sm:grid-cols-2 lg:grid-cols-7"
      >
        <Field label="Search" htmlFor="filter-q" className="lg:col-span-2">
          <Input
            id="filter-q"
            name="q"
            defaultValue={sp.q ?? ""}
            placeholder="iPhone, Galaxy, OnePlus, model..."
          />
        </Field>

        <Field label="Brand" htmlFor="filter-brand">
          <Select id="filter-brand" name="brand" defaultValue={sp.brand ?? ""}>
            <option value="">All Brands</option>
            {brands.map((b) => (
              <option key={b.id} value={b.slug}>
                {b.name}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Category" htmlFor="filter-category">
          <Select id="filter-category" name="category" defaultValue={sp.category ?? ""}>
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Condition" htmlFor="filter-condition">
          <Select id="filter-condition" name="condition" defaultValue={condition ?? ""}>
            <option value="">All Conditions</option>
            <option value="new">Brand New</option>
            <option value="refurbished">Certified Refurbished</option>
            <option value="pre_owned">Verified Pre-Owned</option>
          </Select>
        </Field>

        <Field label="Storage" htmlFor="filter-storage">
          <Select id="filter-storage" name="storage" defaultValue={sp.storage ?? ""}>
            <option value="">Any Storage</option>
            {storages.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Max Budget" htmlFor="filter-budget">
          <Select id="filter-budget" name="maxPrice" defaultValue={sp.maxPrice ?? ""}>
            <option value="">Any Price</option>
            <option value="20000">Under ₹20,000</option>
            <option value="30000">Under ₹30,000</option>
            <option value="50000">Under ₹50,000</option>
            <option value="65000">Under ₹65,000</option>
            <option value="100000">Under ₹1,00,000</option>
          </Select>
        </Field>

        <div className="flex flex-wrap items-end justify-between gap-3 sm:col-span-2 lg:col-span-7">
          <div className="w-full sm:w-52">
            <Field label="Stock Status" htmlFor="filter-stock">
              <Select id="filter-stock" name="inStock" defaultValue={inStockOnly ? "1" : ""}>
                <option value="">All Stock</option>
                <option value="1">In Stock Now</option>
              </Select>
            </Field>
          </div>
          <div className="flex flex-1 items-end justify-end gap-2 sm:flex-initial">
            <Button type="submit" variant="signal" size="md" className="min-w-[120px]">
              <Search className="h-4 w-4" aria-hidden="true" />
              Apply Filters
            </Button>
            <Link href="/store" className={buttonVariants({ variant: "outline", size: "md" })}>
              Reset
            </Link>
          </div>
        </div>
      </form>

      <StoreCatalogueClient products={products} />
    </div>
  );
}
