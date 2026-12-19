import type { PermissionKey, RoleName } from "@platform/types";

export interface PermissionOverrideInput {
  permissionKey: PermissionKey;
  effect: "grant" | "revoke";
}

/**
 * Mirrors PostgreSQL `private.has_branch_permission` logic in pure TypeScript:
 * 1. Org owners hold all permissions implicitly.
 * 2. Otherwise start from role defaults, remove revoked keys, and add granted keys.
 */
export function resolveEffectiveBranchPermissions(options: {
  isOrgOwner: boolean;
  roleDefaults: readonly PermissionKey[];
  overrides: readonly PermissionOverrideInput[];
  allPermissions?: readonly PermissionKey[];
}): Set<PermissionKey> {
  if (options.isOrgOwner) {
    return new Set(options.allPermissions ?? options.roleDefaults);
  }

  const effective = new Set<PermissionKey>(options.roleDefaults);
  for (const ov of options.overrides) {
    if (ov.effect === "revoke") {
      effective.delete(ov.permissionKey);
    }
  }
  for (const ov of options.overrides) {
    if (ov.effect === "grant") {
      effective.add(ov.permissionKey);
    }
  }
  return effective;
}

export function getDefaultPortalPath(roles: readonly RoleName[], isOrgOwner: boolean): string {
  if (isOrgOwner || roles.includes("owner")) return "/admin";
  if (roles.includes("branch_manager") || roles.includes("accountant")) return "/admin";
  if (roles.includes("sales_executive") || roles.includes("inventory_manager")) return "/staff";
  if (roles.includes("technician")) return "/technician";
  return "/account";
}
