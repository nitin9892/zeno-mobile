import Link from "next/link";
import { ArrowRight, Boxes, ShoppingBag, Wrench, Zap } from "lucide-react";
import { formatInrFromPaise } from "@platform/business-logic";
import { requirePortalAccess } from "@/lib/auth/dal";
import { getActiveBrandConfig } from "@/lib/settings/brand";
import { getExecutiveAnalyticsData } from "@/features/analytics/queries";
import { ExecutiveVisualCharts } from "@/components/analytics/executive-charts";
import {
  Alert,
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  StatCard,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  buttonVariants,
} from "@platform/ui";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [viewer, brand] = await Promise.all([
    requirePortalAccess("admin"),
    getActiveBrandConfig(),
  ]);
  const data = await getExecutiveAnalyticsData(viewer, null);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {brand.name} Executive Overview
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Consolidated multi-branch telemetry computed directly from live PostgreSQL ledgers.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/analytics" className={buttonVariants({ variant: "primary", size: "sm" })}>
            Full Financial &amp; Valuation Analytics
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link href="/admin/settings" className={buttonVariants({ variant: "outline", size: "sm" })}>
            Brand &amp; Settings
          </Link>
        </div>
      </div>

      {!data.canViewAnalytics ? (
        <Alert variant="warning" title="Restricted Overview">
          Your role does not include branch or organization analytics visibility.
        </Alert>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Combined Net Revenue"
              value={formatInrFromPaise(data.combinedNetRevenuePaise)}
              hint={`${data.invoicesCount} retail invoices + ${formatInrFromPaise(data.repairRevenuePaise)} repairs`}
              highlight="champagne"
            />
            <StatCard
              label="Inventory Retail Value"
              value={formatInrFromPaise(data.retailInventoryValuationPaise)}
              hint={`${data.totalAvailableQty} available / ${data.totalOnHandQty} on hand`}
            />
            <StatCard
              label="Active Operations Queue"
              value={`${data.pendingOrdersCount + data.openRepairsCount}`}
              hint={`${data.pendingOrdersCount} pending orders · ${data.openRepairsCount} open repairs`}
              highlight={data.pendingOrdersCount + data.openRepairsCount > 0 ? "signal" : "default"}
            />
            <StatCard
              label="Low-Stock Alerts"
              value={String(data.lowStockAlerts.length)}
              hint={`${data.pendingExchangesCount} pending buybacks · ${data.activeDealsCount} live deals`}
              highlight={data.lowStockAlerts.length > 0 ? "signal" : "default"}
            />
          </div>

          {data.lowStockAlerts.length > 0 ? (
            <Alert variant="warning" title="Inventory Attention Needed">
              {data.lowStockAlerts.length} branch SKU balance(s) are at or below threshold. Review{" "}
              <Link href="/admin/inventory" className="font-semibold underline">
                Inventory &amp; Stock
              </Link>{" "}
              or initiate a purchase order / inter-branch transfer.
            </Alert>
          ) : null}

          <ExecutiveVisualCharts data={data} />

          <Card>
            <CardHeader className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle>Branch-Wise Performance Scorecard</CardTitle>
              <Link
                href="/admin/branches"
                className="text-xs font-medium text-[var(--text-secondary)] hover:underline"
              >
                Manage Branches →
              </Link>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Branch</TableHead>
                    <TableHead className="text-right">Retail Net</TableHead>
                    <TableHead className="text-right">Repairs</TableHead>
                    <TableHead className="text-right">Expenses</TableHead>
                    <TableHead className="text-right">Contribution</TableHead>
                    <TableHead className="text-right">Stock Value</TableHead>
                    <TableHead className="text-right">Queues</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.branchComparison.map((row) => (
                    <TableRow key={row.branchId}>
                      <TableCell>
                        <p className="font-mono text-xs font-semibold">{row.code}</p>
                        <p className="text-xs text-[var(--text-muted)]">{row.city}</p>
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums">
                        {formatInrFromPaise(row.retailRevenuePaise)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums">
                        {formatInrFromPaise(row.repairRevenuePaise)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums">
                        {formatInrFromPaise(row.expensesPaise)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-semibold tabular-nums">
                        {formatInrFromPaise(row.netContributionPaise)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums">
                        {formatInrFromPaise(row.retailStockValuePaise)} ({row.availableUnits}u)
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1">
                          {row.pendingOrders > 0 ? (
                            <Badge variant="warning">{row.pendingOrders} ord</Badge>
                          ) : null}
                          {row.openRepairs > 0 ? (
                            <Badge variant="champagne">{row.openRepairs} rep</Badge>
                          ) : null}
                          {row.lowStockAlerts > 0 ? (
                            <Badge variant="danger">{row.lowStockAlerts} low</Badge>
                          ) : null}
                          {row.pendingOrders === 0 &&
                          row.openRepairs === 0 &&
                          row.lowStockAlerts === 0 ? (
                            <Badge variant="outline">Clear</Badge>
                          ) : null}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link href="/admin/orders" className="block">
              <Card className="h-full hover:border-[var(--accent-champagne)] transition-colors">
                <CardContent className="flex items-center gap-3 pt-5">
                  <ShoppingBag className="h-5 w-5 text-[var(--accent-champagne)]" />
                  <div>
                    <p className="text-sm font-semibold">Pending Orders</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {data.pendingOrdersCount} awaiting dispatch or pickup
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>
            <Link href="/admin/repairs" className="block">
              <Card className="h-full hover:border-[var(--accent-champagne)] transition-colors">
                <CardContent className="flex items-center gap-3 pt-5">
                  <Wrench className="h-5 w-5 text-[var(--accent-champagne)]" />
                  <div>
                    <p className="text-sm font-semibold">Repair Workbench</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {data.openRepairsCount} open · {data.waitingApprovalRepairsCount} awaiting approval
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>
            <Link href="/admin/inventory" className="block">
              <Card className="h-full hover:border-[var(--accent-champagne)] transition-colors">
                <CardContent className="flex items-center gap-3 pt-5">
                  <Boxes className="h-5 w-5 text-[var(--accent-champagne)]" />
                  <div>
                    <p className="text-sm font-semibold">Low Stock Review</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {data.lowStockAlerts.length} SKU alerts across branches
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>
            <Link href="/admin/deals" className="block">
              <Card className="h-full hover:border-[var(--accent-champagne)] transition-colors">
                <CardContent className="flex items-center gap-3 pt-5">
                  <Zap className="h-5 w-5 text-[var(--accent-signal)]" />
                  <div>
                    <p className="text-sm font-semibold">Daily Deals</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {data.activeDealsCount} live · {data.totalDealConversions} conversions
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
