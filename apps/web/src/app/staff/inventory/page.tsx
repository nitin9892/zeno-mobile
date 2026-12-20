import { Boxes } from "lucide-react";
import { formatInrFromPaise } from "@platform/business-logic";
import { requireStaffRouteAccess, viewerHasBranchPermission } from "@/lib/auth/dal";
import { getInventoryOverview, getTransfersOverview } from "@/features/inventory/queries";
import { transitionTransferAction } from "@/features/inventory/actions";
import {
  Alert,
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
import { AdjustInventoryModal } from "@/app/admin/inventory/adjust-modal";
import { CreateTransferModal } from "@/app/admin/transfers/transfer-modal";

export const dynamic = "force-dynamic";

export default async function StaffInventoryPage() {
  const viewer = await requireStaffRouteAccess("inventory");
  const activeBranch = viewer.activeBranch;

  if (!activeBranch) {
    return (
      <Alert variant="warning" title="No Active Branch">
        You are not assigned to an active branch.
      </Alert>
    );
  }

  const [{ balances, units }, { transfers, branches, variants, inStockUnits }] = await Promise.all([
    getInventoryOverview(activeBranch.branchId),
    getTransfersOverview(activeBranch.branchId),
  ]);

  const branchCodeMap = new Map(branches.map((b) => [b.id, b.code]));
  const canAdjust = viewerHasBranchPermission(viewer, activeBranch.branchId, "inventory.adjust");
  const canRequestTransfer = viewerHasBranchPermission(
    viewer,
    activeBranch.branchId,
    "transfers.request"
  );
  const canExecuteTransfers = viewerHasBranchPermission(
    viewer,
    activeBranch.branchId,
    "transfers.execute"
  );

  const adjustableBranches = branches.filter((b) =>
    viewerHasBranchPermission(viewer, b.id, "inventory.adjust")
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {activeBranch.branchName} — Branch Inventory
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Live stock balances, units in custody, and branch transfer dispatch/receipts.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canAdjust && adjustableBranches.length > 0 ? (
            <AdjustInventoryModal branches={adjustableBranches} variants={variants} />
          ) : null}
          {canRequestTransfer && branches.length >= 2 ? (
            <CreateTransferModal
              branches={branches}
              variants={variants}
              inStockUnits={inStockUnits}
            />
          ) : null}
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Stock at {activeBranch.branchCode}</h2>
        {balances.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Model / SKU</TableHead>
                <TableHead>On Hand</TableHead>
                <TableHead>Available</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {balances.map((bal) => {
                const variant = Array.isArray(bal.product_variants)
                  ? bal.product_variants[0]
                  : bal.product_variants;
                const product = variant
                  ? Array.isArray(variant.products)
                    ? variant.products[0]
                    : variant.products
                  : null;
                return (
                  <TableRow key={bal.id}>
                    <TableCell>
                      <p className="font-medium">{product?.name}</p>
                      <p className="font-mono text-xs text-[var(--text-muted)]">{variant?.sku}</p>
                    </TableCell>
                    <TableCell className="font-mono tabular-nums">{bal.on_hand_qty}</TableCell>
                    <TableCell className="font-mono font-semibold tabular-nums">
                      {bal.on_hand_qty - bal.reserved_qty}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        ) : (
          <EmptyState
            icon={<Boxes className="h-5 w-5" />}
            title="No stock balances at this branch"
            description="Stock added via Phones or Purchase Orders appears here."
          />
        )}
      </section>

      {units.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Serialized Units at {activeBranch.branchCode}</h2>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Unit Code</TableHead>
                <TableHead>Model</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {units.map((u) => {
                const variant = Array.isArray(u.product_variants)
                  ? u.product_variants[0]
                  : u.product_variants;
                const product = variant
                  ? Array.isArray(variant.products)
                    ? variant.products[0]
                    : variant.products
                  : null;
                return (
                  <TableRow key={u.id}>
                    <TableCell className="font-mono text-xs font-semibold">{u.unit_code}</TableCell>
                    <TableCell className="text-xs">
                      {product?.name} · {variant?.title}
                    </TableCell>
                    <TableCell className="font-mono text-xs font-semibold tabular-nums">
                      {formatInrFromPaise(
                        u.selling_price_paise ?? variant?.selling_price_paise ?? 0
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={u.status === "in_stock" ? "success" : "warning"}>
                        {u.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </section>
      ) : null}

      {transfers.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Branch Transfers</h2>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Route</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transfers.map((trf) => (
                <TableRow key={trf.id}>
                  <TableCell className="font-mono text-xs font-semibold">{trf.transfer_code}</TableCell>
                  <TableCell className="font-mono text-xs">
                    {branchCodeMap.get(trf.from_branch_id)} &rarr; {branchCodeMap.get(trf.to_branch_id)}
                  </TableCell>
                  <TableCell>
                    <Badge variant="champagne">{trf.status}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {canExecuteTransfers &&
                    trf.status === "approved" &&
                    trf.from_branch_id === activeBranch.branchId ? (
                      <form action={transitionTransferAction.bind(null, trf.id, "dispatch")}>
                        <Button type="submit" variant="signal" size="sm">Dispatch</Button>
                      </form>
                    ) : null}
                    {canExecuteTransfers &&
                    trf.status === "in_transit" &&
                    trf.to_branch_id === activeBranch.branchId ? (
                      <form action={transitionTransferAction.bind(null, trf.id, "receive")}>
                        <Button type="submit" variant="champagne" size="sm">Receive</Button>
                      </form>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      ) : null}
    </div>
  );
}
