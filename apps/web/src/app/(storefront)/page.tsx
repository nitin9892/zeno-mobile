import Link from "next/link";
import {
  ArrowRight,
  Award,
  BatteryCharging,
  CheckCircle2,
  MapPin,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Wrench,
  Zap,
} from "lucide-react";
import { formatInrFromPaise } from "@platform/business-logic";
import { getActiveBrandConfig } from "@/lib/settings/brand";
import { getFeaturedCatalogueProducts } from "@/features/catalogue/queries";
import { getPublicDealsData } from "@/features/deals/queries";
import { DealCountdown } from "@/components/deals/deal-countdown";
import { ProductCard } from "@/components/catalogue/product-card";
import {
  Badge,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  buttonVariants,
} from "@platform/ui";

export const dynamic = "force-dynamic";

export default async function StorefrontHomePage() {
  const [brand, featuredProducts, { featuredDeal }] = await Promise.all([
    getActiveBrandConfig(),
    getFeaturedCatalogueProducts(6),
    getPublicDealsData(),
  ]);

  const trustPillars = [
    {
      icon: CheckCircle2,
      title: "32-Point QC Audit",
      detail: "Cameras, biometrics, speakers, & TrueTone tested by lab technicians.",
      tone: "text-[#fb923c]",
    },
    {
      icon: ShieldCheck,
      title: "GST Warranty Protection",
      detail: "Up to 12-month coverage mapped directly to your mobile number.",
      tone: "text-emerald-400",
    },
    {
      icon: BatteryCharging,
      title: "Verified Battery & Grade",
      detail: "Real condition photos & tested battery percentage on pre-owned phones.",
      tone: "text-[var(--accent-champagne)]",
    },
    {
      icon: Award,
      title: "Branch Pickup or Insured Ship",
      detail: "Inspect in-store across branches or ship Pan-India with live tracking.",
      tone: "text-sky-400",
    },
  ];

  const homeQuickFilters = [
    { label: "All Certified Stock", href: "/store" },
    { label: "In Stock Ready", href: "/store?inStock=1" },
    { label: "Certified Pre-Owned", href: "/store?condition=pre_owned" },
    { label: "Brand New Sealed", href: "/store?condition=new" },
    { label: "Under ₹30,000", href: "/store?maxPrice=30000" },
    { label: "Under ₹65,000", href: "/store?maxPrice=65000" },
    { label: "256GB+ Flagships", href: "/store?storage=256GB" },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      {/* Split Asymmetric Obsidian Hero with Warm Orange Ambient Glow */}
      <section className="atelier-hero-glow relative overflow-hidden rounded-3xl border border-white/[0.1]">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="relative z-10 px-6 py-10 sm:px-10 lg:col-span-7 lg:py-14 lg:pl-12 lg:pr-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#f97316]/35 bg-[#f97316]/12 px-3 py-1 text-xs font-medium text-[#fb923c]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Multi-Branch Retail, Refurbished &amp; Precision Care</span>
            </div>

            <h1 className="mt-5 text-3xl leading-[1.08] font-bold tracking-[-0.025em] text-[var(--text-primary)] sm:text-5xl">
              {brand.tagline}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--text-secondary)]">
              {brand.description}
            </p>

            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                Zero Blind Stock — Serialized Units
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[var(--accent-champagne)]" aria-hidden="true" />
                Store Collect Surprise Gifts
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#fb923c]" aria-hidden="true" />
                Transparent Repair Quotes
              </span>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/store" className={buttonVariants({ variant: "signal", size: "lg" })}>
                Explore Smartphones
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/deals" className={buttonVariants({ variant: "primary", size: "lg" })}>
                <Zap className="h-4 w-4 text-[#f97316]" aria-hidden="true" />
                Today&apos;s Deals
              </Link>
              <Link href="/repair" className={buttonVariants({ variant: "outline", size: "lg" })}>
                Book a Repair
              </Link>
            </div>
          </div>

          <div className="relative lg:col-span-5 lg:h-full">
            <div className="relative aspect-[4/3] w-full overflow-hidden lg:aspect-auto lg:h-full lg:min-h-[440px]">
              {/* Soft edge mask into obsidian hero */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-[#0a0f1b]/85 via-transparent to-[#0a0f1b]/20 lg:bg-gradient-to-r lg:from-[#0d1322]/90 lg:via-transparent lg:to-transparent"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/hero-flagship.jpg"
                alt="Flagship obsidian and titanium smartphones showcased on warm limestone"
                className="h-full w-full object-cover"
              />
              <div className="absolute right-4 bottom-4 left-4 z-20 rounded-2xl border border-white/[0.15] bg-[#0b101d]/85 px-4 py-3 text-[#f8f5ee] shadow-lg backdrop-blur-md">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#fb923c]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#f97316] shadow-[0_0_8px_#f97316]" />
                    Live Physical Branches
                  </span>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    New · Certified Used · Care
                  </span>
                </div>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Browse real branch stock, verified battery scores, or track a repair with no forced login.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Pillar Trust Telemetry Strip */}
      <section aria-label="Store quality and trust guarantees" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {trustPillars.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <div
              key={pillar.title}
              className="atelier-surface flex items-start gap-3.5 rounded-2xl border border-white/[0.08] p-4 transition-colors hover:border-[#f97316]/35"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04]">
                <Icon className={`h-5 w-5 ${pillar.tone}`} aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">{pillar.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {pillar.detail}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Featured Deal Banner or Today's Drops Showcase */}
      {featuredDeal && featuredDeal.items[0] ? (
        <section className="relative overflow-hidden rounded-3xl border border-[#f97316]/35 bg-gradient-to-br from-[#191f32] via-[#111726] to-[#0a0e18] shadow-[0_24px_60px_-28px_rgba(249,115,22,0.35)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full bg-[#f97316]/20 blur-3xl"
          />
          <div className="grid items-center lg:grid-cols-12">
            <div className="relative z-10 space-y-3 p-6 sm:p-8 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="signal">
                  <Zap className="h-3 w-3" />
                  {featuredDeal.badgeText}
                </Badge>
                <Badge variant="champagne">
                  Up to {Math.max(...featuredDeal.items.map((i) => i.discountPercent))}% OFF
                </Badge>
                <DealCountdown endsAt={featuredDeal.endsAt} />
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {featuredDeal.title}
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">
                {featuredDeal.items[0].productName} ({featuredDeal.items[0].variantTitle}) now at{" "}
                <span className="font-mono font-bold text-[#fb923c]">
                  {formatInrFromPaise(featuredDeal.items[0].dealPricePaise)}
                </span>{" "}
                <span className="font-mono text-[var(--text-muted)] line-through">
                  {formatInrFromPaise(featuredDeal.items[0].originalPricePaise)}
                </span>{" "}
                · {featuredDeal.items[0].remainingQty} left across{" "}
                {featuredDeal.eligibleBranches.map((b) => b.code).join(", ")}.
              </p>
              <div className="pt-2">
                <Link href="/deals" className={buttonVariants({ variant: "signal", size: "lg" })}>
                  Grab Featured Deal
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
            <div className="relative h-56 overflow-hidden lg:col-span-5 lg:h-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={featuredDeal.bannerUrl || "/images/deals-banner.jpg"}
                alt={featuredDeal.title}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </section>
      ) : (
        <section className="relative overflow-hidden rounded-3xl border border-[#f97316]/30 bg-gradient-to-br from-[#191f32] via-[#111726] to-[#0a0e18] shadow-[0_24px_60px_-28px_rgba(249,115,22,0.3)]">
          <div className="grid items-center lg:grid-cols-12">
            <div className="space-y-3 p-6 sm:p-8 lg:col-span-7">
              <Badge variant="signal">
                <Zap className="h-3 w-3" aria-hidden="true" />
                Daily Deals &amp; Certified Drops
              </Badge>
              <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Flash Branch Offers &amp; Audited Pre-Owned Flagships
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">
                Every campaign respects real physical inventory across our branches with atomic stock locking and transparent expiry windows.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link href="/deals" className={buttonVariants({ variant: "signal", size: "md" })}>
                  View Deals Page
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/store?condition=pre_owned"
                  className={buttonVariants({ variant: "champagne", size: "md" })}
                >
                  Browse Pre-Owned Flagships
                </Link>
              </div>
            </div>
            <div className="relative h-56 overflow-hidden lg:col-span-5 lg:h-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/deals-banner.jpg"
                alt="Featured flagship smartphone and audio drops on dark studio slate"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </section>
      )}

      {/* Quick Filters Strip + Spacious Big Product Showcase */}
      {featuredProducts.length > 0 ? (
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-semibold tracking-[0.12em] text-[#fb923c] uppercase">
                Curated Live Inventory
              </span>
              <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                Featured Smartphones &amp; Gear
              </h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Large inspectable cards showing live branch availability, warranty coverage, and verified battery health.
              </p>
            </div>
            <Link href="/store" className={buttonVariants({ variant: "outline", size: "sm" })}>
              View Full Catalogue
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {/* One-Tap Quick Filter Strip */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <span className="inline-flex shrink-0 items-center gap-1.5 pr-1 text-xs font-medium text-[var(--text-muted)]">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#f97316]" aria-hidden="true" />
              Quick filters:
            </span>
            {homeQuickFilters.map((qf) => (
              <Link
                key={qf.label}
                href={qf.href}
                className="shrink-0 rounded-full border border-white/[0.12] bg-[#131b2d]/90 px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-all hover:border-[#f97316]/60 hover:bg-[#f97316]/12 hover:text-white"
              >
                {qf.label}
              </Link>
            ))}
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Photographic Service Experience Pillars */}
      <section className="space-y-6">
        <div>
          <span className="text-xs font-semibold tracking-[0.12em] text-[var(--accent-champagne)] uppercase">
            Unified Care &amp; Buyback
          </span>
          <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            Retail, Repair &amp; Upgrade Ecosystem
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Choose what you need — buy sealed or graded phones, schedule transparent service, or trade up seamlessly.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <Link href="/repair" className="group block">
            <Card className="h-full overflow-hidden rounded-2xl border border-white/[0.09] transition-all duration-300 group-hover:-translate-y-0.5 group-hover:border-[#f97316]/50 group-hover:shadow-[0_16px_40px_-18px_rgba(249,115,22,0.3)]">
              <div className="aspect-[16/10] overflow-hidden bg-[#0e1422]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/repair-lab.jpg"
                  alt="Certified micro-repair workbench with precision driver tools"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <CardHeader>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#fb923c] uppercase">
                  <Wrench className="h-4 w-4" aria-hidden="true" />
                  Precision Care Lab
                </div>
                <CardTitle className="mt-1 text-lg">Book a Repair in 60 Seconds</CardTitle>
                <CardDescription>
                  Select your issue, pick a branch, get an instant Repair ID, and approve itemized repair quotes before work begins.
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/exchange" className="group block">
            <Card className="h-full overflow-hidden rounded-2xl border border-white/[0.09] transition-all duration-300 group-hover:-translate-y-0.5 group-hover:border-[var(--accent-champagne)]/60 group-hover:shadow-[0_16px_40px_-18px_rgba(226,184,114,0.28)]">
              <div className="aspect-[16/10] overflow-hidden bg-[#0e1422]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/exchange-upgrade.jpg"
                  alt="Smartphone trade-in and buyback upgrade studio showcase"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <CardHeader>
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-champagne)] uppercase">
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Inspection-First Buyback
                </div>
                <CardTitle className="mt-1 text-lg">Exchange &amp; Upgrade Your Phone</CardTitle>
                <CardDescription>
                  Share device age, condition, and photos online. Review a verified branch offer with zero obligation until you accept.
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/track-repair" className="group block">
            <Card className="h-full overflow-hidden rounded-2xl border border-white/[0.09] transition-all duration-300 group-hover:-translate-y-0.5 group-hover:border-emerald-400/50 group-hover:shadow-[0_16px_40px_-18px_rgba(16,185,129,0.28)]">
              <div className="aspect-[16/10] overflow-hidden bg-[#0e1422]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/product-iphone-14-pro.jpg"
                  alt="Verified Space Black flagship inspected device"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <CardHeader>
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 uppercase">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Live Tracking &amp; Warranty
                </div>
                <CardTitle className="mt-1 text-lg">Track Repair or Compare Phones</CardTitle>
                <CardDescription>
                  Check live repair stages with Repair ID + phone verification, or compare certified grades and storage options side by side.
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>
        </div>
      </section>

      {/* Transparent 3-Step Journey */}
      <section className="atelier-surface rounded-2xl border border-white/[0.08] p-6 sm:p-8">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="flex items-start gap-3.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#f97316]/40 bg-[#f97316]/15 font-mono text-sm font-bold text-[#fb923c] shadow-[0_0_16px_-4px_rgba(249,115,22,0.5)]">
              1
            </span>
            <div>
              <h3 className="text-sm font-semibold">Pick a Device or Service</h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                Filter smartphones by condition, storage, and real branch availability—or book a repair without signing up.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#f97316]/40 bg-[#f97316]/15 font-mono text-sm font-bold text-[#fb923c] shadow-[0_0_16px_-4px_rgba(249,115,22,0.5)]">
              2
            </span>
            <div>
              <h3 className="text-sm font-semibold">Pickup In-Store or Ship Pan-India</h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                Every retail order and repair ticket links directly to an audited physical branch team and serialized stock ledger.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#f97316]/40 bg-[#f97316]/15 font-mono text-sm font-bold text-[#fb923c] shadow-[0_0_16px_-4px_rgba(249,115,22,0.5)]">
              3
            </span>
            <div>
              <h3 className="text-sm font-semibold">Verified Warranty &amp; Support</h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                Access warranty coverage, exchange history, and GST invoices anytime from{" "}
                <Link href="/contact" className="font-medium text-[#fb923c] underline underline-offset-2">
                  any branch
                </Link>{" "}
                or your account hub.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
