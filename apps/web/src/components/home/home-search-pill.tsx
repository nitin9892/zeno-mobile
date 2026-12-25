"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search, ArrowRight } from "lucide-react";

const QUICK_SUGGESTIONS = [
  { label: "iPhone 15 Pro", href: "/store?q=iPhone+15" },
  { label: "Galaxy S24", href: "/store?q=Galaxy+S24" },
  { label: "Pre-Owned", href: "/store?condition=pre_owned" },
  { label: "Under ₹30,000", href: "/store?maxPrice=30000" },
  { label: "Display Repair", href: "/repair?issue=display-replacement" },
] as const;

export function HomeSearchPill() {
  const router = useRouter();
  const [query, setQuery] = React.useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/store?q=${encodeURIComponent(trimmed)}` : "/store");
  }

  return (
    <div className="mx-auto max-w-2xl">
      <form
        onSubmit={handleSubmit}
        role="search"
        aria-label="Search smartphones and accessories"
        className="flex h-14 items-center gap-2 rounded-full border border-[#e7e2d8] bg-[#ffffff] p-1.5 pl-5 shadow-[0_14px_38px_-14px_rgba(21,23,27,0.18)] transition-shadow focus-within:border-[#f97316] focus-within:shadow-[0_16px_42px_-12px_rgba(249,115,22,0.22)]"
      >
        <Search className="h-5 w-5 shrink-0 text-[#5d6472]" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search iPhone 15, Galaxy S24, OnePlus 12..."
          aria-label="Search device model"
          className="h-full min-w-0 flex-1 bg-transparent text-base text-[#15171b] placeholder:text-[#6b7280] focus:outline-none sm:text-[15px]"
        />
        <button
          type="submit"
          className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-gradient-to-r from-[#f97316] to-[#ea580c] px-5 text-sm font-semibold text-white transition-all hover:brightness-105 cursor-pointer"
        >
          <span>Search</span>
          <ArrowRight className="hidden h-4 w-4 sm:inline" aria-hidden="true" />
        </button>
      </form>

      <div className="no-scrollbar mt-3 flex flex-nowrap items-center justify-start gap-2 overflow-x-auto pb-1 sm:justify-center">
        <span className="shrink-0 text-[11px] font-medium text-[#5d6472]">Popular:</span>
        {QUICK_SUGGESTIONS.map((item) => (
          <a
            key={item.label}
            href={item.href}
            className="shrink-0 rounded-full border border-[#e7e2d8] bg-[#ffffff] px-3 py-1 text-[11px] font-medium text-[#434956] transition-colors hover:border-[#f97316] hover:text-[#c2410c]"
          >
            {item.label}
          </a>
        ))}
      </div>
    </div>
  );
}
