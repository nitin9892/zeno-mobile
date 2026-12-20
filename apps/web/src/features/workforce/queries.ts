import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function getStaffDirectoryData(branchFilterId?: string | null) {
  const supabase = await createSupabaseServerClient();

  let bmQuery = supabase
    .from("branch_memberships")
    .select(
      `
      id, organization_id, branch_id, user_id, role, is_active, created_at,
      branches ( id, code, name, city ),
      profiles ( id, full_name, phone ),
      branch_membership_permissions ( permission_key, effect )
    `
    )
    .order("created_at", { ascending: false });

  let activityQuery = supabase
    .from("staff_activity")
    .select(
      `
      id, branch_id, user_id, activity_type, reference_id, summary, created_at,
      branches ( code ),
      profiles ( full_name )
    `
    )
    .order("created_at", { ascending: false })
    .limit(40);

  if (branchFilterId) {
    bmQuery = bmQuery.eq("branch_id", branchFilterId);
    activityQuery = activityQuery.eq("branch_id", branchFilterId);
  }

  const [
    { data: orgMemberships },
    { data: branchMemberships },
    { data: rolePermissions },
    { data: activeTechAssignments },
    { data: staffActivity },
    { data: branches },
    { data: directoryEmails },
  ] = await Promise.all([
    supabase
      .from("organization_memberships")
      .select("id, organization_id, user_id, role, is_active, profiles ( full_name, phone )")
      .order("created_at", { ascending: true }),
    bmQuery,
    supabase
      .from("role_permissions")
      .select("role, permission_key, description")
      .order("permission_key", { ascending: true }),
    supabase
      .from("technician_assignments")
      .select("branch_id, technician_id, ticket_id")
      .eq("is_active", true),
    activityQuery,
    supabase.from("branches").select("id, code, name, city").eq("is_active", true).order("name"),
    supabase.rpc(
      "get_branch_staff_directory_emails",
      branchFilterId ? { p_branch_id: branchFilterId } : {}
    ),
  ]);

  return {
    orgMemberships: orgMemberships ?? [],
    branchMemberships: branchMemberships ?? [],
    rolePermissions: rolePermissions ?? [],
    activeTechAssignments: activeTechAssignments ?? [],
    staffActivity: staffActivity ?? [],
    branches: branches ?? [],
    directoryEmails: directoryEmails ?? [],
  };
}

export async function getStaffBranchDashboardData(
  branchId: string,
  options?: {
    includePos?: boolean;
    includeOrders?: boolean;
    includeRepairs?: boolean;
    includeInventory?: boolean;
  }
) {
  const supabase = await createSupabaseServerClient();
  const includePos = options?.includePos ?? true;
  const includeOrders = options?.includeOrders ?? true;
  const includeRepairs = options?.includeRepairs ?? true;
  const includeInventory = options?.includeInventory ?? true;

  const [
    { data: branch },
    ordersRes,
    repairsRes,
    balancesRes,
    salesRes,
  ] = await Promise.all([
    supabase
      .from("branches")
      .select(
        "id, code, name, city, supports_retail, supports_repairs, supports_buyback, supports_pickup, supports_pan_india_shipping"
      )
      .eq("id", branchId)
      .maybeSingle(),
    includeOrders
      ? supabase
          .from("orders")
          .select("id", { count: "exact", head: true })
          .eq("branch_id", branchId)
          .not("status", "in", "(delivered,cancelled,refunded)")
      : Promise.resolve({ count: 0 }),
    includeRepairs
      ? supabase
          .from("repair_tickets")
          .select("id", { count: "exact", head: true })
          .eq("branch_id", branchId)
          .not("status", "in", "(delivered,cancelled)")
      : Promise.resolve({ count: 0 }),
    includeInventory
      ? supabase
          .from("inventory_balances")
          .select("on_hand_qty, reserved_qty, low_stock_threshold")
          .eq("branch_id", branchId)
      : Promise.resolve({ data: [] }),
    includePos
      ? supabase
          .from("sales")
          .select("total_paise, sold_at")
          .eq("branch_id", branchId)
          .gte("sold_at", new Date(new Date().setHours(0, 0, 0, 0)).toISOString())
      : Promise.resolve({ data: [] }),
  ]);

  const balances = balancesRes.data ?? [];
  const recentSales = salesRes.data ?? [];

  const lowStockCount = balances.filter(
    (b) => b.on_hand_qty - b.reserved_qty <= b.low_stock_threshold
  ).length;
  const totalSalesTodayPaise = recentSales.reduce((s, r) => s + r.total_paise, 0);

  return {
    branch,
    openOrdersCount: ordersRes.count ?? 0,
    openRepairsCount: repairsRes.count ?? 0,
    lowStockCount,
    salesTodayCount: recentSales.length,
    totalSalesTodayPaise,
  };
}
