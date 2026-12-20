"use server";

import { revalidatePath } from "next/cache";
import { rupeesToPaise } from "@platform/business-logic";
import {
  adjustInventorySchema,
  createPurchaseOrderSchema,
  createSupplierSchema,
  createTransferSchema,
  receivePurchaseItemSchema,
} from "@platform/validation";
import { requirePortalAccess, requireViewer, viewerHasBranchPermission } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface InventoryActionState {
  error?: string;
  success?: string;
}

export async function createSupplierAction(
  _prev: InventoryActionState,
  formData: FormData
): Promise<InventoryActionState> {
  const viewer = await requirePortalAccess("admin");
  const orgId = viewer.organizationIds[0];
  if (!orgId) return { error: "No active organization." };

  const canManage =
    viewer.isOrgOwner ||
    viewer.branchMemberships.some((b) => b.permissions.includes("purchases.manage"));
  if (!canManage) return { error: "Missing purchases.manage permission." };

  const parsed = createSupplierSchema.safeParse({
    organizationId: orgId,
    name: formData.get("name"),
    contactName: formData.get("contactName") || undefined,
    phone: formData.get("phone") || undefined,
    email: formData.get("email") || "",
    gstin: formData.get("gstin") || "",
    address: formData.get("address") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid supplier details." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("suppliers").insert({
    organization_id: parsed.data.organizationId,
    name: parsed.data.name,
    contact_name: parsed.data.contactName || null,
    phone: parsed.data.phone || null,
    email: parsed.data.email || null,
    gstin: parsed.data.gstin || null,
    address: parsed.data.address || null,
  });

  if (error) return { error: error.message };
  revalidatePath("/admin/purchases");
  return { success: `Supplier "${parsed.data.name}" saved.` };
}

export async function createPurchaseOrderAction(
  _prev: InventoryActionState,
  formData: FormData
): Promise<InventoryActionState> {
  const viewer = await requirePortalAccess("admin");
  const orgId = viewer.organizationIds[0];
  if (!orgId) return { error: "No active organization." };

  const parsed = createPurchaseOrderSchema.safeParse({
    organizationId: orgId,
    branchId: formData.get("branchId"),
    supplierId: formData.get("supplierId"),
    poNumber: formData.get("poNumber"),
    variantId: formData.get("variantId"),
    orderedQty: Number(formData.get("orderedQty")),
    unitCostRupees: formData.get("unitCostRupees"),
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid purchase order details." };
  }

  if (!viewerHasBranchPermission(viewer, parsed.data.branchId, "purchases.manage")) {
    return { error: "Missing purchases.manage permission for selected branch." };
  }

  let unitCostPaise: number;
  try {
    unitCostPaise = rupeesToPaise(parsed.data.unitCostRupees);
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Invalid unit cost." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: po, error: poError } = await supabase
    .from("purchase_orders")
    .insert({
      organization_id: parsed.data.organizationId,
      branch_id: parsed.data.branchId,
      supplier_id: parsed.data.supplierId,
      po_number: parsed.data.poNumber,
      notes: parsed.data.notes || null,
      created_by: viewer.userId,
    })
    .select("id")
    .single();

  if (poError || !po) {
    return { error: poError?.message ?? "Failed to create purchase order." };
  }

  const { error: itemError } = await supabase.from("purchase_items").insert({
    organization_id: parsed.data.organizationId,
    purchase_order_id: po.id,
    variant_id: parsed.data.variantId,
    ordered_qty: parsed.data.orderedQty,
    unit_cost_paise: unitCostPaise,
  });

  if (itemError) return { error: itemError.message };
  revalidatePath("/admin/purchases");
  return { success: `Purchase order ${parsed.data.poNumber} created.` };
}

export async function receivePurchaseItemAction(
  _prev: InventoryActionState,
  formData: FormData
): Promise<InventoryActionState> {
  await requirePortalAccess("admin");

  const parsed = receivePurchaseItemSchema.safeParse({
    purchaseItemId: formData.get("purchaseItemId"),
    receiveQty: Number(formData.get("receiveQty") || 1),
    imei1: formData.get("imei1") || "",
    imei2: formData.get("imei2") || "",
    serialNumber: formData.get("serialNumber") || undefined,
    conditionGrade: formData.get("conditionGrade") || "",
    batteryVerified: formData.get("batteryVerified") === "on",
    batteryPct: formData.get("batteryPct") ? Number(formData.get("batteryPct")) : undefined,
    screenCondition: formData.get("screenCondition") || undefined,
    bodyCondition: formData.get("bodyCondition") || undefined,
    sellingPriceRupees: formData.get("sellingPriceRupees") || undefined,
    note: formData.get("note") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid receipt details." };
  }

  let sellingPricePaise: number | undefined;
  if (parsed.data.sellingPriceRupees?.trim()) {
    try {
      sellingPricePaise = rupeesToPaise(parsed.data.sellingPriceRupees);
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Invalid selling price." };
    }
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("receive_purchase_item", {
    p_purchase_item_id: parsed.data.purchaseItemId,
    p_receive_qty: parsed.data.receiveQty,
    p_imei_1: parsed.data.imei1 || undefined,
    p_imei_2: parsed.data.imei2 || undefined,
    p_serial_number: parsed.data.serialNumber || undefined,
    p_condition_grade: parsed.data.conditionGrade || undefined,
    p_battery_verified: parsed.data.batteryVerified,
    p_battery_pct: parsed.data.batteryVerified ? parsed.data.batteryPct : undefined,
    p_screen_condition: parsed.data.screenCondition || undefined,
    p_body_condition: parsed.data.bodyCondition || undefined,
    p_selling_price_paise: sellingPricePaise,
    p_note: parsed.data.note || undefined,
  });

  if (error) return { error: error.message };
  revalidatePath("/admin/purchases");
  revalidatePath("/admin/inventory");
  revalidatePath("/staff/inventory");
  revalidatePath("/store");
  return { success: "Stock received and inventory ledger updated." };
}

export async function adjustInventoryAction(
  _prev: InventoryActionState,
  formData: FormData
): Promise<InventoryActionState> {
  const viewer = await requirePortalAccess("staff");

  const parsed = adjustInventorySchema.safeParse({
    branchId: formData.get("branchId"),
    variantId: formData.get("variantId"),
    quantityDelta: Number(formData.get("quantityDelta")),
    note: formData.get("note"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid stock adjustment." };
  }

  if (!viewerHasBranchPermission(viewer, parsed.data.branchId, "inventory.adjust")) {
    return { error: "Missing inventory.adjust permission for selected branch." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("adjust_branch_inventory", {
    p_branch_id: parsed.data.branchId,
    p_variant_id: parsed.data.variantId,
    p_quantity_delta: parsed.data.quantityDelta,
    p_note: parsed.data.note,
  });

  if (error) return { error: error.message };
  revalidatePath("/admin/inventory");
  revalidatePath("/staff/inventory");
  revalidatePath("/store");
  return { success: "Inventory adjusted cleanly." };
}

export async function createTransferAction(
  _prev: InventoryActionState,
  formData: FormData
): Promise<InventoryActionState> {
  const viewer = await requirePortalAccess("staff");

  const parsed = createTransferSchema.safeParse({
    fromBranchId: formData.get("fromBranchId"),
    toBranchId: formData.get("toBranchId"),
    variantId: formData.get("variantId"),
    quantity: Number(formData.get("quantity") || 1),
    deviceUnitId: formData.get("deviceUnitId") || "",
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid transfer request." };
  }

  if (
    !viewerHasBranchPermission(viewer, parsed.data.fromBranchId, "transfers.request") &&
    !viewerHasBranchPermission(viewer, parsed.data.toBranchId, "transfers.request")
  ) {
    return { error: "Missing transfers.request permission." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("create_stock_transfer", {
    p_from_branch_id: parsed.data.fromBranchId,
    p_to_branch_id: parsed.data.toBranchId,
    p_variant_id: parsed.data.variantId,
    p_quantity: parsed.data.deviceUnitId ? 1 : parsed.data.quantity,
    p_device_unit_id: parsed.data.deviceUnitId || undefined,
    p_notes: parsed.data.notes || undefined,
  });

  if (error) return { error: error.message };
  revalidatePath("/admin/transfers");
  revalidatePath("/staff/inventory");
  return { success: "Inter-branch transfer requested." };
}

export async function transitionTransferAction(
  transferId: string,
  action: "approve" | "reject" | "dispatch" | "receive"
) {
  await requireViewer("/staff/inventory");
  const supabase = await createSupabaseServerClient();
  await supabase.rpc("transition_stock_transfer", {
    p_transfer_id: transferId,
    p_action: action,
  });
  revalidatePath("/admin/transfers");
  revalidatePath("/admin/inventory");
  revalidatePath("/staff/inventory");
  revalidatePath("/store");
}
