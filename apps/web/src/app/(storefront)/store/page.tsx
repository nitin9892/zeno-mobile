import Link from "next/link";
import { Search, Smartphone } from "lucide-react";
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

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Smartphone &amp; Accessory Store</h1>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            Browse sealed new devices, multi-point verified pre-owned handsets, and official accessories.
          </p>
        </div>
        <span className="font-mono text-xs text-[var(--text-muted)]">
          {products.length} {products.length === 1 ? "model" : "models"} shown
        </span>
      </div>

      {/* Friendly One-Tap Quick Filter Chips */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 pr-1 text-xs font-medium text-[var(--text-muted)]">
          <Smartphone className="h-3.5 w-3.5 text-[var(--accent-champagne)]" aria-hidden="true" />
          Quick views:
        </span>
        {[
          { label: "All Devices", href: "/store", active: !sp.inStock && !condition && !sp.category },
          { label: "In Stock Now", href: "/store?inStock=1", active: inStockOnly && !condition },
          { label: "Brand New", href: "/store?condition=new", active: condition === "new" },
          {
            label: "Verified Pre-Owned",
            href: "/store?condition=pre_owned",
            active: condition === "pre_owned",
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
        ].map((chip) => (
          <Link
            key={chip.label}
            href={chip.href}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
              chip.active
                ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]"
                : "border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:border-[var(--accent-champagne)] hover:text-[var(--text-primary)]"
            )}
          >
            {chip.label}
          </Link>
        ))}
      </div>

      <form
        method="get"
        action="/store"
        className="grid gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 sm:grid-cols-2 lg:grid-cols-6"
      >
        <Field label="Search" htmlFor="filter-q">
          <div className="relative">
            <Input
              id="filter-q"
              name="q"
              defaultValue={sp.q ?? ""}
              placeholder="iPhone, Galaxy, model..."
            />
          </div>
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

        <Field label="Availability" htmlFor="filter-stock">
          <Select id="filter-stock" name="inStock" defaultValue={inStockOnly ? "1" : ""}>
            <option value="">All Stock</option>
            <option value="1">In Stock Now</option>
          </Select>
        </Field>

        <div className="flex items-end gap-2 lg:col-span-6 lg:justify-end">
          <Button type="submit" variant="primary" size="md" className="flex-1">
            <Search className="h-4 w-4" aria-hidden="true" />
            Filter
          </Button>
          <Link href="/store" className={buttonVariants({ variant: "outline", size: "md" })}>
            Reset
          </Link>
        </div>
      </form>

      <StoreCatalogueClient products={products} />
    </div>
  );
}
