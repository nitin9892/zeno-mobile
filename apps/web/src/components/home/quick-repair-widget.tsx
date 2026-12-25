"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Clock, ShieldCheck, Wrench } from "lucide-react";
import type { BrandModelGroup } from "@platform/config";
import { formatInrFromPaise } from "@platform/business-logic";
import type { RepairServiceCardItem } from "./service-carousel";

export function QuickRepairWidget({
  deviceCatalog,
  issues,
  branches,
  warrantyDays,
}: {
  deviceCatalog: BrandModelGroup[];
  issues: RepairServiceCardItem[];
  branches: { id: string; name: string; city: string }[];
  warrantyDays: number;
}) {
  const router = useRouter();
  const [brand, setBrand] = React.useState(deviceCatalog[0]?.brandName ?? "Apple");
  const models = React.useMemo(
    () => deviceCatalog.find((g) => g.brandName === brand)?.models ?? [],
    [deviceCatalog, brand]
  );
  const [model, setModel] = React.useState(deviceCatalog[0]?.models[0] ?? "");
  const [issueSlug, setIssueSlug] = React.useState(issues[0]?.slug ?? "");
  const [branchId, setBranchId] = React.useState(branches[0]?.id ?? "");

  const activeIssue = issues.find((i) => i.slug === issueSlug) ?? issues[0];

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
    if (issueSlug) params.set("issue", issueSlug);
    if (branchId) params.set("branch", branchId);
    router.push(`/repair?${params.toString()}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-[#e7e2d8] bg-[#ffffff] p-5 shadow-[0_18px_46px_-26px_rgba(21,23,27,0.22)] sm:p-6"
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor="qr-brand"
            className="mb-1.5 block text-xs font-semibold text-[#15171b]"
          >
            1. Brand
          </label>
          <select
            id="qr-brand"
            value={brand}
            onChange={(e) => handleBrandChange(e.target.value)}
            className="h-11 w-full rounded-xl border border-[#d8d1c4] bg-[#faf9f6] px-3 text-base text-[#15171b] focus:border-[#f97316] focus:outline-none sm:text-sm"
          >
            {deviceCatalog.map((g) => (
              <option key={g.brandName} value={g.brandName}>
                {g.brandName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="qr-model"
            className="mb-1.5 block text-xs font-semibold text-[#15171b]"
          >
            2. Model
          </label>
          <select
            id="qr-model"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="h-11 w-full rounded-xl border border-[#d8d1c4] bg-[#faf9f6] px-3 text-base text-[#15171b] focus:border-[#f97316] focus:outline-none sm:text-sm"
          >
            {models.length > 0 ? (
              models.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))
            ) : (
              <option value="">Choose model next</option>
            )}
          </select>
        </div>

        <div>
          <label
            htmlFor="qr-issue"
            className="mb-1.5 block text-xs font-semibold text-[#15171b]"
          >
            3. Repair Issue
          </label>
          <select
            id="qr-issue"
            value={issueSlug}
            onChange={(e) => setIssueSlug(e.target.value)}
            className="h-11 w-full rounded-xl border border-[#d8d1c4] bg-[#faf9f6] px-3 text-base text-[#15171b] focus:border-[#f97316] focus:outline-none sm:text-sm"
          >
            {issues.map((item) => (
              <option key={item.id} value={item.slug}>
                {item.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="qr-branch"
            className="mb-1.5 block text-xs font-semibold text-[#15171b]"
          >
            4. Store Location
          </label>
          <select
            id="qr-branch"
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            className="h-11 w-full rounded-xl border border-[#d8d1c4] bg-[#faf9f6] px-3 text-base text-[#15171b] focus:border-[#f97316] focus:outline-none sm:text-sm"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.city})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-5 flex flex-col justify-between gap-4 rounded-xl border border-[#e7e2d8] bg-[#f4f0e8]/75 p-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <div>
            <p className="text-[11px] font-medium text-[#5d6472] uppercase tracking-wider">
              Estimated Starting Price
            </p>
            <p className="font-mono text-2xl font-bold text-[#15171b] tabular-nums">
              {activeIssue ? formatInrFromPaise(activeIssue.starting_price_paise) : "Quote on check"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#434956]">
            {activeIssue ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 font-medium border border-[#e7e2d8]">
                <Clock className="h-3.5 w-3.5 text-[#ea580c]" aria-hidden="true" />
                Est. {activeIssue.estimated_turnaround_hours} hrs
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 font-medium border border-[#e7e2d8]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
              {warrantyDays}-day warranty
            </span>
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#f97316] to-[#ea580c] px-7 text-sm font-semibold text-white shadow-[0_8px_22px_-8px_rgba(249,115,22,0.55)] transition-all hover:brightness-110 cursor-pointer"
        >
          <Wrench className="h-4 w-4" aria-hidden="true" />
          <span>Book Appointment</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}
