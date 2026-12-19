"use client";

import * as React from "react";
import { PackageCheck, Plus, UserPlus } from "lucide-react";
import {
  createPurchaseOrderAction,
  createSupplierAction,
  receivePurchaseItemAction,
  type InventoryActionState,
} from "@/features/inventory/actions";
import { Alert, Button, Field, Input, Modal, Select } from "@platform/ui";

export function ProcurementControls({
  suppliers,
  branches,
  variants,
}: {
  suppliers: { id: string; name: string }[];
  branches: { id: string; code: string; name: string }[];
  variants: { id: string; sku: string; title: string; products: { name: string } | { name: string }[] | null }[];
}) {
  const [modal, setModal] = React.useState<"supplier" | "po" | null>(null);
  const [supState, supAction, supPending] = React.useActionState<InventoryActionState, FormData>(
    createSupplierAction,
    {}
  );
  const [poState, poAction, poPending] = React.useActionState<InventoryActionState, FormData>(
    createPurchaseOrderAction,
    {}
  );

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => setModal("supplier")}>
          <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
          New Supplier
        </Button>
        <Button variant="signal" size="sm" onClick={() => setModal("po")}>
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Create Purchase Order
        </Button>
      </div>

      <Modal open={modal === "supplier"} onClose={() => setModal(null)} title="Add Supplier">
        <form action={supAction} className="space-y-4">
          {supState.error ? <Alert variant="danger">{supState.error}</Alert> : null}
          {supState.success ? <Alert variant="success">{supState.success}</Alert> : null}
          <Field label="Supplier Name" htmlFor="sup-name" required>
            <Input id="sup-name" name="name" placeholder="Redington India Ltd" required />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Contact Person" htmlFor="sup-contact">
              <Input id="sup-contact" name="contactName" />
            </Field>
            <Field label="Phone" htmlFor="sup-phone">
              <Input id="sup-phone" name="phone" />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Email" htmlFor="sup-email">
              <Input id="sup-email" name="email" type="email" />
            </Field>
            <Field label="GSTIN" htmlFor="sup-gst">
              <Input id="sup-gst" name="gstin" />
            </Field>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setModal(null)}>Close</Button>
            <Button type="submit" variant="primary" loading={supPending}>Save Supplier</Button>
          </div>
        </form>
      </Modal>

      <Modal open={modal === "po"} onClose={() => setModal(null)} title="Create Purchase Order" className="max-w-xl">
        <form action={poAction} className="space-y-4">
          {poState.error ? <Alert variant="danger">{poState.error}</Alert> : null}
          {poState.success ? <Alert variant="success">{poState.success}</Alert> : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="PO Number" htmlFor="po-num" required>
              <Input id="po-num" name="poNumber" placeholder="PO-2026-0001" required />
            </Field>
            <Field label="Receiving Branch" htmlFor="po-branch" required>
              <Select id="po-branch" name="branchId" required>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.code} — {b.name}</option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Supplier" htmlFor="po-sup" required>
            <Select id="po-sup" name="supplierId" required>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Variant SKU" htmlFor="po-var" required>
            <Select id="po-var" name="variantId" required>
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
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Ordered Qty" htmlFor="po-qty" required>
              <Input id="po-qty" name="orderedQty" type="number" min="1" defaultValue="1" required />
            </Field>
            <Field label="Unit Cost (₹)" htmlFor="po-cost" required>
              <Input id="po-cost" name="unitCostRupees" placeholder="52000" required />
            </Field>
          </div>
          <Field label="Notes" htmlFor="po-notes">
            <Input id="po-notes" name="notes" />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setModal(null)}>Close</Button>
            <Button type="submit" variant="primary" loading={poPending}>Create PO</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export function ReceivePoItemModal({
  itemId,
  sku,
  isSerialized,
  remainingQty,
}: {
  itemId: string;
  sku: string;
  isSerialized: boolean;
  remainingQty: number;
}) {
  const [open, setOpen] = React.useState(false);
  const [state, action, pending] = React.useActionState<InventoryActionState, FormData>(
    receivePurchaseItemAction,
    {}
  );

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
        Receive ({remainingQty} left)
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`Receive ${sku}`}
        description={
          isSerialized
            ? "Serialized handsets are received 1 unit at a time with IMEI-1 and optional condition inspection."
            : "Non-serialized items increment branch balance atomically."
        }
        className="max-w-xl"
      >
        <form action={action} className="space-y-4">
          <input type="hidden" name="purchaseItemId" value={itemId} />
          {state.error ? <Alert variant="danger">{state.error}</Alert> : null}
          {state.success ? <Alert variant="success">{state.success}</Alert> : null}

          {isSerialized ? (
            <>
              <input type="hidden" name="receiveQty" value="1" />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="IMEI-1 (15 digits)" htmlFor={`imei1-${itemId}`} required>
                  <Input id={`imei1-${itemId}`} name="imei1" placeholder="356789012345678" required />
                </Field>
                <Field label="Serial Number" htmlFor={`sn-${itemId}`}>
                  <Input id={`sn-${itemId}`} name="serialNumber" />
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Condition Grade" htmlFor={`grade-${itemId}`}>
                  <Select id={`grade-${itemId}`} name="conditionGrade" defaultValue="">
                    <option value="">Sealed New</option>
                    <option value="A+">Grade A+</option>
                    <option value="A">Grade A</option>
                    <option value="B">Grade B</option>
                    <option value="C">Grade C</option>
                  </Select>
                </Field>
                <Field label="Battery % (if verified)" htmlFor={`bat-${itemId}`}>
                  <Input id={`bat-${itemId}`} name="batteryPct" type="number" min="1" max="100" />
                </Field>
                <Field label="Override Price (₹)" htmlFor={`sp-${itemId}`}>
                  <Input id={`sp-${itemId}`} name="sellingPriceRupees" placeholder="Optional" />
                </Field>
              </div>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input type="checkbox" name="batteryVerified" />
                <span>Battery health physically verified</span>
              </label>
            </>
          ) : (
            <Field label={`Receive Quantity (max ${remainingQty})`} htmlFor={`qty-${itemId}`} required>
              <Input
                id={`qty-${itemId}`}
                name="receiveQty"
                type="number"
                min="1"
                max={remainingQty}
                defaultValue={String(remainingQty)}
                required
              />
            </Field>
          )}

          <Field label="Receiving Note" htmlFor={`note-${itemId}`}>
            <Input id={`note-${itemId}`} name="note" placeholder="GRN check passed" />
          </Field>

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>Close</Button>
            <Button type="submit" variant="primary" loading={pending}>Confirm Receipt</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
