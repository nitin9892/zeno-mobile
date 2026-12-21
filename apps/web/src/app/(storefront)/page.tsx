import Link from "next/link";
import {
  BatteryCharging,
  Check,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import { formatInrFromPaise } from "@platform/business-logic";
import { getActiveBrandConfig } from "@/lib/settings/brand";
import { getFeaturedCatalogueProducts } from "@/features/catalogue/queries";
import { HomeFaqAccordion, type FaqItem } from "@/components/home/home-faq";

export const dynamic = "force-dynamic";

interface GalleryTile {
  title: string;
  caption: string;
  href: string;
  imageUrl: string;
  alt: string;
}

const FALLBACK_GALLERY_TILES: GalleryTile[] = [
  {
    title: "Flagship iPhones",
    caption: "New & certified pre-owned",
    href: "/store?brand=apple",
    imageUrl: "/images/editorial-gallery-iphones.jpg",
    alt: "Natural titanium and slate smartphones on pale travertine stone",
  },
  {
    title: "Galaxy & Android",
    caption: "Verified Grade A+ stock",
    href: "/store?category=smartphones",
    imageUrl: "/images/editorial-gallery-android.jpg",
    alt: "Sage-titanium and matte graphite Android flagships on oak plinth",
  },
  {
    title: "Under ₹30,000",
    caption: "Tested daily value picks",
    href: "/store?maxPrice=30000",
    imageUrl: "/images/editorial-gallery-value.jpg",
    alt: "Three minimalist smartphones arranged on sunlit limestone",
  },
  {
    title: "Screen & Display",
    caption: "OEM-grade replacements",
    href: "/repair",
    imageUrl: "/images/editorial-gallery-screen.jpg",
    alt: "Smartphone OLED display assembly beside precision drivers on oak bench",
  },
  {
    title: "Battery & Charging",
    caption: "Same-day lab diagnostics",
    href: "/repair",
    imageUrl: "/images/editorial-gallery-battery.jpg",
    alt: "Opened smartphone chassis showing battery and camera module inspection",
  },
  {
    title: "Accessories & Care",
    caption: "Adapters, cables & cases",
    href: "/store?category=accessories",
    imageUrl: "/images/editorial-gallery-accessories.jpg",
    alt: "Minimalist USB-C power adapter, braided cable and case on travertine",
  },
];

const BENEFITS = [
  {
    title: "32-point QC",
    description:
      "Every pre-owned handset passes camera, display, Face ID, sensor, audio, and cellular lab tests before hitting the shelf.",
  },
  {
    title: "Verified battery %",
    description:
      "Real unit photographs, transparent cosmetic grading, and measured battery health published honestly — zero guesswork.",
  },
  {
    title: "Approval-first repairs",
    description:
      "No device passcodes collected. You receive a written quote with parts and labor first, and work begins only after you approve.",
  },
  {
    title: "GST warranty & pickup",
    description:
      "Walk into Borivali or Dahisar with GST billing and Store Collect perks, or ship insured across India directly to your door.",
  },
] as const;

const TESTIMONIALS = [
  {
    initials: "RM",
    name: "Rohan Mehta",
    note: "Sample · Borivali Store pickup",
    quote:
      "Picked up a pre-owned flagship in person after checking battery health and cameras right at the counter. GST bill and warranty came on WhatsApp immediately.",
  },
  {
    initials: "PN",
    name: "Priya Nair",
    note: "Sample · Display repair · Dahisar",
    quote:
      "Got my written quote before they touched the phone, tracked every repair stage with just my Repair ID, and picked it up the same evening.",
  },
  {
    initials: "VD",
    name: "Vikram Desai",
    note: "Sample · Device exchange · Mumbai",
    quote:
      "Submitted photos of my old phone online, got inspected cleanly at Borivali, and upgraded the same afternoon without hidden deductions.",
  },
] as const;

export default async function StorefrontHomePage() {
  const [brand, featuredProducts] = await Promise.all([
    getActiveBrandConfig(),
    getFeaturedCatalogueProducts(6),
  ]);

  // Prefer live stocked catalogue products in the 3x2 gallery once the owner uploads phones;
  // fill remaining slots cleanly with our 6 editorial category cards.
  const liveTiles: GalleryTile[] = featuredProducts.slice(0, 6).map((product, idx) => ({
    title: product.name,
    caption:
      product.variants.length > 0
        ? formatInrFromPaise(product.lowestPricePaise)
        : product.brand.name,
    href: `/product/${product.slug}`,
    imageUrl:
      product.images[0]?.publicUrl ||
      FALLBACK_GALLERY_TILES[idx % FALLBACK_GALLERY_TILES.length]!.imageUrl,
    alt: product.images[0]?.altText || `${product.name} at ${brand.name}`,
  }));

  const galleryTiles: GalleryTile[] =
    liveTiles.length >= 6
      ? liveTiles
      : [...liveTiles, ...FALLBACK_GALLERY_TILES.slice(liveTiles.length, 6)];

  const faqItems: FaqItem[] = [
    {
      id: "delivery",
      question: "How fast is delivery or store pickup?",
      answer:
        "Store Collect orders at Borivali and Dahisar can be inspected and picked up the same day during store hours (with a Store Collect surprise gift when enabled). Pan-India courier dispatches ship insured within 24–48 hours with tracking.",
    },
    {
      id: "warranty",
      question: "What warranty comes with pre-owned phones?",
      answer: `Brand-new devices include ${brand.warrantyDefaults.newDeviceMonths} months of manufacturer warranty. Certified pre-owned smartphones carry ${brand.warrantyDefaults.refurbishedDeviceMonths} months of ${brand.name} warranty on your registered mobile number with a GST invoice.`,
    },
    {
      id: "repair-quote",
      question: "Do I need to approve a repair quote first?",
      answer: `Yes. After bench diagnosis, we send an itemized parts and labor quotation. Technicians begin repair work only after you approve the quote, and completed repairs carry a ${brand.warrantyDefaults.repairServiceDays}-day service warranty.`,
    },
    {
      id: "branches",
      question: "Which branches are open right now?",
      answer:
        "Our Borivali and Dahisar retail and repair stores in Mumbai are open for walk-ins, sales, repairs, and exchanges. Vile Parle serves as our backoffice hub, and our Goa store is currently under maintenance.",
    },
    {
      id: "exchange",
      question: "How does old phone exchange & buyback work?",
      answer:
        "Submit your model, storage, condition, and photos on the Exchange page. Our branch team inspects the handset physically and shares a transparent valuation offer — accepted devices enter inventory only after your approval.",
    },
    {
      id: "track",
      question: "Can I track my repair without creating an account?",
      answer:
        "Yes. Open Track Repair and enter your Repair ID together with your 10-digit mobile number to check live repair stages, read diagnosis notes, and approve or decline quotations — no login required.",
    },
  ];

  const keyNumbers = [
    { value: "32-pt", label: "lab QC check" },
    { value: `${brand.warrantyDefaults.newDeviceMonths} mo`, label: "new warranty" },
    { value: `${brand.warrantyDefaults.repairServiceDays} days`, label: "repair warranty" },
    { value: "2 hubs", label: "Borivali & Dahisar" },
  ];

  return (
    <div className="bg-[#ffffff] text-[#201f20]">
      {/* Section 2: Asymmetric Split Hero */}
      <section className="px-6 pt-12 pb-16 sm:pt-16 sm:pb-20 lg:pt-20 lg:pb-24">
        <div className="mx-auto grid max-w-[1200px] items-center gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
            <h1 className="text-[36px] leading-[1.08] font-medium tracking-[-0.03em] text-[#201f20] sm:text-[44px] lg:text-[48px]">
              Flagship phones,
              <br />
              built to last.
            </h1>

            <p className="mt-5 max-w-[44ch] text-[16px] leading-[1.6] text-[#494949]">
              Certified pre-owned &amp; new smartphones, transparent repairs, and instant buyback from our Borivali &amp; Dahisar stores.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/store"
                className="inline-flex h-11 items-center justify-center rounded-full bg-[#2e5bff] px-6 text-[14px] font-medium text-[#fcfcfd] transition-colors hover:bg-[#244be0]"
              >
                Browse phones
              </Link>
              <Link
                href="/repair"
                className="inline-flex h-11 items-center justify-center rounded-full border border-[#e0e0df] bg-[#ffffff] px-6 text-[14px] font-medium text-[#201f20] transition-colors hover:border-[#201f20]"
              >
                Book a repair
              </Link>
            </div>

            {/* Uniform Trust Caption Row */}
            <div className="mt-7 flex flex-wrap items-center gap-2.5">
              <div className="flex shrink-0 items-center gap-1.5" aria-hidden="true">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#e0e0df] bg-[#f7f6f6] text-[#201f20]">
                  <CheckCircle2 className="h-3.5 w-3.5 stroke-[1.75]" />
                </span>
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#e0e0df] bg-[#f7f6f6] text-[#201f20]">
                  <ShieldCheck className="h-3.5 w-3.5 stroke-[1.75]" />
                </span>
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#e0e0df] bg-[#f7f6f6] text-[#201f20]">
                  <BatteryCharging className="h-3.5 w-3.5 stroke-[1.75]" />
                </span>
              </div>
              <p className="text-[13px] text-[#606060]">
                32-point QC · GST invoice · Mumbai &amp;{" "}
                <span className="whitespace-nowrap">Pan&#8209;India</span>
              </p>
            </div>

            <div className="mt-8 border-t border-[#e0e0df] pt-6">
              <dl className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
                {keyNumbers.map((stat) => (
                  <div key={stat.label} className="flex flex-col-reverse">
                    <dt className="mt-1 text-[12px] leading-[1.35] text-[#606060]">
                      {stat.label}
                    </dt>
                    <dd className="text-[22px] leading-[1.15] font-medium tracking-[-0.02em] text-[#201f20] tabular-nums">
                      {stat.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <div className="lg:col-span-7 lg:pl-6">
            <div className="aspect-square w-full overflow-hidden bg-[#f7f6f6]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/editorial-hero.jpg"
                alt="Flagship titanium and matte black smartphones displayed on sunlit travertine stone"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Gallery (3×2 Full-Bleed Photos + Captions) */}
      <section className="px-6 pt-16 pb-16 sm:pt-24 sm:pb-16">
        <div className="mx-auto max-w-[1200px]">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-[28px] leading-[1.15] font-medium tracking-[-0.025em] text-[#201f20] sm:text-[34px]">
              Explore the lineup
            </h2>
            <Link
              href="/store"
              className="text-[14px] font-medium text-[#494949] transition-colors hover:text-[#2e5bff]"
            >
              View all in store →
            </Link>
          </div>

          <div className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {galleryTiles.map((tile) => (
              <Link
                key={`${tile.title}-${tile.href}`}
                href={tile.href}
                className="group block"
              >
                <div className="aspect-[3/2] w-full overflow-hidden bg-[#f7f6f6]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={tile.imageUrl}
                    alt={tile.alt}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <h3 className="mt-3.5 text-[16px] leading-[1.3] font-medium text-[#201f20] transition-colors group-hover:text-[#2e5bff]">
                  {tile.title}
                </h3>
                <p className="mt-0.5 text-[14px] text-[#606060] tabular-nums">
                  {tile.caption}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4: Benefits (4 Columns with Dark Top Rule) + Wide Full-Bleed Lab Banner */}
      <section className="pt-16 sm:pt-24">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="max-w-xl">
            <h2 className="text-[28px] leading-[1.15] font-medium tracking-[-0.025em] text-[#201f20] sm:text-[34px]">
              Tested before it reaches you
            </h2>
            <p className="mt-3.5 text-[16px] leading-[1.6] text-[#494949]">
              Every handset, repair part, and exchange valuation is documented under one branch-aware ledger — no mystery grading, no surprise billing.
            </p>
          </div>

          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {BENEFITS.map((item) => (
              <div key={item.title} className="border-t-[1.5px] border-[#201f20] pt-5">
                <h3 className="text-[16px] font-medium text-[#201f20]">{item.title}</h3>
                <p className="mt-2.5 text-[14px] leading-[1.6] text-[#494949]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-16 aspect-[16/7] max-h-[540px] w-full overflow-hidden bg-[#f7f6f6] sm:mt-20">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/editorial-lab-banner.jpg"
            alt="Sunlit smartphone inspection and precision repair workbench"
            className="h-full w-full object-cover"
          />
        </div>
      </section>

      {/* Section 5: Testimonials (3 Borderless Quotes + Honest Sample Labels) */}
      <section className="px-6 pt-16 pb-16 sm:pt-24 sm:pb-16">
        <div className="mx-auto max-w-[1200px]">
          <div className="text-center">
            <h2 className="text-[28px] leading-[1.15] font-medium tracking-[-0.025em] text-[#201f20] sm:text-[34px]">
              From our Mumbai stores
            </h2>
            <p className="mt-3 text-[13px] text-[#606060]">
              Sample customer review layout — replaceable with verified Google reviews.
            </p>
          </div>

          <div className="mt-14 grid gap-10 md:grid-cols-3 md:gap-12">
            {TESTIMONIALS.map((t) => (
              <figure key={t.name} className="flex flex-col">
                <span
                  aria-hidden="true"
                  className="text-[28px] leading-none font-semibold tracking-tighter text-[#201f20]"
                >
                  &ldquo;
                </span>
                <blockquote className="mt-4 flex-1 text-[15px] leading-[1.65] text-[#494949]">
                  {t.quote}
                </blockquote>
                <figcaption className="mt-6 flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f7f6f6] text-[12px] font-medium text-[#201f20] border border-[#e0e0df]"
                  >
                    {t.initials}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-medium text-[#201f20]">{t.name}</p>
                    <p className="truncate text-[13px] text-[#606060]">{t.note}</p>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Section 6: Pricing / Transparent Care & Service */}
      <section className="px-6 pt-16 pb-16 sm:pt-24 sm:pb-16">
        <div className="mx-auto max-w-[1200px]">
          <div className="text-center">
            <h2 className="text-[28px] leading-[1.15] font-medium tracking-[-0.025em] text-[#201f20] sm:text-[34px]">
              Transparent care &amp; service
            </h2>
            <p className="mt-2 text-[13px] text-[#606060]">
              Sample starting rates — exact repair quotes are shared after bench inspection.
            </p>
          </div>

          <div className="mt-12 grid items-start gap-8 lg:grid-cols-12 lg:gap-12">
            {/* Prominent Recommended Tier */}
            <div className="rounded-[8px] border-[1.5px] border-[#201f20] bg-[#ffffff] p-8 sm:p-10 lg:col-span-7">
              <div className="flex items-center justify-between gap-4">
                <h3 className="text-[17px] font-medium text-[#201f20]">
                  Complete Diagnostic &amp; Service
                </h3>
                <span className="inline-flex items-center rounded-full bg-[#141314] px-3 py-1 text-[11px] font-medium text-[#fcfcfd]">
                  Popular
                </span>
              </div>

              <p className="mt-5 text-[42px] leading-none font-medium tracking-[-0.03em] text-[#201f20] tabular-nums">
                ₹1,499
              </p>
              <p className="mt-3 max-w-md text-[14px] leading-[1.6] text-[#494949]">
                Full bench check-up for displays, batteries, cameras, charging, and board faults — approved by you before repair work begins.
              </p>

              <ul className="mt-7 grid gap-3 sm:grid-cols-2">
                {[
                  "32-point diagnostic report",
                  "Written quote before work",
                  "OEM-grade parts option",
                  `${brand.warrantyDefaults.repairServiceDays}-day repair warranty`,
                  "Live Repair ID tracking",
                  "GST invoice on handover",
                ].map((feature) => (
                  <li
                    key={feature}
                    className="flex items-center gap-2.5 text-[14px] text-[#494949]"
                  >
                    <span
                      aria-hidden="true"
                      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#f7f6f6] text-[#201f20]"
                    >
                      <Check className="h-3 w-3 stroke-[2.25]" />
                    </span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-9">
                <Link
                  href="/repair"
                  className="inline-flex h-11 items-center justify-center rounded-full bg-[#2e5bff] px-7 text-[14px] font-medium text-[#fcfcfd] transition-colors hover:bg-[#244be0]"
                >
                  Book repair
                </Link>
              </div>
            </div>

            {/* Smaller Alternative Tiers */}
            <div className="flex flex-col gap-8 lg:col-span-5 lg:pt-4">
              <div className="flex items-center justify-between gap-4 border-b border-[#e0e0df] pb-8">
                <div>
                  <h3 className="text-[16px] font-medium text-[#201f20]">Quick Check-Up</h3>
                  <p className="mt-1.5 text-[30px] leading-none font-medium tracking-[-0.025em] text-[#201f20] tabular-nums">
                    ₹499
                  </p>
                  <p className="mt-2 text-[13px] text-[#606060]">
                    Battery, port, speaker &amp; software check.
                  </p>
                </div>
                <Link
                  href="/repair"
                  className="inline-flex h-10 shrink-0 items-center justify-center rounded-full border border-[#e0e0df] bg-[#ffffff] px-5 text-[13px] font-medium text-[#201f20] transition-colors hover:border-[#201f20]"
                >
                  Book now
                </Link>
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-[16px] font-medium text-[#201f20]">Store Collect &amp; Setup</h3>
                  <p className="mt-1.5 text-[30px] leading-none font-medium tracking-[-0.025em] text-[#201f20]">
                    Free
                  </p>
                  <p className="mt-2 text-[13px] text-[#606060]">
                    In-store QC check at Borivali or Dahisar.
                  </p>
                </div>
                <Link
                  href="/store"
                  className="inline-flex h-10 shrink-0 items-center justify-center rounded-full border border-[#e0e0df] bg-[#ffffff] px-5 text-[13px] font-medium text-[#201f20] transition-colors hover:border-[#201f20]"
                >
                  Browse phones
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 7: FAQ Accordion */}
      <section className="px-6 pt-16 pb-16 sm:pt-24 sm:pb-16">
        <div className="mx-auto max-w-[1200px]">
          <HomeFaqAccordion items={faqItems} />
        </div>
      </section>

      {/* Section 8: Closing Panel */}
      <section className="px-6 pt-12 pb-8 sm:pt-16 sm:pb-12">
        <div className="mx-auto max-w-[1200px] rounded-[8px] bg-[#f7f6f6] px-6 py-16 text-center sm:px-12 sm:py-24">
          <h2 className="text-[30px] leading-[1.12] font-medium tracking-[-0.025em] text-[#201f20] sm:text-[38px]">
            Ready for your next upgrade?
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-[16px] leading-[1.6] text-[#494949]">
            Visit Borivali or Dahisar to inspect phones in person, or order online with Pan-India shipping and Store Collect surprise gifts.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/store"
              className="inline-flex h-11 items-center justify-center rounded-full bg-[#2e5bff] px-6 text-[14px] font-medium text-[#fcfcfd] transition-colors hover:bg-[#244be0]"
            >
              Browse phones
            </Link>
            <Link
              href="/repair"
              className="inline-flex h-11 items-center justify-center rounded-full border border-[#e0e0df] bg-[#ffffff] px-6 text-[14px] font-medium text-[#201f20] transition-colors hover:border-[#201f20]"
            >
              Book a repair
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
