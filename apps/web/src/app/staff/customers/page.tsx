import { Users } from "lucide-react";
import { formatInrFromPaise } from "@platform/business-logic";
import { requirePortalAccess, viewerHasBranchPermission } from "@/lib/auth/dal";
import { getCustomersDirectory } from "@/features/commerce/queries";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@platform/ui";
import { CustomerUpsertModal } from "./customer-modal";

export const dynamic = "force-dynamic";

export default async function StaffCustomersPage() {
  const viewer = await requirePortalAccess("staff");
  const activeBranch = viewer.activeBranch;
  const activeBranchId = activeBranch?.branchId ?? null;

  const { customers } = await getCustomersDirectory(activeBranchId);
  const canWrite = activeBranchId
    ? viewerHasBranchPermission(viewer, activeBranchId, "customers.write")
    : false;

  const writableBranches = viewer.branchMemberships
    .filter((b) => viewerHasBranchPermission(viewer, b.branchId, "customers.write"))
    .map((b) => ({ id: b.branchId, code: b.branchCode, name: b.branchName }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Branch Customers</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Customer profiles, purchase volume, and active warranty coverage for {activeBranch?.branchName ?? "assigned branches"}.
          </p>
        </div>
        {canWrite && writableBranches.length > 0 ? (
          <CustomerUpsertModal branches={writableBranches} defaultBranchId={activeBranchId} />
        ) : null}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Customers ({customers.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {customers.length === 0 ? (
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="No customers recorded at this branch"
              description="Walk-in POS sales, online pickups, and manual profiles appear here."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Orders / Sales</TableHead>
                  <TableHead>Warranties</TableHead>
                  <TableHead className="text-right">Lifetime Spend</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customers.map((c) => {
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
    </div>
  );
}
