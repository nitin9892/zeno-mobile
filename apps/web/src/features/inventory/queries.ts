import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function getInventoryOverview(branchFilterId?: string | null) {
  const supabase = await createSupabaseServerClient();

  let balancesQuery = supabase
    .from("inventory_balances")
    .select(
      `
      id, branch_id, variant_id, on_hand_qty, reserved_qty, low_stock_threshold, updated_at,
      branches ( id, code, name ),
      product_variants (
        id, sku, title, condition_type, is_serialized, selling_price_paise,
        products ( name, slug )
      )
    `
    )
    .order("updated_at", { ascending: false });

  let unitsQuery = supabase
    .from("device_units")
    .select(
      `
      id, branch_id, variant_id, unit_code, imei_last4, condition_type, condition_grade,
      battery_health_verified, battery_health_pct, screen_condition, body_condition,
      selling_price_paise, warranty_months, status, created_at,
      branches ( code, name ),
      product_variants ( sku, title, selling_price_paise, products ( name ) ),
      device_unit_identifiers ( imei_1, imei_2, serial_number ),
      device_unit_costs ( purchase_price_paise, supplier_id )
    `
    )
    .order("created_at", { ascending: false })
    .limit(100);

  let movementsQuery = supabase
    .from("inventory_movements")
    .select(
      `
      id, branch_id, variant_id, movement_type, quantity_delta, before_qty, after_qty,
      reference_type, reference_id, note, created_at,
      branches ( code ),
      product_variants ( sku, title )
    `
    )
    .order("created_at", { ascending: false })
    .limit(50);

  if (branchFilterId) {
    balancesQuery = balancesQuery.eq("branch_id", branchFilterId);
    unitsQuery = unitsQuery.eq("branch_id", branchFilterId);
    movementsQuery = movementsQuery.eq("branch_id", branchFilterId);
  }

  const [{ data: balances }, { data: units }, { data: movements }, { data: branches }, { data: variants }] =
    await Promise.all([
      balancesQuery,
      unitsQuery,
      movementsQuery,
      supabase.from("branches").select("id, code, name").eq("is_active", true).order("name"),
      supabase
        .from("product_variants")
        .select("id, sku, title, products ( name )")
        .eq("is_active", true)
        .order("sku"),
    ]);

  return {
    balances: balances ?? [],
    units: units ?? [],
    movements: movements ?? [],
    branches: branches ?? [],
    variants: variants ?? [],
  };
}

export async function getProcurementOverview(branchFilterId?: string | null) {
  const supabase = await createSupabaseServerClient();

  let poQuery = supabase
    .from("purchase_orders")
    .select(
      `
      id, branch_id, supplier_id, po_number, status, notes, created_at, received_at,
      branches ( code, name ),
      suppliers ( name ),
      purchase_items (
        id, variant_id, ordered_qty, received_qty, unit_cost_paise,
        product_variants ( id, sku, title, is_serialized, condition_type, selling_price_paise, products ( name ) )
      )
    `
    )
    .order("created_at", { ascending: false })
    .limit(50);

  if (branchFilterId) {
    poQuery = poQuery.eq("branch_id", branchFilterId);
  }

  const [{ data: suppliers }, { data: purchaseOrders }, { data: branches }, { data: variants }] =
    await Promise.all([
      supabase.from("suppliers").select("id, name, contact_name, phone, gstin, is_active").order("name"),
      poQuery,
      supabase.from("branches").select("id, code, name").eq("is_active", true).order("name"),
      supabase
        .from("product_variants")
        .select("id, sku, title, is_serialized, products ( name )")
        .eq("is_active", true)
        .order("sku"),
    ]);

  return {
    suppliers: suppliers ?? [],
    purchaseOrders: purchaseOrders ?? [],
    branches: branches ?? [],
    variants: variants ?? [],
  };
}

export async function getTransfersOverview(branchFilterId?: string | null) {
  const supabase = await createSupabaseServerClient();

  let transferQuery = supabase
    .from("stock_transfers")
    .select(
      `
      id, transfer_code, from_branch_id, to_branch_id, status, notes,
      requested_at, approved_at, dispatched_at, received_at,
      stock_transfer_items (
        id, variant_id, device_unit_id, quantity,
        product_variants ( sku, title, products ( name ) ),
        device_units ( unit_code, imei_last4 )
      )
    `
    )
    .order("requested_at", { ascending: false })
    .limit(50);

  if (branchFilterId) {
    transferQuery = transferQuery.or(
      `from_branch_id.eq.${branchFilterId},to_branch_id.eq.${branchFilterId}`
    );
  }

  const [{ data: transfers }, { data: branches }, { data: variants }, { data: inStockUnits }] =
    await Promise.all([
      transferQuery,
      supabase.from("branches").select("id, code, name").eq("is_active", true).order("name"),
      supabase
        .from("product_variants")
        .select("id, sku, title, is_serialized, products ( name )")
        .eq("is_active", true)
        .order("sku"),
      supabase
        .from("device_units")
        .select("id, branch_id, variant_id, unit_code, imei_last4, product_variants ( sku, products ( name ) )")
        .eq("status", "in_stock")
        .order("created_at", { ascending: false })
        .limit(100),
    ]);

  return {
    transfers: transfers ?? [],
    branches: branches ?? [],
    variants: variants ?? [],
    inStockUnits: inStockUnits ?? [],
  };
}
