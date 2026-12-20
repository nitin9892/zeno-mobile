"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CreditCard, Sliders, Truck } from "lucide-react";
import { cn } from "@platform/ui";

const TABS = [
  { href: "/admin/settings", label: "Brand & Policies", icon: Sliders, exact: true },
  { href: "/admin/settings/payments", label: "Payment Gateways", icon: CreditCard, exact: false },
  { href: "/admin/settings/couriers", label: "Courier Partners", icon: Truck, exact: false },
];

export function SettingsTabsNav() {
  const pathname = usePathname();

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-subtle)] pb-3">
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const active = tab.exact
          ? pathname === tab.href
          : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-colors",
              active
                ? "border-[var(--accent-champagne)] bg-[var(--surface-ivory)] text-[var(--text-primary)]"
                : "border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:border-[var(--accent-champagne)] hover:text-[var(--text-primary)]"
            )}
          >
            <Icon
              className={cn(
                "h-4 w-4",
                active ? "text-[var(--accent-signal)]" : "text-[var(--accent-champagne)]"
              )}
              aria-hidden="true"
            />
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
