import { describe, expect, it } from "vitest";
import {
  canAccessAdminRoute,
  canAccessStaffRoute,
  computeWorkModuleOverrides,
  detectActiveWorkModules,
  getDefaultPortalPath,
  resolveEffectiveBranchPermissions,
} from "@platform/business-logic";
import type { PermissionKey } from "@platform/types";

const SALES_EXEC_DEFAULTS: PermissionKey[] = [
  "branches.view",
  "catalogue.read",
  "inventory.read",
  "inventory.view_imei",
  "orders.read",
  "orders.manage",
  "pos.create_sale",
  "customers.read",
  "customers.write",
  "exchange.inspect",
  "repairs.intake",
  "repairs.quote",
  "repairs.handover",
  "deals.read",
];

const INVENTORY_MGR_DEFAULTS: PermissionKey[] = [
  "branches.view",
  "catalogue.read",
  "catalogue.write",
  "inventory.read",
  "inventory.adjust",
  "inventory.view_cost",
  "inventory.view_imei",
  "purchases.manage",
  "transfers.request",
  "transfers.execute",
  "orders.read",
  "exchange.approve",
];

describe("Stage 2 & Stage 16 RBAC work-scope isolation", () => {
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

  it("isolates Repair Desk workers completely from phones, stock, POS, orders & customers", () => {
    const scope = computeWorkModuleOverrides({
      role: "sales_executive",
      roleDefaults: SALES_EXEC_DEFAULTS,
      selectedModules: ["repair_desk"],
    });

    const ctx = {
      isOrgOwner: false,
      role: "sales_executive" as const,
      permissions: scope.effective,
    };

    expect(canAccessStaffRoute(ctx, "home")).toBe(true);
    expect(canAccessStaffRoute(ctx, "quotations")).toBe(true);
    expect(canAccessStaffRoute(ctx, "phones")).toBe(false);
    expect(canAccessStaffRoute(ctx, "sales")).toBe(false);
    expect(canAccessStaffRoute(ctx, "orders")).toBe(false);
    expect(canAccessStaffRoute(ctx, "customers")).toBe(false);
    expect(canAccessStaffRoute(ctx, "inventory")).toBe(false);
    expect(detectActiveWorkModules("sales_executive", scope.effective)).toEqual(["repair_desk"]);
  });

  it("isolates Phone & Stock Staff from repairs, POS, orders, customers, and purchase costs", () => {
    const scope = computeWorkModuleOverrides({
      role: "inventory_manager",
      roleDefaults: INVENTORY_MGR_DEFAULTS,
      selectedModules: ["phones", "stock"],
    });

    const ctx = {
      isOrgOwner: false,
      role: "inventory_manager" as const,
      permissions: scope.effective,
    };

    expect(canAccessStaffRoute(ctx, "phones")).toBe(true);
    expect(canAccessStaffRoute(ctx, "inventory")).toBe(true);
    expect(canAccessStaffRoute(ctx, "quotations")).toBe(false);
    expect(canAccessStaffRoute(ctx, "sales")).toBe(false);
    expect(canAccessStaffRoute(ctx, "orders")).toBe(false);
    expect(canAccessStaffRoute(ctx, "customers")).toBe(false);
    expect(scope.effective).not.toContain("inventory.view_cost");
    expect(scope.effective).not.toContain("purchases.manage");
    expect(detectActiveWorkModules("inventory_manager", scope.effective)).toEqual([
      "phones",
      "stock",
    ]);
  });

  it("blocks Repair Technicians from all Staff & Admin routes and isolates POS cashiers from Stock adjustments", () => {
    const techCtx = {
      isOrgOwner: false,
      role: "technician" as const,
      permissions: ["branches.view", "catalogue.read", "repairs.work"] as PermissionKey[],
    };
    expect(canAccessStaffRoute(techCtx, "home")).toBe(false);
    expect(canAccessStaffRoute(techCtx, "phones")).toBe(false);
    expect(canAccessStaffRoute(techCtx, "quotations")).toBe(false);

    const posOnlyScope = computeWorkModuleOverrides({
      role: "sales_executive",
      roleDefaults: SALES_EXEC_DEFAULTS,
      selectedModules: ["pos"],
    });
    const posCtx = {
      isOrgOwner: false,
      role: "sales_executive" as const,
      permissions: posOnlyScope.effective,
    };
    expect(canAccessStaffRoute(posCtx, "sales")).toBe(true);
    expect(canAccessStaffRoute(posCtx, "inventory")).toBe(false);
    expect(canAccessStaffRoute(posCtx, "phones")).toBe(false);
  });

  it("enforces admin route permissions for managers and accountants while keeping owner unrestricted", () => {
    expect(
      canAccessAdminRoute(
        { isOrgOwner: false, allPermissionsAcrossBranches: ["finance.view", "expenses.manage"] },
        "/admin/payments"
      )
    ).toBe(true);
    expect(
      canAccessAdminRoute(
        { isOrgOwner: false, allPermissionsAcrossBranches: ["finance.view", "expenses.manage"] },
        "/admin/products"
      )
    ).toBe(false);
    expect(
      canAccessAdminRoute(
        { isOrgOwner: false, allPermissionsAcrossBranches: ["finance.view", "expenses.manage"] },
        "/admin/settings"
      )
    ).toBe(false);
    expect(
      canAccessAdminRoute(
        { isOrgOwner: true, allPermissionsAcrossBranches: [] },
        "/admin/settings/payments"
      )
    ).toBe(true);
  });

  it("routes users to their highest operational portal cleanly", () => {
    expect(getDefaultPortalPath([], true)).toBe("/admin");
    expect(getDefaultPortalPath(["branch_manager"], false)).toBe("/admin");
    expect(getDefaultPortalPath(["sales_executive"], false)).toBe("/staff");
    expect(getDefaultPortalPath(["technician"], false)).toBe("/technician");
    expect(getDefaultPortalPath(["customer"], false)).toBe("/account");
  });
});
