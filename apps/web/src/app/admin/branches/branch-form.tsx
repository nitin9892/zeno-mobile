"use client";

import * as React from "react";
import { Plus, SlidersHorizontal } from "lucide-react";
import {
  createBranchAction,
  updateBranchCapabilitiesAction,
  type BranchActionState,
} from "./actions";
import { Alert, Button, Field, Input, Modal } from "@platform/ui";

export function CreateBranchModal() {
  const [open, setOpen] = React.useState(false);
  const [state, action, pending] = React.useActionState<BranchActionState, FormData>(
    createBranchAction,
    {}
  );

  return (
    <>
      <Button variant="signal" size="md" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" aria-hidden="true" />
        Add Branch
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add Physical Branch or Hub"
        description="Configure location details and which retail, repair, buyback, or shipping capabilities operate here."
        className="max-w-2xl"
      >
        <form action={action} className="space-y-4">
          {state.error ? <Alert variant="danger">{state.error}</Alert> : null}
          {state.success ? <Alert variant="success">{state.success}</Alert> : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Branch Code" htmlFor="branch-code" required>
              <Input id="branch-code" name="code" placeholder="DEL-CP1" required />
            </Field>
            <Field label="URL Slug" htmlFor="branch-slug" required>
              <Input id="branch-slug" name="slug" placeholder="delhi-connaught-place" required />
            </Field>
          </div>

          <Field label="Branch Name" htmlFor="branch-name" required>
            <Input id="branch-name" name="name" placeholder="Delhi Connaught Place Flagship" required />
          </Field>

          <Field label="Address Line 1" htmlFor="branch-addr1" required>
            <Input id="branch-addr1" name="addressLine1" placeholder="Block B-14, Inner Circle" required />
          </Field>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="City" htmlFor="branch-city" required>
              <Input id="branch-city" name="city" placeholder="New Delhi" required />
            </Field>
            <Field label="State" htmlFor="branch-state" required>
              <Input id="branch-state" name="state" placeholder="Delhi" required />
            </Field>
            <Field label="PIN Code" htmlFor="branch-pin" required>
              <Input id="branch-pin" name="postalCode" placeholder="110001" required />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Phone" htmlFor="branch-phone">
              <Input id="branch-phone" name="phone" placeholder="+91 11 4000 1003" />
            </Field>
            <Field label="Email" htmlFor="branch-email">
              <Input id="branch-email" name="email" type="email" placeholder="cp@example-retail.in" />
            </Field>
            <Field label="GSTIN" htmlFor="branch-gstin">
              <Input id="branch-gstin" name="gstin" placeholder="07AAACZ0000A1Z2" />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-3 text-xs sm:grid-cols-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" name="supportsRetail" defaultChecked />
              <span>Retail Store</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" name="supportsRepairs" defaultChecked />
              <span>Repair Lab</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" name="supportsBuyback" defaultChecked />
              <span>Buyback / Exchange</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" name="supportsPickup" defaultChecked />
              <span>Store Pickup</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" name="supportsPanIndiaShipping" />
              <span>Pan-India Shipping</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" name="isWarehouse" />
              <span>Warehouse Only</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={pending}>
              Save Branch
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export function EditBranchCapabilitiesModal({
  branch,
}: {
  branch: {
    id: string;
    code: string;
    name: string;
    phone: string | null;
    gstin: string | null;
    supports_retail: boolean;
    supports_repairs: boolean;
    supports_buyback: boolean;
    supports_pickup: boolean;
    supports_pan_india_shipping: boolean;
  };
}) {
  const [open, setOpen] = React.useState(false);
  const [state, action, pending] = React.useActionState<BranchActionState, FormData>(
    updateBranchCapabilitiesAction,
    {}
  );

  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)} title="Configure capabilities">
        <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`Configure ${branch.name} (${branch.code})`}
        description="Customize retail, repair, buyback, pickup, and shipping operations per physical location."
      >
        <form action={action} className="space-y-4">
          <input type="hidden" name="branchId" value={branch.id} />
          {state.error ? <Alert variant="danger">{state.error}</Alert> : null}
          {state.success ? <Alert variant="success">{state.success}</Alert> : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Branch Phone" htmlFor={`ep-${branch.id}`}>
              <Input id={`ep-${branch.id}`} name="phone" defaultValue={branch.phone ?? ""} />
            </Field>
            <Field label="GSTIN" htmlFor={`eg-${branch.id}`}>
              <Input
                id={`eg-${branch.id}`}
                name="gstin"
                defaultValue={branch.gstin ?? ""}
                maxLength={15}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-3 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" name="supportsRetail" defaultChecked={branch.supports_retail} />
              <span>Retail Counter &amp; Stock</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" name="supportsRepairs" defaultChecked={branch.supports_repairs} />
              <span>Repair Workbench</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" name="supportsBuyback" defaultChecked={branch.supports_buyback} />
              <span>Exchange / Buyback</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" name="supportsPickup" defaultChecked={branch.supports_pickup} />
              <span>Online Order Pickup</span>
            </label>
            <label className="flex items-center gap-2 col-span-2 cursor-pointer">
              <input
                type="checkbox"
                name="supportsPanIndiaShipping"
                defaultChecked={branch.supports_pan_india_shipping}
              />
              <span>Pan-India Courier Dispatch</span>
            </label>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Close
            </Button>
            <Button type="submit" variant="signal" disabled={pending}>
              {pending ? "Updating..." : "Save Capabilities"}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
