"use client";

import * as React from "react";
import { UserPlus } from "lucide-react";
import {
  Alert,
  Button,
  Field,
  Input,
  Modal,
  Select,
  Textarea,
} from "@platform/ui";
import { upsertBranchCustomerAction } from "@/features/commerce/actions";

export function CustomerUpsertModal({
  branches,
  defaultBranchId,
}: {
  branches: { id: string; code: string; name: string }[];
  defaultBranchId?: string | null;
}) {
  const [open, setOpen] = React.useState(false);
  const [state, action, pending] = React.useActionState(upsertBranchCustomerAction, {});

  return (
    <>
      <Button variant="signal" size="md" onClick={() => setOpen(true)}>
        <UserPlus className="h-4 w-4" aria-hidden="true" />
        Add / Update Customer
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Save Customer Profile"
        description="Creates or updates a customer matched by mobile number within your organization."
      >
        <form action={action} className="space-y-4">
          {state.error ? <Alert variant="danger">{state.error}</Alert> : null}
          {state.success ? <Alert variant="success">{state.success}</Alert> : null}

          <Field label="Primary Branch" htmlFor="cust-branch" required>
            <Select
              id="cust-branch"
              name="branchId"
              defaultValue={defaultBranchId ?? branches[0]?.id ?? ""}
              required
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.code})
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Full Name" htmlFor="cust-name" required>
            <Input id="cust-name" name="fullName" placeholder="e.g. Rohan Deshmukh" required />
          </Field>

          <Field label="Mobile Number" htmlFor="cust-phone" required>
            <Input id="cust-phone" name="phone" placeholder="9820012345" required />
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Email (Optional)" htmlFor="cust-email">
              <Input id="cust-email" name="email" type="email" />
            </Field>
            <Field label="B2B GSTIN (Optional)" htmlFor="cust-gstin">
              <Input id="cust-gstin" name="gstin" maxLength={15} />
            </Field>
          </div>

          <Field label="Notes (Optional)" htmlFor="cust-notes">
            <Textarea id="cust-notes" name="notes" rows={2} placeholder="VIP preferences or company info" />
          </Field>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Close
            </Button>
            <Button type="submit" variant="signal" disabled={pending}>
              {pending ? "Saving..." : "Save Customer"}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
