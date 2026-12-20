import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { PermissionKey, RoleName } from "@platform/types";
import {
  canAccessAdminRoute,
  canAccessStaffRoute,
  getDefaultPortalPath,
  resolveEffectiveBranchPermissions,
  type StaffRouteKey,
} from "@platform/business-logic";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const ACTIVE_BRANCH_COOKIE = "platform_active_branch";

export interface BranchMembershipContext {
  membershipId: string;
  organizationId: string;
  branchId: string;
  branchCode: string;
  branchName: string;
  branchSlug: string;
  city: string;
  role: RoleName;
  permissions: PermissionKey[];
}

export interface ViewerContext {
  userId: string;
  email: string | null;
  fullName: string | null;
  organizationIds: string[];
  isOrgOwner: boolean;
  orgRole: RoleName | null;
  branchMemberships: BranchMembershipContext[];
  activeBranch: BranchMembershipContext | null;
  defaultPortalPath: string;
}

export const getViewerContext = cache(async (): Promise<ViewerContext | null> => {
  const supabase = await createSupabaseServerClient();
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();

  if (claimsError || !claimsData?.claims?.sub) {
    return null;
  }

  const userId = claimsData.claims.sub;
  const email = typeof claimsData.claims.email === "string" ? claimsData.claims.email : null;

  const [
    { data: profile },
    { data: orgMemberships },
    { data: branchMembershipsRaw },
    { data: rolePermissionsRaw },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, default_organization_id, default_branch_id")
      .eq("id", userId)
      .maybeSingle(),
    supabase
      .from("organization_memberships")
      .select("organization_id, role, is_active")
      .eq("user_id", userId)
      .eq("is_active", true),
    supabase
      .from("branch_memberships")
      .select(
        `
        id,
        organization_id,
        branch_id,
        role,
        is_active,
        branches!inner (
          id,
          code,
          name,
          slug,
          city,
          is_active
        ),
        branch_membership_permissions (
          permission_key,
          effect
        )
      `
      )
      .eq("user_id", userId)
      .eq("is_active", true),
    supabase.from("role_permissions").select("role, permission_key"),
  ]);

  const rolePermMap = new Map<RoleName, PermissionKey[]>();
  const allPermissionKeys = new Set<PermissionKey>();

  for (const row of rolePermissionsRaw ?? []) {
    const role = row.role as RoleName;
    const perm = row.permission_key as PermissionKey;
    allPermissionKeys.add(perm);
    const list = rolePermMap.get(role) ?? [];
    list.push(perm);
    rolePermMap.set(role, list);
  }

  const activeOrgMemberships = orgMemberships ?? [];
  const isOrgOwner = activeOrgMemberships.some((m) => m.role === "owner");
  const orgRole = (activeOrgMemberships[0]?.role as RoleName | undefined) ?? null;

  // For org owners, also load all active branches in their organization(s) so branch switching works everywhere
  let branchMemberships: BranchMembershipContext[] = [];

  if (isOrgOwner && activeOrgMemberships.length > 0) {
    const ownerOrgIds = activeOrgMemberships
      .filter((m) => m.role === "owner")
      .map((m) => m.organization_id);

    const { data: orgBranches } = await supabase
      .from("branches")
      .select("id, organization_id, code, name, slug, city, is_active")
      .in("organization_id", ownerOrgIds)
      .eq("is_active", true)
      .order("name", { ascending: true });

    const allPermsArray = Array.from(allPermissionKeys);
    branchMemberships = (orgBranches ?? []).map((b) => ({
      membershipId: `owner:${b.id}`,
      organizationId: b.organization_id,
      branchId: b.id,
      branchCode: b.code,
      branchName: b.name,
      branchSlug: b.slug,
      city: b.city,
      role: "owner",
      permissions: allPermsArray,
    }));
  } else {
    branchMemberships = (branchMembershipsRaw ?? [])
      .filter((bm) => {
        const branch = Array.isArray(bm.branches) ? bm.branches[0] : bm.branches;
        return Boolean(branch && branch.is_active);
      })
      .map((bm) => {
        const branch = Array.isArray(bm.branches) ? bm.branches[0] : bm.branches;
        const role = bm.role as RoleName;
        const overrides = (bm.branch_membership_permissions ?? []).map((ov) => ({
          permissionKey: ov.permission_key as PermissionKey,
          effect: ov.effect,
        }));
        const effective = resolveEffectiveBranchPermissions({
          isOrgOwner: false,
          roleDefaults: rolePermMap.get(role) ?? [],
          overrides,
        });

        return {
          membershipId: bm.id,
          organizationId: bm.organization_id,
          branchId: bm.branch_id,
          branchCode: branch.code,
          branchName: branch.name,
          branchSlug: branch.slug,
          city: branch.city,
          role,
          permissions: Array.from(effective),
        };
      });
  }

  const cookieStore = await cookies();
  const preferredBranchId =
    cookieStore.get(ACTIVE_BRANCH_COOKIE)?.value ?? profile?.default_branch_id ?? null;

  const activeBranch =
    branchMemberships.find((b) => b.branchId === preferredBranchId) ??
    branchMemberships[0] ??
    null;

  const organizationIds = Array.from(
    new Set([
      ...activeOrgMemberships.map((m) => m.organization_id),
      ...branchMemberships.map((b) => b.organizationId),
    ])
  );

  const roles: RoleName[] = [
    ...(orgRole ? [orgRole] : []),
    ...branchMemberships.map((b) => b.role),
  ];

  return {
    userId,
    email,
    fullName: profile?.full_name ?? null,
    organizationIds,
    isOrgOwner,
    orgRole,
    branchMemberships,
    activeBranch,
    defaultPortalPath: getDefaultPortalPath(roles, isOrgOwner),
  };
});

export function viewerHasBranchPermission(
  viewer: ViewerContext,
  branchId: string,
  permission: PermissionKey
): boolean {
  if (viewer.isOrgOwner) return true;
  const branch = viewer.branchMemberships.find((b) => b.branchId === branchId);
  return branch ? branch.permissions.includes(permission) : false;
}

export function viewerHasAnyBranchPermission(
  viewer: ViewerContext,
  permission: PermissionKey
): boolean {
  if (viewer.isOrgOwner) return true;
  return viewer.branchMemberships.some((b) => b.permissions.includes(permission));
}

export async function requireViewer(nextPath = "/account"): Promise<ViewerContext> {
  const viewer = await getViewerContext();
  if (!viewer) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  return viewer;
}

export async function requirePortalAccess(
  portal: "admin" | "staff" | "technician"
): Promise<ViewerContext> {
  const viewer = await requireViewer(`/${portal}`);

  const roles = new Set<RoleName>([
    ...(viewer.orgRole ? [viewer.orgRole] : []),
    ...viewer.branchMemberships.map((b) => b.role),
  ]);

  const allowed =
    portal === "admin"
      ? viewer.isOrgOwner || roles.has("branch_manager") || roles.has("accountant")
      : portal === "staff"
      ? viewer.isOrgOwner ||
        roles.has("branch_manager") ||
        roles.has("sales_executive") ||
        roles.has("inventory_manager")
      : viewer.isOrgOwner || roles.has("branch_manager") || roles.has("technician");

  if (!allowed) {
    redirect("/unauthorized");
  }

  return viewer;
}

export async function requireStaffRouteAccess(
  routeKey: StaffRouteKey
): Promise<ViewerContext> {
  const viewer = await requirePortalAccess("staff");
  const active = viewer.activeBranch;
  if (!viewer.isOrgOwner && !active) {
    redirect("/unauthorized");
  }

  const allowed = canAccessStaffRoute(
    {
      isOrgOwner: viewer.isOrgOwner,
      role: active?.role ?? viewer.orgRole,
      permissions: active?.permissions ?? [],
    },
    routeKey
  );

  if (!allowed) {
    redirect("/unauthorized");
  }

  return viewer;
}

export async function requireAdminRouteAccess(href: string): Promise<ViewerContext> {
  const viewer = await requirePortalAccess("admin");
  const allPerms = viewer.branchMemberships.flatMap((b) => b.permissions);
  const allowed = canAccessAdminRoute(
    {
      isOrgOwner: viewer.isOrgOwner,
      allPermissionsAcrossBranches: allPerms,
    },
    href
  );

  if (!allowed) {
    redirect("/unauthorized");
  }

  return viewer;
}

export function sanitizeNextPath(raw?: string | null, fallback = "/account"): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return fallback;
  }
  return trimmed;
}
