"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MapPin } from "lucide-react";
import { defaultBrandConfig, staffNavItems } from "@platform/config";
import { Badge, BrandLogo, cn } from "@platform/ui";
import { NavIcon } from "@/components/nav-icon";

export function StaffShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen flex-col bg-[var(--surface-canvas)] pb-20 text-[var(--text-primary)] md:pb-0">
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--surface-card)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-3">
            <Link href="/staff">
              <BrandLogo
                name={defaultBrandConfig.name}
                shortMark={defaultBrandConfig.shortMark}
                subtitle="Staff Ops"
                size="sm"
              />
            </Link>
            <Badge variant="champagne" className="hidden sm:inline-flex">
              <MapPin className="h-3 w-3" aria-hidden="true" />
              Branch Scoped
            </Badge>
          </div>

          <nav aria-label="Staff desktop navigation" className="hidden items-center gap-1 md:flex">
            {staffNavItems.map((item) => {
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

          <Link
            href="/"
            className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            Storefront
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">{children}</main>

      <nav
        aria-label="Staff mobile navigation"
        className="fixed right-0 bottom-0 left-0 z-40 grid grid-cols-6 border-t border-[var(--border-default)] bg-[var(--surface-card)] md:hidden"
      >
        {staffNavItems.map((item) => {
          const active =
            item.href === "/staff"
              ? pathname === "/staff"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium",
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
