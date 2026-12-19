"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, ShieldAlert } from "lucide-react";
import { defaultBrandConfig, technicianNavItems, type BrandConfig } from "@platform/config";
import { Badge, BrandLogo, cn } from "@platform/ui";
import { NavIcon } from "@/components/nav-icon";
import { BranchSwitcher } from "@/components/branch-switcher";
import type { ViewerContext } from "@/lib/auth/dal";

export function TechnicianShell({
  viewer,
  brand = defaultBrandConfig,
  children,
}: {
  viewer: ViewerContext;
  brand?: BrandConfig;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen flex-col bg-[var(--surface-canvas)] pb-18 text-[var(--text-primary)] md:pb-0">
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--surface-card)]">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-3">
            <Link href="/technician">
              <BrandLogo
                name={brand.name}
                shortMark={brand.shortMark}
                subtitle="Technician Bench"
                size="sm"
              />
            </Link>
            <BranchSwitcher
              branches={viewer.branchMemberships}
              activeBranchId={viewer.activeBranch?.branchId ?? null}
            />
            <Badge variant="outline" className="hidden lg:inline-flex">
              <ShieldAlert className="h-3 w-3 text-[var(--accent-champagne)]" aria-hidden="true" />
              Assigned Jobs Only
            </Badge>
          </div>

          <nav aria-label="Technician navigation" className="hidden items-center gap-1 md:flex">
            {technicianNavItems.map((item) => {
              const active =
                item.href === "/technician"
                  ? pathname === "/technician"
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-[var(--surface-inverse)] text-[var(--text-inverse)]"
                      : "text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]"
                  )}
                >
                  <NavIcon name={item.iconName} className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {viewer.isOrgOwner ? (
              <Link
                href="/admin"
                className="hidden h-9 items-center rounded-lg border border-[var(--border-default)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] lg:inline-flex"
              >
                Admin
              </Link>
            ) : null}
            <Link
              href="/"
              className="hidden h-9 items-center rounded-lg border border-[var(--border-default)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] sm:inline-flex"
            >
              Store
            </Link>
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-default)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 p-4 sm:p-6">{children}</main>

      <nav
        aria-label="Technician mobile navigation"
        className="fixed right-0 bottom-0 left-0 z-40 grid grid-cols-2 border-t border-[var(--border-default)] bg-[var(--surface-card)] md:hidden"
      >
        {technicianNavItems.map((item) => {
          const active =
            item.href === "/technician"
              ? pathname === "/technician"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-h-[56px] flex-col items-center justify-center gap-1 text-xs font-medium",
                active ? "text-[var(--accent-signal)]" : "text-[var(--text-secondary)]"
              )}
            >
              <NavIcon name={item.iconName} className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
