import type { FulfillmentType, OrderStatus, PaymentStatus } from "@platform/types";
import { requireStaffRouteAccess, viewerHasBranchPermission } from "@/lib/auth/dal";
import { getOrdersDirectory } from "@/features/commerce/queries";
import { getActiveCourierDirectoryOptions } from "@/features/settings/queries";
import {
  OrderFulfillmentPanel,
  type OrderListRow,
} from "@/components/commerce/order-fulfillment-panel";

export const dynamic = "force-dynamic";

export default async function StaffOrdersPage() {
  const viewer = await requireStaffRouteAccess("orders");
  const activeBranchId = viewer.activeBranch?.branchId ?? null;
  const [{ orders }, courierOptions] = await Promise.all([
    getOrdersDirectory(activeBranchId),
    getActiveCourierDirectoryOptions(),
  ]);

  const canManage = activeBranchId
    ? viewerHasBranchPermission(viewer, activeBranchId, "orders.manage")
    : false;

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Branch Orders &amp; Pickup Queue</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Fulfill {viewer.activeBranch?.branchName ?? "assigned branch"} reservations, assign AWBs, collect pickup payments, and issue GST invoices.
        </p>
      </div>

      <OrderFulfillmentPanel orders={rows} canManage={canManage} courierOptions={courierOptions} />
    </div>
  );
}
