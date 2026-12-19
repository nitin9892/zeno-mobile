"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import {
  Alert,
  Button,
  Field,
  Input,
  Modal,
  Select,
} from "@platform/ui";
import { upsertBranchSparePartAction } from "@/features/repairs/actions";

export function SparePartModal({
  branches,
  defaultBranchId,
}: {
  branches: { id: string; code: string; name: string }[];
  defaultBranchId?: string | null;
}) {
  const [open, setOpen] = React.useState(false);
  const [state, action, pending] = React.useActionState(upsertBranchSparePartAction, {});

  return (
    <>
      <Button variant="outline" size="md" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" aria-hidden="true" />
        Add / Restock Spare Part
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Branch Spare Parts Inventory"
        description="Creates or adds stock to an auditable branch spare part SKU with isolated purchase cost."
      >
        <form action={action} className="space-y-4">
          {state.error ? <Alert variant="danger">{state.error}</Alert> : null}
          {state.success ? <Alert variant="success">{state.success}</Alert> : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Branch" htmlFor="sp-branch" required>
              <Select
                id="sp-branch"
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
            <Field label="Part SKU" htmlFor="sp-sku" required>
              <Input id="sp-sku" name="partSku" placeholder="PRT-IP15-BAT" required />
            </Field>
          </div>

          <Field label="Spare Part Name" htmlFor="sp-name" required>
            <Input id="sp-name" name="name" placeholder="iPhone 15 OEM Battery Cell" required />
          </Field>

          <Field label="Compatible Models (Optional)" htmlFor="sp-models">
            <Input id="sp-models" name="compatibleModels" placeholder="iPhone 15, iPhone 15 Plus" />
          </Field>

          <div className="grid gap-3 sm:grid-cols-4">
            <Field label="Qty (+ Stock In)" htmlFor="sp-qty" required>
              <Input id="sp-qty" name="initialQty" type="number" defaultValue="5" required />
            </Field>
            <Field label="Low Alert" htmlFor="sp-thresh" required>
              <Input id="sp-thresh" name="lowStockThreshold" type="number" defaultValue="2" required />
            </Field>
            <Field label="Sell Price (₹)" htmlFor="sp-sell" required>
              <Input id="sp-sell" name="unitSellingRupees" placeholder="4500" required />
            </Field>
            <Field label="Cost Price (₹)" htmlFor="sp-cost">
              <Input id="sp-cost" name="unitCostRupees" placeholder="2800" />
            </Field>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Close
            </Button>
            <Button type="submit" variant="signal" disabled={pending}>
              {pending ? "Saving..." : "Save Spare Part"}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
