"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import {
  canAccessStaffRoute,
  staffHrefToRouteKey,
} from "@platform/business-logic";
import { defaultBrandConfig, staffNavItems, type BrandConfig } from "@platform/config";
import { BrandLogo, cn } from "@platform/ui";
import { NavIcon } from "@/components/nav-icon";
import { BranchSwitcher } from "@/components/branch-switcher";
import type { ViewerContext } from "@/lib/auth/dal";

export function StaffShell({
  viewer,
  brand = defaultBrandConfig,
  children,
}: {
  viewer: ViewerContext;
  brand?: BrandConfig;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const visibleNavItems = React.useMemo(() => {
    const active = viewer.activeBranch;
    return staffNavItems.filter((item) => {
      const routeKey = staffHrefToRouteKey(item.href);
      if (!routeKey) return false;
      return canAccessStaffRoute(
        {
          isOrgOwner: viewer.isOrgOwner,
          role: active?.role ?? viewer.orgRole,
          permissions: active?.permissions ?? [],
        },
        routeKey
      );
    });
  }, [viewer]);

  const canEnterAdmin =
    viewer.isOrgOwner ||
    viewer.orgRole === "branch_manager" ||
    viewer.orgRole === "accountant" ||
    viewer.branchMemberships.some(
      (b) => b.role === "branch_manager" || b.role === "accountant"
    );

  return (
    <div className="flex min-h-screen flex-col bg-[var(--surface-canvas)] pb-20 text-[var(--text-primary)] md:pb-0">
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--surface-card)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-3">
            <Link href="/staff">
              <BrandLogo
                name={brand.name}
                shortMark={brand.shortMark}
                subtitle="Staff Ops"
                size="sm"
              />
            </Link>
            <BranchSwitcher
              branches={viewer.branchMemberships}
              activeBranchId={viewer.activeBranch?.branchId ?? null}
            />
          </div>

          <nav aria-label="Staff desktop navigation" className="hidden items-center gap-1 md:flex">
            {visibleNavItems.map((item) => {
              const active =
                item.href === "/staff"
                  ? pathname === "/staff"
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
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
            {canEnterAdmin ? (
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

      <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">{children}</main>

      <nav
        aria-label="Staff mobile navigation"
        className="fixed right-0 bottom-0 left-0 z-40 flex border-t border-[var(--border-default)] bg-[var(--surface-card)] md:hidden"
      >
        {visibleNavItems.map((item) => {
          const active =
            item.href === "/staff"
              ? pathname === "/staff"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-h-[56px] flex-1 flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium",
                active ? "text-[var(--accent-signal)]" : "text-[var(--text-secondary)]"
              )}
            >
              <NavIcon name={item.iconName} className="h-4 w-4" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
