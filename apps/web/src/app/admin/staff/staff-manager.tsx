"use client";

import * as React from "react";
import {
  CheckCircle2,
  KeyRound,
  Lock,
  ShieldAlert,
  SlidersHorizontal,
  UserPlus,
  Users,
  Wrench,
} from "lucide-react";
import {
  detectActiveWorkModules,
  resolveEffectiveBranchPermissions,
  WORK_MODULE_DEFINITIONS,
  WORK_PRESETS,
  type WorkModuleId,
  type WorkPresetDefinition,
} from "@platform/business-logic";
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
  cn,
} from "@platform/ui";
import {
  assignStaffWorkScopeAction,
  setBranchPermissionOverrideAction,
  toggleBranchMembershipActiveAction,
} from "@/features/workforce/actions";

export interface BranchStaffRow {
  membershipId: string;
  userId: string;
  fullName: string;
  email: string | null;
  emailConfirmed: boolean;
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

type AssignableRole = Exclude<RoleName, "owner" | "customer">;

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
  const [workModalOpen, setWorkModalOpen] = React.useState(false);
  const [editingMember, setEditingMember] = React.useState<BranchStaffRow | null>(null);

  const [branchId, setBranchId] = React.useState(defaultBranchId ?? branches[0]?.id ?? "");
  const [userEmail, setUserEmail] = React.useState("");
  const [fullName, setFullName] = React.useState("");
  const [createNewLogin, setCreateNewLogin] = React.useState(false);
  const [newPassword, setNewPassword] = React.useState("");
  const [selectedRole, setSelectedRole] = React.useState<AssignableRole>("inventory_manager");
  const [selectedModules, setSelectedModules] = React.useState<WorkModuleId[]>(["phones", "stock"]);
  const [activePresetId, setActivePresetId] = React.useState<string | null>("phone_stock");

  const [permTarget, setPermTarget] = React.useState<BranchStaffRow | null>(null);
  const [feedback, setFeedback] = React.useState<{ error?: string; success?: string }>({});
  const [modalFeedback, setModalFeedback] = React.useState<{ error?: string; success?: string }>({});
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

  const visiblePresets = React.useMemo(
    () => WORK_PRESETS.filter((p) => isOrgOwner || p.role !== "branch_manager"),
    [isOrgOwner]
  );

  function openNewAssignModal() {
    setEditingMember(null);
    setModalFeedback({});
    setBranchId(defaultBranchId ?? branches[0]?.id ?? "");
    setUserEmail("");
    setFullName("");
    setCreateNewLogin(false);
    setNewPassword("");
    setSelectedRole("inventory_manager");
    setSelectedModules(["phones", "stock"]);
    setActivePresetId("phone_stock");
    setWorkModalOpen(true);
  }

  function openEditMemberWork(member: BranchStaffRow) {
    const defaults = roleDefaultsByRole.get(member.role) ?? [];
    const effective = Array.from(
      resolveEffectiveBranchPermissions({
        isOrgOwner: false,
        roleDefaults: defaults,
        overrides: member.overrides,
      })
    );
    const activeMods = detectActiveWorkModules(member.role, effective);
    const assignableRole: AssignableRole =
      member.role === "owner" || member.role === "customer"
        ? "sales_executive"
        : member.role;

    setEditingMember(member);
    setModalFeedback({});
    setBranchId(member.branchId);
    setUserEmail(member.email ?? "");
    setFullName(member.fullName);
    setCreateNewLogin(false);
    setNewPassword("");
    setSelectedRole(assignableRole);
    setSelectedModules(activeMods);
    setActivePresetId(null);
    setWorkModalOpen(true);
  }

  function applyPreset(preset: WorkPresetDefinition) {
    setActivePresetId(preset.id);
    setSelectedRole(preset.role);
    setSelectedModules([...preset.modules]);
  }

  function toggleModule(modId: WorkModuleId) {
    setActivePresetId(null);
    if (selectedRole === "technician" && modId !== "repair_bench") {
      // Automatically upgrade role to sales_executive when Owner explicitly grants phone/desk modules
      setSelectedRole("sales_executive");
    }
    setSelectedModules((prev) =>
      prev.includes(modId) ? prev.filter((id) => id !== modId) : [...prev, modId]
    );
  }

  function handleSaveWorkAssignment(e: React.FormEvent) {
    e.preventDefault();
    setModalFeedback({});
    setFeedback({});

    startTransition(async () => {
      const res = await assignStaffWorkScopeAction({
        branchId,
        userEmail: userEmail.trim(),
        fullName: fullName.trim() || undefined,
        newPassword: createNewLogin && newPassword.trim() ? newPassword : "",
        role: selectedRole,
        modules: selectedRole === "technician" ? ["repair_bench"] : selectedModules,
        isActive: editingMember ? editingMember.isActive : true,
      });

      if (res.error) {
        setModalFeedback({ error: res.error });
        return;
      }

      setWorkModalOpen(false);
      setFeedback({ success: res.success });
    });
  }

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

  const moduleLabelMap = React.useMemo(
    () => new Map(WORK_MODULE_DEFINITIONS.map((m) => [m.id, m.label])),
    []
  );

  const selectedHasPhoneAccess = selectedModules.some((m) =>
    ["phones", "stock", "pos", "orders", "customers"].includes(m)
  );
  const selectedIsRepairOnly =
    selectedRole === "technician" ||
    (selectedModules.length > 0 && !selectedHasPhoneAccess && selectedModules.includes("repair_desk"));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[var(--text-muted)]">
          Tap <strong>Assign Work</strong> or <strong>Edit Work</strong> on any employee to choose exact portals they can open.
        </p>
        {canManageAnyBranch && branches.length > 0 ? (
          <Button variant="signal" size="lg" onClick={openNewAssignModal}>
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Assign Work / Add Staff
          </Button>
        ) : null}
      </div>

      {feedback.error ? <Alert variant="danger">{feedback.error}</Alert> : null}
      {feedback.success ? <Alert variant="success">{feedback.success}</Alert> : null}

      <Card>
        <CardHeader>
          <CardTitle>Team Work Assignments ({members.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {members.length === 0 ? (
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="No staff assigned yet"
              description="Tap '+ Assign Work / Add Staff' to set up a Repair Technician, Repair Desk Lead, or Phone & Stock worker."
            />
          ) : (
            <div className="space-y-3">
              {members.map((m) => {
                const roleDefaults = roleDefaultsByRole.get(m.role) ?? [];
                const effective = Array.from(
                  resolveEffectiveBranchPermissions({
                    isOrgOwner: false,
                    roleDefaults,
                    overrides: m.overrides,
                  })
                );
                const activeMods = detectActiveWorkModules(m.role, effective);
                const isRepairIsolated =
                  m.role === "technician" ||
                  (!activeMods.some((x) => ["phones", "stock", "pos", "orders", "customers"].includes(x)) &&
                    activeMods.includes("repair_desk"));

                return (
                  <div
                    key={m.membershipId}
                    className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)]/40 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-2 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-[var(--text-primary)]">
                          {m.fullName}
                        </p>
                        <Badge variant="outline" className="font-mono text-[11px]">
                          {m.branchCode}
                        </Badge>
                        <Badge variant={m.isActive ? "success" : "danger"} className="text-[11px]">
                          {m.isActive ? "Active" : "Paused"}
                        </Badge>
                        {!m.emailConfirmed ? (
                          <Badge variant="warning" className="text-[11px]">
                            Email Verify Pending
                          </Badge>
                        ) : null}
                      </div>

                      <p className="font-mono text-xs text-[var(--text-muted)]">
                        {m.email ?? m.userId.slice(0, 8)} ·{" "}
                        <span className="capitalize">{m.role.replace(/_/g, " ")}</span>
                        {m.activeTicketCount > 0 ? ` · ${m.activeTicketCount} active repair jobs` : ""}
                      </p>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {activeMods.length === 0 ? (
                          <Badge variant="danger" className="text-[11px]">
                            No modules assigned (Locked)
                          </Badge>
                        ) : (
                          activeMods.map((mod) => (
                            <Badge
                              key={mod}
                              variant={mod.startsWith("repair") ? "champagne" : "neutral"}
                              className="text-[11px]"
                            >
                              {moduleLabelMap.get(mod) ?? mod}
                            </Badge>
                          ))
                        )}
                        {isRepairIsolated ? (
                          <Badge variant="outline" className="gap-1 border-emerald-500/40 text-emerald-400 text-[10px]">
                            <Lock className="h-3 w-3" aria-hidden="true" />
                            Phones &amp; Sales Locked
                          </Badge>
                        ) : null}
                      </div>
                    </div>

                    {canManageAnyBranch ? (
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Button
                          size="md"
                          variant="signal"
                          onClick={() => openEditMemberWork(m)}
                        >
                          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit Work
                        </Button>
                        <Button
                          size="md"
                          variant="outline"
                          onClick={() => setPermTarget(m)}
                        >
                          <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                          Advanced
                        </Button>
                        <Button
                          size="md"
                          variant="ghost"
                          disabled={isPending}
                          onClick={() => handleToggleActive(m.membershipId, !m.isActive)}
                        >
                          {m.isActive ? "Pause" : "Activate"}
                        </Button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Simple 1-Screen Work Assignment Modal */}
      <Modal
        open={workModalOpen}
        onClose={() => setWorkModalOpen(false)}
        title={editingMember ? `Edit Work — ${editingMember.fullName}` : "Assign Staff Work"}
        description="Choose exactly what this employee can access. Everything else stays locked for you."
        className="max-w-2xl"
      >
        <form onSubmit={handleSaveWorkAssignment} className="space-y-5">
          {modalFeedback.error ? <Alert variant="danger">{modalFeedback.error}</Alert> : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Shop / Branch" htmlFor="wk-branch" required>
              <Select
                id="wk-branch"
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                disabled={Boolean(editingMember)}
                required
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Employee Email" htmlFor="wk-email" required>
              <Input
                id="wk-email"
                type="email"
                value={userEmail}
                onChange={(e) => setUserEmail(e.target.value)}
                placeholder="staff@shop.in"
                readOnly={Boolean(editingMember)}
                required
              />
            </Field>
          </div>

          {!editingMember ? (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)]/40 p-3">
              <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={createNewLogin}
                  onChange={(e) => setCreateNewLogin(e.target.checked)}
                  className="h-4 w-4 rounded accent-[var(--accent-signal)]"
                />
                <span>New employee? Create their login password right now</span>
              </label>

              {createNewLogin ? (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <Field label="Staff Name" htmlFor="wk-name">
                    <Input
                      id="wk-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ramesh / Rohit"
                    />
                  </Field>
                  <Field
                    label="Initial Password (min 8 chars)"
                    htmlFor="wk-pass"
                    required={createNewLogin}
                  >
                    <Input
                      id="wk-pass"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      minLength={8}
                      required={createNewLogin}
                    />
                  </Field>
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              1. Quick Work Role (Tap One)
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {visiblePresets.map((preset) => {
                const isSelected = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={cn(
                      "flex flex-col items-start rounded-xl border p-3 text-left transition cursor-pointer",
                      isSelected
                        ? "border-[var(--accent-signal)] bg-[var(--accent-signal)]/10"
                        : "border-[var(--border-subtle)] hover:border-[var(--border-default)]"
                    )}
                  >
                    <span className="text-sm font-semibold text-[var(--text-primary)]">
                      {preset.label}
                    </span>
                    <span className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {preset.shortDesc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                2. Fine-Tune Exact Access
              </p>
              <span className="text-xs text-[var(--text-muted)]">
                Base Role: <strong className="capitalize">{selectedRole.replace(/_/g, " ")}</strong>
              </span>
            </div>

            {selectedRole === "technician" ? (
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3.5 text-xs text-emerald-200 space-y-2">
                <div className="flex items-center gap-2 font-semibold">
                  <Wrench className="h-4 w-4 text-emerald-400" />
                  Strict Repair Bench Mode Active (`/technician` only)
                </div>
                <p>
                  This technician can ONLY open assigned repair jobs, add repair notes/photos, request spares, and submit QC. Phones, stock, POS, orders, and customers are 100% blocked.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRole("sales_executive");
                    setSelectedModules(["repair_desk"]);
                    setActivePresetId("repair_desk");
                  }}
                  className="underline font-medium text-emerald-300 cursor-pointer"
                >
                  Need them to also check-in customers or manage Phone sales? Switch to Staff Work Mode
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {(["phones", "repairs", "management"] as const).map((grp) => {
                  const items = WORK_MODULE_DEFINITIONS.filter((m) => {
                    if (m.id === "repair_bench") return false;
                    if (!isOrgOwner && m.group === "management") return false;
                    return m.group === grp;
                  });
                  if (items.length === 0) return null;

                  const heading =
                    grp === "phones"
                      ? "Phone Shop & Sales Modules"
                      : grp === "repairs"
                        ? "Repair Workshop Desk"
                        : "Management / Accounts Modules (Optional)";

                  return (
                    <div key={grp} className="space-y-1.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                        {heading}
                      </p>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {items.map((mod) => {
                          const checked = selectedModules.includes(mod.id);
                          return (
                            <label
                              key={mod.id}
                              className={cn(
                                "flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition",
                                checked
                                  ? "border-[var(--accent-champagne)] bg-[var(--accent-champagne)]/10"
                                  : "border-[var(--border-subtle)] hover:bg-[var(--surface-elevated)]/50"
                              )}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleModule(mod.id)}
                                className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[var(--accent-signal)]"
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-[var(--text-primary)]">
                                  {mod.label}
                                </p>
                                <p className="text-[11px] text-[var(--text-muted)]">
                                  {mod.description}
                                </p>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Clear Summary Strip */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3 text-xs space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
              <CheckCircle2 className="h-4 w-4 text-[var(--accent-signal)]" />
              What they will see on login:
            </div>
            {selectedRole === "technician" ? (
              <p className="text-[var(--text-secondary)]">
                <strong>Technician Bench (`/technician`)</strong> — Only repair jobs assigned to them. Zero phone sales, stock, prices, or customers.
              </p>
            ) : selectedIsRepairOnly ? (
              <p className="text-[var(--text-secondary)]">
                <strong>Staff Repair Desk (`/staff/quotations`)</strong> — Only repair intake, quotes, tech assignment &amp; handover. Phone inventory, adding phones, POS, orders &amp; customers stay completely hidden.
              </p>
            ) : (
              <p className="text-[var(--text-secondary)]">
                <strong>
                  {selectedRole === "branch_manager" || selectedRole === "accountant"
                    ? "Branch Portal"
                    : "Staff Portal (`/staff`)"}
                </strong>{" "}
                with only:{" "}
                {selectedModules.length > 0
                  ? selectedModules.map((id) => moduleLabelMap.get(id)).join(", ")
                  : "None (select at least one module)"}
                .
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setWorkModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="signal" size="lg" loading={isPending}>
              {editingMember ? "Save Work Changes" : "Save Work Assignment"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Advanced Raw Permission Overrides Matrix Modal */}
      <Modal
        open={Boolean(activePermTarget)}
        onClose={() => setPermTarget(null)}
        title={`Advanced Permissions — ${activePermTarget?.fullName ?? ""}`}
        description={
          activePermTarget
            ? `${activePermTarget.branchCode} · Base Role: ${activePermTarget.role.replace(/_/g, " ")}.`
            : undefined
        }
        className="max-w-3xl"
      >
        {activePermTarget ? (
          <div className="space-y-4">
            <Alert variant="info" className="flex items-start gap-2 text-xs">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Enforced directly in PostgreSQL RLS via <code className="font-mono">private.has_branch_permission</code>. For normal setup, use <strong>Edit Work</strong> instead.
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
