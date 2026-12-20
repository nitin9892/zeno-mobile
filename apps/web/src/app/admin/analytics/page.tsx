import Link from "next/link";
import { AlertTriangle, BarChart3, Wrench } from "lucide-react";
import { formatInrFromPaise } from "@platform/business-logic";
import { requireAdminRouteAccess } from "@/lib/auth/dal";
import { getExecutiveAnalyticsData } from "@/features/analytics/queries";
import { ExecutiveVisualCharts } from "@/components/analytics/executive-charts";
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

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ branchId?: string }>;
}) {
  const viewer = await requireAdminRouteAccess("/admin/analytics");
  const sp = await searchParams;
  const branchFilterId = sp.branchId || null;

  const data = await getExecutiveAnalyticsData(viewer, branchFilterId);

  if (!data.canViewAnalytics) {
    return (
      <Alert variant="warning" title="Permission Required">
        Analytics visibility requires <code className="font-mono">analytics.view_org</code> or branch analytics permissions.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Consolidated Analytics &amp; Valuation
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Verified ledger P&amp;L, GST liability, cost-gated gross margin, inventory valuation, and repair turnaround analytics.
        </p>
      </div>

      <Card className="p-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-[var(--text-muted)] uppercase">Scope:</span>
          <Link
            href="/admin/analytics"
            className={cn(
              "rounded-lg px-2.5 py-1.5 font-medium",
              !branchFilterId
                ? "bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]"
                : "text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
            )}
          >
            All Accessible Branches
          </Link>
          {data.branches.map((b) => (
            <Link
              key={b.id}
              href={`/admin/analytics?branchId=${b.id}`}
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
        <StatCard
          label="Net Retail + Repair Revenue"
          value={formatInrFromPaise(data.combinedNetRevenuePaise)}
          hint={`After ${formatInrFromPaise(data.refundsTotalPaise)} refunds`}
          highlight="champagne"
        />
        <StatCard
          label="Operating Contribution"
          value={formatInrFromPaise(data.operatingContributionPaise)}
          hint={`Revenue less ${formatInrFromPaise(data.expensesTotalPaise)} opex`}
          highlight={data.operatingContributionPaise >= 0 ? "default" : "signal"}
        />
        <StatCard
          label="GST Collected (Invoices)"
          value={formatInrFromPaise(data.gstCollectedPaise)}
          hint={`Deal discounts granted: ${formatInrFromPaise(data.discountsGrantedPaise)}`}
        />
        <StatCard
          label={data.canViewCosts ? "Cost-Tracked Unit Margin" : "Average Invoice Ticket"}
          value={
            data.canViewCosts
              ? formatInrFromPaise(data.trackedMarginPaise)
              : formatInrFromPaise(data.avgInvoicePaise)
          }
          hint={
            data.canViewCosts
              ? `${data.trackedUnitsSold} serialized unit(s) tracked vs COGS`
              : `${data.invoicesCount} retail invoice(s)`
          }
        />
      </div>

      <ExecutiveVisualCharts data={data} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[var(--accent-champagne)]" />
              Payment Mix &amp; Operating Expenses
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-6 sm:grid-cols-2 text-xs">
            <div className="space-y-2">
              <p className="font-semibold uppercase text-[var(--text-muted)]">
                Captured Payment Mix
              </p>
              {data.paymentsByMethod.length === 0 ? (
                <p className="text-[var(--text-muted)]">No captured payments yet.</p>
              ) : (
                data.paymentsByMethod.map((pm) => (
                  <div
                    key={pm.method}
                    className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-1.5"
                  >
                    <span className="capitalize">
                      {pm.method.replace("_", " ")} ({pm.count})
                    </span>
                    <span className="font-mono font-semibold tabular-nums">
                      {formatInrFromPaise(pm.amountPaise)}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-2">
              <p className="font-semibold uppercase text-[var(--text-muted)]">
                Expenses by Category
              </p>
              {data.expensesByCategory.length === 0 ? (
                <p className="text-[var(--text-muted)]">No expenses recorded yet.</p>
              ) : (
                data.expensesByCategory.map((ex) => (
                  <div
                    key={ex.category}
                    className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-1.5"
                  >
                    <span className="capitalize">{ex.category.replace("_", " ")}</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {formatInrFromPaise(ex.amountPaise)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Inventory Valuation Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between border-b border-[var(--border-subtle)] pb-2">
              <span className="text-[var(--text-secondary)]">Retail Stock Valuation (On-Hand)</span>
              <span className="font-mono font-bold tabular-nums">
                {formatInrFromPaise(data.retailInventoryValuationPaise)}
              </span>
            </div>
            <div className="flex justify-between border-b border-[var(--border-subtle)] pb-2">
              <span className="text-[var(--text-secondary)]">Available vs Reserved Units</span>
              <span className="font-mono">
                {data.totalAvailableQty} ready / {data.totalReservedQty} reserved ({data.totalOnHandQty} total)
              </span>
            </div>
            {data.canViewCosts ? (
              <div className="flex justify-between border-b border-[var(--border-subtle)] pb-2">
                <span className="text-[var(--text-secondary)]">
                  Landed Cost Value ({data.costTrackedUnitsInStock} serialized units)
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatInrFromPaise(data.costInventoryValuationPaise)}
                </span>
              </div>
            ) : null}
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Avg Repair Turnaround</span>
              <span className="font-mono font-semibold">
                {data.avgRepairTurnaroundHours != null
                  ? `${data.avgRepairTurnaroundHours} hrs`
                  : "—"}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wrench className="h-4 w-4 text-[var(--accent-champagne)]" />
            Technician Workload &amp; Delivery Throughput
          </CardTitle>
        </CardHeader>
        <CardContent>
          {data.technicians.length === 0 ? (
            <EmptyState
              icon={<Wrench className="h-5 w-5" />}
              title="No repair technician assignments logged"
              description="Technician bench counts appear as repair tickets are assigned across branches."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Technician</TableHead>
                  <TableHead className="text-right">In Diagnosis / Repair</TableHead>
                  <TableHead className="text-right">In QC / Ready</TableHead>
                  <TableHead className="text-right">Delivered</TableHead>
                  <TableHead className="text-right">Avg Turnaround</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.technicians.map((tech) => (
                  <TableRow key={tech.technicianId}>
                    <TableCell className="font-medium">{tech.name}</TableCell>
                    <TableCell className="text-right font-mono">{tech.assignedOpen}</TableCell>
                    <TableCell className="text-right font-mono">{tech.inQcOrReady}</TableCell>
                    <TableCell className="text-right font-mono font-semibold">
                      {tech.deliveredCount}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      {tech.avgTurnaroundHours != null ? `${tech.avgTurnaroundHours}h` : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[var(--accent-signal)]" />
            Low-Stock Alerts ({data.lowStockAlerts.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {data.lowStockAlerts.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">
              All monitored SKU balances are healthy above configured branch thresholds.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Branch</TableHead>
                  <TableHead>SKU / Model</TableHead>
                  <TableHead className="text-right">Available</TableHead>
                  <TableHead className="text-right">Reserved</TableHead>
                  <TableHead className="text-right">Threshold</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.lowStockAlerts.map((item, idx) => (
                  <TableRow key={`${item.branchCode}-${item.sku}-${idx}`}>
                    <TableCell>
                      <Badge variant="outline" className="font-mono">
                        {item.branchCode}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <p className="text-xs font-semibold">{item.productName}</p>
                      <p className="font-mono text-[11px] text-[var(--text-muted)]">
                        {item.sku} · {item.variantTitle}
                      </p>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-bold text-[#dc2626]">
                      {item.availableQty}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      {item.reservedQty}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      {item.threshold}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
