"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  ShoppingBag,
  Smartphone,
  User,
  Wrench,
  X,
} from "lucide-react";
import { defaultBrandConfig, storefrontNavItems, type BrandConfig } from "@platform/config";
import { Badge, BrandLogo, cn } from "@platform/ui";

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
  const [contactMinimized, setContactMinimized] = React.useState(false);
  const mobileOpen = openMobilePath === pathname;

  const dialDigits = formatDialableDigits(brand.contact.supportPhone);
  const telHref = `tel:${brand.contact.supportPhone.replace(/[^\d+]/g, "")}`;
  const whatsappHref = `https://wa.me/${dialDigits}?text=${encodeURIComponent(
    `Hi ${brand.name} team, I need assistance with a smartphone / repair enquiry.`
  )}`;

  function toggleMobileMenu() {
    setOpenMobilePath((prev) => (prev === pathname ? null : pathname));
  }

  return (
    <div
      data-theme="storefront"
      className={cn(
        "atelier-backdrop flex min-h-screen flex-col text-[var(--text-primary)] pb-20 md:pb-16",
        contactMinimized && "md:pb-4"
      )}
    >
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#090d16]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:h-16 sm:gap-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link href="/" className="focus-visible:outline-2 focus-visible:outline-[var(--accent-champagne)]">
              <BrandLogo
                name={brand.name}
                shortMark={brand.shortMark}
                size="md"
              />
            </Link>
          </div>

          <nav aria-label="Storefront navigation" className="hidden items-center gap-1 lg:flex">
            {storefrontNavItems.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-all",
                    active
                      ? "border-[#f97316]/40 bg-gradient-to-r from-[#f97316]/20 to-[#e2b872]/10 text-[var(--text-primary)] shadow-[0_0_20px_-8px_rgba(249,115,22,0.45)]"
                      : "border-transparent text-[var(--text-secondary)] hover:bg-white/[0.05] hover:text-[var(--text-primary)]"
                  )}
                >
                  <span>{item.label}</span>
                  {item.badge ? (
                    <Badge variant="signal" className="px-1.5 py-0 text-[10px]">
                      {item.badge}
                    </Badge>
                  ) : null}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/cart"
              aria-label={`Shopping cart${cartCount > 0 ? ` (${cartCount} items)` : ""}`}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/[0.14] bg-[#121928]/90 px-3 text-sm font-medium text-[var(--text-primary)] transition-all hover:border-[#f97316]/60 hover:shadow-[0_0_18px_-6px_rgba(249,115,22,0.4)]"
            >
              <ShoppingBag className="h-4 w-4 text-[var(--accent-signal)]" aria-hidden="true" />
              <span className="hidden sm:inline">Cart</span>
              {cartCount > 0 ? (
                <Badge variant="signal" className="px-1.5 py-0 text-[10px] font-mono">
                  {cartCount}
                </Badge>
              ) : null}
            </Link>

            <Link
              href={accountHref}
              className="hidden h-10 items-center gap-2 rounded-lg bg-gradient-to-r from-[#f8f5ee] to-[#e9e2d3] px-3.5 text-sm font-semibold text-[#090d16] shadow-sm transition-all hover:opacity-95 sm:inline-flex"
            >
              <User className="h-4 w-4" aria-hidden="true" />
              <span>{accountLabel}</span>
            </Link>

            <button
              type="button"
              onClick={toggleMobileMenu}
              aria-expanded={mobileOpen}
              aria-label="Toggle navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--text-primary)] lg:hidden cursor-pointer"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen ? (
          <nav
            aria-label="Mobile storefront navigation"
            className="border-t border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 py-3 lg:hidden"
          >
            <div className="flex flex-col gap-1">
              {storefrontNavItems.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex min-h-[44px] items-center justify-between rounded-lg px-3 py-2 text-sm font-medium",
                      active
                        ? "bg-[var(--surface-ivory)] text-[var(--text-primary)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
                    )}
                  >
                    <span>{item.label}</span>
                    {item.badge ? <Badge variant="signal">{item.badge}</Badge> : null}
                  </Link>
                );
              })}
              <Link
                href={accountHref}
                className="mt-2 flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-medium text-[var(--accent-primary-fg)]"
              >
                {accountLabel === "Sign In" ? "Sign In / Portal Access" : accountLabel}
              </Link>
            </div>
          </nav>
        ) : null}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-white/[0.08] bg-gradient-to-b from-[#0d1322] via-[#090d16] to-[#060910]">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
          <div className="md:col-span-2">
            <BrandLogo
              name={brand.name}
              shortMark={brand.shortMark}
              subtitle="Multi-Branch Retail & Care"
            />
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
              {brand.description}
            </p>
            <p className="mt-3 text-xs text-[var(--text-muted)]">
              Support: {brand.contact.supportEmail} · {brand.contact.supportPhone}
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-wider text-[var(--accent-champagne)] uppercase">
              Customer Services
            </h2>
            <ul className="mt-3 flex flex-col gap-2 text-sm text-[var(--text-secondary)]">
              <li><Link href="/store" className="hover:text-[var(--text-primary)]">Browse Store</Link></li>
              <li><Link href="/deals" className="hover:text-[var(--text-primary)]">Today&apos;s Deals</Link></li>
              <li><Link href="/repair" className="hover:text-[var(--text-primary)]">Book a Repair</Link></li>
              <li><Link href="/track-repair" className="hover:text-[var(--text-primary)]">Track Repair</Link></li>
              <li><Link href="/exchange" className="hover:text-[var(--text-primary)]">Device Exchange</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-wider text-[var(--accent-champagne)] uppercase">
              Company &amp; Account
            </h2>
            <ul className="mt-3 flex flex-col gap-2 text-sm text-[var(--text-secondary)]">
              <li><Link href="/account" className="hover:text-[var(--text-primary)]">Customer Account Hub</Link></li>
              <li><Link href="/compare" className="hover:text-[var(--text-primary)]">Compare Devices</Link></li>
              <li><Link href="/about" className="hover:text-[var(--text-primary)]">About &amp; Standards</Link></li>
              <li><Link href="/contact" className="hover:text-[var(--text-primary)]">Branches &amp; Contact</Link></li>
              {accountHref === "/admin" || accountHref === "/staff" || accountHref === "/technician" ? (
                <li>
                  <Link href={accountHref} className="font-medium text-[var(--text-primary)] hover:underline">
                    Open Operations Portal
                  </Link>
                </li>
              ) : null}
            </ul>
          </div>
        </div>
        <div className="border-t border-white/[0.06] px-4 py-4 text-center text-xs text-[var(--text-muted)]">
          © {new Date().getFullYear()} {brand.legalName}. Centralized Brand Config Active.
        </div>
      </footer>

      {/* Sticky Bottom Navigation (Mobile App Thumb Bar) + Specialist Contact Bar (Desktop) */}
      <aside
        aria-label="Sticky store contact bar"
        className={cn(
          "fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.1] bg-[#0b101d]/95 shadow-[0_-12px_36px_-12px_rgba(0,0,0,0.85)] backdrop-blur-xl",
          contactMinimized && "md:hidden"
        )}
      >
        {/* Mobile 5-Tab Thumb Navigation + Instant Call & WhatsApp */}
        <div className="grid grid-cols-5 items-center gap-1 px-2 py-1.5 md:hidden">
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
                  active
                    ? "bg-white/[0.08] text-[#fb923c]"
                    : "text-[var(--text-secondary)] hover:text-white"
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{tab.label}</span>
              </Link>
            );
          })}

          <a
            href={telHref}
            className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            <Phone className="h-4 w-4 text-[var(--accent-champagne)]" aria-hidden="true" />
            <span>Call</span>
          </a>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl bg-gradient-to-r from-[#f97316] to-[#ea580c] px-1 text-[11px] font-semibold text-white shadow-[0_4px_14px_-4px_rgba(249,115,22,0.65)]"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>
        </div>

        {/* Desktop Concierge Contact Bar */}
        <div className="mx-auto hidden max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 md:flex lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 rounded-full bg-[#f97316] shadow-[0_0_10px_#f97316]"
            />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                Speak with a {brand.name} Specialist
              </p>
              <p className="truncate text-[11px] text-[var(--text-muted)]">
                Borivali &amp; Dahisar stock check, repair estimates &amp; branch pickup help
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <a
              href={telHref}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.14] bg-white/[0.04] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[#f97316]/50 hover:bg-white/[0.08]"
            >
              <Phone className="h-3.5 w-3.5 text-[#f97316]" aria-hidden="true" />
              <span className="font-mono">{brand.contact.supportPhone}</span>
            </a>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#f97316] to-[#ea580c] px-3 text-xs font-semibold text-white shadow-[0_4px_16px_-4px_rgba(249,115,22,0.55)] transition-all hover:brightness-110"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>WhatsApp</span>
            </a>

            <Link
              href="/contact"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.14] bg-white/[0.04] px-3 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-champagne)]/50 hover:text-[var(--text-primary)]"
            >
              <MapPin className="h-3.5 w-3.5 text-[var(--accent-champagne)]" aria-hidden="true" />
              <span>Branches</span>
            </Link>

            <Link
              href="/repair"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.14] bg-white/[0.04] px-3 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[#f97316]/50 hover:text-[var(--text-primary)]"
            >
              <Wrench className="h-3.5 w-3.5 text-[#fb923c]" aria-hidden="true" />
              <span>Book Repair</span>
            </Link>

            <button
              type="button"
              onClick={() => setContactMinimized(true)}
              aria-label="Minimize contact bar"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-white/[0.08] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      {contactMinimized ? (
        <button
          type="button"
          onClick={() => setContactMinimized(false)}
          aria-label="Open sticky contact bar"
          className="fixed right-4 bottom-4 z-30 hidden items-center gap-2 rounded-full border border-[#f97316]/50 bg-[#121928]/95 px-4 py-2.5 text-xs font-semibold text-[#f8f5ee] shadow-[0_8px_30px_-6px_rgba(249,115,22,0.45)] backdrop-blur-xl transition-transform hover:scale-[1.02] cursor-pointer md:inline-flex"
        >
          <span className="h-2 w-2 rounded-full bg-[#f97316] shadow-[0_0_8px_#f97316]" aria-hidden="true" />
          Need Help? Contact {brand.name}
        </button>
      ) : null}
    </div>
  );
}
