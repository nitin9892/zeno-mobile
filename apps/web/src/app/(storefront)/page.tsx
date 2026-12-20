import Link from "next/link";
import {
  ArrowRight,
  Award,
  BatteryCharging,
  CheckCircle2,
  MapPin,
  MessageCircle,
  RefreshCw,
  SearchCheck,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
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

  const cleanWaDigits = brand.contact.supportPhone.replace(/\D/g, "");
  const waHref = `https://wa.me/${cleanWaDigits.length === 10 ? `91${cleanWaDigits}` : cleanWaDigits}?text=${encodeURIComponent(
    `Hi ${brand.name} team, please share today's live smartphone stock at Borivali & Dahisar.`
  )}`;

  const mobileQuickTiles = [
    {
      title: "Buy Phones",
      subtitle: "New & Certified Used",
      href: "/store",
      icon: Smartphone,
      accent:
        "border-[#f97316]/45 bg-gradient-to-br from-[#f97316]/20 via-[#151e32] to-[#0f1626] text-white",
      iconColor: "text-[#fb923c]",
    },
    {
      title: "Book Repair",
      subtitle: "Transparent Quotes",
      href: "/repair",
      icon: Wrench,
      accent:
        "border-white/[0.12] bg-gradient-to-br from-[#182238] to-[#101726] text-white",
      iconColor: "text-[var(--accent-champagne)]",
    },
    {
      title: "Exchange",
      subtitle: "Best Buyback Value",
      href: "/exchange",
      icon: RefreshCw,
      accent:
        "border-white/[0.12] bg-gradient-to-br from-[#182238] to-[#101726] text-white",
      iconColor: "text-emerald-400",
    },
    {
      title: "Track Repair",
      subtitle: "Live Status & Quote",
      href: "/track-repair",
      icon: SearchCheck,
      accent:
        "border-white/[0.12] bg-gradient-to-br from-[#182238] to-[#101726] text-white",
      iconColor: "text-sky-400",
    },
  ];

  const trustPillars = [
    {
      icon: CheckCircle2,
      title: "32-Point QC",
      detail: "Cameras, sensors & displays lab-tested.",
      tone: "text-[#fb923c]",
    },
    {
      icon: ShieldCheck,
      title: "GST Warranty",
      detail: "Up to 12-mo warranty on your mobile no.",
      tone: "text-emerald-400",
    },
    {
      icon: BatteryCharging,
      title: "Battery Verified",
      detail: "Actual photos & tested battery %.",
      tone: "text-[var(--accent-champagne)]",
    },
    {
      icon: Award,
      title: "Mumbai + Pan-India",
      detail: "Walk into Borivali/Dahisar or ship home.",
      tone: "text-sky-400",
    },
  ];

  const homeQuickFilters = [
    { label: "All Stock", href: "/store" },
    { label: "In Stock", href: "/store?inStock=1" },
    { label: "Pre-Owned", href: "/store?condition=pre_owned" },
    { label: "Brand New", href: "/store?condition=new" },
    { label: "Under ₹30,000", href: "/store?maxPrice=30000" },
    { label: "Under ₹65,000", href: "/store?maxPrice=65000" },
    { label: "256GB+", href: "/store?storage=256GB" },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-5 sm:space-y-12 sm:px-6 sm:py-10 lg:px-8">
      {/* Mobile-First Compact Obsidian Hero + Instant 2x2 Thumb Action Grid */}
      <section className="atelier-hero-glow relative overflow-hidden rounded-2xl border border-white/[0.1] sm:rounded-3xl">
        <div className="grid items-center gap-6 lg:grid-cols-12">
          <div className="relative z-10 px-4 py-6 sm:px-8 sm:py-10 lg:col-span-7 lg:py-12 lg:pl-12 lg:pr-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#f97316]/35 bg-[#f97316]/12 px-3 py-1 text-[11px] font-medium text-[#fb923c] sm:text-xs">
              <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Mumbai: Borivali · Dahisar · Pan-India Shipping</span>
            </div>

            <h1 className="mt-3.5 text-2xl leading-[1.12] font-bold tracking-[-0.025em] text-[var(--text-primary)] sm:mt-4 sm:text-4xl lg:text-5xl">
              {brand.tagline}
            </h1>
            <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)] sm:mt-3.5 sm:text-base">
              {brand.description}
            </p>

            {/* Mobile 2x2 Instant Thumb Action Tiles */}
            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:hidden">
              {mobileQuickTiles.map((tile) => {
                const Icon = tile.icon;
                return (
                  <Link
                    key={tile.href}
                    href={tile.href}
                    className={`flex min-h-[72px] flex-col justify-between rounded-xl border p-3 transition-transform active:scale-[0.98] ${tile.accent}`}
                  >
                    <Icon className={`h-5 w-5 ${tile.iconColor}`} aria-hidden="true" />
                    <div className="mt-2">
                      <p className="text-sm font-semibold leading-tight">{tile.title}</p>
                      <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                        {tile.subtitle}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:mt-7 sm:gap-3">
              <Link
                href="/store"
                className={buttonVariants({
                  variant: "signal",
                  size: "lg",
                  className: "flex-1 sm:flex-initial",
                })}
              >
                Explore Smartphones
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/deals"
                className={buttonVariants({
                  variant: "primary",
                  size: "lg",
                  className: "flex-1 sm:flex-initial",
                })}
              >
                <Zap className="h-4 w-4 text-[#f97316]" aria-hidden="true" />
                Today&apos;s Deals
              </Link>
              <Link
                href="/repair"
                className={buttonVariants({
                  variant: "outline",
                  size: "lg",
                  className: "hidden sm:inline-flex",
                })}
              >
                Book a Repair
              </Link>
            </div>
          </div>

          <div className="relative lg:col-span-5 lg:h-full">
            <div className="relative aspect-[16/9] w-full overflow-hidden lg:aspect-auto lg:h-full lg:min-h-[420px]">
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
              <div className="absolute right-3 bottom-3 left-3 z-20 rounded-xl border border-white/[0.15] bg-[#0b101d]/85 px-3.5 py-2.5 text-[#f8f5ee] shadow-lg backdrop-blur-md sm:right-4 sm:bottom-4 sm:left-4 sm:rounded-2xl sm:px-4 sm:py-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#fb923c]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#f97316] shadow-[0_0_8px_#f97316]" />
                    Borivali &amp; Dahisar Open
                  </span>
                  <span className="font-mono text-[10px] text-[var(--text-muted)] sm:text-[11px]">
                    Store Pickup · Delivery
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Horizontal Thumb-Swipe Quick Filters */}
      <section aria-label="Quick category shortcuts" className="space-y-3">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          <span className="inline-flex shrink-0 items-center gap-1.5 pr-1 text-xs font-medium text-[var(--text-muted)]">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#f97316]" aria-hidden="true" />
            Quick filters:
          </span>
          {homeQuickFilters.map((qf) => (
            <Link
              key={qf.label}
              href={qf.href}
              className="inline-flex min-h-[38px] shrink-0 items-center rounded-full border border-white/[0.12] bg-[#131b2d]/90 px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-all hover:border-[#f97316]/60 hover:bg-[#f97316]/12 hover:text-white"
            >
              {qf.label}
            </Link>
          ))}
        </div>
      </section>

      {/* 2x2 Mobile / 4-Column Desktop Trust Strip */}
      <section aria-label="Store quality and trust guarantees" className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {trustPillars.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <div
              key={pillar.title}
              className="atelier-surface flex flex-col gap-2 rounded-2xl border border-white/[0.08] p-3.5 transition-colors hover:border-[#f97316]/35 sm:flex-row sm:items-start sm:gap-3.5 sm:p-4"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04] sm:h-10 sm:w-10">
                <Icon className={`h-4 w-4 sm:h-5 sm:w-5 ${pillar.tone}`} aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-xs font-semibold text-[var(--text-primary)] sm:text-sm">
                  {pillar.title}
                </h2>
                <p className="mt-0.5 text-[11px] leading-snug text-[var(--text-secondary)] sm:mt-1 sm:text-xs">
                  {pillar.detail}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Live Inventory Showcase OR Honest Fresh-Launch Concierge Card */}
      {featuredProducts.length > 0 ? (
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="text-[11px] font-semibold tracking-[0.12em] text-[#fb923c] uppercase">
                Live Physical Stock
              </span>
              <h2 className="mt-0.5 text-xl font-bold tracking-tight sm:text-3xl">
                Featured Smartphones
              </h2>
            </div>
            <Link href="/store" className={buttonVariants({ variant: "outline", size: "sm" })}>
              View All
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      ) : (
        <section className="atelier-surface rounded-2xl border border-[#f97316]/30 p-5 sm:p-7">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div className="space-y-2">
              <Badge variant="signal">Borivali &amp; Dahisar Shops Live</Badge>
              <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                Fresh Stock Updating Now — Enquire on WhatsApp
              </h2>
              <p className="max-w-2xl text-sm text-[var(--text-secondary)]">
                Our verified new and pre-owned phone inventory is being uploaded directly from our Mumbai shops. Message us on WhatsApp for today&apos;s exact stock list or book a repair online anytime.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "signal", size: "md" })}
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Ask Stock on WhatsApp
              </a>
              <Link href="/repair" className={buttonVariants({ variant: "outline", size: "md" })}>
                <Wrench className="h-4 w-4" aria-hidden="true" />
                Book Repair
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Featured Deal Banner */}
      {featuredDeal && featuredDeal.items[0] ? (
        <section className="relative overflow-hidden rounded-2xl border border-[#f97316]/35 bg-gradient-to-br from-[#191f32] via-[#111726] to-[#0a0e18] sm:rounded-3xl">
          <div className="grid items-center lg:grid-cols-12">
            <div className="relative z-10 space-y-3 p-5 sm:p-8 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="signal">
                  <Zap className="h-3 w-3" />
                  {featuredDeal.badgeText}
                </Badge>
                <DealCountdown endsAt={featuredDeal.endsAt} />
              </div>
              <h2 className="text-xl font-bold tracking-tight text-white sm:text-3xl">
                {featuredDeal.title}
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">
                {featuredDeal.items[0].productName} ({featuredDeal.items[0].variantTitle}) now{" "}
                <span className="font-mono font-bold text-[#fb923c]">
                  {formatInrFromPaise(featuredDeal.items[0].dealPricePaise)}
                </span>{" "}
                · {featuredDeal.items[0].remainingQty} left.
              </p>
              <Link href="/deals" className={buttonVariants({ variant: "signal", size: "md" })}>
                Grab Featured Deal
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="relative h-44 overflow-hidden lg:col-span-5 lg:h-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={featuredDeal.bannerUrl || "/images/deals-banner.jpg"}
                alt={featuredDeal.title}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </section>
      ) : null}

      {/* Photographic Service Experience Pillars */}
      <section className="space-y-5">
        <div>
          <span className="text-[11px] font-semibold tracking-[0.12em] text-[var(--accent-champagne)] uppercase">
            Care, Buyback &amp; Tracking
          </span>
          <h2 className="mt-1 text-xl font-bold tracking-tight sm:text-3xl">
            Repair, Exchange &amp; Branch Visit
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3 md:gap-6">
          <Link href="/repair" className="group block">
            <Card className="h-full overflow-hidden rounded-2xl border border-white/[0.09] transition-all duration-300 group-hover:border-[#f97316]/50">
              <div className="aspect-[16/9] overflow-hidden bg-[#0e1422] sm:aspect-[16/10]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/repair-lab.jpg"
                  alt="Certified micro-repair workbench with precision driver tools"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <CardHeader className="p-4 sm:p-5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#fb923c] uppercase">
                  <Wrench className="h-4 w-4" aria-hidden="true" />
                  Precision Care
                </div>
                <CardTitle className="mt-1 text-base sm:text-lg">Book a Repair in 60s</CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  Pick Borivali or Dahisar, get an instant Repair ID, and approve quotes before work starts.
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/exchange" className="group block">
            <Card className="h-full overflow-hidden rounded-2xl border border-white/[0.09] transition-all duration-300 group-hover:border-[var(--accent-champagne)]/60">
              <div className="aspect-[16/9] overflow-hidden bg-[#0e1422] sm:aspect-[16/10]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/exchange-upgrade.jpg"
                  alt="Smartphone trade-in and buyback upgrade studio showcase"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <CardHeader className="p-4 sm:p-5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-champagne)] uppercase">
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Buyback &amp; Upgrade
                </div>
                <CardTitle className="mt-1 text-base sm:text-lg">Sell or Exchange Phone</CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  Share condition and photos online and get a clear branch valuation before deciding.
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/contact" className="group block">
            <Card className="h-full overflow-hidden rounded-2xl border border-white/[0.09] transition-all duration-300 group-hover:border-emerald-400/50">
              <div className="aspect-[16/9] overflow-hidden bg-[#0e1422] sm:aspect-[16/10]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/deals-banner.jpg"
                  alt="Retail showroom locations in Borivali and Dahisar"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <CardHeader className="p-4 sm:p-5">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 uppercase">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  Mumbai &amp; Goa Network
                </div>
                <CardTitle className="mt-1 text-base sm:text-lg">Visit Our Shops</CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  Borivali &amp; Dahisar retail lounges open daily. Vile Parle backoffice &amp; Goa showroom (under maintenance).
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>
        </div>
      </section>
    </div>
  );
}
