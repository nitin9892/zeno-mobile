import Link from "next/link";
import { Wallet } from "lucide-react";
import { formatInrFromPaise } from "@platform/business-logic";
import { requireAdminRouteAccess, viewerHasBranchPermission } from "@/lib/auth/dal";
import { getExpensesDirectory } from "@/features/commerce/queries";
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
import { ExpenseStatusButtons, RecordExpenseModal } from "./expense-modal";

export const dynamic = "force-dynamic";

export default async function AdminExpensesPage({
  searchParams,
}: {
  searchParams: Promise<{ branchId?: string }>;
}) {
  const viewer = await requireAdminRouteAccess("/admin/expenses");
  const sp = await searchParams;
  const branchFilterId = sp.branchId || null;

  const { expenses, branches } = await getExpensesDirectory(branchFilterId);

  const manageableBranches = viewer.branchMemberships
    .filter((b) => viewerHasBranchPermission(viewer, b.branchId, "expenses.manage"))
    .map((b) => ({ id: b.branchId, code: b.branchCode, name: b.branchName }));

  const validExpenses = expenses.filter((e) => e.status !== "voided");
  const totalPaise = validExpenses.reduce((sum, e) => sum + e.amount_paise, 0);
  const approvedPaise = validExpenses
    .filter((e) => e.status === "approved")
    .reduce((sum, e) => sum + e.amount_paise, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Branch Expense Tracking</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Track showroom rent, utilities, local spares, salaries, and courier logistics with accountant approval trails.
          </p>
        </div>
        {manageableBranches.length > 0 ? (
          <RecordExpenseModal branches={manageableBranches} defaultBranchId={branchFilterId} />
        ) : null}
      </div>

      <Card className="p-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-[var(--text-muted)] uppercase">Branch Filter:</span>
          <Link
            href="/admin/expenses"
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
              href={`/admin/expenses?branchId=${b.id}`}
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
        <StatCard label="Recorded Entries" value={String(validExpenses.length)} />
        <StatCard label="Total Operating Expense" value={formatInrFromPaise(totalPaise)} />
        <StatCard label="Accountant Approved" value={formatInrFromPaise(approvedPaise)} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Expenses Ledger ({expenses.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {expenses.length === 0 ? (
            <EmptyState
              icon={<Wallet className="h-6 w-6" />}
              title="No expenses recorded"
              description="Record operating expenses per branch to track profitability alongside retail & repair margins."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date &amp; Branch</TableHead>
                  <TableHead>Expense &amp; Vendor</TableHead>
                  <TableHead>Category &amp; Method</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Review</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {expenses.map((exp) => {
                  const branch = Array.isArray(exp.branches) ? exp.branches[0] : exp.branches;
                  const canApprove =
                    exp.status === "recorded" &&
                    viewerHasBranchPermission(viewer, exp.branch_id, "expenses.manage");

                  return (
                    <TableRow key={exp.id}>
                      <TableCell>
                        <p className="font-mono text-xs">{exp.expense_date}</p>
                        <p className="text-xs text-[var(--text-muted)]">{branch?.code ?? ""}</p>
                      </TableCell>
                      <TableCell>
                        <p className="text-xs font-semibold text-[var(--text-primary)]">
                          {exp.title}
                        </p>
                        <p className="text-xs text-[var(--text-muted)]">
                          {exp.vendor_name ?? "General Vendor"}
                          {exp.receipt_ref ? ` · Ref: ${exp.receipt_ref}` : ""}
                        </p>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {exp.category.replace(/_/g, " ")}
                        </Badge>
                        <p className="mt-0.5 text-[11px] text-[var(--text-muted)] uppercase">
                          {exp.payment_method.replace(/_/g, " ")}
                        </p>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            exp.status === "approved"
                              ? "success"
                              : exp.status === "voided"
                                ? "danger"
                                : "warning"
                          }
                          className="capitalize"
                        >
                          {exp.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-semibold tabular-nums">
                        {formatInrFromPaise(exp.amount_paise)}
                      </TableCell>
                      <TableCell className="text-right">
                        {canApprove ? (
                          <ExpenseStatusButtons expenseId={exp.id} />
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
