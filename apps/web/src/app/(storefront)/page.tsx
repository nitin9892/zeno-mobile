import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  RefreshCw,
  ShieldCheck,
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
    getFeaturedCatalogueProducts(4),
    getPublicDealsData(),
  ]);

  return (
    <div className="mx-auto max-w-7xl space-y-14 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      {/* Split Architectural Hero with Flagship Studio Photography */}
      <section className="overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface-ivory)]">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="px-6 py-10 sm:px-10 lg:col-span-7 lg:py-14 lg:pl-14 lg:pr-4">
            <Badge variant="champagne">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Multi-Branch Flagship &amp; Service Network
            </Badge>
            <h1 className="mt-5 text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-5xl">
              {brand.tagline}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--text-secondary)]">
              {brand.description}
            </p>

            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                32-Point Certified Stock
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[var(--accent-champagne)]" aria-hidden="true" />
                Pickup or Pan-India Delivery
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[var(--accent-signal)]" aria-hidden="true" />
                Transparent Repair Quotes
              </span>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/store" className={buttonVariants({ variant: "primary", size: "lg" })}>
                Explore Smartphones
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/deals" className={buttonVariants({ variant: "signal", size: "lg" })}>
                <Zap className="h-4 w-4" aria-hidden="true" />
                Today&apos;s Deals
              </Link>
              <Link href="/repair" className={buttonVariants({ variant: "outline", size: "lg" })}>
                Book a Repair
              </Link>
            </div>
          </div>

          <div className="relative lg:col-span-5 lg:h-full">
            <div className="relative aspect-[4/3] w-full overflow-hidden lg:aspect-auto lg:h-full lg:min-h-[420px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/hero-flagship.jpg"
                alt="Flagship obsidian and titanium smartphones showcased on warm limestone"
                className="h-full w-full object-cover"
              />
              <div className="absolute right-4 bottom-4 left-4 rounded-2xl border border-white/25 bg-[#15171B]/85 px-4 py-3 text-[#F4F0E8] backdrop-blur-md">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#C9A96E]">Live Physical Branches</span>
                  <span className="font-mono text-[11px] opacity-80">New · Certified Used · Care</span>
                </div>
                <p className="mt-1 text-xs text-[#F4F0E8]/85">
                  No account needed to browse real branch inventory, check grades, or track a repair.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Deal Banner or Today's Drops Showcase */}
      {featuredDeal && featuredDeal.items[0] ? (
        <section className="overflow-hidden rounded-3xl border border-[var(--accent-champagne)]/40 bg-[#15171B] text-[#F4F0E8]">
          <div className="grid items-center lg:grid-cols-12">
            <div className="space-y-3 p-6 sm:p-8 lg:col-span-7">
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
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                {featuredDeal.title}
              </h2>
              <p className="text-sm text-[#C4C0B8]">
                {featuredDeal.items[0].productName} ({featuredDeal.items[0].variantTitle}) now at{" "}
                <span className="font-mono font-bold text-white">
                  {formatInrFromPaise(featuredDeal.items[0].dealPricePaise)}
                </span>{" "}
                <span className="font-mono line-through opacity-70">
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
        <section className="overflow-hidden rounded-3xl border border-[var(--accent-champagne)]/40 bg-[#15171B] text-[#F4F0E8]">
          <div className="grid items-center lg:grid-cols-12">
            <div className="space-y-3 p-6 sm:p-8 lg:col-span-7">
              <Badge variant="signal">
                <Zap className="h-3 w-3" aria-hidden="true" />
                Daily Deals &amp; Certified Drops
              </Badge>
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Flash Branch Offers &amp; Audited Pre-Owned Flagships
              </h2>
              <p className="text-sm text-[#C4C0B8]">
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

      {/* Featured Devices Grid */}
      {featuredProducts.length > 0 ? (
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">Featured Devices</h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Live catalogue highlights across brand-new and certified pre-owned smartphones.
              </p>
            </div>
            <Link href="/store" className={buttonVariants({ variant: "outline", size: "sm" })}>
              View Full Catalogue
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Photographic Service Experience Pillars */}
      <section className="space-y-6">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Retail, Repair &amp; Upgrade Ecosystem</h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Choose what you need — buy sealed or graded phones, schedule transparent service, or trade up seamlessly.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <Link href="/repair" className="group block">
            <Card className="h-full overflow-hidden transition-colors group-hover:border-[var(--accent-champagne)]">
              <div className="aspect-[16/10] overflow-hidden bg-[var(--surface-ivory)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/repair-lab.jpg"
                  alt="Certified micro-repair workbench with precision driver tools"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <CardHeader>
                <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent-signal)] uppercase">
                  <Wrench className="h-4 w-4" aria-hidden="true" />
                  Precision Care Lab
                </div>
                <CardTitle className="mt-1">Book a Repair in 60 Seconds</CardTitle>
                <CardDescription>
                  Select your issue, pick a branch, get an instant Repair ID, and approve itemized repair quotes before work begins.
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/exchange" className="group block">
            <Card className="h-full overflow-hidden transition-colors group-hover:border-[var(--accent-champagne)]">
              <div className="aspect-[16/10] overflow-hidden bg-[var(--surface-ivory)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/exchange-upgrade.jpg"
                  alt="Smartphone trade-in and buyback upgrade studio showcase"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <CardHeader>
                <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent-champagne)] uppercase">
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Inspection-First Buyback
                </div>
                <CardTitle className="mt-1">Exchange &amp; Upgrade Your Phone</CardTitle>
                <CardDescription>
                  Share device age, condition, and photos online. Review a verified branch offer with zero obligation until you accept.
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/track-repair" className="group block">
            <Card className="h-full overflow-hidden transition-colors group-hover:border-[var(--accent-champagne)]">
              <div className="aspect-[16/10] overflow-hidden bg-[var(--surface-ivory)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/product-iphone-14-pro.jpg"
                  alt="Verified Space Black flagship inspected device"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <CardHeader>
                <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 uppercase">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Live Tracking &amp; Warranty
                </div>
                <CardTitle className="mt-1">Track Repair or Compare Phones</CardTitle>
                <CardDescription>
                  Check live repair stages with Repair ID + phone verification, or compare certified grades and storage options side by side.
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>
        </div>
      </section>

      {/* Simple User-Friendly 3-Step Journey */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-6 sm:p-8">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="flex items-start gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface-ivory)] font-mono text-sm font-bold text-[var(--text-primary)]">
              1
            </span>
            <div>
              <h3 className="text-sm font-semibold">Pick a Device or Service</h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                Filter smartphones by condition, storage, and real branch availability—or book a repair without signing up.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface-ivory)] font-mono text-sm font-bold text-[var(--text-primary)]">
              2
            </span>
            <div>
              <h3 className="text-sm font-semibold">Pickup In-Store or Ship Pan-India</h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                Every retail order and repair ticket links directly to an audited physical branch team and serialized stock ledger.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface-ivory)] font-mono text-sm font-bold text-[var(--text-primary)]">
              3
            </span>
            <div>
              <h3 className="text-sm font-semibold">Verified Warranty &amp; Support</h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                Access warranty coverage, exchange history, and GST invoices anytime from{" "}
                <Link href="/contact" className="font-medium underline underline-offset-2">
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
