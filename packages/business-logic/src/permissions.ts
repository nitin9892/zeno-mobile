import type { PermissionKey, RoleName } from "@platform/types";

export interface PermissionOverrideInput {
  permissionKey: PermissionKey;
  effect: "grant" | "revoke";
}

export type WorkModuleId =
  | "phones"
  | "stock"
  | "pos"
  | "orders"
  | "customers"
  | "repair_desk"
  | "repair_bench"
  | "deals"
  | "purchases"
  | "finance";

export type StaffRouteKey =
  | "home"
  | "phones"
  | "sales"
  | "orders"
  | "customers"
  | "inventory"
  | "quotations";

export interface WorkModuleDefinition {
  id: WorkModuleId;
  label: string;
  description: string;
  group: "phones" | "repairs" | "management";
  permissions: readonly PermissionKey[];
}

export const WORK_MODULE_DEFINITIONS: readonly WorkModuleDefinition[] = [
  {
    id: "phones",
    label: "Add & Manage Phones",
    description: "Upload phone photos, set price, specs, remark & publish/hide models",
    group: "phones",
    permissions: ["catalogue.read", "catalogue.write"],
  },
  {
    id: "stock",
    label: "Stock & Branch Transfers",
    description: "Adjust shop stock quantities and dispatch/receive transfers",
    group: "phones",
    permissions: [
      "inventory.read",
      "inventory.adjust",
      "transfers.request",
      "transfers.execute",
      "inventory.view_imei",
    ],
  },
  {
    id: "pos",
    label: "Counter Billing (POS)",
    description: "Create walk-in retail bills, GST invoices & collect counter payments",
    group: "phones",
    permissions: ["pos.create_sale", "inventory.read", "inventory.view_imei"],
  },
  {
    id: "orders",
    label: "Online & Pickup Orders",
    description: "Pack online orders, assign courier AWB & release Store Collect pickups",
    group: "phones",
    permissions: ["orders.read", "orders.manage"],
  },
  {
    id: "customers",
    label: "Customers & Exchange",
    description: "Customer profiles, old device buyback inspection & warranty claims",
    group: "phones",
    permissions: ["customers.read", "customers.write", "exchange.inspect", "exchange.approve"],
  },
  {
    id: "repair_desk",
    label: "Repair Desk & Quotes",
    description: "Receive repair devices, assign technicians, send quotes, QC & handover",
    group: "repairs",
    permissions: [
      "repairs.intake",
      "repairs.work",
      "repairs.quote",
      "repairs.qc",
      "repairs.handover",
    ],
  },
  {
    id: "repair_bench",
    label: "Repair Workshop Bench",
    description: "Strictly assigned repair jobs only — zero access to phone sales or stock",
    group: "repairs",
    permissions: ["branches.view", "catalogue.read", "repairs.work"],
  },
  {
    id: "deals",
    label: "Today's Deals",
    description: "Create, schedule and manage promotional flash deals",
    group: "management",
    permissions: ["deals.read", "deals.manage"],
  },
  {
    id: "purchases",
    label: "Suppliers & Purchase Orders",
    description: "Manage suppliers, POs, and inspect device purchase costs",
    group: "management",
    permissions: ["purchases.manage", "inventory.view_cost"],
  },
  {
    id: "finance",
    label: "Payments, Expenses & Reports",
    description: "Verify UTR/payments, issue refunds, manage expenses & branch reports",
    group: "management",
    permissions: [
      "finance.view",
      "finance.refund",
      "expenses.manage",
      "analytics.view_branch",
    ],
  },
] as const;

export interface WorkPresetDefinition {
  id: string;
  label: string;
  shortDesc: string;
  role: Exclude<RoleName, "owner" | "customer">;
  modules: readonly WorkModuleId[];
}

export const WORK_PRESETS: readonly WorkPresetDefinition[] = [
  {
    id: "repair_tech",
    label: "Repair Technician Only",
    shortDesc: "Fixes only assigned repairs (/technician). Cannot see phones, sales, stock or prices.",
    role: "technician",
    modules: ["repair_bench"],
  },
  {
    id: "repair_desk",
    label: "Repair Desk Lead",
    shortDesc: "Repair intake, tech assignment, quotes, QC & handover. Zero phone/stock access.",
    role: "sales_executive",
    modules: ["repair_desk"],
  },
  {
    id: "phone_stock",
    label: "Phone & Stock Staff",
    shortDesc: "Add phones, upload photos, set prices & manage shop stock. Zero repairs or cash.",
    role: "inventory_manager",
    modules: ["phones", "stock"],
  },
  {
    id: "phone_sales",
    label: "Phone Counter Sales",
    shortDesc: "Add phones, POS billing, orders & customers. Zero repairs or admin finance.",
    role: "sales_executive",
    modules: ["phones", "pos", "orders", "customers"],
  },
  {
    id: "phone_all",
    label: "Full Phone Operations",
    shortDesc: "All phone modules (Phones, Stock, POS, Orders, Customers). Zero repairs/finance.",
    role: "sales_executive",
    modules: ["phones", "stock", "pos", "orders", "customers"],
  },
  {
    id: "branch_manager",
    label: "Branch Manager",
    shortDesc: "Runs all shop floor operations for assigned branch (owner-only settings stay locked).",
    role: "branch_manager",
    modules: ["phones", "stock", "pos", "orders", "customers", "repair_desk", "deals", "finance"],
  },
  {
    id: "accountant",
    label: "Accounts & Audit",
    shortDesc: "Payments verification, refunds, expenses & branch reports only.",
    role: "accountant",
    modules: ["finance"],
  },
] as const;

const CONTROLLABLE_MODULE_PERMS: PermissionKey[] = Array.from(
  new Set(
    WORK_MODULE_DEFINITIONS.flatMap((m) => m.permissions).filter(
      (p) => p !== "branches.view" && p !== "catalogue.read"
    )
  )
);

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

/**
 * Converts plain-English Work Module selections into exact `grant` / `revoke`
 * overrides relative to the role's defaults, ensuring unchecked modules are
 * completely revoked even if the base role normally includes them.
 */
export function computeWorkModuleOverrides(options: {
  role: Exclude<RoleName, "owner" | "customer">;
  roleDefaults: readonly PermissionKey[];
  selectedModules: readonly WorkModuleId[];
}): {
  granted: PermissionKey[];
  revoked: PermissionKey[];
  effective: PermissionKey[];
} {
  const roleDefaultSet = new Set<PermissionKey>(options.roleDefaults);
  const desired = new Set<PermissionKey>(["branches.view", "catalogue.read"]);

  if (options.role === "technician") {
    desired.add("repairs.work");
  } else {
    const selectedSet = new Set(options.selectedModules);
    for (const def of WORK_MODULE_DEFINITIONS) {
      if (def.id === "repair_bench") continue;
      if (selectedSet.has(def.id)) {
        for (const perm of def.permissions) {
          desired.add(perm);
        }
      }
    }
  }

  const granted: PermissionKey[] = [];
  const revoked: PermissionKey[] = [];

  for (const perm of desired) {
    if (!roleDefaultSet.has(perm)) {
      granted.push(perm);
    }
  }

  for (const perm of CONTROLLABLE_MODULE_PERMS) {
    if (!desired.has(perm) && roleDefaultSet.has(perm)) {
      revoked.push(perm);
    }
  }

  const effective = resolveEffectiveBranchPermissions({
    isOrgOwner: false,
    roleDefaults: options.roleDefaults,
    overrides: [
      ...granted.map((permissionKey) => ({ permissionKey, effect: "grant" as const })),
      ...revoked.map((permissionKey) => ({ permissionKey, effect: "revoke" as const })),
    ],
  });

  return {
    granted,
    revoked,
    effective: Array.from(effective),
  };
}

export function detectActiveWorkModules(
  role: RoleName,
  effectivePerms: readonly PermissionKey[]
): WorkModuleId[] {
  if (role === "technician") {
    return ["repair_bench"];
  }
  const perms = new Set(effectivePerms);
  const active: WorkModuleId[] = [];

  if (perms.has("catalogue.write")) active.push("phones");
  if (
    perms.has("inventory.adjust") ||
    perms.has("transfers.request") ||
    perms.has("transfers.execute") ||
    (perms.has("inventory.read") && !perms.has("pos.create_sale") && !perms.has("finance.view"))
  ) {
    active.push("stock");
  }
  if (perms.has("pos.create_sale")) active.push("pos");
  if (perms.has("orders.read") || perms.has("orders.manage")) active.push("orders");
  if (
    perms.has("customers.read") ||
    perms.has("customers.write") ||
    perms.has("exchange.inspect") ||
    perms.has("exchange.approve")
  ) {
    active.push("customers");
  }
  if (
    perms.has("repairs.intake") ||
    perms.has("repairs.quote") ||
    perms.has("repairs.qc") ||
    perms.has("repairs.handover")
  ) {
    active.push("repair_desk");
  }
  if (perms.has("deals.manage") || perms.has("deals.read")) active.push("deals");
  if (perms.has("purchases.manage") || perms.has("inventory.view_cost")) active.push("purchases");
  if (
    perms.has("finance.view") ||
    perms.has("finance.refund") ||
    perms.has("expenses.manage") ||
    perms.has("analytics.view_branch")
  ) {
    active.push("finance");
  }

  return active;
}

export function canAccessStaffRoute(
  options: {
    isOrgOwner: boolean;
    role?: RoleName | null;
    permissions?: readonly PermissionKey[];
  },
  routeKey: StaffRouteKey
): boolean {
  if (options.isOrgOwner) return true;
  if (!options.role || options.role === "technician" || options.role === "customer") {
    return false;
  }

  if (routeKey === "home") return true;

  const perms = new Set(options.permissions ?? []);
  switch (routeKey) {
    case "phones":
      return perms.has("catalogue.write");
    case "sales":
      return perms.has("pos.create_sale");
    case "orders":
      return perms.has("orders.read") || perms.has("orders.manage");
    case "customers":
      return (
        perms.has("customers.read") ||
        perms.has("customers.write") ||
        perms.has("exchange.inspect") ||
        perms.has("exchange.approve")
      );
    case "inventory":
      return (
        perms.has("inventory.adjust") ||
        perms.has("transfers.request") ||
        perms.has("transfers.execute") ||
        perms.has("purchases.manage") ||
        (perms.has("inventory.read") && !perms.has("pos.create_sale"))
      );
    case "quotations":
      return (
        perms.has("repairs.intake") ||
        perms.has("repairs.quote") ||
        perms.has("repairs.qc") ||
        perms.has("repairs.handover")
      );
    default:
      return false;
  }
}

export function staffHrefToRouteKey(href: string): StaffRouteKey | null {
  switch (href) {
    case "/staff":
      return "home";
    case "/staff/phones":
      return "phones";
    case "/staff/sales":
      return "sales";
    case "/staff/orders":
      return "orders";
    case "/staff/customers":
      return "customers";
    case "/staff/inventory":
      return "inventory";
    case "/staff/quotations":
      return "quotations";
    default:
      return null;
  }
}

export function canAccessAdminRoute(
  options: {
    isOrgOwner: boolean;
    allPermissionsAcrossBranches: readonly PermissionKey[];
  },
  href: string
): boolean {
  if (options.isOrgOwner) return true;
  const perms = new Set(options.allPermissionsAcrossBranches);

  if (href === "/admin") {
    return (
      perms.has("analytics.view_branch") ||
      perms.has("analytics.view_org") ||
      perms.has("branches.view")
    );
  }
  if (href === "/admin/analytics") {
    return perms.has("analytics.view_branch") || perms.has("analytics.view_org");
  }
  if (href === "/admin/branches") {
    return perms.has("branches.manage") || perms.has("branches.view");
  }
  if (href === "/admin/orders") {
    return perms.has("orders.read") || perms.has("orders.manage");
  }
  if (href === "/admin/sales") {
    return perms.has("finance.view") || perms.has("pos.create_sale");
  }
  if (href === "/admin/repairs") {
    return (
      perms.has("repairs.intake") ||
      perms.has("repairs.quote") ||
      perms.has("repairs.qc") ||
      perms.has("repairs.handover")
    );
  }
  if (href === "/admin/customers") {
    return (
      perms.has("customers.read") ||
      perms.has("customers.write") ||
      perms.has("exchange.inspect") ||
      perms.has("exchange.approve")
    );
  }
  if (href === "/admin/deals") {
    return perms.has("deals.read") || perms.has("deals.manage");
  }
  if (href === "/admin/products") {
    return perms.has("catalogue.write");
  }
  if (href === "/admin/inventory") {
    return (
      perms.has("inventory.read") ||
      perms.has("inventory.adjust") ||
      perms.has("transfers.request") ||
      perms.has("transfers.execute")
    );
  }
  if (href === "/admin/transfers") {
    return (
      perms.has("transfers.request") ||
      perms.has("transfers.approve") ||
      perms.has("transfers.execute")
    );
  }
  if (href === "/admin/purchases") {
    return perms.has("purchases.manage");
  }
  if (href === "/admin/payments") {
    return perms.has("finance.view") || perms.has("finance.refund");
  }
  if (href === "/admin/expenses") {
    return perms.has("expenses.manage");
  }
  if (href === "/admin/staff") {
    return perms.has("staff.view") || perms.has("staff.manage");
  }
  if (href === "/admin/audit-logs") {
    return perms.has("audit.view");
  }
  if (href === "/admin/settings" || href.startsWith("/admin/settings/")) {
    return perms.has("settings.manage");
  }

  return false;
}

export function getDefaultPortalPath(roles: readonly RoleName[], isOrgOwner: boolean): string {
  if (isOrgOwner || roles.includes("owner")) return "/admin";
  if (roles.includes("branch_manager") || roles.includes("accountant")) return "/admin";
  if (roles.includes("sales_executive") || roles.includes("inventory_manager")) return "/staff";
  if (roles.includes("technician")) return "/technician";
  return "/account";
}
