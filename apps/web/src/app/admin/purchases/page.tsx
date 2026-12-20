import { Truck } from "lucide-react";
import { formatInrFromPaise } from "@platform/business-logic";
import { requireAdminRouteAccess } from "@/lib/auth/dal";
import { getProcurementOverview } from "@/features/inventory/queries";
import {
  Badge,
  EmptyState,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@platform/ui";
import { ProcurementControls, ReceivePoItemModal } from "./procurement-modals";

export default async function AdminPurchasesPage() {
  await requireAdminRouteAccess("/admin/purchases");
  const { suppliers, purchaseOrders, branches, variants } = await getProcurementOverview();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Suppliers &amp; Purchase Orders</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Record vendor purchases and receive physical units with IMEI isolation and immutable stock movements.
          </p>
        </div>
        <ProcurementControls suppliers={suppliers} branches={branches} variants={variants} />
      </div>

      {purchaseOrders.length > 0 ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>PO Number</TableHead>
              <TableHead>Branch / Supplier</TableHead>
              <TableHead>Line Items</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Receive</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {purchaseOrders.map((po) => {
              const branch = Array.isArray(po.branches) ? po.branches[0] : po.branches;
              const supplier = Array.isArray(po.suppliers) ? po.suppliers[0] : po.suppliers;
              const items = po.purchase_items ?? [];
              return (
                <TableRow key={po.id}>
                  <TableCell className="font-mono text-xs font-semibold">{po.po_number}</TableCell>
                  <TableCell className="text-xs">
                    <p className="font-medium text-[var(--text-primary)]">{supplier?.name}</p>
                    <p className="text-[var(--text-muted)]">Destination: {branch?.code}</p>
                  </TableCell>
                  <TableCell className="space-y-1 text-xs">
                    {items.map((item) => {
                      const variant = Array.isArray(item.product_variants)
                        ? item.product_variants[0]
                        : item.product_variants;
                      return (
                        <div key={item.id} className="font-mono">
                          {variant?.sku}: {item.received_qty}/{item.ordered_qty} @{" "}
                          {formatInrFromPaise(item.unit_cost_paise)}
                        </div>
                      );
                    })}
                  </TableCell>
                  <TableCell>
                    <Badge variant={po.status === "received" ? "success" : "champagne"}>
                      {po.status.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex flex-col items-end gap-1.5">
                      {items
                        .filter((i) => i.received_qty < i.ordered_qty)
                        .map((item) => {
                          const variant = Array.isArray(item.product_variants)
                            ? item.product_variants[0]
                            : item.product_variants;
                          return (
                            <ReceivePoItemModal
                              key={item.id}
                              itemId={item.id}
                              sku={variant?.sku ?? "SKU"}
                              isSerialized={Boolean(variant?.is_serialized)}
                              remainingQty={item.ordered_qty - item.received_qty}
                            />
                          );
                        })}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      ) : (
        <EmptyState
          icon={<Truck className="h-5 w-5" />}
          title="No purchase orders yet"
          description="Create a purchase order above to procure stock for any branch."
        />
      )}
    </div>
  );
}
