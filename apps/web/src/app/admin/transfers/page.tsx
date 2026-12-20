import { ArrowLeftRight } from "lucide-react";
import { requireAdminRouteAccess, viewerHasBranchPermission } from "@/lib/auth/dal";
import { getTransfersOverview } from "@/features/inventory/queries";
import { transitionTransferAction } from "@/features/inventory/actions";
import {
  Badge,
  Button,
  EmptyState,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@platform/ui";
import { CreateTransferModal } from "./transfer-modal";

export default async function AdminTransfersPage() {
  const viewer = await requireAdminRouteAccess("/admin/transfers");
  const { transfers, branches, variants, inStockUnits } = await getTransfersOverview();
  const branchCodeMap = new Map(branches.map((b) => [b.id, b.code]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Inter-Branch Stock Transfers</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Approve, dispatch, and receive physical units and stock balances across branches atomically.
          </p>
        </div>
        <CreateTransferModal
          branches={branches}
          variants={variants}
          inStockUnits={inStockUnits}
        />
      </div>

      {transfers.length > 0 ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Route</TableHead>
              <TableHead>Items</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Workflow Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transfers.map((trf) => {
              const canApprove =
                viewerHasBranchPermission(viewer, trf.from_branch_id, "transfers.approve") ||
                viewerHasBranchPermission(viewer, trf.to_branch_id, "transfers.approve");
              const canDispatch = viewerHasBranchPermission(
                viewer,
                trf.from_branch_id,
                "transfers.execute"
              );
              const canReceive = viewerHasBranchPermission(
                viewer,
                trf.to_branch_id,
                "transfers.execute"
              );

              return (
                <TableRow key={trf.id}>
                  <TableCell className="font-mono text-xs font-semibold">
                    {trf.transfer_code}
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {branchCodeMap.get(trf.from_branch_id) ?? "SRC"} &rarr;{" "}
                    {branchCodeMap.get(trf.to_branch_id) ?? "DST"}
                  </TableCell>
                  <TableCell className="text-xs">
                    {(trf.stock_transfer_items ?? []).map((item) => {
                      const variant = Array.isArray(item.product_variants)
                        ? item.product_variants[0]
                        : item.product_variants;
                      const unit = Array.isArray(item.device_units)
                        ? item.device_units[0]
                        : item.device_units;
                      return (
                        <div key={item.id} className="font-mono">
                          {variant?.sku} × {item.quantity}{" "}
                          {unit?.unit_code ? `(${unit.unit_code})` : ""}
                        </div>
                      );
                    })}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        trf.status === "received"
                          ? "success"
                          : trf.status === "rejected" || trf.status === "cancelled"
                          ? "danger"
                          : "champagne"
                      }
                    >
                      {trf.status.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      {trf.status === "requested" && canApprove ? (
                        <>
                          <form action={transitionTransferAction.bind(null, trf.id, "approve")}>
                            <Button type="submit" variant="primary" size="sm">Approve</Button>
                          </form>
                          <form action={transitionTransferAction.bind(null, trf.id, "reject")}>
                            <Button type="submit" variant="outline" size="sm">Reject</Button>
                          </form>
                        </>
                      ) : null}
                      {trf.status === "approved" && canDispatch ? (
                        <form action={transitionTransferAction.bind(null, trf.id, "dispatch")}>
                          <Button type="submit" variant="signal" size="sm">Dispatch</Button>
                        </form>
                      ) : null}
                      {trf.status === "in_transit" && canReceive ? (
                        <form action={transitionTransferAction.bind(null, trf.id, "receive")}>
                          <Button type="submit" variant="champagne" size="sm">Confirm Receipt</Button>
                        </form>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      ) : (
        <EmptyState
          icon={<ArrowLeftRight className="h-5 w-5" />}
          title="No stock transfers yet"
          description="Request a transfer above to move stock between branches."
        />
      )}
    </div>
  );
}
