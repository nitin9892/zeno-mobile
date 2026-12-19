import "server-only";

import type { ViewerContext } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  AnalyticsBranchOption,
  BranchPerformanceRow,
  ExecutiveAnalyticsData,
  LowStockAlertRow,
  TechnicianWorkloadRow,
} from "./types";

export async function getExecutiveAnalyticsData(
  viewer: ViewerContext,
  branchFilterId: string | null
): Promise<ExecutiveAnalyticsData> {
  const canViewOrg = viewer.isOrgOwner || viewer.orgRole === "accountant";
  const analyticsBranchIds = new Set(
    viewer.branchMemberships
      .filter(
        (b) =>
          b.permissions.includes("analytics.view_branch") ||
          b.permissions.includes("analytics.view_org") ||
          b.role === "branch_manager" ||
          b.role === "accountant"
      )
      .map((b) => b.branchId)
  );
  const canViewAnalytics = canViewOrg || analyticsBranchIds.size > 0;
  const canViewCosts =
    viewer.isOrgOwner ||
    viewer.branchMemberships.some((b) => b.permissions.includes("inventory.view_cost"));

  if (!canViewAnalytics) {
    return {
      canViewAnalytics: false,
      canViewCosts: false,
      branches: [],
      selectedBranchId: branchFilterId,
      invoicesCount: 0,
      grossSalesPaise: 0,
      refundsTotalPaise: 0,
      netSalesPaise: 0,
      repairRevenuePaise: 0,
      combinedNetRevenuePaise: 0,
      gstCollectedPaise: 0,
      discountsGrantedPaise: 0,
      expensesTotalPaise: 0,
      operatingContributionPaise: 0,
      avgInvoicePaise: 0,
      costTrackedRevenuePaise: 0,
      costTrackedCogsPaise: 0,
      trackedMarginPaise: 0,
      trackedUnitsSold: 0,
      untrackedLinesSold: 0,
      totalOnHandQty: 0,
      totalReservedQty: 0,
      totalAvailableQty: 0,
      retailInventoryValuationPaise: 0,
      costInventoryValuationPaise: 0,
      costTrackedUnitsInStock: 0,
      lowStockAlerts: [],
      expensesByCategory: [],
      paymentsByMethod: [],
      pendingOrdersCount: 0,
      openRepairsCount: 0,
      waitingApprovalRepairsCount: 0,
      deliveredRepairsCount: 0,
      avgRepairTurnaroundHours: null,
      pendingExchangesCount: 0,
      activeDealsCount: 0,
      totalDealConversions: 0,
      technicians: [],
      branchComparison: [],
    };
  }

  const supabase = await createSupabaseServerClient();

  let salesQ = supabase
    .from("sales")
    .select("id, branch_id, status, subtotal_paise, discount_paise, tax_paise, total_paise")
    .neq("status", "voided");
  let refundsQ = supabase.from("refunds").select("branch_id, amount_paise");
  let paymentsQ = supabase
    .from("payments")
    .select("branch_id, method, status, amount_paise, repair_ticket_id")
    .eq("status", "captured");
  let expensesQ = supabase
    .from("expenses")
    .select("branch_id, category, amount_paise, status")
    .neq("status", "voided");
  let ordersQ = supabase.from("orders").select("branch_id, status");
  let balancesQ = supabase.from("inventory_balances").select(
    `
      branch_id, on_hand_qty, reserved_qty, low_stock_threshold,
      branches ( code, name ),
      product_variants ( sku, title, selling_price_paise, products ( name ) )
    `
  );
  let unitsQ = supabase
    .from("device_units")
    .select("id, branch_id, status")
    .in("status", ["in_stock", "reserved"]);
  let repairsQ = supabase
    .from("repair_tickets")
    .select("branch_id, status, assigned_technician_id, booked_at, delivered_at");
  let exchangesQ = supabase.from("exchange_requests").select("branch_id, status");

  if (branchFilterId) {
    salesQ = salesQ.eq("branch_id", branchFilterId);
    refundsQ = refundsQ.eq("branch_id", branchFilterId);
    paymentsQ = paymentsQ.eq("branch_id", branchFilterId);
    expensesQ = expensesQ.eq("branch_id", branchFilterId);
    ordersQ = ordersQ.eq("branch_id", branchFilterId);
    balancesQ = balancesQ.eq("branch_id", branchFilterId);
    unitsQ = unitsQ.eq("branch_id", branchFilterId);
    repairsQ = repairsQ.eq("branch_id", branchFilterId);
    exchangesQ = exchangesQ.eq("branch_id", branchFilterId);
  }

  const [
    { data: branchesRaw },
    { data: salesRaw },
    { data: refundsRaw },
    { data: paymentsRaw },
    { data: expensesRaw },
    { data: ordersRaw },
    { data: balancesRaw },
    { data: unitsRaw },
    { data: repairsRaw },
    { data: exchangesRaw },
    { data: dealsRaw },
    { data: dealEventsRaw },
  ] = await Promise.all([
    supabase
      .from("branches")
      .select("id, code, name, city, is_active")
      .eq("is_active", true)
      .order("code"),
    salesQ.limit(5000),
    refundsQ.limit(5000),
    paymentsQ.limit(5000),
    expensesQ.limit(5000),
    ordersQ.limit(5000),
    balancesQ.limit(5000),
    unitsQ.limit(5000),
    repairsQ.limit(5000),
    exchangesQ.limit(5000),
    supabase.from("daily_deals").select("id, status").eq("status", "active"),
    supabase.from("deal_events").select("event_type").eq("event_type", "conversion"),
  ]);

  const branches: AnalyticsBranchOption[] = (branchesRaw ?? [])
    .filter((b) => canViewOrg || analyticsBranchIds.has(b.id))
    .map((b) => ({ id: b.id, code: b.code, name: b.name, city: b.city }));

  const validBranchIds = new Set(branches.map((b) => b.id));

  // Optional cost valuation queries if viewer has inventory.view_cost
  let costTrackedRevenuePaise = 0;
  let costTrackedCogsPaise = 0;
  let trackedUnitsSold = 0;
  let untrackedLinesSold = 0;
  let costInventoryValuationPaise = 0;
  let costTrackedUnitsInStock = 0;

  if (canViewCosts) {
    const activeUnitIds = (unitsRaw ?? []).map((u) => u.id);
    const saleIds = (salesRaw ?? []).map((s) => s.id);

    const [{ data: unitCostsStock }, { data: saleItemsRaw }] = await Promise.all([
      activeUnitIds.length > 0
        ? supabase
            .from("device_unit_costs")
            .select("device_unit_id, purchase_price_paise")
            .in("device_unit_id", activeUnitIds)
        : Promise.resolve({ data: [] }),
      saleIds.length > 0
        ? supabase
            .from("sale_items")
            .select("device_unit_id, taxable_paise, quantity")
            .in("sale_id", saleIds)
        : Promise.resolve({ data: [] }),
    ]);

    costTrackedUnitsInStock = (unitCostsStock ?? []).length;
    costInventoryValuationPaise = (unitCostsStock ?? []).reduce(
      (sum, row) => sum + row.purchase_price_paise,
      0
    );

    const soldUnitIds = (saleItemsRaw ?? [])
      .map((i) => i.device_unit_id)
      .filter((id): id is string => Boolean(id));

    const soldUnitCostMap = new Map<string, number>();
    if (soldUnitIds.length > 0) {
      const { data: soldCosts } = await supabase
        .from("device_unit_costs")
        .select("device_unit_id, purchase_price_paise")
        .in("device_unit_id", soldUnitIds);
      for (const sc of soldCosts ?? []) {
        soldUnitCostMap.set(sc.device_unit_id, sc.purchase_price_paise);
      }
    }

    for (const si of saleItemsRaw ?? []) {
      const cost = si.device_unit_id ? soldUnitCostMap.get(si.device_unit_id) : undefined;
      if (cost != null) {
        costTrackedRevenuePaise += si.taxable_paise;
        costTrackedCogsPaise += cost * si.quantity;
        trackedUnitsSold += si.quantity;
      } else {
        untrackedLinesSold += si.quantity;
      }
    }
  }

  // Branch scorecard init
  const branchMap = new Map<string, BranchPerformanceRow>();
  for (const b of branches) {
    if (branchFilterId && b.id !== branchFilterId) continue;
    branchMap.set(b.id, {
      branchId: b.id,
      code: b.code,
      name: b.name,
      city: b.city,
      invoicesCount: 0,
      retailRevenuePaise: 0,
      repairRevenuePaise: 0,
      expensesPaise: 0,
      netContributionPaise: 0,
      onHandUnits: 0,
      availableUnits: 0,
      retailStockValuePaise: 0,
      lowStockAlerts: 0,
      pendingOrders: 0,
      openRepairs: 0,
      pendingExchanges: 0,
    });
  }

  let grossSalesPaise = 0;
  let gstCollectedPaise = 0;
  let discountsGrantedPaise = 0;
  for (const s of salesRaw ?? []) {
    if (!validBranchIds.has(s.branch_id)) continue;
    grossSalesPaise += s.total_paise;
    gstCollectedPaise += s.tax_paise;
    discountsGrantedPaise += s.discount_paise;
    const row = branchMap.get(s.branch_id);
    if (row) {
      row.invoicesCount += 1;
      row.retailRevenuePaise += s.total_paise;
    }
  }

  let refundsTotalPaise = 0;
  for (const rf of refundsRaw ?? []) {
    if (!validBranchIds.has(rf.branch_id)) continue;
    refundsTotalPaise += rf.amount_paise;
    const row = branchMap.get(rf.branch_id);
    if (row) row.retailRevenuePaise -= rf.amount_paise;
  }

  let repairRevenuePaise = 0;
  const paymentMethodMap = new Map<string, { amountPaise: number; count: number }>();
  for (const p of paymentsRaw ?? []) {
    if (!validBranchIds.has(p.branch_id)) continue;
    const prev = paymentMethodMap.get(p.method) ?? { amountPaise: 0, count: 0 };
    prev.amountPaise += p.amount_paise;
    prev.count += 1;
    paymentMethodMap.set(p.method, prev);

    if (p.repair_ticket_id) {
      repairRevenuePaise += p.amount_paise;
      const row = branchMap.get(p.branch_id);
      if (row) row.repairRevenuePaise += p.amount_paise;
    }
  }

  let expensesTotalPaise = 0;
  const expenseCatMap = new Map<string, number>();
  for (const ex of expensesRaw ?? []) {
    if (!validBranchIds.has(ex.branch_id)) continue;
    expensesTotalPaise += ex.amount_paise;
    expenseCatMap.set(ex.category, (expenseCatMap.get(ex.category) ?? 0) + ex.amount_paise);
    const row = branchMap.get(ex.branch_id);
    if (row) row.expensesPaise += ex.amount_paise;
  }

  let pendingOrdersCount = 0;
  for (const o of ordersRaw ?? []) {
    if (!validBranchIds.has(o.branch_id)) continue;
    if (!["delivered", "cancelled"].includes(o.status)) {
      pendingOrdersCount += 1;
      const row = branchMap.get(o.branch_id);
      if (row) row.pendingOrders += 1;
    }
  }

  let totalOnHandQty = 0;
  let totalReservedQty = 0;
  let retailInventoryValuationPaise = 0;
  const lowStockAlerts: LowStockAlertRow[] = [];

  for (const bal of balancesRaw ?? []) {
    if (!validBranchIds.has(bal.branch_id)) continue;
    const br = Array.isArray(bal.branches) ? bal.branches[0] : bal.branches;
    const pv = Array.isArray(bal.product_variants)
      ? bal.product_variants[0]
      : bal.product_variants;
    const prod = pv ? (Array.isArray(pv.products) ? pv.products[0] : pv.products) : null;

    const avail = Math.max(0, bal.on_hand_qty - bal.reserved_qty);
    const unitPrice = pv?.selling_price_paise ?? 0;
    const lineVal = bal.on_hand_qty * unitPrice;

    totalOnHandQty += bal.on_hand_qty;
    totalReservedQty += bal.reserved_qty;
    retailInventoryValuationPaise += lineVal;

    const row = branchMap.get(bal.branch_id);
    if (row) {
      row.onHandUnits += bal.on_hand_qty;
      row.availableUnits += avail;
      row.retailStockValuePaise += lineVal;
    }

    if (avail <= bal.low_stock_threshold) {
      if (row) row.lowStockAlerts += 1;
      lowStockAlerts.push({
        branchCode: br?.code ?? "BR",
        branchName: br?.name ?? "Branch",
        sku: pv?.sku ?? "SKU",
        productName: prod?.name ?? "Model",
        variantTitle: pv?.title ?? "",
        onHandQty: bal.on_hand_qty,
        reservedQty: bal.reserved_qty,
        availableQty: avail,
        threshold: bal.low_stock_threshold,
      });
    }
  }

  let openRepairsCount = 0;
  let waitingApprovalRepairsCount = 0;
  let deliveredRepairsCount = 0;
  const turnaroundHoursList: number[] = [];
  const techAgg = new Map<
    string,
    { open: number; qcReady: number; delivered: number; hours: number[] }
  >();

  for (const r of repairsRaw ?? []) {
    if (!validBranchIds.has(r.branch_id)) continue;
    const isTerminal = r.status === "delivered" || r.status === "cancelled";
    if (!isTerminal) {
      openRepairsCount += 1;
      const row = branchMap.get(r.branch_id);
      if (row) row.openRepairs += 1;
    }
    if (r.status === "waiting_for_approval" || r.status === "quotation_sent") {
      waitingApprovalRepairsCount += 1;
    }
    if (r.status === "delivered") {
      deliveredRepairsCount += 1;
      if (r.delivered_at && r.booked_at) {
        const hrs =
          (new Date(r.delivered_at).getTime() - new Date(r.booked_at).getTime()) / 3600000;
        if (hrs >= 0) turnaroundHoursList.push(hrs);
      }
    }

    if (r.assigned_technician_id) {
      const t = techAgg.get(r.assigned_technician_id) ?? {
        open: 0,
        qcReady: 0,
        delivered: 0,
        hours: [],
      };
      if (r.status === "delivered") {
        t.delivered += 1;
        if (r.delivered_at && r.booked_at) {
          const hrs =
            (new Date(r.delivered_at).getTime() - new Date(r.booked_at).getTime()) / 3600000;
          if (hrs >= 0) t.hours.push(hrs);
        }
      } else if (r.status === "quality_check" || r.status === "ready_for_pickup") {
        t.qcReady += 1;
      } else if (r.status !== "cancelled") {
        t.open += 1;
      }
      techAgg.set(r.assigned_technician_id, t);
    }
  }

  let pendingExchangesCount = 0;
  for (const ex of exchangesRaw ?? []) {
    if (!validBranchIds.has(ex.branch_id)) continue;
    if (["submitted", "under_inspection", "offer_sent", "accepted"].includes(ex.status)) {
      pendingExchangesCount += 1;
      const row = branchMap.get(ex.branch_id);
      if (row) row.pendingExchanges += 1;
    }
  }

  const techIds = Array.from(techAgg.keys());
  const techNameMap = new Map<string, string>();
  if (techIds.length > 0) {
    const { data: techProfiles } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", techIds);
    for (const tp of techProfiles ?? []) {
      techNameMap.set(tp.id, tp.full_name ?? "Technician");
    }
  }

  const technicians: TechnicianWorkloadRow[] = techIds.map((id) => {
    const t = techAgg.get(id)!;
    const avg =
      t.hours.length > 0
        ? Math.round((t.hours.reduce((a, b) => a + b, 0) / t.hours.length) * 10) / 10
        : null;
    return {
      technicianId: id,
      name: techNameMap.get(id) ?? "Technician",
      assignedOpen: t.open,
      inQcOrReady: t.qcReady,
      deliveredCount: t.delivered,
      avgTurnaroundHours: avg,
    };
  });

  for (const row of branchMap.values()) {
    row.netContributionPaise =
      row.retailRevenuePaise + row.repairRevenuePaise - row.expensesPaise;
  }

  const invoicesCount = (salesRaw ?? []).filter((s) => validBranchIds.has(s.branch_id)).length;
  const netSalesPaise = grossSalesPaise - refundsTotalPaise;
  const combinedNetRevenuePaise = netSalesPaise + repairRevenuePaise;
  const avgTurnaround =
    turnaroundHoursList.length > 0
      ? Math.round(
          (turnaroundHoursList.reduce((a, b) => a + b, 0) / turnaroundHoursList.length) * 10
        ) / 10
      : null;

  return {
    canViewAnalytics: true,
    canViewCosts,
    branches,
    selectedBranchId: branchFilterId,
    invoicesCount,
    grossSalesPaise,
    refundsTotalPaise,
    netSalesPaise,
    repairRevenuePaise,
    combinedNetRevenuePaise,
    gstCollectedPaise,
    discountsGrantedPaise,
    expensesTotalPaise,
    operatingContributionPaise: combinedNetRevenuePaise - expensesTotalPaise,
    avgInvoicePaise: invoicesCount > 0 ? Math.round(grossSalesPaise / invoicesCount) : 0,
    costTrackedRevenuePaise,
    costTrackedCogsPaise,
    trackedMarginPaise: costTrackedRevenuePaise - costTrackedCogsPaise,
    trackedUnitsSold,
    untrackedLinesSold,
    totalOnHandQty,
    totalReservedQty,
    totalAvailableQty: Math.max(0, totalOnHandQty - totalReservedQty),
    retailInventoryValuationPaise,
    costInventoryValuationPaise,
    costTrackedUnitsInStock,
    lowStockAlerts,
    expensesByCategory: Array.from(expenseCatMap.entries())
      .map(([category, amountPaise]) => ({ category, amountPaise }))
      .sort((a, b) => b.amountPaise - a.amountPaise),
    paymentsByMethod: Array.from(paymentMethodMap.entries())
      .map(([method, v]) => ({ method, amountPaise: v.amountPaise, count: v.count }))
      .sort((a, b) => b.amountPaise - a.amountPaise),
    pendingOrdersCount,
    openRepairsCount,
    waitingApprovalRepairsCount,
    deliveredRepairsCount,
    avgRepairTurnaroundHours: avgTurnaround,
    pendingExchangesCount,
    activeDealsCount: (dealsRaw ?? []).length,
    totalDealConversions: (dealEventsRaw ?? []).length,
    technicians,
    branchComparison: Array.from(branchMap.values()),
  };
}
