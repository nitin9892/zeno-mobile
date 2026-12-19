import Link from "next/link";
import { Boxes, FileText, Receipt, ShoppingBag, Users } from "lucide-react";
import { formatInrFromPaise } from "@platform/business-logic";
import { requirePortalAccess } from "@/lib/auth/dal";
import { getStaffBranchDashboardData } from "@/features/workforce/queries";
import {
  Alert,
  Badge,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  StatCard,
  buttonVariants,
} from "@platform/ui";

export const dynamic = "force-dynamic";

export default async function StaffDashboardPage() {
  const viewer = await requirePortalAccess("staff");
  const activeBranch = viewer.activeBranch;

  const stats = activeBranch
    ? await getStaffBranchDashboardData(activeBranch.branchId)
    : null;

  const actions = [
    {
      label: "Point of Sale (POS)",
      href: "/staff/sales",
      desc: "Bill serialized handsets or accessories with split payments",
      icon: Receipt,
    },
    {
      label: "Branch Orders",
      href: "/staff/orders",
      desc: "Fulfill pickups, courier dispatches, and tax invoices",
      icon: ShoppingBag,
    },
    {
      label: "Branch Customers",
      href: "/staff/customers",
      desc: "Lookup customer history, GSTIN, and warranty status",
      icon: Users,
    },
    {
      label: "Branch Inventory",
      href: "/staff/inventory",
      desc: "Inspect on-hand stock, IMEIs, and transfers",
      icon: Boxes,
    },
    {
      label: "Repairs & Quotations",
      href: "/staff/quotations",
      desc: "Device check-in, tech assignments, quotes, QC, and handover",
      icon: FileText,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Branch Operations — {activeBranch?.branchName ?? "Workspace"}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Active Role:{" "}
            <strong className="capitalize">
              {activeBranch?.role.replace(/_/g, " ") ?? viewer.orgRole ?? "Staff"}
            </strong>{" "}
            · Enforced strictly via branch-aware RLS &amp; explicit overrides.
          </p>
        </div>

        {stats?.branch ? (
          <div className="flex flex-wrap gap-1.5">
            {stats.branch.supports_retail ? <Badge variant="success">Retail</Badge> : null}
            {stats.branch.supports_repairs ? <Badge variant="champagne">Repairs</Badge> : null}
            {stats.branch.supports_buyback ? <Badge variant="neutral">Buyback</Badge> : null}
            {stats.branch.supports_pickup ? <Badge variant="outline">Pickup</Badge> : null}
            {stats.branch.supports_pan_india_shipping ? (
              <Badge variant="signal">Pan-India Dispatch</Badge>
            ) : null}
          </div>
        ) : null}
      </div>

      {!activeBranch ? (
        <Alert variant="warning">
          No active branch membership found. Contact your Owner or Branch Manager.
        </Alert>
      ) : stats ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="POS Sales Today"
            value={formatInrFromPaise(stats.totalSalesTodayPaise)}
            hint={`${stats.salesTodayCount} completed invoice(s)`}
          />
          <StatCard label="Open Branch Orders" value={String(stats.openOrdersCount)} />
          <StatCard label="Open Repair Tickets" value={String(stats.openRepairsCount)} />
          <StatCard label="Low-Stock Alerts" value={String(stats.lowStockCount)} />
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {actions.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.href}>
              <CardHeader>
                <Icon className="h-5 w-5 text-[var(--accent-champagne)]" aria-hidden="true" />
                <CardTitle className="mt-2">{item.label}</CardTitle>
                <CardDescription>{item.desc}</CardDescription>
                <div className="pt-3">
                  <Link href={item.href} className={buttonVariants({ variant: "outline", size: "lg" })}>
                    Open Workspace
                  </Link>
                </div>
              </CardHeader>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
