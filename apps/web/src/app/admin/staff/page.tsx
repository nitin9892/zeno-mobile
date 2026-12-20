import Link from "next/link";
import type { PermissionKey, RoleName } from "@platform/types";
import { requireAdminRouteAccess, viewerHasBranchPermission } from "@/lib/auth/dal";
import { getStaffDirectoryData } from "@/features/workforce/queries";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  StatCard,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  cn,
} from "@platform/ui";
import { StaffDirectoryManager, type BranchStaffRow, type RolePermRow } from "./staff-manager";

export const dynamic = "force-dynamic";

export default async function AdminStaffPage({
  searchParams,
}: {
  searchParams: Promise<{ branchId?: string }>;
}) {
  const viewer = await requireAdminRouteAccess("/admin/staff");
  const sp = await searchParams;
  const branchFilterId = sp.branchId || null;

  const data = await getStaffDirectoryData(branchFilterId);

  const assignmentCounts = new Map<string, number>();
  for (const a of data.activeTechAssignments) {
    const k = `${a.branch_id}:${a.technician_id}`;
    assignmentCounts.set(k, (assignmentCounts.get(k) ?? 0) + 1);
  }

  const emailMap = new Map<string, { email: string; emailConfirmed: boolean }>();
  for (const row of data.directoryEmails ?? []) {
    if (row.user_id && row.email) {
      emailMap.set(row.user_id, {
        email: row.email,
        emailConfirmed: Boolean(row.email_confirmed),
      });
    }
  }

  const members: BranchStaffRow[] = data.branchMemberships.map((bm) => {
    const branch = Array.isArray(bm.branches) ? bm.branches[0] : bm.branches;
    const prof = Array.isArray(bm.profiles) ? bm.profiles[0] : bm.profiles;
    const emailInfo = emailMap.get(bm.user_id);

    return {
      membershipId: bm.id,
      userId: bm.user_id,
      fullName: prof?.full_name ?? emailInfo?.email?.split("@")[0] ?? `Staff (${bm.user_id.slice(0, 6)})`,
      email: emailInfo?.email ?? null,
      emailConfirmed: emailInfo?.emailConfirmed ?? true,
      phone: prof?.phone ?? null,
      branchId: bm.branch_id,
      branchCode: branch?.code ?? "",
      branchName: branch?.name ?? "",
      role: bm.role as RoleName,
      isActive: bm.is_active,
      overrides: (bm.branch_membership_permissions ?? []).map((ov) => ({
        permissionKey: ov.permission_key as PermissionKey,
        effect: ov.effect,
      })),
      activeTicketCount: assignmentCounts.get(`${bm.branch_id}:${bm.user_id}`) ?? 0,
    };
  });

  const rolePermissions: RolePermRow[] = data.rolePermissions.map((rp) => ({
    role: rp.role as RoleName,
    permissionKey: rp.permission_key as PermissionKey,
    description: rp.description,
  }));

  const manageableBranches = viewer.branchMemberships
    .filter((b) => viewerHasBranchPermission(viewer, b.branchId, "staff.manage"))
    .map((b) => ({ id: b.branchId, code: b.branchCode, name: b.branchName }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Staff Work &amp; Shop Access
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Assign exact work per employee — Repair staff cannot touch phones/sales, and Phone staff only access what you allow.
        </p>
      </div>

      <Card className="p-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-[var(--text-muted)] uppercase">Shop Filter:</span>
          <Link
            href="/admin/staff"
            className={cn(
              "rounded-lg px-2.5 py-1.5 font-medium",
              !branchFilterId
                ? "bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]"
                : "text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
            )}
          >
            All Shops
          </Link>
          {data.branches.map((b) => (
            <Link
              key={b.id}
              href={`/admin/staff?branchId=${b.id}`}
              className={cn(
                "rounded-lg px-2.5 py-1.5 font-medium",
                branchFilterId === b.id
                  ? "bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
              )}
            >
              {b.code}
            </Link>
          ))}
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Owner Accounts" value={String(data.orgMemberships.length)} />
        <StatCard
          label="Active Staff Logins"
          value={String(members.filter((m) => m.isActive).length)}
        />
        <StatCard
          label="Active Repair Jobs"
          value={String(data.activeTechAssignments.length)}
        />
      </div>

      <StaffDirectoryManager
        members={members}
        branches={manageableBranches.length > 0 ? manageableBranches : data.branches}
        rolePermissions={rolePermissions}
        isOrgOwner={viewer.isOrgOwner}
        canManageAnyBranch={manageableBranches.length > 0}
        defaultBranchId={branchFilterId}
      />

      {data.orgMemberships.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Organization Owners ({data.orgMemberships.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {data.orgMemberships.map((om) => {
              const prof = Array.isArray(om.profiles) ? om.profiles[0] : om.profiles;
              const emailInfo = emailMap.get(om.user_id);
              return (
                <div
                  key={om.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] px-3 py-2"
                >
                  <div>
                    <span className="font-semibold text-[var(--text-primary)]">
                      {prof?.full_name ?? emailInfo?.email ?? om.user_id}
                    </span>
                    {emailInfo?.email ? (
                      <span className="ml-2 font-mono text-[var(--text-muted)]">
                        {emailInfo.email}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="champagne" className="capitalize">
                      {om.role}
                    </Badge>
                    <Badge variant={om.is_active ? "success" : "danger"}>
                      {om.is_active ? "Active" : "Paused"}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Recent Team Changes ({data.staffActivity.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {data.staffActivity.length === 0 ? (
            <p className="py-4 text-center text-xs text-[var(--text-muted)]">
              Staff assignments and permission changes appear here.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time &amp; Shop</TableHead>
                  <TableHead>Changed By</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Summary</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.staffActivity.map((act) => {
                  const branch = Array.isArray(act.branches) ? act.branches[0] : act.branches;
                  const prof = Array.isArray(act.profiles) ? act.profiles[0] : act.profiles;
                  return (
                    <TableRow key={act.id}>
                      <TableCell className="text-xs text-[var(--text-muted)]">
                        <span className="font-mono">{branch?.code ?? ""}</span> ·{" "}
                        {new Date(act.created_at).toLocaleString("en-IN")}
                      </TableCell>
                      <TableCell className="text-xs font-medium">
                        {prof?.full_name ?? act.user_id.slice(0, 8)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {act.activity_type.replace(/_/g, " ")}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-[var(--text-secondary)]">
                        {act.summary}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
