"use client";

import * as React from "react";
import { Check, Plus, X } from "lucide-react";
import {
  Alert,
  Button,
  Field,
  Input,
  Modal,
  Select,
  Textarea,
} from "@platform/ui";
import {
  recordExpenseAction,
  updateExpenseStatusAction,
} from "@/features/commerce/actions";

export function RecordExpenseModal({
  branches,
  defaultBranchId,
}: {
  branches: { id: string; code: string; name: string }[];
  defaultBranchId?: string | null;
}) {
  const [open, setOpen] = React.useState(false);
  const [state, action, pending] = React.useActionState(recordExpenseAction, {});
  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <>
      <Button variant="signal" size="md" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" aria-hidden="true" />
        Record Expense
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Record Branch Operational Expense"
        description="Every operational expense is logged by branch and tracked in financial P&L analytics."
      >
        <form action={action} className="space-y-4">
          {state.error ? <Alert variant="danger">{state.error}</Alert> : null}
          {state.success ? <Alert variant="success">{state.success}</Alert> : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Branch" htmlFor="exp-branch" required>
              <Select
                id="exp-branch"
                name="branchId"
                defaultValue={defaultBranchId ?? branches[0]?.id ?? ""}
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Category" htmlFor="exp-category" required>
              <Select id="exp-category" name="category" defaultValue="utilities">
                <option value="rent">Rent</option>
                <option value="utilities">Utilities &amp; Internet</option>
                <option value="salaries">Salaries &amp; Incentives</option>
                <option value="marketing">Marketing &amp; Promos</option>
                <option value="parts_local">Local Spare Parts Purchase</option>
                <option value="logistics">Courier &amp; Logistics</option>
                <option value="maintenance">Showroom / Bench Maintenance</option>
                <option value="other">Other</option>
              </Select>
            </Field>
          </div>

          <Field label="Expense Title" htmlFor="exp-title" required>
            <Input
              id="exp-title"
              name="title"
              placeholder="e.g. Monthly Commercial Electricity Bill"
              required
            />
          </Field>

          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Amount (₹)" htmlFor="exp-amount" required>
              <Input id="exp-amount" name="amountRupees" placeholder="14500" required />
            </Field>
            <Field label="Method" htmlFor="exp-method" required>
              <Select id="exp-method" name="paymentMethod" defaultValue="bank_transfer">
                <option value="upi">UPI</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="card">Card</option>
                <option value="cash">Cash</option>
              </Select>
            </Field>
            <Field label="Expense Date" htmlFor="exp-date" required>
              <Input id="exp-date" name="expenseDate" type="date" defaultValue={todayIso} required />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Vendor / Payee (Optional)" htmlFor="exp-vendor">
              <Input id="exp-vendor" name="vendorName" placeholder="e.g. Adani Electricity" />
            </Field>
            <Field label="Receipt / Voucher Ref" htmlFor="exp-ref">
              <Input id="exp-ref" name="receiptRef" placeholder="e.g. INV-908" />
            </Field>
          </div>

          <Field label="Notes (Optional)" htmlFor="exp-notes">
            <Textarea id="exp-notes" name="notes" rows={2} />
          </Field>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Close
            </Button>
            <Button type="submit" variant="signal" disabled={pending}>
              {pending ? "Recording..." : "Save Expense"}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export function ExpenseStatusButtons({ expenseId }: { expenseId: string }) {
  const [isPending, startTransition] = React.useTransition();

  return (
    <div className="flex justify-end gap-1">
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={isPending}
        title="Approve expense"
        onClick={() =>
          startTransition(async () => {
            await updateExpenseStatusAction(expenseId, "approved");
          })
        }
      >
        <Check className="h-3.5 w-3.5 text-emerald-500" />
      </Button>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        disabled={isPending}
        title="Void expense"
        onClick={() =>
          startTransition(async () => {
            await updateExpenseStatusAction(expenseId, "voided");
          })
        }
      >
        <X className="h-3.5 w-3.5 text-red-500" />
      </Button>
    </div>
  );
}
