"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  Home,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  User,
  Wrench,
  X,
} from "lucide-react";
import { defaultBrandConfig, type BrandConfig } from "@platform/config";
import { Badge, cn } from "@platform/ui";
import { NewsletterUpdatesForm } from "@/components/home/newsletter-updates-form";

const NAV_LINKS = [
  { label: "Store", href: "/store" },
  { label: "Repair", href: "/repair" },
  { label: "Sell Phone", href: "/exchange" },
  { label: "Deals", href: "/deals" },
  { label: "Track Repair", href: "/track-repair" },
  { label: "Stores", href: "/contact" },
] as const;

function formatDialableDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function StorefrontShell({
  children,
  brand = defaultBrandConfig,
  cartCount = 0,
  accountHref = "/login",
  accountLabel = "Login",
}: {
  children: React.ReactNode;
  brand?: BrandConfig;
  cartCount?: number;
  accountHref?: string;
  accountLabel?: string;
}) {
  const pathname = usePathname();
  const [openMobilePath, setOpenMobilePath] = React.useState<string | null>(null);
  const mobileOpen = openMobilePath === pathname;

  const dialDigits = formatDialableDigits(brand.contact.supportPhone);
  const telHref = `tel:${brand.contact.supportPhone.replace(/[^\d+]/g, "")}`;
  const whatsappHref = `https://wa.me/${dialDigits}?text=${encodeURIComponent(
    `Hi ${brand.name} team, I need help with a smartphone, repair, or exchange enquiry.`
  )}`;

  function toggleMobileMenu() {
    setOpenMobilePath((prev) => (prev === pathname ? null : pathname));
  }

  return (
    <div
      data-theme="storefront"
      className="flex min-h-screen flex-col bg-[#faf9f6] text-[#15171b] pb-[78px] md:pb-20"
    >
      {/* Premium Integrated Dark Charcoal Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#15171b]/95 text-[#f4f0e8] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-[#f97316]"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#c9a96e]/55 bg-gradient-to-br from-[#23272f] to-[#15171b] font-sans text-base font-bold text-[#f4f0e8] shadow-sm"
            >
              {brand.shortMark}
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-[15px] font-bold tracking-[0.14em] text-[#f4f0e8] uppercase">
                {brand.name}
                <span className="text-[#f97316]">.</span>
              </span>
              <span className="mt-0.5 hidden text-[10px] font-medium tracking-[0.06em] text-[#c9a96e] sm:inline">
                Retail · Care · Buyback
              </span>
            </span>
          </Link>

          <nav aria-label="Storefront navigation" className="hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex h-9 items-center rounded-full px-3.5 text-[13px] font-medium transition-colors",
                    active
                      ? "bg-[#f97316]/20 text-[#fed7aa]"
                      : "text-[#e2ddd3] hover:bg-white/[0.08] hover:text-white"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/contact"
              className="hidden h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-[#e2ddd3] hover:bg-white/[0.08] hover:text-white sm:inline-flex lg:hidden"
            >
              <MapPin className="h-3.5 w-3.5 text-[#f97316]" aria-hidden="true" />
              <span>Stores</span>
            </Link>

            <Link
              href="/cart"
              aria-label={`Shopping cart${cartCount > 0 ? ` (${cartCount} items)` : ""}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 text-[13px] font-medium text-[#f4f0e8] transition-colors hover:border-[#f97316]/60 hover:bg-white/[0.12]"
            >
              <ShoppingBag className="h-4 w-4 text-[#f97316]" aria-hidden="true" />
              <span className="hidden sm:inline">Cart</span>
              {cartCount > 0 ? (
                <Badge className="border-transparent bg-[#f97316] px-1.5 py-0 font-mono text-[10px] font-semibold text-white">
                  {cartCount}
                </Badge>
              ) : null}
            </Link>

            <Link
              href={accountHref}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#c9a96e]/45 bg-white/[0.08] px-3.5 text-[13px] font-semibold text-[#f4f0e8] transition-colors hover:border-[#f97316] hover:bg-[#f97316] hover:text-white"
            >
              <User className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{accountLabel === "Sign In" ? "Login" : accountLabel}</span>
            </Link>

            <button
              type="button"
              onClick={toggleMobileMenu}
              aria-expanded={mobileOpen}
              aria-label="Toggle navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-[#f4f0e8] lg:hidden cursor-pointer"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileOpen ? (
          <nav
            aria-label="Mobile storefront navigation"
            className="border-t border-white/10 bg-[#15171b] px-4 py-3 lg:hidden"
          >
            <div className="grid gap-1">
              {NAV_LINKS.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex min-h-[44px] items-center justify-between rounded-xl px-3.5 text-sm font-medium",
                      active
                        ? "bg-[#f97316]/20 text-[#fed7aa]"
                        : "text-[#e2ddd3] hover:bg-white/[0.08]"
                    )}
                  >
                    <span>{item.label}</span>
                    <ArrowRight className="h-3.5 w-3.5 opacity-50" aria-hidden="true" />
                  </Link>
                );
              })}
              <Link
                href="/about"
                className="flex min-h-[44px] items-center justify-between rounded-xl px-3.5 text-sm font-medium text-[#e2ddd3] hover:bg-white/[0.08]"
              >
                <span>About {brand.name}</span>
                <ArrowRight className="h-3.5 w-3.5 opacity-50" aria-hidden="true" />
              </Link>
            </div>
          </nav>
        ) : null}
      </header>

      <main className="flex-1">{children}</main>

      {/* Pre-Footer Trust & Quick Model Discovery Strip + Warm Editorial Footer */}
      <footer className="mt-16 bg-white">
        {/* Trust / Payment Security & Brand Quick Links Row */}
        <div className="border-t border-[#e7e2d8] bg-white px-4 py-8 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-[1280px] flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold tracking-wider text-[#5d6472] uppercase">
                Popular at {brand.name} Mumbai
              </p>
              <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-[#434956]">
                <Link href="/store?brand=apple" className="hover:text-[#c2410c]">iPhone Store</Link>
                <span aria-hidden="true">·</span>
                <Link href="/store?brand=samsung" className="hover:text-[#c2410c]">Samsung Galaxy</Link>
                <span aria-hidden="true">·</span>
                <Link href="/store?condition=pre_owned" className="font-semibold text-[#15171b] hover:text-[#c2410c]">Certified Pre-Owned</Link>
                <span aria-hidden="true">·</span>
                <Link href="/repair?issue=display-replacement" className="font-semibold text-[#c2410c] hover:underline">Display Replacement</Link>
                <span aria-hidden="true">·</span>
                <Link href="/repair?issue=battery-service" className="hover:text-[#c2410c]">Battery Service</Link>
                <span aria-hidden="true">·</span>
                <Link href="/exchange" className="hover:text-[#c2410c]">Sell Old Phone</Link>
                <span aria-hidden="true">·</span>
                <Link href="/store?category=accessories-audio" className="hover:text-[#c2410c]">Accessories</Link>
              </div>
            </div>

            <div className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#a7f3d0] bg-[#ecfdf5] px-4 py-2 text-xs font-medium text-[#065f46]">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>GST Invoiced · Secure UPI, Card &amp; Store Collect</span>
            </div>
          </div>
        </div>

        {/* Warm Champagne-Peach Illustrated Premium Footer */}
        <div className="zeno-footer-warm relative overflow-hidden border-t border-[#ebd9c6]">
          <div className="relative z-10 mx-auto max-w-[1280px] px-4 pt-12 pb-10 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-12">
              <div className="space-y-5 lg:col-span-4">
                <div>
                  <span className="text-2xl font-bold tracking-[0.08em] text-[#15171b] uppercase">
                    {brand.name}
                    <span className="text-[#f97316]">.</span>
                  </span>
                  <p className="mt-2 max-w-xs text-sm leading-relaxed text-[#3f4552]">
                    {brand.description}
                  </p>
                </div>

                <div className="max-w-sm">
                  <p className="mb-2 text-xs font-semibold tracking-wider text-[#15171b] uppercase">
                    Deal Alerts &amp; Drops
                  </p>
                  <NewsletterUpdatesForm
                    brandName={brand.name}
                    supportPhone={brand.contact.supportPhone}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-5">
                <div>
                  <h2 className="text-xs font-bold tracking-wider text-[#15171b] uppercase">
                    Shop
                  </h2>
                  <ul className="mt-3 space-y-2 text-sm text-[#434956]">
                    <li><Link href="/store?condition=new" className="hover:text-[#c2410c]">New Smartphones</Link></li>
                    <li><Link href="/store?condition=pre_owned" className="hover:text-[#c2410c]">Refurbished Phones</Link></li>
                    <li><Link href="/store?category=accessories-audio" className="hover:text-[#c2410c]">Accessories</Link></li>
                    <li><Link href="/deals" className="hover:text-[#c2410c]">Today&apos;s Deals</Link></li>
                    <li><Link href="/compare" className="hover:text-[#c2410c]">Compare Models</Link></li>
                  </ul>
                </div>

                <div>
                  <h2 className="text-xs font-bold tracking-wider text-[#15171b] uppercase">
                    Services
                  </h2>
                  <ul className="mt-3 space-y-2 text-sm text-[#434956]">
                    <li><Link href="/repair" className="hover:text-[#c2410c]">Book a Repair</Link></li>
                    <li><Link href="/track-repair" className="hover:text-[#c2410c]">Track Repair</Link></li>
                    <li><Link href="/exchange" className="font-semibold text-[#c2410c] hover:underline">Sell Old Phone</Link></li>
                    <li><Link href="/contact" className="hover:text-[#c2410c]">Our Stores</Link></li>
                  </ul>
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <h2 className="text-xs font-bold tracking-wider text-[#15171b] uppercase">
                    Company
                  </h2>
                  <ul className="mt-3 space-y-2 text-sm text-[#434956]">
                    <li><Link href="/about" className="hover:text-[#c2410c]">About {brand.name}</Link></li>
                    <li><Link href="/account" className="hover:text-[#c2410c]">Customer Account</Link></li>
                    <li>
                      <a href={telHref} className="font-mono text-xs font-semibold text-[#15171b] hover:text-[#c2410c]">
                        {brand.contact.supportPhone}
                      </a>
                    </li>
                    {accountHref === "/admin" || accountHref === "/staff" || accountHref === "/technician" ? (
                      <li>
                        <Link href={accountHref} className="font-semibold text-[#15171b] hover:text-[#c2410c]">
                          Operations Portal
                        </Link>
                      </li>
                    ) : null}
                  </ul>
                </div>
              </div>

              <div className="flex flex-col items-start gap-3 lg:col-span-3 lg:items-end">
                <div className="flex flex-wrap gap-2">
                  <Link
                    href="/repair"
                    className="inline-flex h-10 items-center gap-1.5 rounded-full bg-gradient-to-r from-[#f97316] to-[#ea580c] px-5 text-xs font-semibold text-white shadow-[0_8px_20px_-8px_rgba(249,115,22,0.6)] hover:brightness-110"
                  >
                    <span>Book Repair</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <a
                    href={telHref}
                    className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#d8d1c4] bg-white px-4 text-xs font-semibold text-[#15171b] hover:border-[#f97316]"
                  >
                    <Phone className="h-3.5 w-3.5 text-[#f97316]" aria-hidden="true" />
                    <span>Call</span>
                  </a>
                </div>
                <p className="text-xs text-[#5d6472] lg:text-right">
                  {brand.contact.supportEmail}
                  <br />
                  Mumbai: Borivali · Dahisar
                </p>
                <p className="text-[11px] text-[#5d6472] lg:text-right">
                  © {new Date().getFullYear()} {brand.legalName}
                </p>
              </div>
            </div>
          </div>

          {/* Original Stylized Mumbai Store & Repair Artwork Strip */}
          <div className="relative mx-auto max-w-[1440px] overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/zeno-footer-mumbai.jpg"
              alt="Modern smartphone showroom and repair desk illustration"
              className="h-44 w-full object-cover object-[center_88%] sm:h-60 lg:h-72"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#f6e8d9] to-transparent"
            />
          </div>
        </div>
      </footer>

      {/* Persistent Floating Bottom Bar (Compact Corner Dual CTA on Desktop + 5-Tab Thumb Bar on Mobile) */}
      <aside
        aria-label="Sticky store contact bar"
        className="fixed inset-x-0 bottom-0 z-30 md:inset-x-auto md:right-6 md:bottom-5"
      >
        {/* Mobile 5-Tab Thumb Navigation + WhatsApp */}
        <div className="grid grid-cols-5 items-center gap-1 border-t border-[#e7e2d8] bg-white/95 px-2 py-1.5 shadow-[0_-10px_30px_-14px_rgba(21,23,27,0.2)] backdrop-blur-md md:hidden">
          {[
            { label: "Home", href: "/", icon: Home },
            { label: "Store", href: "/store", icon: Smartphone },
            { label: "Repair", href: "/repair", icon: Wrench },
          ].map((tab) => {
            const Icon = tab.icon;
            const active =
              tab.href === "/"
                ? pathname === "/"
                : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={cn(
                  "flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-medium transition-colors",
                  active ? "bg-[#f4f0e8] text-[#ea580c]" : "text-[#434956]"
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{tab.label}</span>
              </Link>
            );
          })}

          <a
            href={telHref}
            className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-medium text-[#434956]"
          >
            <Phone className="h-4 w-4 text-[#ea580c]" aria-hidden="true" />
            <span>Call</span>
          </a>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl bg-[#059669] px-1 text-[11px] font-semibold text-white"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>
        </div>

        {/* Desktop Floating Dual Pill CTA (WhatsApp Emerald + Call Now Orange) */}
        <div className="hidden items-center gap-2.5 md:flex">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 min-w-[136px] items-center justify-center gap-2 rounded-full bg-[#059669] px-5 text-[13px] font-semibold text-white shadow-[0_12px_28px_-8px_rgba(5,150,105,0.55)] transition-transform hover:-translate-y-0.5 hover:bg-[#047857]"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>
          <a
            href={telHref}
            className="inline-flex h-11 min-w-[132px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#f97316] to-[#ea580c] px-5 text-[13px] font-semibold text-white shadow-[0_12px_28px_-8px_rgba(249,115,22,0.55)] transition-transform hover:-translate-y-0.5 hover:brightness-105"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            <span>Call Now</span>
          </a>
        </div>
      </aside>
    </div>
  );
}
