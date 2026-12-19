"use client";

import * as React from "react";
import { RotateCcw } from "lucide-react";
import { formatInrFromPaise } from "@platform/business-logic";
import {
  Alert,
  Button,
  Field,
  Input,
  Modal,
  Select,
  Textarea,
} from "@platform/ui";
import { createSaleRefundAction } from "@/features/commerce/actions";

export function IssueRefundModal({
  paymentId,
  maxRefundablePaise,
  referenceLabel,
  hasSale,
}: {
  paymentId: string;
  maxRefundablePaise: number;
  referenceLabel: string;
  hasSale: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [state, action, pending] = React.useActionState(createSaleRefundAction, {});

  const defaultRupees =
    maxRefundablePaise % 100 === 0
      ? String(maxRefundablePaise / 100)
      : (maxRefundablePaise / 100).toFixed(2);

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        Refund
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`Issue Refund (${referenceLabel})`}
        description={`Remaining refundable cap: ${formatInrFromPaise(maxRefundablePaise)}.`}
      >
        <form action={action} className="space-y-4">
          <input type="hidden" name="paymentId" value={paymentId} />
          {state.error ? <Alert variant="danger">{state.error}</Alert> : null}
          {state.success ? <Alert variant="success">{state.success}</Alert> : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Refund Amount (₹)" htmlFor={`ref-amt-${paymentId}`} required>
              <Input
                id={`ref-amt-${paymentId}`}
                name="amountRupees"
                defaultValue={defaultRupees}
                required
              />
            </Field>
            <Field label="Refund Method" htmlFor={`ref-method-${paymentId}`} required>
              <Select id={`ref-method-${paymentId}`} name="method" defaultValue="upi">
                <option value="upi">UPI</option>
                <option value="card">Card Reversal</option>
                <option value="cash">Cash</option>
                <option value="bank_transfer">Bank Transfer / NEFT</option>
                <option value="online_gateway">Online Gateway</option>
              </Select>
            </Field>
          </div>

          <Field label="Provider Reference / UTR (Optional)" htmlFor={`ref-ref-${paymentId}`}>
            <Input
              id={`ref-ref-${paymentId}`}
              name="providerRef"
              placeholder="e.g. REF-UTR-9182"
            />
          </Field>

          <Field label="Refund Reason" htmlFor={`ref-reason-${paymentId}`} required>
            <Textarea
              id={`ref-reason-${paymentId}`}
              name="reason"
              rows={2}
              placeholder="Reason for refund (audit logged)"
              required
            />
          </Field>

          {hasSale ? (
            <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <input type="checkbox" name="restockInventory" className="h-4 w-4 rounded" />
              <span>Restock sold inventory &amp; mark physical unit(s) as Returned</span>
            </label>
          ) : null}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Close
            </Button>
            <Button type="submit" variant="danger" disabled={pending}>
              {pending ? "Processing..." : "Confirm Refund"}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
