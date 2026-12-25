"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  Clock,
  Info,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { formatInrFromPaise } from "@platform/business-logic";
import {
  ALL_DEVICE_FAMILIES,
  ALL_DEVICE_VARIANTS,
  DEVICE_CATALOGUE_BRANDS,
  countBrandVariants,
  getFamiliesByBrand,
  getPopularDeviceVariants,
  searchDeviceVariants,
  type DeviceBrandSlug,
  type DeviceFamilyEntry,
  type DeviceVariantEntry,
} from "@platform/config";
import { cn } from "@platform/ui";
import { DeviceImageSlot } from "./device-image-slot";
import { VariantSheet } from "./variant-sheet";

const RECENT_STORAGE_KEY = "zeno:recent-devices:v1";
const RECENT_EVENT = "zeno:recent-devices-change";
const MAX_RECENT_ITEMS = 6;
const EMPTY_RECENT_RAW = "[]";

function subscribeRecentDevices(callback: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (!e.key || e.key === RECENT_STORAGE_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(RECENT_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(RECENT_EVENT, callback);
  };
}

function getRecentDevicesSnapshot(): string {
  try {
    return window.localStorage.getItem(RECENT_STORAGE_KEY) ?? EMPTY_RECENT_RAW;
  } catch {
    return EMPTY_RECENT_RAW;
  }
}

function getRecentDevicesServerSnapshot(): string {
  return EMPTY_RECENT_RAW;
}

export interface DeviceSelectionCatalogueProps {
  availableImages: Record<string, string>;
  minRepairStartingPaise: number | null;
  liveStoreProducts: Record<string, { pricePaise: number; slug: string }>;
  initialBrand?: DeviceBrandSlug;
}

export function DeviceSelectionCatalogue({
  availableImages,
  minRepairStartingPaise,
  liveStoreProducts,
  initialBrand = "apple",
}: DeviceSelectionCatalogueProps) {
  const [activeBrand, setActiveBrand] = React.useState<DeviceBrandSlug>(initialBrand);
  const [activeSeries, setActiveSeries] = React.useState<string>("all");
  const [query, setQuery] = React.useState("");
  const [autocompleteOpen, setAutocompleteOpen] = React.useState(false);
  const [activeOptionIdx, setActiveOptionIdx] = React.useState(-1);

  const [openedFamily, setOpenedFamily] = React.useState<DeviceFamilyEntry | null>(null);
  const [selectedVariant, setSelectedVariant] = React.useState<DeviceVariantEntry | null>(null);

  const recentRaw = React.useSyncExternalStore(
    subscribeRecentDevices,
    getRecentDevicesSnapshot,
    getRecentDevicesServerSnapshot
  );

  const recentIds = React.useMemo<string[]>(() => {
    try {
      const parsed = JSON.parse(recentRaw) as unknown;
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(
          (id): id is string =>
            typeof id === "string" && ALL_DEVICE_VARIANTS.some((v) => v.id === id)
        )
        .slice(0, MAX_RECENT_ITEMS);
    } catch {
      return [];
    }
  }, [recentRaw]);

  const searchContainerRef = React.useRef<HTMLDivElement | null>(null);

  // Close autocomplete dropdown on outside click.
  React.useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setAutocompleteOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  function recordRecentVariant(variant: DeviceVariantEntry) {
    const next = [variant.id, ...recentIds.filter((id) => id !== variant.id)].slice(
      0,
      MAX_RECENT_ITEMS
    );
    try {
      window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(RECENT_EVENT));
    } catch {
      // Ignore quota/storage errors.
    }
  }

  function clearRecent() {
    try {
      window.localStorage.removeItem(RECENT_STORAGE_KEY);
      window.dispatchEvent(new Event(RECENT_EVENT));
    } catch {
      // Ignore storage errors.
    }
  }

  function openFamily(family: DeviceFamilyEntry, preselect?: DeviceVariantEntry) {
    const initial = preselect ?? family.variants[0]!;
    setActiveBrand(family.brand);
    setOpenedFamily(family);
    setSelectedVariant(initial);
    recordRecentVariant(initial);
  }

  function handleSelectVariant(variant: DeviceVariantEntry) {
    setSelectedVariant(variant);
    recordRecentVariant(variant);
  }

  function handleBrandSwitch(brand: DeviceBrandSlug) {
    setActiveBrand(brand);
    setActiveSeries("all");
  }

  const brandMeta = DEVICE_CATALOGUE_BRANDS.find((b) => b.slug === activeBrand)!;
  const brandFamilies = React.useMemo(
    () => getFamiliesByBrand(activeBrand),
    [activeBrand]
  );

  const seriesTabs = React.useMemo(() => {
    const counts = new Map<string, number>();
    for (const f of brandFamilies) {
      counts.set(f.series, (counts.get(f.series) ?? 0) + f.variants.length);
    }
    return [
      { key: "all", label: "All Series", count: countBrandVariants(activeBrand) },
      ...brandMeta.seriesOrder
        .filter((s) => counts.has(s))
        .map((s) => ({ key: s, label: s, count: counts.get(s) ?? 0 })),
    ];
  }, [activeBrand, brandFamilies, brandMeta.seriesOrder]);

  const trimmedQuery = query.trim().toLowerCase();

  const autocompleteMatches = React.useMemo(
    () => searchDeviceVariants(query, { limit: 8 }),
    [query]
  );

  const filteredFamilies = React.useMemo(() => {
    return brandFamilies.filter((family) => {
      if (activeSeries !== "all" && family.series !== activeSeries) return false;
      if (!trimmedQuery) return true;
      return (
        family.name.toLowerCase().includes(trimmedQuery) ||
        family.series.toLowerCase().includes(trimmedQuery) ||
        family.yearLabel.toLowerCase().includes(trimmedQuery) ||
        family.variants.some(
          (v) =>
            v.variantName.toLowerCase().includes(trimmedQuery) ||
            v.id.toLowerCase().includes(trimmedQuery)
        )
      );
    });
  }, [brandFamilies, activeSeries, trimmedQuery]);

  const visibleVariantCount = React.useMemo(
    () => filteredFamilies.reduce((sum, f) => sum + f.variants.length, 0),
    [filteredFamilies]
  );

  const popularVariants = React.useMemo(
    () => getPopularDeviceVariants(activeBrand).slice(0, 8),
    [activeBrand]
  );

  const recentVariants = React.useMemo(
    () =>
      recentIds
        .map((id) => ALL_DEVICE_VARIANTS.find((v) => v.id === id))
        .filter((v): v is DeviceVariantEntry => Boolean(v)),
    [recentIds]
  );

  const totalImagesPresent = Object.keys(availableImages).length;
  const totalVariantsCount = ALL_DEVICE_VARIANTS.length;

  function handleSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!autocompleteOpen || autocompleteMatches.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveOptionIdx((prev) =>
        prev < autocompleteMatches.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveOptionIdx((prev) =>
        prev > 0 ? prev - 1 : autocompleteMatches.length - 1
      );
    } else if (e.key === "Enter" && activeOptionIdx >= 0) {
      e.preventDefault();
      const chosen = autocompleteMatches[activeOptionIdx];
      if (!chosen) return;
      const fam = ALL_DEVICE_FAMILIES.find((f) => f.slug === chosen.familySlug);
      if (fam) {
        setAutocompleteOpen(false);
        setQuery(chosen.variantName);
        openFamily(fam, chosen);
      }
    } else if (e.key === "Escape") {
      setAutocompleteOpen(false);
    }
  }

  return (
    <div className="bg-[#faf9f6] text-[#15171b]">
      <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {/* Heading + Search Bar with Autocomplete */}
        <div className="rounded-3xl border border-[#e7e2d8] bg-white p-5 shadow-[0_10px_30px_-24px_rgba(21,23,27,0.3)] sm:p-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#fed7aa] bg-[#fff7ed] px-3 py-1 text-[11px] font-bold tracking-wider text-[#c2410c] uppercase">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Verified Device Library
            </span>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#15171b] sm:text-4xl">
              Select Your Device
            </h1>
            <p className="mt-2 text-sm text-[#5d6472]">
              Pick your exact Apple iPhone or Samsung Galaxy generation to book a repair, estimate trade-in value, or check live store stock.
            </p>

            {/* Search Input + Autocomplete */}
            <div ref={searchContainerRef} className="relative mt-6 text-left">
              <label htmlFor="device-catalogue-search" className="sr-only">
                Search by phone model
              </label>
              <div className="flex h-12 items-center gap-2 rounded-full border border-[#d8d1c4] bg-[#faf9f6] px-4 transition-colors focus-within:border-[#f97316] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#f97316]/15 sm:h-13">
                <Search className="h-4 w-4 shrink-0 text-[#5d6472]" aria-hidden="true" />
                <input
                  id="device-catalogue-search"
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setAutocompleteOpen(true);
                    setActiveOptionIdx(-1);
                  }}
                  onFocus={() => {
                    if (query.trim().length > 0) setAutocompleteOpen(true);
                  }}
                  onKeyDown={handleSearchKeyDown}
                  placeholder="Search iPhone 17 Pro, iPhone Air, Galaxy S26 Ultra, A56, Z Fold 7..."
                  autoComplete="off"
                  role="combobox"
                  aria-expanded={autocompleteOpen && autocompleteMatches.length > 0}
                  aria-controls="device-search-autocomplete"
                  className="min-w-0 flex-1 bg-transparent text-sm text-[#15171b] placeholder:text-[#6b7280] focus:outline-none"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setAutocompleteOpen(false);
                      setActiveOptionIdx(-1);
                    }}
                    aria-label="Clear search"
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[#5d6472] hover:bg-[#efeae0] hover:text-[#15171b]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>

              {autocompleteOpen && query.trim().length > 0 ? (
                <div
                  id="device-search-autocomplete"
                  role="listbox"
                  className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-[#e7e2d8] bg-white shadow-[0_20px_50px_-16px_rgba(21,23,27,0.28)]"
                >
                  {autocompleteMatches.length > 0 ? (
                    <ul className="divide-y divide-[#f4f0e8]">
                      {autocompleteMatches.map((item, idx) => (
                        <li key={item.id}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={idx === activeOptionIdx}
                            onClick={() => {
                              const fam = ALL_DEVICE_FAMILIES.find(
                                (f) => f.slug === item.familySlug
                              );
                              setAutocompleteOpen(false);
                              setQuery(item.variantName);
                              if (fam) openFamily(fam, item);
                            }}
                            className={cn(
                              "flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors",
                              idx === activeOptionIdx
                                ? "bg-[#fff7ed]"
                                : "hover:bg-[#faf9f6]"
                            )}
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <DeviceImageSlot
                                brandName={item.brandName}
                                label={item.variantName}
                                yearLabel={String(item.releaseYear)}
                                assetFilename={item.imageFilename}
                                imageUrl={availableImages[item.assetSlug]}
                                size="compact"
                              />
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-[#15171b]">
                                  {item.variantName}
                                </p>
                                <p className="truncate text-xs text-[#5d6472]">
                                  {item.brandName} · {item.series} · {item.releaseYear}
                                </p>
                              </div>
                            </div>
                            <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-[#c2410c]">
                              Select
                              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="px-4 py-5 text-center text-sm text-[#5d6472]">
                      No exact Apple or Samsung match for &ldquo;{query.trim()}&rdquo;.{" "}
                      <Link
                        href="/repair"
                        className="font-semibold text-[#c2410c] hover:underline"
                      >
                        Enter custom model on Repair →
                      </Link>
                    </div>
                  )}
                </div>
              ) : null}
            </div>

            {/* Honest Asset Status Banner */}
            {totalImagesPresent === 0 ? (
              <p className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#e7e2d8] bg-[#faf9f6] px-3 py-1 text-[11px] text-[#5d6472]">
                <Info className="h-3.5 w-3.5 shrink-0 text-[#c9a96e]" aria-hidden="true" />
                <span>
                  {totalVariantsCount} verified models ready · Official renders appear automatically when added to{" "}
                  <code className="font-mono text-[10px]">public/images/devices/</code>
                </span>
              </p>
            ) : null}
          </div>

          {/* Brand Tabs: Apple & Samsung with Dynamic Counts */}
          <div
            role="tablist"
            aria-label="Smartphone brands"
            className="mt-7 flex flex-wrap items-center justify-center gap-2.5"
          >
            {DEVICE_CATALOGUE_BRANDS.map((brand) => {
              const selected = activeBrand === brand.slug;
              const modelCount = countBrandVariants(brand.slug);
              return (
                <button
                  key={brand.slug}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => handleBrandSwitch(brand.slug)}
                  className={cn(
                    "inline-flex h-11 cursor-pointer items-center gap-2.5 rounded-full border px-6 text-sm font-semibold transition-all",
                    selected
                      ? "border-[#15171b] bg-[#15171b] text-[#f4f0e8] shadow-sm"
                      : "border-[#d8d1c4] bg-white text-[#15171b] hover:border-[#f97316]"
                  )}
                >
                  <span>{brand.name}</span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 font-mono text-[11px] tabular-nums",
                      selected
                        ? "bg-[#f97316] text-white"
                        : "bg-[#f4f0e8] text-[#434956]"
                    )}
                  >
                    {modelCount}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Recently Selected Devices (Client-persisted) */}
        {recentVariants.length > 0 ? (
          <section aria-labelledby="heading-recent-devices" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#c2410c]" aria-hidden="true" />
                <h2
                  id="heading-recent-devices"
                  className="text-sm font-bold tracking-tight text-[#15171b]"
                >
                  Recently Selected
                </h2>
              </div>
              <button
                type="button"
                onClick={clearRecent}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#5d6472] hover:text-[#c2410c]"
              >
                <Trash2 className="h-3 w-3" aria-hidden="true" />
                Clear
              </button>
            </div>
            <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
              {recentVariants.map((variant) => (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => {
                    const fam = ALL_DEVICE_FAMILIES.find(
                      (f) => f.slug === variant.familySlug
                    );
                    if (fam) openFamily(fam, variant);
                  }}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-2.5 rounded-2xl border border-[#e7e2d8] bg-white px-3.5 py-2 text-left transition-colors hover:border-[#f97316]"
                >
                  <DeviceImageSlot
                    brandName={variant.brandName}
                    label={variant.variantName}
                    yearLabel={String(variant.releaseYear)}
                    assetFilename={variant.imageFilename}
                    imageUrl={availableImages[variant.assetSlug]}
                    size="compact"
                    className="h-9 w-8"
                  />
                  <div>
                    <p className="text-xs font-semibold text-[#15171b]">
                      {variant.variantName}
                    </p>
                    <p className="text-[10px] text-[#5d6472]">{variant.releaseYear}</p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {/* Popular Models */}
        {!trimmedQuery && popularVariants.length > 0 ? (
          <section aria-labelledby="heading-popular-models" className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h2
                id="heading-popular-models"
                className="text-base font-bold tracking-tight text-[#15171b] sm:text-lg"
              >
                Popular {brandMeta.name} Models
              </h2>
              <span className="text-xs text-[#5d6472]">
                Quick-pick flagship &amp; high-demand variants
              </span>
            </div>
            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
              {popularVariants.map((variant) => (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => {
                    const fam = ALL_DEVICE_FAMILIES.find(
                      (f) => f.slug === variant.familySlug
                    );
                    if (fam) openFamily(fam, variant);
                  }}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full border border-[#e7e2d8] bg-white px-4 py-2 text-xs font-semibold text-[#15171b] transition-all hover:border-[#f97316] hover:bg-[#fff7ed] hover:text-[#c2410c]"
                >
                  <span>{variant.variantName}</span>
                  <span className="font-mono text-[10px] text-[#6b7280]">
                    {variant.releaseYear}
                  </span>
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {/* Series Filter Bar + Live Count */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="no-scrollbar flex max-w-full items-center gap-2 overflow-x-auto pb-1">
              {seriesTabs.map((tab) => {
                const active = activeSeries === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveSeries(tab.key)}
                    className={cn(
                      "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                      active
                        ? "border-[#f97316] bg-[#f97316] text-white"
                        : "border-[#e7e2d8] bg-white text-[#434956] hover:border-[#c9a96e]"
                    )}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={cn(
                        "font-mono text-[10px] tabular-nums",
                        active ? "text-white/90" : "text-[#6b7280]"
                      )}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="text-xs font-medium text-[#5d6472] tabular-nums">
              Showing{" "}
              <span className="font-semibold text-[#15171b]">
                {filteredFamilies.length}
              </span>{" "}
              group{filteredFamilies.length === 1 ? "" : "s"} ·{" "}
              <span className="font-semibold text-[#15171b]">
                {visibleVariantCount}
              </span>{" "}
              model{visibleVariantCount === 1 ? "" : "s"}
            </p>
          </div>

          {/* Model Family Selection Grid */}
          {filteredFamilies.length > 0 ? (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5">
              {filteredFamilies.map((family) => {
                const isSelected = openedFamily?.slug === family.slug;
                const matchedStorePrice = family.variants
                  .map((v) => liveStoreProducts[v.variantName.trim().toLowerCase()])
                  .find(Boolean);
                const hasRepairSupport = family.variants.some(
                  (v) => v.availability === "supported" || v.availability === "legacy"
                );

                return (
                  <button
                    key={family.slug}
                    type="button"
                    onClick={() => openFamily(family)}
                    className={cn(
                      "group flex cursor-pointer flex-col justify-between rounded-2xl border bg-white p-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#f97316] hover:shadow-[0_14px_30px_-18px_rgba(249,115,22,0.3)] focus-visible:outline-2 focus-visible:outline-[#f97316]",
                      isSelected
                        ? "border-[#f97316] ring-2 ring-[#f97316]/20"
                        : "border-[#e7e2d8]"
                    )}
                  >
                    <DeviceImageSlot
                      brandName={family.brandName}
                      label={family.name}
                      yearLabel={family.yearLabel}
                      assetFilename={family.coverImageFilename}
                      imageUrl={availableImages[family.coverAssetSlug]}
                      size="card"
                    />

                    <div className="mt-3 space-y-1.5">
                      <div>
                        <h3 className="text-sm font-bold leading-snug tracking-tight text-[#15171b] group-hover:text-[#c2410c] sm:text-[15px]">
                          {family.name}
                        </h3>
                        <p className="mt-0.5 text-xs text-[#5d6472] tabular-nums">
                          {family.variants.length} variant
                          {family.variants.length === 1 ? "" : "s"} · {family.series}
                        </p>
                      </div>

                      {matchedStorePrice ? (
                        <span className="inline-flex items-center rounded-full border border-[#a7f3d0] bg-[#ecfdf5] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#065f46]">
                          In Store · {formatInrFromPaise(matchedStorePrice.pricePaise)}
                        </span>
                      ) : hasRepairSupport && minRepairStartingPaise !== null ? (
                        <span className="inline-flex items-center rounded-full border border-[#fed7aa] bg-[#fff7ed] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#c2410c]">
                          Repair from {formatInrFromPaise(minRepairStartingPaise)}
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full border border-[#e7e2d8] bg-[#faf9f6] px-2 py-0.5 text-[10px] font-medium text-[#5d6472]">
                          Global / Ref.
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#d8d1c4] bg-white p-10 text-center">
              <p className="text-sm font-semibold text-[#15171b]">
                No {brandMeta.name} models matched &ldquo;{query.trim()}&rdquo;
              </p>
              <p className="mt-1 text-xs text-[#5d6472]">
                Try switching to{" "}
                <button
                  type="button"
                  onClick={() =>
                    handleBrandSwitch(activeBrand === "apple" ? "samsung" : "apple")
                  }
                  className="cursor-pointer font-semibold text-[#c2410c] hover:underline"
                >
                  {activeBrand === "apple" ? "Samsung" : "Apple"}
                </button>{" "}
                or clearing your search filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setActiveSeries("all");
                }}
                className="mt-4 inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[#15171b] px-5 text-xs font-semibold text-[#f4f0e8] hover:bg-[#ea580c]"
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>

        {/* Footer Helper Link to Custom Brand Entry */}
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#e7e2d8] bg-white p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-sm font-bold text-[#15171b]">
              Need OnePlus, Pixel, Xiaomi, Vivo, Realme, or Nothing?
            </h2>
            <p className="mt-0.5 text-xs text-[#5d6472]">
              Use our multi-brand booking dropdown to enter any smartphone brand or model directly.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/repair"
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-gradient-to-r from-[#f97316] to-[#ea580c] px-5 text-xs font-semibold text-white hover:brightness-105"
            >
              <span>Book Repair</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/exchange"
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#d8d1c4] bg-white px-4 text-xs font-semibold text-[#15171b] hover:border-[#f97316]"
            >
              <span>Sell Phone</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Variant Selector Sheet */}
      <VariantSheet
        family={openedFamily}
        selectedVariant={selectedVariant}
        availableImages={availableImages}
        liveStoreProducts={liveStoreProducts}
        minRepairStartingPaise={minRepairStartingPaise}
        onSelectVariant={handleSelectVariant}
        onClose={() => setOpenedFamily(null)}
      />
    </div>
  );
}
