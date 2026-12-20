"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ShoppingBag, User, X } from "lucide-react";
import { defaultBrandConfig, storefrontNavItems, type BrandConfig } from "@platform/config";
import { Badge, BrandLogo, cn } from "@platform/ui";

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

  function toggleMobileMenu() {
    setOpenMobilePath((prev) => (prev === pathname ? null : pathname));
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--surface-canvas)] text-[var(--text-primary)]">
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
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
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-[var(--surface-ivory)] text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)] hover:bg-[var(--surface-ivory)]/60 hover:text-[var(--text-primary)]"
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
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--surface-card)] px-3 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-champagne)]"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Cart</span>
              {cartCount > 0 ? (
                <Badge variant="signal" className="px-1.5 py-0 text-[10px] font-mono">
                  {cartCount}
                </Badge>
              ) : null}
            </Link>

            <Link
              href={accountHref}
              className="hidden h-10 items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-3.5 text-sm font-medium text-[var(--accent-primary-fg)] transition-opacity hover:opacity-90 sm:inline-flex"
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

      <footer className="border-t border-[var(--border-subtle)] bg-[var(--surface-ivory)]/60">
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
            <h2 className="text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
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
            <h2 className="text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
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
        <div className="border-t border-[var(--border-subtle)] px-4 py-4 text-center text-xs text-[var(--text-muted)]">
          © {new Date().getFullYear()} {brand.legalName}. Centralized Brand Config Active.
        </div>
      </footer>
    </div>
  );
}
