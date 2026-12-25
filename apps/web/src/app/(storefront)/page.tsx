import Link from "next/link";
import {
  ArrowRight,
  Award,
  BatteryCharging,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Gift,
  Headphones,
  MapPin,
  Phone,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Store,
  Wrench,
  Zap,
} from "lucide-react";
import { formatInrFromPaise } from "@platform/business-logic";
import { getActiveBrandConfig } from "@/lib/settings/brand";
import { getHomepageCatalogueSnapshot } from "@/features/catalogue/queries";
import { getMergedDeviceCatalog } from "@/features/catalogue/device-catalog";
import { getRepairBookingPageData } from "@/features/repairs/queries";
import { getPublicDealsData } from "@/features/deals/queries";
import { ProductCard } from "@/components/catalogue/product-card";
import { DealCountdown } from "@/components/deals/deal-countdown";
import { HomeSearchPill } from "@/components/home/home-search-pill";
import { BrandGrid } from "@/components/home/brand-grid";
import { ServiceCarousel } from "@/components/home/service-carousel";
import { QuickSellWidget } from "@/components/home/quick-sell-widget";
import { QuickRepairWidget } from "@/components/home/quick-repair-widget";

export const dynamic = "force-dynamic";

const NEW_SHOWCASE_FALLBACK = [
  {
    title: "iPhone Series",
    subtitle: "Latest sealed box flagships",
    href: "/store?condition=new&brand=apple",
    image: "/images/editorial-gallery-iphones.jpg",
    tag: "Brand New",
  },
  {
    title: "Samsung Galaxy",
    subtitle: "S & A series with GST bill",
    href: "/store?condition=new&brand=samsung",
    image: "/images/editorial-gallery-android.jpg",
    tag: "Brand New",
  },
  {
    title: "OnePlus & Pixel",
    subtitle: "Fast, clean flagship Android",
    href: "/store?condition=new&brand=oneplus",
    image: "/images/product-galaxy-s24.jpg",
    tag: "12M Warranty",
  },
  {
    title: "Value 5G Phones",
    subtitle: "Daily picks under ₹30,000",
    href: "/store?maxPrice=30000",
    image: "/images/editorial-gallery-value.jpg",
    tag: "Best Value",
  },
] as const;

const ACCESSORY_SHOWCASE_FALLBACK = [
  {
    title: "Fast Chargers & Adapters",
    subtitle: "USB-C PD adapters & GaN bricks",
    href: "/store?category=accessories-audio",
    image: "/images/editorial-gallery-accessories.jpg",
  },
  {
    title: "Braided Cables",
    subtitle: "Durable Type-C & Lightning leads",
    href: "/store?category=accessories-audio",
    image: "/images/product-usbc-adapter.jpg",
  },
  {
    title: "Cases & Tempered Glass",
    subtitle: "Precision-fit MagSafe protection",
    href: "/store?category=accessories-audio",
    image: "/images/editorial-hero.jpg",
  },
  {
    title: "Audio & Everyday Tech",
    subtitle: "Verified earbuds & essentials",
    href: "/store?category=accessories-audio",
    image: "/images/deals-banner.jpg",
  },
] as const;

const CUSTOMER_REVIEWS = [
  {
    initials: "RS",
    name: "Rahul S.",
    service: "Sample · iPhone Display Repair · Borivali",
    quote:
      "My screen cracked in the afternoon. They gave me an exact written quote before starting, kept me updated with my Repair ID, and delivered it crisp and tested the same day.",
    featured: false,
  },
  {
    initials: "PM",
    name: "Priya M.",
    service: "Sample · Pre-Owned Upgrade · Dahisar",
    quote:
      "Inspected the battery health and cameras right at the counter before paying. Transparent grading, GST invoice on WhatsApp, and zero pressure — completely different from local shops.",
    featured: true,
  },
  {
    initials: "AK",
    name: "Amit K.",
    service: "Sample · Device Exchange · Mumbai",
    quote:
      "Uploaded my old phone details online, walked into Borivali for a quick check, and adjusted the exchange value straight into my next upgrade without hidden deductions.",
    featured: false,
  },
] as const;

export default async function StorefrontHomePage() {
  const [brand, snapshot, deviceCatalog, repairData, { featuredDeal, deals }] =
    await Promise.all([
      getActiveBrandConfig(),
      getHomepageCatalogueSnapshot(),
      getMergedDeviceCatalog(),
      getRepairBookingPageData(),
      getPublicDealsData(),
    ]);

  const activeRepairBranches = snapshot.branches.filter((b) => b.supports_repairs);
  const supportTelHref = `tel:${brand.contact.supportPhone.replace(/[^\d+]/g, "")}`;
  const supportDigits = brand.contact.supportPhone.replace(/\D/g, "");
  const whatsappDigits = supportDigits.length === 10 ? `91${supportDigits}` : supportDigits;
  const stockRequestWhatsappHref = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
    `Hi ${brand.name} team, I'm looking for a certified pre-owned smartphone model. Please share current availability.`
  )}`;

  const whyChoosePillars = [
    {
      icon: CheckCircle2,
      iconBg: "bg-[#eff6ff] text-[#2563eb]",
      title: "32-Point QC Tested",
      desc: "Displays, cameras, sensors, speakers, Face ID, and cellular health checked before listing.",
      linkText: "Explore Certified Stock",
      href: "/store?condition=pre_owned",
    },
    {
      icon: ShieldCheck,
      iconBg: "bg-[#ecfdf5] text-[#059669]",
      title: "Upfront Quotes & GST Bill",
      desc: "No hidden charges or mystery grading. Written approval-first quotes and GST warranty invoices.",
      linkText: "Check Repair Pricing",
      href: "/repair",
    },
    {
      icon: Clock,
      iconBg: "bg-[#fef3c7] text-[#b45309]",
      title: "Live Repair Tracking",
      desc: "Zero passcodes collected. Track diagnosis, quotes, QC, and pickup status with your Repair ID.",
      linkText: "Track a Repair",
      href: "/track-repair",
    },
    {
      icon: Store,
      iconBg: "bg-[#ffedd5] text-[#c2410c]",
      title: "Mumbai Stores + Pan-India",
      desc: "Inspect in person at Borivali & Dahisar, or get insured Pan-India shipping straight home.",
      linkText: "View Store Locations",
      href: "/contact",
    },
  ];

  const exclusiveOffers = [
    {
      icon: Gift,
      title: "Store Collect Gift",
      desc: "Pick up online orders at Borivali or Dahisar and unlock a surprise accessory gift.",
      cardBg: "bg-[#fffbeb] border-[#fde68a]",
      iconTint: "text-[#b45309]",
      href: "/store",
    },
    {
      icon: CreditCard,
      title: "Zero-Surprise Billing",
      desc: "UPI, Card, Bank Transfer (UTR + screenshot) or Pay at Store with GST invoice.",
      cardBg: "bg-[#eff6ff] border-[#bfdbfe]",
      iconTint: "text-[#1d4ed8]",
      href: "/store?inStock=1",
    },
    {
      icon: RefreshCw,
      title: "Best Exchange Value",
      desc: "Trade in your old phone with transparent inspection and instant upgrade credit.",
      cardBg: "bg-[#fff7ed] border-[#fed7aa]",
      iconTint: "text-[#c2410c]",
      href: "/exchange",
    },
    {
      icon: Award,
      title: `${brand.warrantyDefaults.repairServiceDays}-Day Repair Warranty`,
      desc: "Every completed service carries a documented warranty on your mobile number.",
      cardBg: "bg-[#ecfdf5] border-[#a7f3d0]",
      iconTint: "text-[#047857]",
      href: "/repair",
    },
  ];

  return (
    <div className="bg-[#faf9f6] text-[#15171b]">
      {/* 2. High-Impact Charcoal Hero Banner with Smartphone Visuals */}
      <section className="zeno-hero-surface relative overflow-hidden rounded-b-[28px] text-[#f4f0e8] sm:rounded-b-[36px]">
        <div className="mx-auto grid max-w-[1280px] items-center gap-8 px-4 pt-8 pb-16 sm:px-6 sm:pt-12 sm:pb-20 lg:grid-cols-12 lg:px-8 lg:pt-12 lg:pb-20">
          <div className="space-y-5 lg:col-span-7">
            <div className="zeno-glass-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[11px] font-medium text-[#f4f0e8] sm:text-xs">
              <Zap className="h-3.5 w-3.5 text-[#f97316]" aria-hidden="true" />
              <span>Mumbai: Borivali · Dahisar</span>
              <span className="text-[#c9a96e]" aria-hidden="true">•</span>
              <span className="text-[#f3dfb4]">Pan-India Shipping</span>
            </div>

            <h1 className="text-[32px] leading-[1.08] font-bold tracking-[-0.03em] text-[#f4f0e8] sm:text-[46px] lg:text-[54px]">
              Buy, Repair &amp; Upgrade{" "}
              <span className="text-[#f97316]">Smartphones</span>
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-[#d7d2c8] sm:text-base">
              New &amp; 32-point QC certified pre-owned phones, approval-first repairs with warranty, and transparent old-phone exchange — connected across our Mumbai stores.
            </p>

            {/* Primary Action Pills */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1 sm:gap-3">
              <Link
                href="/store"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#f97316] to-[#ea580c] px-6 text-sm font-semibold text-white shadow-[0_10px_28px_-8px_rgba(249,115,22,0.7)] transition-all hover:brightness-110"
              >
                <Smartphone className="h-4 w-4" aria-hidden="true" />
                <span>Shop Phones</span>
              </Link>
              <Link
                href="/repair"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-white/20 bg-white/[0.08] px-5 text-sm font-semibold text-[#f4f0e8] backdrop-blur-sm transition-colors hover:border-[#f97316] hover:bg-white/[0.14]"
              >
                <Wrench className="h-4 w-4 text-[#f97316]" aria-hidden="true" />
                <span>Book Repair</span>
              </Link>
              <Link
                href="/exchange"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#c9a96e]/40 bg-transparent px-5 text-sm font-semibold text-[#f3dfb4] transition-colors hover:bg-[#c9a96e]/15"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Sell Old Phone</span>
              </Link>
            </div>

            {/* Inline Trust Strip */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs text-[#c9c3b8]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#f97316]" aria-hidden="true" />
                32-Point QC
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BatteryCharging className="h-3.5 w-3.5 text-[#c9a96e]" aria-hidden="true" />
                Verified Battery %
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                GST Bill &amp; Warranty
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md lg:col-span-5 lg:max-w-none">
            <div className="zeno-float relative overflow-hidden rounded-2xl border border-white/10 bg-[#0c0d10] shadow-[0_30px_70px_-24px_rgba(0,0,0,0.85)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/zeno-hero-showcase.jpg"
                alt="Flagship titanium and matte black smartphones showcase"
                className="aspect-[4/3] w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/10"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Overlapping Search Pill immediately below Hero Fold */}
      <div className="relative z-20 -mt-7 px-4 sm:px-6">
        <HomeSearchPill />
      </div>

      {/* Main Content Container */}
      <div className="mx-auto max-w-[1280px] space-y-16 px-4 pt-12 sm:space-y-20 sm:px-6 sm:pt-14 lg:px-8">
        {/* 3. Shop by Smartphone Brands */}
        <section aria-labelledby="heading-brands">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span aria-hidden="true" className="h-6 w-1 rounded-full bg-[#f97316]" />
              <div>
                <h2
                  id="heading-brands"
                  className="text-xl font-bold tracking-tight text-[#15171b] sm:text-2xl"
                >
                  Shop by <span className="text-[#c2410c]">Smartphone Brands</span>
                </h2>
                <p className="text-xs text-[#5d6472] sm:text-sm">
                  Filter live store inventory across every flagship brand.
                </p>
              </div>
            </div>
            <Link
              href="/store"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#15171b] hover:text-[#c2410c] sm:text-sm"
            >
              <span>All Brands</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <BrandGrid brands={snapshot.brands} />
        </section>

        {/* 4. Explore New Smartphones */}
        <section aria-labelledby="heading-new-phones">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span aria-hidden="true" className="h-6 w-1 rounded-full bg-[#15171b]" />
              <div>
                <h2
                  id="heading-new-phones"
                  className="text-xl font-bold tracking-tight text-[#15171b] sm:text-2xl"
                >
                  Explore New Smartphones
                </h2>
                <p className="text-xs text-[#5d6472] sm:text-sm">
                  Sealed-box devices with GST invoice &amp; {brand.warrantyDefaults.newDeviceMonths}-month warranty.
                </p>
              </div>
            </div>
            <Link
              href="/store?condition=new"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#c2410c] hover:underline sm:text-sm"
            >
              <span>View All New</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {snapshot.newProducts.length > 0 ? (
            <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
              {snapshot.newProducts.slice(0, 4).map((product) => (
                <div key={product.id} className="w-[272px] shrink-0 snap-start sm:w-auto">
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          ) : (
            <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
              {NEW_SHOWCASE_FALLBACK.map((card) => (
                <Link
                  key={card.title}
                  href={card.href}
                  className="group w-[256px] shrink-0 snap-start overflow-hidden rounded-2xl border border-[#e7e2d8] bg-white transition-all hover:-translate-y-0.5 hover:border-[#f97316] sm:w-auto"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-[#f4f0e8]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={card.image}
                      alt={card.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                    <span className="absolute top-3 left-3 rounded-full bg-[#15171b] px-2.5 py-0.5 text-[10px] font-semibold text-[#f4f0e8]">
                      {card.tag}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 p-4">
                    <div>
                      <h3 className="text-sm font-semibold text-[#15171b] group-hover:text-[#c2410c]">
                        {card.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#5d6472]">{card.subtitle}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[#c2410c]" aria-hidden="true" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* 5. Refurbished & Pre-Owned Phones Collection */}
        <section aria-labelledby="heading-refurbished">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span aria-hidden="true" className="h-6 w-1 rounded-full bg-[#c9a96e]" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id="heading-refurbished"
                    className="text-xl font-bold tracking-tight text-[#15171b] sm:text-2xl"
                  >
                    Refurbished &amp; Pre-Owned Collection
                  </h2>
                  <span className="rounded-full bg-[#ecfdf5] px-2.5 py-0.5 text-[11px] font-semibold text-[#065f46] border border-[#a7f3d0]">
                    32-Pt QC Certified
                  </span>
                </div>
                <p className="text-xs text-[#5d6472] sm:text-sm">
                  Verified battery %, real condition grades &amp; {brand.warrantyDefaults.refurbishedDeviceMonths}-month store warranty.
                </p>
              </div>
            </div>
            <Link
              href="/store?condition=pre_owned"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#c2410c] hover:underline sm:text-sm"
            >
              <span>Browse Pre-Owned</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {snapshot.refurbishedProducts.length === 1 ? (
            <div className="grid gap-5 lg:grid-cols-[minmax(0,360px)_1fr]">
              <ProductCard product={snapshot.refurbishedProducts[0]!} />
              <div className="zeno-dark-cta-banner flex flex-col justify-between gap-6 rounded-2xl p-6 text-[#f4f0e8] sm:p-8">
                <div className="space-y-3">
                  <span className="zeno-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold text-[#f3dfb4]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#f97316]" aria-hidden="true" />
                    Fresh Pre-Owned Drops Daily
                  </span>
                  <h3 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                    Looking for a specific model or storage?
                  </h3>
                  <p className="max-w-lg text-sm leading-relaxed text-[#d7d2c8]">
                    Certified units are inspected and graded every day at Borivali &amp; Dahisar with verified battery health, real photos, and GST invoice before going live. Message our desk to reserve incoming stock.
                  </p>
                  <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1 text-xs text-[#c9c3b8]">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#f97316]" aria-hidden="true" />
                      32-Point Hardware QC
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <BatteryCharging className="h-3.5 w-3.5 text-[#c9a96e]" aria-hidden="true" />
                      Verified Battery %
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Award className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      {brand.warrantyDefaults.refurbishedDeviceMonths}-Month Store Warranty
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href={stockRequestWhatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#f97316] to-[#ea580c] px-6 text-xs font-semibold text-white shadow-[0_10px_28px_-8px_rgba(249,115,22,0.7)] hover:brightness-110"
                  >
                    <span>Request Model on WhatsApp</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                  <Link
                    href="/exchange"
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/[0.08] px-5 text-xs font-semibold text-[#f4f0e8] hover:border-[#f97316] hover:bg-white/[0.14]"
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-[#f97316]" aria-hidden="true" />
                    <span>Trade In Old Phone</span>
                  </Link>
                </div>
              </div>
            </div>
          ) : snapshot.refurbishedProducts.length > 1 ? (
            <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
              {snapshot.refurbishedProducts.slice(0, 4).map((product) => (
                <div key={product.id} className="w-[272px] shrink-0 snap-start sm:w-auto">
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#d8d1c4] bg-white p-8 text-center">
              <p className="text-sm font-medium text-[#15171b]">
                Fresh certified pre-owned phones are inspected daily at Borivali &amp; Dahisar.
              </p>
              <Link
                href="/store"
                className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-full bg-[#15171b] px-5 text-xs font-semibold text-[#f4f0e8] hover:bg-[#ea580c]"
              >
                Explore All Store Inventory
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          )}
        </section>

        {/* 6. Sell Your Old Phone CTA (Interactive Quick Brand -> Model -> Exchange Valuation) */}
        <section
          aria-labelledby="heading-sell"
          className="zeno-dark-cta-banner overflow-hidden rounded-3xl text-[#f4f0e8]"
        >
          <div className="grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              <span className="zeno-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold text-[#f3dfb4]">
                <RefreshCw className="h-3.5 w-3.5 text-[#f97316]" aria-hidden="true" />
                Instant Exchange &amp; Buyback
              </span>
              <h2
                id="heading-sell"
                className="text-2xl font-bold tracking-tight text-white sm:text-4xl"
              >
                Sell your old phone for{" "}
                <span className="text-[#f97316]">best branch value</span>
              </h2>
              <p className="max-w-xl text-sm leading-relaxed text-[#d7d2c8]">
                Select your brand and model, share device photos and condition, get a fair valuation after branch inspection, and cash out or upgrade the same day.
              </p>

              <QuickSellWidget deviceCatalog={deviceCatalog} />
            </div>

            <div className="hidden lg:col-span-4 lg:block">
              <div className="overflow-hidden rounded-2xl border border-white/10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/exchange-upgrade.jpg"
                  alt="Smartphone trade-in and upgrade showcase"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 7. Book a Phone Repair Section (Interactive Brand -> Model -> Issue -> Branch Estimator) */}
        <section aria-labelledby="heading-book-repair" className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span aria-hidden="true" className="h-6 w-1 rounded-full bg-[#f97316]" />
              <div>
                <h2
                  id="heading-book-repair"
                  className="text-xl font-bold tracking-tight text-[#15171b] sm:text-2xl"
                >
                  Book a <span className="text-[#c2410c]">Phone Repair</span>
                </h2>
                <p className="text-xs text-[#5d6472] sm:text-sm">
                  Check starting estimate, pick your store &amp; book — technicians start work only after you approve the quote.
                </p>
              </div>
            </div>
            <Link
              href="/track-repair"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#15171b] hover:text-[#c2410c] sm:text-sm"
            >
              <span>Already booked? Track Repair</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <QuickRepairWidget
            deviceCatalog={deviceCatalog}
            issues={repairData.issues}
            branches={activeRepairBranches}
            warrantyDays={brand.warrantyDefaults.repairServiceDays}
          />
        </section>

        {/* 8. Popular Repair Services (1-Tap Dark Jewel-Tone Horizontal Carousel) */}
        <section aria-labelledby="heading-popular-repairs">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span aria-hidden="true" className="h-6 w-1 rounded-full bg-[#f97316]" />
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="heading-popular-repairs"
                  className="text-xl font-bold tracking-tight text-[#15171b] sm:text-2xl"
                >
                  Popular Repair Services
                </h2>
                <span className="rounded-full bg-[#f97316] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">
                  1-Tap Book
                </span>
              </div>
            </div>
            <p className="text-xs text-[#5d6472]">
              Live starting rates from our repair lab · Swipe to explore
            </p>
          </div>

          <ServiceCarousel
            issues={repairData.issues}
            warrantyDays={brand.warrantyDefaults.repairServiceDays}
          />
        </section>

        {/* 9. Accessories Collection */}
        <section aria-labelledby="heading-accessories">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span aria-hidden="true" className="h-6 w-1 rounded-full bg-[#15171b]" />
              <div>
                <h2
                  id="heading-accessories"
                  className="text-xl font-bold tracking-tight text-[#15171b] sm:text-2xl"
                >
                  Accessories &amp; Audio
                </h2>
                <p className="text-xs text-[#5d6472] sm:text-sm">
                  Adapters, braided cables, tempered glass, cases &amp; audio gear.
                </p>
              </div>
            </div>
            <Link
              href="/store?category=accessories-audio"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#c2410c] hover:underline sm:text-sm"
            >
              <span>Shop Accessories</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {snapshot.accessoriesProducts.length > 0 ? (
            <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
              {snapshot.accessoriesProducts.slice(0, 4).map((product) => (
                <div key={product.id} className="w-[272px] shrink-0 snap-start sm:w-auto">
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {ACCESSORY_SHOWCASE_FALLBACK.map((acc) => (
                <Link
                  key={acc.title}
                  href={acc.href}
                  className="group overflow-hidden rounded-2xl border border-[#e7e2d8] bg-white transition-all hover:-translate-y-0.5 hover:border-[#f97316]"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#f4f0e8]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={acc.image}
                      alt={acc.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="p-3.5 sm:p-4">
                    <div className="flex items-center gap-1.5">
                      <Headphones className="h-3.5 w-3.5 text-[#f97316]" aria-hidden="true" />
                      <h3 className="truncate text-sm font-semibold text-[#15171b] group-hover:text-[#c2410c]">
                        {acc.title}
                      </h3>
                    </div>
                    <p className="mt-1 text-xs text-[#5d6472]">{acc.subtitle}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* 10. Daily Deals & Exclusive Offers */}
        <section aria-labelledby="heading-deals" className="space-y-6">
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ffedd5] px-3 py-1 text-[11px] font-bold tracking-wider text-[#c2410c] uppercase">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Daily Deals &amp; Store Perks
            </span>
            <h2
              id="heading-deals"
              className="mt-3 text-2xl font-bold tracking-tight text-[#15171b] sm:text-3xl"
            >
              Exclusive <span className="text-[#c2410c]">Offers</span>
            </h2>
          </div>

          {featuredDeal ? (
            <div className="zeno-dark-cta-banner overflow-hidden rounded-3xl p-6 text-[#f4f0e8] sm:p-8">
              <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#f97316] px-3 py-1 text-xs font-bold text-white">
                      {featuredDeal.badgeText || "LIVE DEAL"}
                    </span>
                    <DealCountdown endsAt={featuredDeal.endsAt} />
                  </div>
                  <h3 className="text-2xl font-bold text-white sm:text-3xl">
                    {featuredDeal.title}
                  </h3>
                  {featuredDeal.subtitle ? (
                    <p className="max-w-xl text-sm text-[#d7d2c8]">{featuredDeal.subtitle}</p>
                  ) : null}
                  {featuredDeal.items[0] ? (
                    <div className="flex flex-wrap items-baseline gap-3 pt-1">
                      <span className="font-mono text-2xl font-bold text-[#f97316] tabular-nums">
                        {formatInrFromPaise(featuredDeal.items[0].dealPricePaise)}
                      </span>
                      <span className="font-mono text-sm text-[#a8a29e] line-through tabular-nums">
                        {formatInrFromPaise(featuredDeal.items[0].originalPricePaise)}
                      </span>
                      <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold text-[#f3dfb4]">
                        {featuredDeal.items[0].discountPercent}% OFF · {deals.length} active drop{deals.length === 1 ? "" : "s"}
                      </span>
                    </div>
                  ) : null}
                </div>
                <Link
                  href="/deals"
                  className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#f97316] to-[#ea580c] px-7 text-sm font-semibold text-white shadow-[0_10px_28px_-8px_rgba(249,115,22,0.7)] hover:brightness-110"
                >
                  <span>Claim Today&apos;s Deals</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {exclusiveOffers.map((offer) => {
              const Icon = offer.icon;
              return (
                <Link
                  key={offer.title}
                  href={offer.href}
                  className={`flex items-start justify-between gap-4 rounded-2xl border p-5 transition-transform hover:-translate-y-0.5 ${offer.cardBg}`}
                >
                  <div>
                    <h3 className={`text-sm font-bold ${offer.iconTint}`}>{offer.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#3f4552]">{offer.desc}</p>
                  </div>
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white shadow-sm">
                    <Icon className={`h-5 w-5 ${offer.iconTint}`} aria-hidden="true" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 11. Why Choose ZENO */}
        <section aria-labelledby="heading-why">
          <div className="mb-8 text-center">
            <h2
              id="heading-why"
              className="text-2xl font-bold tracking-tight text-[#15171b] sm:text-3xl"
            >
              Why Choose <span className="text-[#c2410c]">{brand.name}?</span>
            </h2>
            <p className="mt-2 text-sm text-[#5d6472]">
              One transparent multi-branch platform for retail, refurbishment, repairs &amp; buyback.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {whyChoosePillars.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="flex flex-col justify-between rounded-2xl border border-[#e7e2d8] bg-white p-6 transition-all hover:border-[#c9a96e]"
                >
                  <div>
                    <span
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${pillar.iconBg}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 text-base font-bold text-[#15171b]">{pillar.title}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#434956]">{pillar.desc}</p>
                  </div>
                  <Link
                    href={pillar.href}
                    className="mt-5 inline-flex items-center gap-1 border-t border-[#efeae0] pt-3.5 text-xs font-semibold text-[#15171b] hover:text-[#c2410c]"
                  >
                    <span>{pillar.linkText}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              );
            })}
          </div>
        </section>

        {/* 12. Customer Reviews (Inverted Center Charcoal Focal Card) */}
        <section aria-labelledby="heading-reviews">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2
                id="heading-reviews"
                className="text-2xl font-bold tracking-tight text-[#15171b] sm:text-3xl"
              >
                Don&apos;t just take our word for it.
              </h2>
              <p className="mt-1 text-xs text-[#5d6472] sm:text-sm">
                Sample review layout — replace with verified Google reviews from Borivali &amp; Dahisar.
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#fde68a] bg-[#fffbeb] px-4 py-1.5 text-xs font-semibold text-[#92400e]">
              <Star className="h-3.5 w-3.5 fill-[#f59e0b] text-[#f59e0b]" aria-hidden="true" />
              <span>Mumbai Walk-In Care</span>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {CUSTOMER_REVIEWS.map((review) => (
              <figure
                key={review.name}
                className={
                  review.featured
                    ? "flex flex-col justify-between rounded-2xl bg-[#15171b] p-6 text-[#f4f0e8] shadow-[0_22px_48px_-20px_rgba(21,23,27,0.65)]"
                    : "flex flex-col justify-between rounded-2xl border border-[#e7e2d8] bg-white p-6 text-[#15171b]"
                }
              >
                <div>
                  <div className="flex gap-0.5 text-[#f59e0b]" aria-hidden="true">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  <blockquote
                    className={`mt-4 text-sm leading-relaxed italic ${
                      review.featured ? "text-[#e5dfd3]" : "text-[#434956]"
                    }`}
                  >
                    &ldquo;{review.quote}&rdquo;
                  </blockquote>
                </div>

                <figcaption className="mt-6 flex items-center gap-3">
                  <span
                    className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      review.featured
                        ? "bg-[#f97316] text-white"
                        : "bg-[#f4f0e8] text-[#15171b]"
                    }`}
                  >
                    {review.initials}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`truncate text-sm font-semibold ${
                        review.featured ? "text-white" : "text-[#15171b]"
                      }`}
                    >
                      {review.name}
                    </p>
                    <p
                      className={`truncate text-xs ${
                        review.featured ? "text-[#c9a96e]" : "text-[#5d6472]"
                      }`}
                    >
                      {review.service}
                    </p>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* 13. Store Information (Real Mumbai Active Hubs + Backoffice + Goa Under Maintenance) */}
        <section aria-labelledby="heading-stores">
          <div className="mb-8 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#fed7aa] bg-[#fff7ed] px-3 py-1 text-[11px] font-bold tracking-wider text-[#c2410c] uppercase">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              Walk-In Retail &amp; Service Hubs
            </span>
            <h2
              id="heading-stores"
              className="mt-3 text-2xl font-bold tracking-tight text-[#15171b] sm:text-3xl"
            >
              {brand.name} <span className="text-[#c2410c]">Branches</span>
            </h2>
            <p className="mt-1.5 text-sm text-[#5d6472]">
              Inspect devices in person, drop off repairs, or pick up online orders at our Mumbai hubs.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {snapshot.branches.map((branch) => {
              const tel = `tel:${(branch.phone || brand.contact.supportPhone).replace(/[^\d+]/g, "")}`;
              const capabilities = [
                branch.supports_retail ? "Retail" : null,
                branch.supports_repairs ? "Repairs" : null,
                branch.supports_buyback ? "Buyback" : null,
              ]
                .filter(Boolean)
                .join(" · ");

              return (
                <div
                  key={branch.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#e7e2d8] bg-white p-5 transition-all hover:border-[#f97316]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#15171b] uppercase">
                        {branch.name}
                      </h3>
                      <span className="shrink-0 rounded-full bg-[#ecfdf5] px-2 py-0.5 text-[10px] font-semibold text-[#065f46]">
                        Open
                      </span>
                    </div>
                    <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#434956]">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#f97316]" aria-hidden="true" />
                      <span>{branch.address_line1 || branch.city}</span>
                    </p>
                    <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#065f46]">
                      <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{capabilities || "Walk-In Service"}</span>
                    </p>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-2">
                    <Link
                      href="/contact"
                      className="inline-flex h-9 items-center justify-center rounded-xl bg-gradient-to-r from-[#f97316] to-[#ea580c] text-xs font-semibold text-white hover:brightness-105"
                    >
                      Directions
                    </Link>
                    <a
                      href={tel}
                      className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-[#e7e2d8] bg-[#f4f0e8]/70 text-xs font-semibold text-[#15171b] hover:border-[#f97316]"
                    >
                      <Phone className="h-3 w-3 text-[#c2410c]" aria-hidden="true" />
                      Call
                    </a>
                  </div>
                </div>
              );
            })}

            {/* Vile Parle Backoffice */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#e7e2d8] bg-[#f4f0e8]/55 p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#15171b] uppercase">
                    Vile Parle Backoffice
                  </h3>
                  <span className="shrink-0 rounded-full bg-[#15171b] px-2 py-0.5 text-[10px] font-semibold text-[#f4f0e8]">
                    HQ
                  </span>
                </div>
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#434956]">
                  <Building2 className="h-3.5 w-3.5 shrink-0 text-[#c9a96e]" aria-hidden="true" />
                  <span>Vile Parle, Mumbai</span>
                </p>
                <p className="mt-1.5 text-xs text-[#5d6472]">
                  Operations &amp; dispatch hub (no walk-in retail counter).
                </p>
              </div>
              <Link
                href="/contact"
                className="mt-5 inline-flex h-9 items-center justify-center rounded-xl border border-[#d8d1c4] bg-white text-xs font-semibold text-[#15171b] hover:border-[#15171b]"
              >
                Hub Details
              </Link>
            </div>

            {/* Goa Branch Under Maintenance */}
            <div className="flex flex-col justify-between rounded-2xl border border-dashed border-[#fde68a] bg-[#fffbeb]/70 p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#15171b] uppercase">
                    Goa Store
                  </h3>
                  <span className="shrink-0 rounded-full bg-[#fef3c7] px-2 py-0.5 text-[10px] font-semibold text-[#92400e]">
                    Maintenance
                  </span>
                </div>
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#78350f]">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#b45309]" aria-hidden="true" />
                  <span>Goa — Temporarily Paused</span>
                </p>
                <p className="mt-1.5 text-xs text-[#78350f]/90">
                  Under maintenance. Pan-India shipping still delivers across Goa.
                </p>
              </div>
              <a
                href={supportTelHref}
                className="mt-5 inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-[#fcd34d] bg-white text-xs font-semibold text-[#92400e] hover:bg-[#fef3c7]"
              >
                <Phone className="h-3 w-3" aria-hidden="true" />
                Enquire
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
