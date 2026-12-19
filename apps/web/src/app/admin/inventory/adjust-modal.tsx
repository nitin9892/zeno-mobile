"use client";

import * as React from "react";
import { SlidersHorizontal } from "lucide-react";
import { adjustInventoryAction, type InventoryActionState } from "@/features/inventory/actions";
import { Alert, Button, Field, Input, Modal, Select } from "@platform/ui";

export function AdjustInventoryModal({
  branches,
  variants,
}: {
  branches: { id: string; code: string; name: string }[];
  variants: { id: string; sku: string; title: string; products: { name: string } | { name: string }[] | null }[];
}) {
  const [open, setOpen] = React.useState(false);
  const [state, action, pending] = React.useActionState<InventoryActionState, FormData>(
    adjustInventoryAction,
    {}
  );

  return (
    <>
      <Button variant="signal" size="sm" onClick={() => setOpen(true)}>
        <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
        Adjust Stock
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Audited Stock Adjustment"
        description="Every change creates an immutable inventory movement entry."
      >
        <form action={action} className="space-y-4">
          {state.error ? <Alert variant="danger">{state.error}</Alert> : null}
          {state.success ? <Alert variant="success">{state.success}</Alert> : null}

          <Field label="Branch" htmlFor="adj-branch" required>
            <Select id="adj-branch" name="branchId" required>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} — {b.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Variant SKU" htmlFor="adj-var" required>
            <Select id="adj-var" name="variantId" required>
              {variants.map((v) => {
                const prod = Array.isArray(v.products) ? v.products[0] : v.products;
                return (
                  <option key={v.id} value={v.id}>
                    {v.sku} — {prod?.name} ({v.title})
                  </option>
                );
              })}
            </Select>
          </Field>

          <Field label="Quantity Delta (e.g. +2 or -1)" htmlFor="adj-delta" required>
            <Input id="adj-delta" name="quantityDelta" type="number" required />
          </Field>

          <Field label="Audit Reason" htmlFor="adj-note" required>
            <Input id="adj-note" name="note" placeholder="Physical stock count reconciliation" required />
          </Field>

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Close
            </Button>
            <Button type="submit" variant="primary" loading={pending}>
              Record Adjustment
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
