import Link from "next/link";
import { Users } from "lucide-react";
import { formatInrFromPaise } from "@platform/business-logic";
import { requireAdminRouteAccess, viewerHasBranchPermission } from "@/lib/auth/dal";
import { getCustomersDirectory } from "@/features/commerce/queries";
import { getStaffExchangeAndWarrantyDesk } from "@/features/exchange/queries";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  StatCard,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  cn,
} from "@platform/ui";
import { CustomerUpsertModal } from "@/app/staff/customers/customer-modal";
import {
  ExchangeWarrantyDesk,
  type BranchExchangePermissionMap,
} from "@/app/staff/customers/exchange-warranty-desk";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ branchId?: string }>;
}) {
  const viewer = await requireAdminRouteAccess("/admin/customers");
  const sp = await searchParams;
  const branchFilterId = sp.branchId || null;

  const [{ customers, branches }, exchangeDesk] = await Promise.all([
    getCustomersDirectory(branchFilterId),
    getStaffExchangeAndWarrantyDesk(branchFilterId),
  ]);

  const branchPermissions: BranchExchangePermissionMap = {};
  for (const b of branches) {
    branchPermissions[b.id] = {
      canInspect: viewer.isOrgOwner || viewerHasBranchPermission(viewer, b.id, "exchange.inspect"),
      canApprove: viewer.isOrgOwner || viewerHasBranchPermission(viewer, b.id, "exchange.approve"),
      canHandleClaims:
        viewer.isOrgOwner ||
        viewerHasBranchPermission(viewer, b.id, "repairs.intake") ||
        viewerHasBranchPermission(viewer, b.id, "orders.manage"),
    };
  }
  for (const req of exchangeDesk.requests) {
    if (!branchPermissions[req.branchId]) {
      branchPermissions[req.branchId] = {
        canInspect: viewer.isOrgOwner || viewerHasBranchPermission(viewer, req.branchId, "exchange.inspect"),
        canApprove: viewer.isOrgOwner || viewerHasBranchPermission(viewer, req.branchId, "exchange.approve"),
        canHandleClaims:
          viewer.isOrgOwner ||
          viewerHasBranchPermission(viewer, req.branchId, "repairs.intake") ||
          viewerHasBranchPermission(viewer, req.branchId, "orders.manage"),
      };
    }
  }

  const writableBranches = viewer.branchMemberships
    .filter((b) => viewerHasBranchPermission(viewer, b.branchId, "customers.write"))
    .map((b) => ({ id: b.branchId, code: b.branchCode, name: b.branchName }));

  const totalSpendPaise = customers.reduce((sum, c) => {
    const sSum = (c.sales ?? [])
      .filter((s) => s.status !== "refunded" && s.status !== "voided")
      .reduce((x, s) => x + s.total_paise, 0);
    return sum + sSum;
  }, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Customer Directory</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Verified customer profiles, B2B GSTINs, order history, and warranty coverage scoped to your permitted branches.
          </p>
        </div>
        {writableBranches.length > 0 ? (
          <CustomerUpsertModal branches={writableBranches} defaultBranchId={branchFilterId} />
        ) : null}
      </div>

      <Card className="p-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-[var(--text-muted)] uppercase">Branch Filter:</span>
          <Link
            href="/admin/customers"
            className={cn(
              "rounded-lg px-2.5 py-1.5 font-medium",
              !branchFilterId
                ? "bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]"
                : "text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
            )}
          >
            All Accessible
          </Link>
          {branches.map((b) => (
            <Link
              key={b.id}
              href={`/admin/customers?branchId=${b.id}`}
              className={cn(
                "rounded-lg px-2.5 py-1.5 font-medium",
                branchFilterId === b.id
                  ? "bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
              )}
            >
              {b.code}
            </Link>
          ))}
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Customers Listed" value={String(customers.length)} />
        <StatCard
          label="Active Warranties"
          value={String(
            customers.reduce(
              (sum, c) =>
                sum + (c.warranties ?? []).filter((w) => w.status === "active").length,
              0
            )
          )}
        />
        <StatCard label="Tracked Invoice Spend" value={formatInrFromPaise(totalSpendPaise)} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Customers ({customers.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {customers.length === 0 ? (
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="No customers found"
              description="Customer records created via Storefront orders or Branch POS appear here."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Primary Branch</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Orders / Sales</TableHead>
                  <TableHead>Warranties</TableHead>
                  <TableHead className="text-right">Total Spend</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customers.map((c) => {
                  const branch = Array.isArray(c.branches) ? c.branches[0] : c.branches;
                  const totalSpend = (c.sales ?? [])
                    .filter((s) => s.status !== "refunded" && s.status !== "voided")
                    .reduce((sum, s) => sum + s.total_paise, 0);
                  const activeWarranties = (c.warranties ?? []).filter(
                    (w) => w.status === "active"
                  ).length;

                  return (
                    <TableRow key={c.id}>
                      <TableCell>
                        <p className="text-xs font-semibold text-[var(--text-primary)]">
                          {c.full_name}
                        </p>
                        {c.gstin ? (
                          <p className="font-mono text-[11px] text-[var(--text-muted)]">
                            GSTIN: {c.gstin}
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-mono">
                          {branch?.code ?? "ORG"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <p className="font-mono text-xs">{c.phone}</p>
                        {c.email ? (
                          <p className="text-xs text-[var(--text-muted)]">{c.email}</p>
                        ) : null}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {(c.orders ?? []).length} orders · {(c.sales ?? []).length} invoices
                      </TableCell>
                      <TableCell>
                        <Badge variant={activeWarranties > 0 ? "success" : "outline"}>
                          {activeWarranties} active
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-semibold tabular-nums">
                        {formatInrFromPaise(totalSpend)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <ExchangeWarrantyDesk
        requests={exchangeDesk.requests}
        variants={exchangeDesk.variants}
        claims={exchangeDesk.claims}
        branchPermissions={branchPermissions}
      />
    </div>
  );
}
