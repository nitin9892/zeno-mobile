"use client";

import * as React from "react";
import { KeyRound, ShieldAlert, UserPlus, Users } from "lucide-react";
import { resolveEffectiveBranchPermissions } from "@platform/business-logic";
import type { PermissionKey, RoleName } from "@platform/types";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Field,
  Input,
  Modal,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@platform/ui";
import {
  assignStaffBranchAction,
  setBranchPermissionOverrideAction,
  toggleBranchMembershipActiveAction,
} from "@/features/workforce/actions";

export interface BranchStaffRow {
  membershipId: string;
  userId: string;
  fullName: string;
  phone: string | null;
  branchId: string;
  branchCode: string;
  branchName: string;
  role: RoleName;
  isActive: boolean;
  overrides: { permissionKey: PermissionKey; effect: "grant" | "revoke" }[];
  activeTicketCount: number;
}

export interface RolePermRow {
  role: RoleName;
  permissionKey: PermissionKey;
  description: string;
}

export function StaffDirectoryManager({
  members,
  branches,
  rolePermissions,
  isOrgOwner,
  canManageAnyBranch,
  defaultBranchId,
}: {
  members: BranchStaffRow[];
  branches: { id: string; code: string; name: string }[];
  rolePermissions: RolePermRow[];
  isOrgOwner: boolean;
  canManageAnyBranch: boolean;
  defaultBranchId?: string | null;
}) {
  const [assignOpen, setAssignOpen] = React.useState(false);
  const [assignState, assignFormAction, assignPending] = React.useActionState(
    assignStaffBranchAction,
    {}
  );

  const [permTarget, setPermTarget] = React.useState<BranchStaffRow | null>(null);
  const [feedback, setFeedback] = React.useState<{ error?: string; success?: string }>({});
  const [isPending, startTransition] = React.useTransition();

  const allPermissionCatalog = React.useMemo(() => {
    const map = new Map<PermissionKey, string>();
    for (const rp of rolePermissions) {
      if (!map.has(rp.permissionKey)) {
        map.set(rp.permissionKey, rp.description);
      }
    }
    return Array.from(map.entries()).map(([key, description]) => ({ key, description }));
  }, [rolePermissions]);

  const roleDefaultsByRole = React.useMemo(() => {
    const map = new Map<RoleName, PermissionKey[]>();
    for (const rp of rolePermissions) {
      const list = map.get(rp.role) ?? [];
      list.push(rp.permissionKey);
      map.set(rp.role, list);
    }
    return map;
  }, [rolePermissions]);

  const activePermTarget = permTarget
    ? members.find((m) => m.membershipId === permTarget.membershipId) ?? permTarget
    : null;

  function handleToggleActive(membershipId: string, nextActive: boolean) {
    setFeedback({});
    startTransition(async () => {
      const res = await toggleBranchMembershipActiveAction(membershipId, nextActive);
      setFeedback(res);
    });
  }

  function handleOverride(
    membershipId: string,
    permissionKey: PermissionKey,
    effect: "grant" | "revoke" | "clear"
  ) {
    setFeedback({});
    startTransition(async () => {
      const res = await setBranchPermissionOverrideAction({
        membershipId,
        permissionKey,
        effect,
      });
      setFeedback(res);
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[var(--text-muted)]">
          Employees can hold distinct roles and explicit permission overrides at each assigned branch.
        </p>
        {canManageAnyBranch && branches.length > 0 ? (
          <Button variant="signal" size="md" onClick={() => setAssignOpen(true)}>
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Assign Employee to Branch
          </Button>
        ) : null}
      </div>

      {feedback.error ? <Alert variant="danger">{feedback.error}</Alert> : null}
      {feedback.success ? <Alert variant="success">{feedback.success}</Alert> : null}

      <Card>
        <CardHeader>
          <CardTitle>Branch Staff &amp; Technician Assignments ({members.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {members.length === 0 ? (
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="No branch assignments yet"
              description="Assign registered team members to branches as managers, sales executives, inventory leads, accountants, or technicians."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead>Role &amp; Load</TableHead>
                  <TableHead>Overrides</TableHead>
                  <TableHead>Status</TableHead>
                  {canManageAnyBranch ? <TableHead className="text-right">Controls</TableHead> : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.map((m) => (
                  <TableRow key={m.membershipId}>
                    <TableCell>
                      <p className="text-xs font-semibold text-[var(--text-primary)]">{m.fullName}</p>
                      <p className="font-mono text-[11px] text-[var(--text-muted)]">
                        {m.phone ?? m.userId.slice(0, 8)}
                      </p>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-mono">
                        {m.branchCode}
                      </Badge>
                      <span className="ml-2 text-xs text-[var(--text-secondary)]">{m.branchName}</span>
                    </TableCell>
                    <TableCell>
                      <Badge variant="champagne" className="capitalize">
                        {m.role.replace(/_/g, " ")}
                      </Badge>
                      {m.activeTicketCount > 0 ? (
                        <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                          {m.activeTicketCount} active repair jobs
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      {m.overrides.length === 0 ? (
                        <span className="text-xs text-[var(--text-muted)]">Role Defaults</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {m.overrides.map((ov) => (
                            <Badge
                              key={ov.permissionKey}
                              variant={ov.effect === "grant" ? "success" : "danger"}
                              className="font-mono text-[10px]"
                            >
                              {ov.effect === "grant" ? "+" : "-"}
                              {ov.permissionKey}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={m.isActive ? "success" : "danger"}>
                        {m.isActive ? "Active" : "Paused"}
                      </Badge>
                    </TableCell>
                    {canManageAnyBranch ? (
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setPermTarget(m)}
                          >
                            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                            Permissions
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={isPending}
                            onClick={() => handleToggleActive(m.membershipId, !m.isActive)}
                          >
                            {m.isActive ? "Pause" : "Activate"}
                          </Button>
                        </div>
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Assign Employee to Branch Modal */}
      <Modal
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        title="Assign Staff Member to Branch"
        description="Resolves a registered user by email and assigns or updates their branch role."
      >
        <form action={assignFormAction} className="space-y-4">
          {assignState.error ? <Alert variant="danger">{assignState.error}</Alert> : null}
          {assignState.success ? <Alert variant="success">{assignState.success}</Alert> : null}

          <Field label="Target Branch" htmlFor="st-branch" required>
            <Select
              id="st-branch"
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

          <Field
            label="Employee Registered Email"
            htmlFor="st-email"
            hint="Employee must have registered an account first via /register."
            required
          >
            <Input
              id="st-email"
              name="userEmail"
              type="email"
              placeholder="rahul@company.in"
              required
            />
          </Field>

          <Field label="Branch Role" htmlFor="st-role" required>
            <Select id="st-role" name="role" defaultValue="sales_executive">
              {isOrgOwner ? <option value="branch_manager">Branch Manager</option> : null}
              <option value="sales_executive">Sales Executive (POS, Orders, Intake)</option>
              <option value="inventory_manager">Inventory Manager (POs, Stock, Transfers)</option>
              <option value="accountant">Accountant (Finance, Refunds, Expenses)</option>
              <option value="technician">Technician (Job-Scoped Repair Bench)</option>
            </Select>
          </Field>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setAssignOpen(false)}>
              Close
            </Button>
            <Button type="submit" variant="signal" disabled={assignPending}>
              {assignPending ? "Assigning..." : "Save Assignment"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Per-Branch Permission Overrides Matrix Modal */}
      <Modal
        open={Boolean(activePermTarget)}
        onClose={() => setPermTarget(null)}
        title={`Branch Permissions — ${activePermTarget?.fullName ?? ""}`}
        description={
          activePermTarget
            ? `${activePermTarget.branchCode} · Role: ${activePermTarget.role.replace(/_/g, " ")}. Overrides apply strictly to this branch.`
            : undefined
        }
        className="max-w-3xl"
      >
        {activePermTarget ? (
          <div className="space-y-4">
            <Alert variant="info" className="flex items-start gap-2 text-xs">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Enforced directly in PostgreSQL RLS via `private.has_branch_permission`. Non-owner managers cannot grant permissions they do not hold.
              </span>
            </Alert>

            <div className="max-h-[26rem] space-y-2 overflow-y-auto pr-1">
              {allPermissionCatalog.map((perm) => {
                const roleDefaults = roleDefaultsByRole.get(activePermTarget.role) ?? [];
                const isDefault = roleDefaults.includes(perm.key);
                const override = activePermTarget.overrides.find(
                  (o) => o.permissionKey === perm.key
                );
                const effectiveSet = resolveEffectiveBranchPermissions({
                  isOrgOwner: false,
                  roleDefaults,
                  overrides: activePermTarget.overrides,
                });
                const isAllowed = effectiveSet.has(perm.key);

                return (
                  <div
                    key={perm.key}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] p-2.5 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono font-semibold text-[var(--text-primary)]">
                          {perm.key}
                        </span>
                        <Badge variant={isAllowed ? "success" : "outline"} className="text-[10px]">
                          {isAllowed ? "Allowed" : "Denied"}
                        </Badge>
                        {override ? (
                          <Badge
                            variant={override.effect === "grant" ? "champagne" : "danger"}
                            className="text-[10px]"
                          >
                            Override: {override.effect}
                          </Badge>
                        ) : isDefault ? (
                          <span className="text-[10px] text-[var(--text-muted)]">
                            (Role default)
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                        {perm.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant={override?.effect === "grant" ? "primary" : "outline"}
                        disabled={isPending}
                        onClick={() =>
                          handleOverride(activePermTarget.membershipId, perm.key, "grant")
                        }
                      >
                        Grant
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={override?.effect === "revoke" ? "danger" : "outline"}
                        disabled={isPending}
                        onClick={() =>
                          handleOverride(activePermTarget.membershipId, perm.key, "revoke")
                        }
                      >
                        Revoke
                      </Button>
                      {override ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={isPending}
                          onClick={() =>
                            handleOverride(activePermTarget.membershipId, perm.key, "clear")
                          }
                        >
                          Reset
                        </Button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
