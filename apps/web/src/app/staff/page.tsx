import Link from "next/link";
import { Boxes, FileText, Lock, Receipt, ShoppingBag, Smartphone, Users } from "lucide-react";
import {
  canAccessStaffRoute,
  detectActiveWorkModules,
  formatInrFromPaise,
  WORK_MODULE_DEFINITIONS,
} from "@platform/business-logic";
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

  const permCtx = {
    isOrgOwner: viewer.isOrgOwner,
    role: activeBranch?.role ?? viewer.orgRole,
    permissions: activeBranch?.permissions ?? [],
  };

  const allowPhones = canAccessStaffRoute(permCtx, "phones");
  const allowSales = canAccessStaffRoute(permCtx, "sales");
  const allowOrders = canAccessStaffRoute(permCtx, "orders");
  const allowCustomers = canAccessStaffRoute(permCtx, "customers");
  const allowInventory = canAccessStaffRoute(permCtx, "inventory");
  const allowRepairs = canAccessStaffRoute(permCtx, "quotations");

  const stats = activeBranch
    ? await getStaffBranchDashboardData(activeBranch.branchId, {
        includePos: allowSales,
        includeOrders: allowOrders,
        includeRepairs: allowRepairs,
        includeInventory: allowInventory,
      })
    : null;

  const activeWorkLabels = activeBranch
    ? detectActiveWorkModules(activeBranch.role, activeBranch.permissions)
        .map((id) => WORK_MODULE_DEFINITIONS.find((m) => m.id === id)?.label)
        .filter((x): x is string => Boolean(x))
    : [];

  const allActions = [
    {
      show: allowPhones,
      label: "Add & Manage Phones",
      href: "/staff/phones",
      desc: "Upload phone photos, price, specs & publish live to Store",
      icon: Smartphone,
    },
    {
      show: allowSales,
      label: "Point of Sale (POS)",
      href: "/staff/sales",
      desc: "Bill walk-in phones or accessories with split payments",
      icon: Receipt,
    },
    {
      show: allowOrders,
      label: "Branch Orders",
      href: "/staff/orders",
      desc: "Pack deliveries, assign AWBs, and release Store Collect pickups",
      icon: ShoppingBag,
    },
    {
      show: allowCustomers,
      label: "Customers & Exchange",
      href: "/staff/customers",
      desc: "Customer lookup, old phone exchange & warranty status",
      icon: Users,
    },
    {
      show: allowInventory,
      label: "Stock & Transfers",
      href: "/staff/inventory",
      desc: "Adjust branch stock qty and transfer stock between shops",
      icon: Boxes,
    },
    {
      show: allowRepairs,
      label: "Repairs & Quotations",
      href: "/staff/quotations",
      desc: "Repair check-in, technician assign, quotes, QC & handover",
      icon: FileText,
    },
  ].filter((a) => a.show);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {activeBranch?.branchName ?? "Branch Workspace"}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Role:{" "}
            <strong className="capitalize">
              {activeBranch?.role.replace(/_/g, " ") ?? viewer.orgRole ?? "Staff"}
            </strong>{" "}
            · Showing only workspaces assigned to your account.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {activeWorkLabels.map((lbl) => (
            <Badge key={lbl} variant="champagne">
              {lbl}
            </Badge>
          ))}
          {!viewer.isOrgOwner ? (
            <Badge variant="outline" className="gap-1">
              <Lock className="h-3 w-3" aria-hidden="true" />
              Work-Scoped
            </Badge>
          ) : null}
        </div>
      </div>

      {!activeBranch ? (
        <Alert variant="warning">
          No active shop assignment found. Ask the Owner to assign your shop work scope.
        </Alert>
      ) : allActions.length === 0 ? (
        <Alert variant="warning">
          No work modules are currently enabled for your login at {activeBranch.branchName}. Ask the Owner to enable your work scope in Staff settings.
        </Alert>
      ) : (
        <>
          {stats ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {allowSales ? (
                <StatCard
                  label="POS Sales Today"
                  value={formatInrFromPaise(stats.totalSalesTodayPaise)}
                  hint={`${stats.salesTodayCount} completed invoice(s)`}
                />
              ) : null}
              {allowOrders ? (
                <StatCard label="Open Branch Orders" value={String(stats.openOrdersCount)} />
              ) : null}
              {allowRepairs ? (
                <StatCard label="Open Repair Tickets" value={String(stats.openRepairsCount)} />
              ) : null}
              {allowInventory ? (
                <StatCard label="Low-Stock Alerts" value={String(stats.lowStockCount)} />
              ) : null}
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {allActions.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.href}>
                  <CardHeader>
                    <Icon className="h-5 w-5 text-[var(--accent-champagne)]" aria-hidden="true" />
                    <CardTitle className="mt-2">{item.label}</CardTitle>
                    <CardDescription>{item.desc}</CardDescription>
                    <div className="pt-3">
                      <Link
                        href={item.href}
                        className={buttonVariants({ variant: "signal", size: "lg" })}
                      >
                        Open {item.label}
                      </Link>
                    </div>
                  </CardHeader>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
