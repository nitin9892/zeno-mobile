import Link from "next/link";
import { formatInrFromPaise } from "@platform/business-logic";
import type { FulfillmentType, OrderStatus, PaymentStatus } from "@platform/types";
import { requireAdminRouteAccess, viewerHasBranchPermission } from "@/lib/auth/dal";
import { getOrdersDirectory } from "@/features/commerce/queries";
import { getActiveCourierDirectoryOptions } from "@/features/settings/queries";
import { Card, StatCard, cn } from "@platform/ui";
import {
  OrderFulfillmentPanel,
  type OrderListRow,
} from "@/components/commerce/order-fulfillment-panel";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ branchId?: string }>;
}) {
  const viewer = await requireAdminRouteAccess("/admin/orders");
  const sp = await searchParams;
  const branchFilterId = sp.branchId || null;

  const [{ orders, branches }, courierOptions] = await Promise.all([
    getOrdersDirectory(branchFilterId),
    getActiveCourierDirectoryOptions(),
  ]);

  const canManage = branchFilterId
    ? viewerHasBranchPermission(viewer, branchFilterId, "orders.manage")
    : viewer.isOrgOwner || viewer.branchMemberships.some((b) => b.permissions.includes("orders.manage"));

  const rows: OrderListRow[] = orders.map((o) => {
    const branch = Array.isArray(o.branches) ? o.branches[0] : o.branches;
    const customer = Array.isArray(o.customers) ? o.customers[0] : o.customers;
    const addr = o.shipping_address as { city?: string } | null;
    const itemsSummary = (o.order_items ?? [])
      .map((i) => `${i.title_snapshot} ×${i.quantity}`)
      .join(", ");

    return {
      id: o.id,
      branchId: o.branch_id,
      branchCode: branch?.code ?? "",
      branchName: branch?.name ?? "",
      orderNumber: o.order_number,
      customerName: customer?.full_name ?? "Customer",
      customerPhone: customer?.phone ?? "",
      fulfillmentType: o.fulfillment_type as FulfillmentType,
      status: o.status as OrderStatus,
      paymentStatus: o.payment_status as PaymentStatus,
      paymentMethod: o.payment_method,
      courierName: o.courier_name,
      trackingAwb: o.tracking_awb,
      totalPaise: o.total_paise,
      taxPaise: o.tax_paise,
      placedAt: o.placed_at,
      itemsSummary,
      shippingCity: addr?.city ?? null,
      surpriseGiftIncluded: Boolean(o.surprise_gift_included),
      surpriseGiftNote: o.surprise_gift_note ?? null,
    };
  });

  const openOrders = rows.filter((r) => !["delivered", "cancelled", "refunded"].includes(r.status)).length;
  const orderValuePaise = rows
    .filter((r) => r.status !== "cancelled")
    .reduce((sum, r) => sum + r.totalPaise, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Online &amp; Pickup Orders</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Track reservations, Pan-India courier AWBs, pickup releases, and invoice generation across branches.
          </p>
        </div>
      </div>

      <Card className="p-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-[var(--text-muted)] uppercase">Branch Filter:</span>
          <Link
            href="/admin/orders"
            className={cn(
              "rounded-lg px-2.5 py-1.5 font-medium",
              !branchFilterId ? "bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]" : "text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
            )}
          >
            All Accessible
          </Link>
          {branches.map((b) => (
            <Link
              key={b.id}
              href={`/admin/orders?branchId=${b.id}`}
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
        <StatCard label="Orders Listed" value={String(rows.length)} />
        <StatCard label="Open Fulfillment" value={String(openOrders)} />
        <StatCard label="Gross Order Value" value={formatInrFromPaise(orderValuePaise)} />
      </div>

      <OrderFulfillmentPanel orders={rows} canManage={canManage} courierOptions={courierOptions} />
    </div>
  );
}
