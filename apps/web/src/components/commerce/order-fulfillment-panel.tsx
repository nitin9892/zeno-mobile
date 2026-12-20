"use client";

import * as React from "react";
import { CheckCircle2, Gift, PackageCheck, Truck, XCircle } from "lucide-react";
import { formatInrFromPaise } from "@platform/business-logic";
import type { FulfillmentType, OrderStatus, PaymentStatus } from "@platform/types";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Field,
  Input,
  Modal,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@platform/ui";
import { transitionOrderStatusAction } from "@/features/commerce/actions";
import type { ActiveCourierOptionDTO } from "@/features/settings/queries";

export interface OrderListRow {
  id: string;
  branchId: string;
  branchCode: string;
  branchName: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  fulfillmentType: FulfillmentType;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: string;
  courierName: string | null;
  trackingAwb: string | null;
  totalPaise: number;
  taxPaise: number;
  placedAt: string;
  itemsSummary: string;
  shippingCity: string | null;
  surpriseGiftIncluded?: boolean;
  surpriseGiftNote?: string | null;
}

const STATUS_BADGE_MAP: Record<OrderStatus, "neutral" | "champagne" | "signal" | "success" | "warning" | "danger"> = {
  pending_payment: "warning",
  confirmed: "champagne",
  packing: "signal",
  ready_for_pickup: "success",
  shipped: "champagne",
  delivered: "success",
  cancelled: "danger",
  refunded: "danger",
};

export function OrderFulfillmentPanel({
  orders,
  canManage,
  courierOptions = [],
}: {
  orders: OrderListRow[];
  canManage: boolean;
  courierOptions?: ActiveCourierOptionDTO[];
}) {
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [feedback, setFeedback] = React.useState<{ error?: string; success?: string }>({});
  const [isPending, startTransition] = React.useTransition();

  const [activeOrder, setActiveOrder] = React.useState<{
    order: OrderListRow;
    nextStatus: "shipped" | "delivered" | "cancelled";
  } | null>(null);

  const [courierName, setCourierName] = React.useState(
    courierOptions[0]?.displayName ?? "BlueDart Insured Air"
  );
  const [trackingAwb, setTrackingAwb] = React.useState("");
  const [collectMethod, setCollectMethod] = React.useState<"upi" | "card" | "cash" | "bank_transfer" | "">("upi");
  const [paymentRef, setPaymentRef] = React.useState("");
  const [note, setNote] = React.useState("");

  const filtered = React.useMemo(() => {
    if (statusFilter === "all") return orders;
    return orders.filter((o) => o.status === statusFilter);
  }, [orders, statusFilter]);

  function runQuickTransition(orderId: string, nextStatus: "packing" | "ready_for_pickup") {
    setFeedback({});
    startTransition(async () => {
      const res = await transitionOrderStatusAction({ orderId, nextStatus });
      setFeedback(res);
    });
  }

  function submitModalTransition(e: React.FormEvent) {
    e.preventDefault();
    if (!activeOrder) return;
    setFeedback({});
    const target = activeOrder;
    startTransition(async () => {
      const res = await transitionOrderStatusAction({
        orderId: target.order.id,
        nextStatus: target.nextStatus,
        courierName: target.nextStatus === "shipped" ? courierName : undefined,
        trackingAwb: target.nextStatus === "shipped" ? trackingAwb : undefined,
        collectPaymentMethod:
          target.nextStatus === "delivered" && target.order.paymentStatus !== "captured"
            ? collectMethod
            : "",
        paymentRef: target.nextStatus === "delivered" ? paymentRef : undefined,
        notes: note || undefined,
      });
      setFeedback(res);
      if (res.success) {
        setActiveOrder(null);
        setTrackingAwb("");
        setPaymentRef("");
        setNote("");
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[var(--text-muted)] uppercase">
            Filter Status:
          </span>
          {["all", "confirmed", "packing", "ready_for_pickup", "shipped", "delivered", "cancelled"].map(
            (st) => (
              <Button
                key={st}
                type="button"
                size="sm"
                variant={statusFilter === st ? "primary" : "outline"}
                onClick={() => setStatusFilter(st)}
                className="capitalize"
              >
                {st === "all" ? `All (${orders.length})` : st.replace(/_/g, " ")}
              </Button>
            )
          )}
        </div>
      </div>

      {feedback.error ? <Alert variant="danger">{feedback.error}</Alert> : null}
      {feedback.success ? <Alert variant="success">{feedback.success}</Alert> : null}

      <Card>
        <CardHeader>
          <CardTitle>Orders Queue ({filtered.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {filtered.length === 0 ? (
            <EmptyState
              icon={<PackageCheck className="h-6 w-6" />}
              title="No matching orders"
              description="Online store pickups and Pan-India delivery orders appear here once customers reserve items at checkout."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Items &amp; Dispatch</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  {canManage ? <TableHead className="text-right">Actions</TableHead> : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell>
                      <p className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                        {order.orderNumber}
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {order.branchCode} · {new Date(order.placedAt).toLocaleDateString("en-IN")}
                      </p>
                    </TableCell>
                    <TableCell>
                      <p className="text-xs font-medium text-[var(--text-primary)]">
                        {order.customerName}
                      </p>
                      <p className="font-mono text-xs text-[var(--text-muted)]">
                        {order.customerPhone}
                      </p>
                    </TableCell>
                    <TableCell>
                      <p className="max-w-xs truncate text-xs text-[var(--text-primary)]">
                        {order.itemsSummary}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] capitalize">
                        {order.fulfillmentType}
                        {order.shippingCity ? ` → ${order.shippingCity}` : ""}
                        {order.trackingAwb ? ` · AWB ${order.trackingAwb}` : ""}
                      </p>
                      {order.surpriseGiftIncluded ? (
                        <Badge variant="champagne" className="mt-1 inline-flex items-center gap-1">
                          <Gift className="h-3 w-3" aria-hidden="true" />
                          {order.surpriseGiftNote || "Surprise Gift"}
                        </Badge>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_BADGE_MAP[order.status]} className="capitalize">
                        {order.status.replace(/_/g, " ")}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={order.paymentStatus === "captured" ? "success" : "warning"}
                        className="capitalize"
                      >
                        {order.paymentStatus.replace(/_/g, " ")}
                      </Badge>
                      <p className="mt-0.5 text-[11px] text-[var(--text-muted)] uppercase">
                        {order.paymentMethod.replace(/_/g, " ")}
                      </p>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold tabular-nums">
                      {formatInrFromPaise(order.totalPaise)}
                    </TableCell>
                    {canManage ? (
                      <TableCell className="text-right">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          {(order.status === "confirmed" || order.status === "pending_payment") ? (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isPending}
                              onClick={() => runQuickTransition(order.id, "packing")}
                            >
                              Pack
                            </Button>
                          ) : null}

                          {order.fulfillmentType === "pickup" &&
                          (order.status === "confirmed" || order.status === "packing") ? (
                            <Button
                              size="sm"
                              variant="signal"
                              disabled={isPending}
                              onClick={() => runQuickTransition(order.id, "ready_for_pickup")}
                            >
                              Ready Pickup
                            </Button>
                          ) : null}

                          {order.fulfillmentType === "delivery" && order.status === "packing" ? (
                            <Button
                              size="sm"
                              variant="signal"
                              disabled={isPending}
                              onClick={() => setActiveOrder({ order, nextStatus: "shipped" })}
                            >
                              <Truck className="h-3.5 w-3.5" />
                              Ship
                            </Button>
                          ) : null}

                          {((order.fulfillmentType === "pickup" && order.status === "ready_for_pickup") ||
                            (order.fulfillmentType === "delivery" && order.status === "shipped")) ? (
                            <Button
                              size="sm"
                              variant="primary"
                              disabled={isPending}
                              onClick={() => setActiveOrder({ order, nextStatus: "delivered" })}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Complete
                            </Button>
                          ) : null}

                          {["pending_payment", "confirmed", "packing", "ready_for_pickup"].includes(
                            order.status
                          ) ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={isPending}
                              onClick={() => setActiveOrder({ order, nextStatus: "cancelled" })}
                            >
                              <XCircle className="h-3.5 w-3.5 text-red-500" />
                            </Button>
                          ) : null}
                        </div>
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Modal
        open={Boolean(activeOrder)}
        onClose={() => setActiveOrder(null)}
        title={
          activeOrder?.nextStatus === "shipped"
            ? `Dispatch ${activeOrder.order.orderNumber}`
            : activeOrder?.nextStatus === "delivered"
              ? `Complete Delivery & Issue Invoice (${activeOrder.order.orderNumber})`
              : `Cancel Order (${activeOrder?.order.orderNumber ?? ""})`
        }
        description={
          activeOrder?.nextStatus === "cancelled"
            ? "Cancelling releases all reserved branch stock & device units back into live inventory."
            : activeOrder?.nextStatus === "delivered"
              ? "Marks the order fulfilled, generates the tax invoice + warranties, and captures any pending balance."
              : "Deducts physical stock from hand count and logs tracking AWB details."
        }
      >
        {activeOrder ? (
          <form onSubmit={submitModalTransition} className="space-y-4">
            {activeOrder.nextStatus === "shipped" ? (
              <>
                {courierOptions.length > 0 ? (
                  <Field label="Select Configured Courier Partner" htmlFor="ship-courier-preset">
                    <Select
                      id="ship-courier-preset"
                      value={
                        courierOptions.some((c) => c.displayName === courierName)
                          ? courierName
                          : "__custom__"
                      }
                      onChange={(e) => {
                        if (e.target.value !== "__custom__") {
                          setCourierName(e.target.value);
                        }
                      }}
                    >
                      {courierOptions.map((c) => (
                        <option key={c.provider} value={c.displayName}>
                          {c.displayName}
                          {c.isDefault ? " (Default)" : ""}
                        </option>
                      ))}
                      <option value="__custom__">Other / Custom Courier</option>
                    </Select>
                  </Field>
                ) : null}
                <Field label="Courier Name (on Dispatch Slip)" htmlFor="ship-courier">
                  <Input
                    id="ship-courier"
                    value={courierName}
                    onChange={(e) => setCourierName(e.target.value)}
                    required
                  />
                </Field>
                <Field label="Tracking / AWB Number" htmlFor="ship-awb">
                  <Input
                    id="ship-awb"
                    value={trackingAwb}
                    onChange={(e) => setTrackingAwb(e.target.value)}
                    placeholder="e.g. BD908123456IN"
                    required
                  />
                </Field>
              </>
            ) : null}

            {activeOrder.nextStatus === "delivered" &&
            activeOrder.order.paymentStatus !== "captured" ? (
              <>
                <Alert variant="info" className="text-xs">
                  Collect remaining balance of{" "}
                  <strong className="font-mono">
                    {formatInrFromPaise(activeOrder.order.totalPaise)}
                  </strong>{" "}
                  to capture payment on delivery.
                </Alert>
                <Field label="Payment Collected Via" htmlFor="del-pay-method">
                  <Select
                    id="del-pay-method"
                    value={collectMethod}
                    onChange={(e) =>
                      setCollectMethod(
                        e.target.value as "upi" | "card" | "cash" | "bank_transfer" | ""
                      )
                    }
                  >
                    <option value="upi">UPI</option>
                    <option value="card">Card</option>
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                  </Select>
                </Field>
                <Field label="UTR / Auth Ref (Optional)" htmlFor="del-pay-ref">
                  <Input
                    id="del-pay-ref"
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    placeholder="e.g. UTR8920192"
                  />
                </Field>
              </>
            ) : null}

            <Field label="Note (Optional)" htmlFor="ord-note">
              <Input
                id="ord-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Internal fulfillment log"
              />
            </Field>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setActiveOrder(null)}>
                Close
              </Button>
              <Button
                type="submit"
                variant={activeOrder.nextStatus === "cancelled" ? "danger" : "signal"}
                disabled={isPending}
              >
                {isPending ? "Saving..." : "Confirm Action"}
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}
