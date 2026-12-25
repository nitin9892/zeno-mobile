"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, RefreshCw } from "lucide-react";
import type { BrandModelGroup } from "@platform/config";

export function QuickSellWidget({
  deviceCatalog,
}: {
  deviceCatalog: BrandModelGroup[];
}) {
  const router = useRouter();
  const [brand, setBrand] = React.useState(deviceCatalog[0]?.brandName ?? "Apple");
  const models = React.useMemo(
    () => deviceCatalog.find((g) => g.brandName === brand)?.models ?? [],
    [deviceCatalog, brand]
  );
  const [model, setModel] = React.useState(deviceCatalog[0]?.models[0] ?? "");

  function handleBrandChange(nextBrand: string) {
    setBrand(nextBrand);
    const nextModels = deviceCatalog.find((g) => g.brandName === nextBrand)?.models ?? [];
    setModel(nextModels[0] ?? "");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (brand) params.set("brand", brand);
    if (model) params.set("model", model);
    router.push(`/exchange?${params.toString()}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid gap-3 rounded-2xl border border-white/15 bg-white/[0.06] p-4 backdrop-blur-md sm:grid-cols-12 sm:items-end"
    >
      <div className="sm:col-span-4">
        <label
          htmlFor="qs-brand"
          className="mb-1 block text-[11px] font-semibold tracking-wider text-[#f3dfb4] uppercase"
        >
          Brand
        </label>
        <select
          id="qs-brand"
          value={brand}
          onChange={(e) => handleBrandChange(e.target.value)}
          className="h-11 w-full rounded-xl border border-white/20 bg-[#15171b] px-3 text-base text-white focus:border-[#f97316] focus:outline-none sm:text-sm"
        >
          {deviceCatalog.map((g) => (
            <option key={g.brandName} value={g.brandName}>
              {g.brandName}
            </option>
          ))}
        </select>
      </div>

      <div className="sm:col-span-5">
        <label
          htmlFor="qs-model"
          className="mb-1 block text-[11px] font-semibold tracking-wider text-[#f3dfb4] uppercase"
        >
          Model
        </label>
        <select
          id="qs-model"
          value={model}
          onChange={(e) => setModel(e.target.value)}
          className="h-11 w-full rounded-xl border border-white/20 bg-[#15171b] px-3 text-base text-white focus:border-[#f97316] focus:outline-none sm:text-sm"
        >
          {models.length > 0 ? (
            models.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))
          ) : (
            <option value="">Select model on next step</option>
          )}
        </select>
      </div>

      <div className="sm:col-span-3">
        <button
          type="submit"
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#f97316] to-[#ea580c] px-5 text-sm font-semibold text-white shadow-[0_8px_22px_-8px_rgba(249,115,22,0.65)] transition-all hover:brightness-110 cursor-pointer"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>Get Quote</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}
