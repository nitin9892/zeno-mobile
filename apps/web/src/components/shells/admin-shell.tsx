"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ExternalLink, Lock, LogOut, Menu, Moon, Sun, X } from "lucide-react";
import { canAccessAdminRoute } from "@platform/business-logic";
import { adminNavGroups, defaultBrandConfig, type BrandConfig } from "@platform/config";
import { Badge, BrandLogo, cn } from "@platform/ui";
import { NavIcon } from "@/components/nav-icon";
import { BranchSwitcher } from "@/components/branch-switcher";
import type { ViewerContext } from "@/lib/auth/dal";

const STORAGE_KEY = "platform-admin-theme";
const THEME_EVENT = "platform-admin-theme-change";

function subscribeAdminTheme(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(THEME_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(THEME_EVENT, callback);
  };
}

function getAdminThemeSnapshot(): "dark" | "admin-light" {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === "admin-light" ? "admin-light" : "dark";
  } catch {
    return "dark";
  }
}

function getAdminThemeServerSnapshot(): "dark" | "admin-light" {
  return "dark";
}

export function AdminShell({
  viewer,
  brand = defaultBrandConfig,
  children,
}: {
  viewer: ViewerContext;
  brand?: BrandConfig;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const theme = React.useSyncExternalStore(
    subscribeAdminTheme,
    getAdminThemeSnapshot,
    getAdminThemeServerSnapshot
  );
  const [openSidebarPath, setOpenSidebarPath] = React.useState<string | null>(null);
  const sidebarOpen = openSidebarPath === pathname;

  function setSidebarOpen(open: boolean) {
    setOpenSidebarPath(open ? pathname : null);
  }

  function toggleTheme() {
    const next = theme === "dark" ? "admin-light" : "dark";
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
      window.dispatchEvent(new Event(THEME_EVENT));
    } catch {
      // Ignore storage failures
    }
  }

  const filteredNavGroups = React.useMemo(() => {
    const allPerms = viewer.branchMemberships.flatMap((b) => b.permissions);
    return adminNavGroups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) =>
          canAccessAdminRoute(
            { isOrgOwner: viewer.isOrgOwner, allPermissionsAcrossBranches: allPerms },
            item.href
          )
        ),
      }))
      .filter((group) => group.items.length > 0);
  }, [viewer]);

  const canOpenStaff =
    viewer.isOrgOwner ||
    viewer.branchMemberships.some((b) =>
      ["branch_manager", "sales_executive", "inventory_manager"].includes(b.role)
    );

  const canOpenTech =
    viewer.isOrgOwner ||
    viewer.branchMemberships.some((b) => ["branch_manager", "technician"].includes(b.role));

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-[var(--border-subtle)] px-5">
        <Link href="/admin">
          <BrandLogo
            name={brand.name}
            shortMark={brand.shortMark}
            subtitle="Executive Control"
            size="sm"
          />
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-muted)] lg:hidden cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav aria-label="Admin navigation" className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {filteredNavGroups.map((group) => (
          <div key={group.title}>
            <p className="px-3 text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
              {group.title}
            </p>
            <div className="mt-2 space-y-0.5">
              {group.items.map((item) => {
                const active =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      active
                        ? "border-l-2 border-[var(--accent-champagne)] bg-[var(--surface-elevated)] text-[var(--text-primary)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]/70 hover:text-[var(--text-primary)]"
                    )}
                  >
                    <NavIcon
                      name={item.iconName}
                      className={cn(
                        "h-4 w-4 shrink-0",
                        active ? "text-[var(--accent-champagne)]" : "text-[var(--text-muted)]"
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="space-y-2 border-t border-[var(--border-subtle)] p-4">
        <p className="truncate text-xs text-[var(--text-muted)]">
          {viewer.fullName || viewer.email}
        </p>
        <Link
          href="/"
          className="flex items-center justify-between rounded-lg border border-[var(--border-default)] bg-[var(--surface-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <span>View Storefront</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );

  return (
    <div
      data-theme={theme}
      className="flex min-h-screen bg-[var(--surface-canvas)] text-[var(--text-primary)]"
    >
      <aside className="hidden w-64 shrink-0 border-r border-[var(--border-subtle)] bg-[var(--surface-card)] lg:block">
        {sidebarContent}
      </aside>

      {sidebarOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 border-r border-[var(--border-subtle)] bg-[var(--surface-card)]">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)]/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin navigation"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--surface-card)] lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <BranchSwitcher
              branches={viewer.branchMemberships}
              activeBranchId={viewer.activeBranch?.branchId ?? null}
            />
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="success" className="hidden gap-1 xl:inline-flex">
              <Lock className="h-3 w-3" aria-hidden="true" />
              Role-Locked
            </Badge>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--surface-card)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {theme === "dark" ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-[var(--accent-champagne)]" />
                  <span className="hidden sm:inline">Light Mode</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-[var(--accent-champagne)]" />
                  <span className="hidden sm:inline">Dark Mode</span>
                </>
              )}
            </button>
            {canOpenStaff ? (
              <Link
                href="/staff"
                className="hidden h-9 items-center rounded-lg border border-[var(--border-default)] bg-[var(--surface-card)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] sm:inline-flex"
              >
                Staff Portal
              </Link>
            ) : null}
            {canOpenTech ? (
              <Link
                href="/technician"
                className="hidden h-9 items-center rounded-lg border border-[var(--border-default)] bg-[var(--surface-card)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] md:inline-flex"
              >
                Tech Bench
              </Link>
            ) : null}
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                aria-label="Lock and sign out of Admin"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--surface-card)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Lock &amp; Sign Out</span>
              </button>
            </form>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
