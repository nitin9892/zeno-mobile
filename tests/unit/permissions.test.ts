import { describe, expect, it } from "vitest";
import { getDefaultPortalPath, resolveEffectiveBranchPermissions } from "@platform/business-logic";

describe("Stage 2 RBAC permission resolution", () => {
  it("applies per-branch grant and revoke overrides cleanly", () => {
    const branchAPerms = resolveEffectiveBranchPermissions({
      isOrgOwner: false,
      roleDefaults: ["pos.create_sale", "customers.read"],
      overrides: [{ permissionKey: "inventory.adjust", effect: "grant" }],
    });

    const branchBPerms = resolveEffectiveBranchPermissions({
      isOrgOwner: false,
      roleDefaults: ["pos.create_sale", "customers.read"],
      overrides: [{ permissionKey: "pos.create_sale", effect: "revoke" }],
    });

    expect(branchAPerms.has("inventory.adjust")).toBe(true);
    expect(branchAPerms.has("pos.create_sale")).toBe(true);
    expect(branchBPerms.has("pos.create_sale")).toBe(false);
    expect(branchBPerms.has("customers.read")).toBe(true);
  });

  it("routes users to their highest operational portal cleanly", () => {
    expect(getDefaultPortalPath([], true)).toBe("/admin");
    expect(getDefaultPortalPath(["branch_manager"], false)).toBe("/admin");
    expect(getDefaultPortalPath(["sales_executive"], false)).toBe("/staff");
    expect(getDefaultPortalPath(["technician"], false)).toBe("/technician");
    expect(getDefaultPortalPath(["customer"], false)).toBe("/account");
  });
});
