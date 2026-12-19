"use client";

import * as React from "react";
import { ArrowLeftRight } from "lucide-react";
import { createTransferAction, type InventoryActionState } from "@/features/inventory/actions";
import { Alert, Button, Field, Input, Modal, Select } from "@platform/ui";

export function CreateTransferModal({
  branches,
  variants,
  inStockUnits,
}: {
  branches: { id: string; code: string; name: string }[];
  variants: { id: string; sku: string; title: string; products: { name: string } | { name: string }[] | null }[];
  inStockUnits: { id: string; branch_id: string; variant_id: string; unit_code: string; imei_last4: string | null }[];
}) {
  const [open, setOpen] = React.useState(false);
  const [state, action, pending] = React.useActionState<InventoryActionState, FormData>(
    createTransferAction,
    {}
  );

  return (
    <>
      <Button variant="signal" size="sm" onClick={() => setOpen(true)}>
        <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
        Request Transfer
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Request Inter-Branch Stock Transfer"
        description="Transfers require approval and generate auditable out/in stock movements."
      >
        <form action={action} className="space-y-4">
          {state.error ? <Alert variant="danger">{state.error}</Alert> : null}
          {state.success ? <Alert variant="success">{state.success}</Alert> : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="From Branch" htmlFor="trf-from" required>
              <Select id="trf-from" name="fromBranchId" required>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.code} — {b.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="To Branch" htmlFor="trf-to" required>
              <Select id="trf-to" name="toBranchId" defaultValue={branches[1]?.id ?? branches[0]?.id} required>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.code} — {b.name}</option>
                ))}
              </Select>
            </Field>
          </div>

          <Field label="Variant SKU" htmlFor="trf-var" required>
            <Select id="trf-var" name="variantId" required>
              {variants.map((v) => {
                const prod = Array.isArray(v.products) ? v.products[0] : v.products;
                return (
                  <option key={v.id} value={v.id}>
                    {v.sku} — {prod?.name}
                  </option>
                );
              })}
            </Select>
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Quantity" htmlFor="trf-qty" required>
              <Input id="trf-qty" name="quantity" type="number" min="1" defaultValue="1" required />
            </Field>
            <Field label="Specific Device Unit (optional)" htmlFor="trf-unit">
              <Select id="trf-unit" name="deviceUnitId" defaultValue="">
                <option value="">Bulk / Non-Serialized</option>
                {inStockUnits.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.unit_code} {u.imei_last4 ? `(••${u.imei_last4})` : ""}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Field label="Transfer Note" htmlFor="trf-note">
            <Input id="trf-note" name="notes" placeholder="Customer reservation rebalance" />
          </Field>

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>Close</Button>
            <Button type="submit" variant="primary" loading={pending}>Submit Request</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
