import Link from "next/link";
import { ReceiptText } from "lucide-react";
import { formatInrFromPaise } from "@platform/business-logic";
import { requireAdminRouteAccess } from "@/lib/auth/dal";
import { getSalesDirectory } from "@/features/commerce/queries";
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

export const dynamic = "force-dynamic";

export default async function AdminSalesPage({
  searchParams,
}: {
  searchParams: Promise<{ branchId?: string }>;
}) {
  await requireAdminRouteAccess("/admin/sales");
  const sp = await searchParams;
  const branchFilterId = sp.branchId || null;

  const { sales, branches } = await getSalesDirectory(branchFilterId);

  const completedSales = sales.filter((s) => s.status !== "voided");
  const grossSalesPaise = completedSales.reduce((sum, s) => sum + s.total_paise, 0);
  const totalGstPaise = completedSales.reduce((sum, s) => sum + s.tax_paise, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Sales &amp; GST Invoices</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Immutable retail tax invoices from Branch POS and fulfilled online orders, with warranty certificates &amp; payment splits.
        </p>
      </div>

      <Card className="p-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-[var(--text-muted)] uppercase">Branch Filter:</span>
          <Link
            href="/admin/sales"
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
              href={`/admin/sales?branchId=${b.id}`}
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
        <StatCard label="Invoices Issued" value={String(sales.length)} />
        <StatCard label="Gross Billed Sales" value={formatInrFromPaise(grossSalesPaise)} />
        <StatCard label="Total GST Accounted" value={formatInrFromPaise(totalGstPaise)} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Sales Invoices ({sales.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {sales.length === 0 ? (
            <EmptyState
              icon={<ReceiptText className="h-6 w-6" />}
              title="No invoices recorded yet"
              description="Complete walk-in sales from Staff POS or mark online orders delivered to generate GST invoices."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Customer &amp; Cashier</TableHead>
                  <TableHead>Items &amp; Warranties</TableHead>
                  <TableHead>Payment Splits</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">GST / Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sales.map((s) => {
                  const branch = Array.isArray(s.branches) ? s.branches[0] : s.branches;
                  const customer = Array.isArray(s.customers) ? s.customers[0] : s.customers;
                  const cashier = Array.isArray(s.profiles) ? s.profiles[0] : s.profiles;
                  const wrns = (s.sale_items ?? []).flatMap((si) =>
                    (si.warranties ?? []).map((w) => w.warranty_number)
                  );

                  return (
                    <TableRow key={s.id}>
                      <TableCell>
                        <p className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                          {s.invoice_number}
                        </p>
                        <p className="text-xs text-[var(--text-muted)]">
                          {branch?.code ?? ""} · {new Date(s.sold_at).toLocaleDateString("en-IN")}
                        </p>
                      </TableCell>
                      <TableCell>
                        <p className="text-xs font-medium">{customer?.full_name ?? "Customer"}</p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {customer?.phone ?? ""} · Staff: {cashier?.full_name ?? "Staff"}
                        </p>
                      </TableCell>
                      <TableCell>
                        <p className="max-w-xs truncate text-xs">
                          {(s.sale_items ?? [])
                            .map(
                              (si) =>
                                `${si.title_snapshot} ×${si.quantity}${
                                  si.unit_code_snapshot ? ` (${si.unit_code_snapshot})` : ""
                                }`
                            )
                            .join(", ")}
                        </p>
                        {wrns.length > 0 ? (
                          <p className="font-mono text-[11px] text-emerald-500">
                            {wrns.join(", ")}
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell>
                        <div className="space-y-0.5 text-[11px] font-mono">
                          {(s.payments ?? []).map((p) => (
                            <p key={p.id}>
                              {p.method.toUpperCase()}: {formatInrFromPaise(p.amount_paise)}
                            </p>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            s.status === "completed"
                              ? "success"
                              : s.status === "partially_refunded"
                                ? "warning"
                                : "danger"
                          }
                          className="capitalize"
                        >
                          {s.status.replace(/_/g, " ")}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        <p className="text-xs font-semibold">{formatInrFromPaise(s.total_paise)}</p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          GST {formatInrFromPaise(s.tax_paise)}
                        </p>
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
