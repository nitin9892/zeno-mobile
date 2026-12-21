"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Menu,
  MessageCircle,
  Phone,
  ShoppingBag,
  Smartphone,
  User,
  Wrench,
  X,
} from "lucide-react";
import { defaultBrandConfig, type BrandConfig } from "@platform/config";
import { Badge, BrandLogo, cn } from "@platform/ui";

const HEADER_LINKS = [
  { label: "Store", href: "/store" },
  { label: "Deals", href: "/deals" },
  { label: "Repair", href: "/repair" },
  { label: "Exchange", href: "/exchange" },
] as const;

const MOBILE_MENU_LINKS = [
  { label: "Store", href: "/store" },
  { label: "Today's Deals", href: "/deals" },
  { label: "Book Repair", href: "/repair" },
  { label: "Track Repair", href: "/track-repair" },
  { label: "Device Exchange", href: "/exchange" },
  { label: "About", href: "/about" },
  { label: "Branches & Contact", href: "/contact" },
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
  accountLabel = "Sign In",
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
    `Hi ${brand.name} team, I need assistance with a smartphone or repair enquiry.`
  )}`;

  function toggleMobileMenu() {
    setOpenMobilePath((prev) => (prev === pathname ? null : pathname));
  }

  return (
    <div
      data-theme="storefront"
      className="flex min-h-screen flex-col bg-[#ffffff] text-[#201f20] pb-[72px] md:pb-0"
    >
      {/* Floating Inset Pill Header Bar */}
      <header className="sticky top-0 z-40 px-4 pt-4 pb-2 sm:px-6 sm:pt-5">
        <div className="mx-auto flex h-[60px] max-w-[1200px] items-center justify-between gap-4 rounded-full border border-[#e0e0df] bg-[#ffffff]/95 px-4 backdrop-blur-md sm:px-6">
          <Link
            href="/"
            className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2e5bff]"
          >
            <BrandLogo name={brand.name} shortMark={brand.shortMark} size="md" />
          </Link>

          <nav aria-label="Storefront navigation" className="hidden items-center gap-7 lg:flex">
            {HEADER_LINKS.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "text-[14px] font-medium transition-colors",
                    active ? "text-[#201f20]" : "text-[#494949] hover:text-[#201f20]"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 sm:gap-4">
            <Link
              href="/cart"
              aria-label={`Shopping cart${cartCount > 0 ? ` (${cartCount} items)` : ""}`}
              className="inline-flex h-10 items-center gap-1.5 text-[14px] font-medium text-[#201f20] transition-colors hover:text-[#2e5bff]"
            >
              <ShoppingBag className="h-4 w-4 sm:hidden" aria-hidden="true" />
              <span className="hidden sm:inline">Cart</span>
              {cartCount > 0 ? (
                <Badge className="border-transparent bg-[#141314] px-1.5 py-0 font-mono text-[10px] text-[#fcfcfd]">
                  {cartCount}
                </Badge>
              ) : null}
            </Link>

            <Link
              href="/store"
              className="hidden h-10 items-center justify-center rounded-full bg-[#2e5bff] px-5 text-[14px] font-medium text-[#fcfcfd] transition-colors hover:bg-[#244be0] sm:inline-flex"
            >
              Browse phones
            </Link>

            <button
              type="button"
              onClick={toggleMobileMenu}
              aria-expanded={mobileOpen}
              aria-label="Toggle navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e0e0df] bg-[#ffffff] text-[#201f20] lg:hidden cursor-pointer"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileOpen ? (
          <nav
            aria-label="Mobile storefront navigation"
            className="mx-auto mt-2 max-w-[1200px] rounded-2xl border border-[#e0e0df] bg-[#ffffff] p-3 lg:hidden"
          >
            <div className="flex flex-col gap-0.5">
              {MOBILE_MENU_LINKS.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex min-h-[44px] items-center justify-between rounded-lg px-3.5 py-2 text-[15px] font-medium",
                      active ? "bg-[#f7f6f6] text-[#201f20]" : "text-[#494949] hover:bg-[#f7f6f6]"
                    )}
                  >
                    <span>{item.label}</span>
                  </Link>
                );
              })}
              <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[#e0e0df] pt-3">
                <Link
                  href="/store"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#2e5bff] px-4 text-[14px] font-medium text-[#fcfcfd]"
                >
                  Browse phones
                </Link>
                <Link
                  href={accountHref}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[#e0e0df] px-4 text-[14px] font-medium text-[#201f20]"
                >
                  <User className="h-4 w-4" aria-hidden="true" />
                  <span>{accountLabel}</span>
                </Link>
              </div>
            </div>
          </nav>
        ) : null}
      </header>

      <main className="flex-1">{children}</main>

      {/* Section 9: Editorial 4-Column Footer */}
      <footer className="bg-[#ffffff] px-6 pt-16 pb-10 sm:pt-24">
        <div className="mx-auto max-w-[1200px]">
          <div className="grid gap-10 md:grid-cols-12 md:gap-8">
            <div className="md:col-span-5">
              <Link href="/" className="inline-flex">
                <BrandLogo name={brand.name} shortMark={brand.shortMark} size="md" />
              </Link>
              <p className="mt-4 max-w-sm text-[14px] leading-[1.6] text-[#494949]">
                {brand.description}
              </p>
              <p className="mt-3 text-[13px] text-[#606060]">
                {brand.contact.supportPhone} · {brand.contact.supportEmail}
              </p>
            </div>

            <div className="md:col-span-2 md:col-start-7">
              <h2 className="text-[13px] font-semibold text-[#201f20]">Shop</h2>
              <ul className="mt-4 flex flex-col gap-2.5 text-[14px] text-[#606060]">
                <li><Link href="/store" className="hover:text-[#201f20]">All smartphones</Link></li>
                <li><Link href="/store?condition=pre_owned" className="hover:text-[#201f20]">Certified pre-owned</Link></li>
                <li><Link href="/store?condition=new" className="hover:text-[#201f20]">Brand new phones</Link></li>
                <li><Link href="/deals" className="hover:text-[#201f20]">Today&apos;s deals</Link></li>
              </ul>
            </div>

            <div className="md:col-span-2">
              <h2 className="text-[13px] font-semibold text-[#201f20]">Services</h2>
              <ul className="mt-4 flex flex-col gap-2.5 text-[14px] text-[#606060]">
                <li><Link href="/repair" className="hover:text-[#201f20]">Book a repair</Link></li>
                <li><Link href="/track-repair" className="hover:text-[#201f20]">Track repair</Link></li>
                <li><Link href="/exchange" className="hover:text-[#201f20]">Device exchange</Link></li>
                <li><Link href="/compare" className="hover:text-[#201f20]">Compare devices</Link></li>
              </ul>
            </div>

            <div className="md:col-span-2">
              <h2 className="text-[13px] font-semibold text-[#201f20]">Company</h2>
              <ul className="mt-4 flex flex-col gap-2.5 text-[14px] text-[#606060]">
                <li><Link href="/about" className="hover:text-[#201f20]">About {brand.name}</Link></li>
                <li><Link href="/contact" className="hover:text-[#201f20]">Branches &amp; contact</Link></li>
                <li><Link href="/account" className="hover:text-[#201f20]">Customer account</Link></li>
                {accountHref === "/admin" || accountHref === "/staff" || accountHref === "/technician" ? (
                  <li>
                    <Link href={accountHref} className="font-medium text-[#201f20] hover:text-[#2e5bff]">
                      Operations portal
                    </Link>
                  </li>
                ) : (
                  <li><Link href="/login" className="hover:text-[#201f20]">Sign in</Link></li>
                )}
              </ul>
            </div>
          </div>

          <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-[#e0e0df] pt-6 text-[13px] text-[#606060] sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} {brand.legalName}</p>
            <div className="flex flex-wrap items-center gap-6">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-[#201f20]"
              >
                WhatsApp
              </a>
              <a href={telHref} className="transition-colors hover:text-[#201f20]">
                Call Store
              </a>
              <a
                href={`mailto:${brand.contact.supportEmail}`}
                className="transition-colors hover:text-[#201f20]"
              >
                Email
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* Sticky Mobile 5-Tab Thumb Bar (Light Swiss-Editorial styling; hidden on desktop so landing stays serene) */}
      <aside
        aria-label="Sticky store contact bar"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#e0e0df] bg-[#ffffff]/96 backdrop-blur-md md:hidden"
      >
        <div className="grid grid-cols-5 items-center gap-1 px-2 py-1.5">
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
                  "flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-full px-1 text-[11px] font-medium transition-colors",
                  active ? "bg-[#f7f6f6] text-[#2e5bff]" : "text-[#494949]"
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{tab.label}</span>
              </Link>
            );
          })}

          <a
            href={telHref}
            className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-full px-1 text-[11px] font-medium text-[#494949]"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            <span>Call</span>
          </a>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-full bg-[#2e5bff] px-1 text-[11px] font-medium text-[#fcfcfd]"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>
        </div>
      </aside>
    </div>
  );
}
