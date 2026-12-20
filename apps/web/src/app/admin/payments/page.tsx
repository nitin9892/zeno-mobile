import Link from "next/link";
import { CreditCard } from "lucide-react";
import { formatInrFromPaise } from "@platform/business-logic";
import { requireAdminRouteAccess, viewerHasBranchPermission } from "@/lib/auth/dal";
import { getPaymentsAndRefundsLedger } from "@/features/commerce/queries";
import {
  Alert,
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
import { IssueRefundModal } from "./refund-modal";
import {
  ManualPaymentVerifyActions,
  PaymentProofPreviewButton,
} from "./verify-payment-actions";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ branchId?: string }>;
}) {
  const viewer = await requireAdminRouteAccess("/admin/payments");
  const sp = await searchParams;
  const branchFilterId = sp.branchId || null;

  const { payments, branches, proofUrlsByPaymentId } = await getPaymentsAndRefundsLedger(
    branchFilterId
  );

  const totalCapturedPaise = payments
    .filter((p) => ["captured", "partially_refunded", "refunded"].includes(p.status))
    .reduce((sum, p) => sum + p.amount_paise, 0);

  const totalRefundedPaise = payments.reduce(
    (sum, p) => sum + (p.refunds ?? []).reduce((x, r) => x + r.amount_paise, 0),
    0
  );
  const pendingManualCount = payments.filter((p) => p.status === "pending").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Payments &amp; Refunds Ledger</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Captured Cash, UPI, Card, and Gateway settlements alongside partial/full refunds and inventory restock traces.
        </p>
      </div>

      <Card className="p-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-[var(--text-muted)] uppercase">Branch Filter:</span>
          <Link
            href="/admin/payments"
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
              href={`/admin/payments?branchId=${b.id}`}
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

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Gross Captured" value={formatInrFromPaise(totalCapturedPaise)} />
        <StatCard label="Total Refunded" value={formatInrFromPaise(totalRefundedPaise)} />
        <StatCard
          label="Net Collections"
          value={formatInrFromPaise(Math.max(0, totalCapturedPaise - totalRefundedPaise))}
        />
        <StatCard
          label="Pending UTR Checks"
          value={String(pendingManualCount)}
          highlight={pendingManualCount > 0 ? "signal" : "default"}
        />
      </div>

      {pendingManualCount > 0 ? (
        <Alert variant="warning" title="Manual UTR Verification Queue">
          {pendingManualCount} customer payment submission(s) have a UTR reference awaiting bank-statement verification before capture.
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Payment Transactions ({payments.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {payments.length === 0 ? (
            <EmptyState
              icon={<CreditCard className="h-6 w-6" />}
              title="No payment entries recorded yet"
              description="POS split payments and order settlements will populate this immutable financial ledger."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Timestamp &amp; Branch</TableHead>
                  <TableHead>Reference &amp; Customer</TableHead>
                  <TableHead>Method &amp; UTR</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Refund</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((p) => {
                  const branch = Array.isArray(p.branches) ? p.branches[0] : p.branches;
                  const cust = Array.isArray(p.customers) ? p.customers[0] : p.customers;
                  const ord = Array.isArray(p.orders) ? p.orders[0] : p.orders;
                  const sale = Array.isArray(p.sales) ? p.sales[0] : p.sales;
                  const refLabel = sale?.invoice_number ?? ord?.order_number ?? p.id.slice(0, 8);
                  const refundedSum = (p.refunds ?? []).reduce((x, r) => x + r.amount_paise, 0);
                  const remainingRefundable = Math.max(0, p.amount_paise - refundedSum);
                  const canRefund =
                    remainingRefundable > 0 &&
                    ["captured", "partially_refunded"].includes(p.status) &&
                    viewerHasBranchPermission(viewer, p.branch_id, "finance.refund");

                  return (
                    <TableRow key={p.id}>
                      <TableCell>
                        <p className="font-mono text-xs">{branch?.code ?? ""}</p>
                        <p className="text-xs text-[var(--text-muted)]">
                          {new Date(p.paid_at).toLocaleString("en-IN")}
                        </p>
                      </TableCell>
                      <TableCell>
                        <p className="font-mono text-xs font-semibold">{refLabel}</p>
                        <p className="text-xs text-[var(--text-muted)]">
                          {cust?.full_name ?? "Customer"} {cust?.phone ? `· ${cust.phone}` : ""}
                        </p>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="uppercase">
                          {p.method.replace(/_/g, " ")}
                        </Badge>
                        {p.provider_ref ? (
                          <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                            {p.provider_ref}
                          </p>
                        ) : null}
                        {proofUrlsByPaymentId[p.id] ? (
                          <div>
                            <PaymentProofPreviewButton
                              proofUrl={proofUrlsByPaymentId[p.id]!}
                              utrRef={p.provider_ref}
                            />
                          </div>
                        ) : null}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            p.status === "captured"
                              ? "success"
                              : p.status === "partially_refunded"
                                ? "warning"
                                : p.status === "refunded"
                                  ? "danger"
                                  : "neutral"
                          }
                          className="capitalize"
                        >
                          {p.status.replace(/_/g, " ")}
                        </Badge>
                        {refundedSum > 0 ? (
                          <p className="mt-0.5 font-mono text-[11px] text-red-400">
                            -{formatInrFromPaise(refundedSum)} refunded
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-semibold tabular-nums">
                        {formatInrFromPaise(p.amount_paise)}
                      </TableCell>
                      <TableCell className="text-right">
                        {p.status === "pending" &&
                        (viewerHasBranchPermission(viewer, p.branch_id, "orders.manage") ||
                          viewerHasBranchPermission(viewer, p.branch_id, "finance.refund")) ? (
                          <ManualPaymentVerifyActions paymentId={p.id} currentRef={p.provider_ref} />
                        ) : canRefund ? (
                          <IssueRefundModal
                            paymentId={p.id}
                            maxRefundablePaise={remainingRefundable}
                            referenceLabel={refLabel}
                            hasSale={Boolean(p.sale_id)}
                          />
                        ) : (
                          <span className="text-xs text-[var(--text-muted)]">—</span>
                        )}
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
