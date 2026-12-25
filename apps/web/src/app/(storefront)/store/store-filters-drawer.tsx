"use client";

import * as React from "react";
import Link from "next/link";
import { Search, SlidersHorizontal, X } from "lucide-react";
import type { DeviceConditionType } from "@platform/types";
import { Button, Field, Input, Select, buttonVariants, cn } from "@platform/ui";

export function StoreFiltersPanel({
  brands,
  categories,
  storages,
  values,
}: {
  brands: { id: string; name: string; slug: string }[];
  categories: { id: string; name: string; slug: string }[];
  storages: string[];
  values: {
    q?: string;
    brand?: string;
    category?: string;
    condition?: DeviceConditionType;
    storage?: string;
    maxPrice?: string;
    inStockOnly: boolean;
  };
}) {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const activeCount = [
    values.brand,
    values.category,
    values.condition,
    values.storage,
    values.maxPrice,
    values.inStockOnly ? "1" : "",
  ].filter(Boolean).length;

  return (
    <div className="space-y-3">
      {/* Compact Phone Search + Filter Toggle Row (Mobile & Tablet) */}
      <form
        method="get"
        action="/store"
        className="flex items-center gap-2 lg:hidden"
      >
        <div className="relative flex-1">
          <Input
            id="mobile-filter-q"
            name="q"
            defaultValue={values.q ?? ""}
            placeholder="Search iPhone, Galaxy, OnePlus..."
            aria-label="Search smartphones"
          />
        </div>
        <Button type="submit" variant="signal" size="md" className="min-h-[44px] px-3.5">
          <Search className="h-4 w-4" aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">Go</span>
        </Button>
        <Button
          type="button"
          variant={mobileOpen || activeCount > 0 ? "primary" : "outline"}
          size="md"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          className="min-h-[44px] shrink-0 px-3"
        >
          {mobileOpen ? (
            <X className="h-4 w-4" aria-hidden="true" />
          ) : (
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          )}
          <span>Filters{activeCount > 0 ? ` (${activeCount})` : ""}</span>
        </Button>
      </form>

      {/* Full Faceted Form (Always visible on desktop lg+, collapsible sheet on phone) */}
      <form
        method="get"
        action="/store"
        className={cn(
          "gap-3 rounded-2xl border border-[#e7e2d8] bg-white p-4 shadow-[0_8px_24px_-18px_rgba(21,23,27,0.16)]",
          mobileOpen ? "grid sm:grid-cols-2 lg:grid lg:grid-cols-7" : "hidden lg:grid lg:grid-cols-7"
        )}
      >
        <Field label="Search" htmlFor="filter-q" className="lg:col-span-2">
          <Input
            id="filter-q"
            name="q"
            defaultValue={values.q ?? ""}
            placeholder="iPhone, Galaxy, OnePlus, model..."
          />
        </Field>

        <Field label="Brand" htmlFor="filter-brand">
          <Select id="filter-brand" name="brand" defaultValue={values.brand ?? ""}>
            <option value="">All Brands</option>
            {brands.map((b) => (
              <option key={b.id} value={b.slug}>
                {b.name}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Category" htmlFor="filter-category">
          <Select id="filter-category" name="category" defaultValue={values.category ?? ""}>
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Condition" htmlFor="filter-condition">
          <Select id="filter-condition" name="condition" defaultValue={values.condition ?? ""}>
            <option value="">All Conditions</option>
            <option value="new">Brand New</option>
            <option value="refurbished">Certified Refurbished</option>
            <option value="pre_owned">Verified Pre-Owned</option>
          </Select>
        </Field>

        <Field label="Storage" htmlFor="filter-storage">
          <Select id="filter-storage" name="storage" defaultValue={values.storage ?? ""}>
            <option value="">Any Storage</option>
            {storages.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Max Budget" htmlFor="filter-budget">
          <Select id="filter-budget" name="maxPrice" defaultValue={values.maxPrice ?? ""}>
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
              <Select
                id="filter-stock"
                name="inStock"
                defaultValue={values.inStockOnly ? "1" : ""}
              >
                <option value="">All Stock</option>
                <option value="1">In Stock Now</option>
              </Select>
            </Field>
          </div>
          <div className="flex flex-1 items-end justify-end gap-2 sm:flex-initial">
            <Button type="submit" variant="signal" size="md" className="min-w-[120px] flex-1 sm:flex-initial">
              <Search className="h-4 w-4" aria-hidden="true" />
              Apply Filters
            </Button>
            <Link href="/store" className={buttonVariants({ variant: "outline", size: "md" })}>
              Reset
            </Link>
          </div>
        </div>
      </form>
    </div>
  );
}
