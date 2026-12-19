import { formatInrFromPaise } from "@platform/business-logic";
import { Badge, Card, CardContent, CardHeader, CardTitle } from "@platform/ui";
import type { ExecutiveAnalyticsData } from "@/features/analytics/types";

/**
 * Pure server-rendered SVG + proportional meter visualizations backed strictly
 * by live PostgreSQL aggregation data from `ExecutiveAnalyticsData`.
 */
export function ExecutiveVisualCharts({ data }: { data: ExecutiveAnalyticsData }) {
  const retailShare = Math.max(0, data.netSalesPaise);
  const repairShare = Math.max(0, data.repairRevenuePaise);
  const expenseShare = Math.max(0, data.expensesTotalPaise);
  const totalFlow = retailShare + repairShare + expenseShare;

  const circumference = 2 * Math.PI * 44; // r = 44 -> C ~ 276.46
  const retailDash = totalFlow > 0 ? (retailShare / totalFlow) * circumference : circumference * 0.34;
  const repairDash = totalFlow > 0 ? (repairShare / totalFlow) * circumference : circumference * 0.33;
  const expenseDash = totalFlow > 0 ? (expenseShare / totalFlow) * circumference : 0;

  const maxBranchBar = Math.max(
    1,
    ...data.branchComparison.map((b) =>
      Math.max(b.retailRevenuePaise + b.repairRevenuePaise, b.retailStockValuePaise)
    )
  );

  const totalUnits = Math.max(1, data.totalOnHandQty);
  const availablePct = Math.round((data.totalAvailableQty / totalUnits) * 100);
  const reservedPct = Math.round((data.totalReservedQty / totalUnits) * 100);

  const totalRepairs = Math.max(
    1,
    data.openRepairsCount + data.waitingApprovalRepairsCount + data.deliveredRepairsCount
  );

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Branch Revenue & Stock Valuation Visual Bar Chart */}
      <Card className="lg:col-span-7">
        <CardHeader className="flex flex-wrap items-center justify-between gap-2 pb-3">
          <div>
            <CardTitle>Branch Revenue vs. Stock Valuation</CardTitle>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Proportional live comparison of combined net turnover and on-hand inventory per branch.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#C9A96E]" />
              Net Revenue
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#F97316]" />
              Expenses
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500/80" />
              Retail Stock Value
            </span>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {data.branchComparison.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">No branch records in active scope.</p>
          ) : (
            data.branchComparison.map((branch) => {
              const rev = branch.retailRevenuePaise + branch.repairRevenuePaise;
              const revPct = Math.min(100, Math.round((rev / maxBranchBar) * 100));
              const expPct = Math.min(
                100,
                Math.round((branch.expensesPaise / maxBranchBar) * 100)
              );
              const stockPct = Math.min(
                100,
                Math.round((branch.retailStockValuePaise / maxBranchBar) * 100)
              );

              return (
                <div
                  key={branch.branchId}
                  className="space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)]/60 p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <Badge variant="champagne" className="font-mono">
                        {branch.code}
                      </Badge>
                      <span className="font-medium text-[var(--text-primary)]">{branch.name}</span>
                    </div>
                    <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                      {branch.availableUnits} ready unit(s)
                    </span>
                  </div>

                  <div className="space-y-1.5 pt-1 text-[11px]">
                    <div className="grid grid-cols-[90px_1fr_92px] items-center gap-2">
                      <span className="text-[var(--text-muted)]">Turnover</span>
                      <div className="h-2.5 overflow-hidden rounded-full bg-[var(--surface-muted)]">
                        <div
                          className="h-full rounded-full bg-[#C9A96E] transition-all"
                          style={{ width: `${rev > 0 ? Math.max(4, revPct) : 0}%` }}
                        />
                      </div>
                      <span className="text-right font-mono tabular-nums">
                        {formatInrFromPaise(rev)}
                      </span>
                    </div>

                    <div className="grid grid-cols-[90px_1fr_92px] items-center gap-2">
                      <span className="text-[var(--text-muted)]">Opex</span>
                      <div className="h-2.5 overflow-hidden rounded-full bg-[var(--surface-muted)]">
                        <div
                          className="h-full rounded-full bg-[#F97316] transition-all"
                          style={{
                            width: `${branch.expensesPaise > 0 ? Math.max(4, expPct) : 0}%`,
                          }}
                        />
                      </div>
                      <span className="text-right font-mono tabular-nums">
                        {formatInrFromPaise(branch.expensesPaise)}
                      </span>
                    </div>

                    <div className="grid grid-cols-[90px_1fr_92px] items-center gap-2">
                      <span className="text-[var(--text-muted)]">Stock Val</span>
                      <div className="h-2.5 overflow-hidden rounded-full bg-[var(--surface-muted)]">
                        <div
                          className="h-full rounded-full bg-emerald-500/85 transition-all"
                          style={{
                            width: `${
                              branch.retailStockValuePaise > 0 ? Math.max(4, stockPct) : 0
                            }%`,
                          }}
                        />
                      </div>
                      <span className="text-right font-mono tabular-nums">
                        {formatInrFromPaise(branch.retailStockValuePaise)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      {/* Revenue Composition Donut & Inventory/Repair Pulse */}
      <Card className="lg:col-span-5">
        <CardHeader className="pb-3">
          <CardTitle>Revenue Split &amp; Operations Pulse</CardTitle>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Live breakdown of revenue streams, stock readiness, and repair workflow stage distribution.
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-wrap items-center gap-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)]/60 p-4">
            <svg
              viewBox="0 0 120 120"
              className="h-28 w-28 shrink-0 -rotate-90"
              role="img"
              aria-label="Revenue and expense split ring chart"
            >
              <circle
                cx="60"
                cy="60"
                r="44"
                fill="none"
                stroke="var(--surface-muted)"
                strokeWidth="14"
              />
              {totalFlow > 0 ? (
                <>
                  <circle
                    cx="60"
                    cy="60"
                    r="44"
                    fill="none"
                    stroke="#C9A96E"
                    strokeWidth="14"
                    strokeDasharray={`${retailDash} ${circumference}`}
                    strokeDashoffset={0}
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="44"
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="14"
                    strokeDasharray={`${repairDash} ${circumference}`}
                    strokeDashoffset={-retailDash}
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="44"
                    fill="none"
                    stroke="#F97316"
                    strokeWidth="14"
                    strokeDasharray={`${expenseDash} ${circumference}`}
                    strokeDashoffset={-(retailDash + repairDash)}
                  />
                </>
              ) : (
                <circle
                  cx="60"
                  cy="60"
                  r="44"
                  fill="none"
                  stroke="#C9A96E"
                  strokeOpacity="0.25"
                  strokeDasharray="4 4"
                  strokeWidth="12"
                />
              )}
            </svg>

            <div className="min-w-0 flex-1 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#C9A96E]" />
                  Net Retail Sales
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatInrFromPaise(retailShare)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  Repair Revenue
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatInrFromPaise(repairShare)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#F97316]" />
                  Operating Expenses
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatInrFromPaise(expenseShare)}
                </span>
              </div>
            </div>
          </div>

          {/* Stock Readiness Meter */}
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[var(--text-primary)]">
                Inventory Readiness ({data.totalOnHandQty} on hand)
              </span>
              <span className="font-mono text-[var(--text-secondary)]">{availablePct}% sellable</span>
            </div>
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
              <div
                className="h-full bg-emerald-500"
                style={{ width: `${data.totalAvailableQty > 0 ? Math.max(4, availablePct) : 0}%` }}
                title={`Available: ${data.totalAvailableQty}`}
              />
              <div
                className="h-full bg-[#F97316]"
                style={{ width: `${data.totalReservedQty > 0 ? Math.max(4, reservedPct) : 0}%` }}
                title={`Reserved: ${data.totalReservedQty}`}
              />
            </div>
            <div className="flex justify-between text-[11px] text-[var(--text-muted)]">
              <span>{data.totalAvailableQty} Ready for Sale</span>
              <span>{data.totalReservedQty} Reserved</span>
              <span>{data.lowStockAlerts.length} Low-Stock Alert(s)</span>
            </div>
          </div>

          {/* Repair Bench Pipeline Meter */}
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[var(--text-primary)]">Repair Bench Pipeline</span>
              <span className="font-mono text-[var(--text-secondary)]">
                {data.avgRepairTurnaroundHours !== null
                  ? `Avg ${data.avgRepairTurnaroundHours}h turnaround`
                  : "Live bench telemetry"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-2.5 text-center">
                <p className="font-mono text-lg font-bold text-[var(--text-primary)]">
                  {data.openRepairsCount}
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">Open Jobs</p>
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-2.5 text-center">
                <p className="font-mono text-lg font-bold text-[#F97316]">
                  {data.waitingApprovalRepairsCount}
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">Need Approval</p>
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-2.5 text-center">
                <p className="font-mono text-lg font-bold text-emerald-500">
                  {data.deliveredRepairsCount}
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">Delivered</p>
              </div>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
              <div
                className="h-full bg-[#C9A96E]"
                style={{
                  width: `${
                    data.deliveredRepairsCount > 0
                      ? Math.round((data.deliveredRepairsCount / totalRepairs) * 100)
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
