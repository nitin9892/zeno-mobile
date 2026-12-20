"use server";

import { revalidatePath } from "next/cache";
import { rupeesToPaise } from "@platform/business-logic";
import type { FulfillmentType } from "@platform/types";
import {
  cartItemInputSchema,
  createPosSaleSchema,
  createRefundSchema,
  placeOnlineOrderSchema,
  recordExpenseSchema,
  transitionOrderSchema,
  upsertCustomerSchema,
} from "@platform/validation";
import {
  requirePortalAccess,
  requireViewer,
  viewerHasBranchPermission,
} from "@/lib/auth/dal";
import {
  clearCartCookie,
  readCartCookie,
  writeCartCookie,
} from "@/lib/cart/cookie";
import { getPublicEnv } from "@/lib/env";
import { getActiveBrandConfig } from "@/lib/settings/brand";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface CommerceActionResult {
  error?: string;
  success?: string;
}

export async function addToCartAction(input: {
  variantId: string;
  deviceUnitId?: string;
  dealId?: string;
  branchId?: string;
  fulfillmentType?: FulfillmentType;
  quantity?: number;
}): Promise<CommerceActionResult & { itemCount?: number }> {
  const parsed = cartItemInputSchema.safeParse({
    variantId: input.variantId,
    deviceUnitId: input.deviceUnitId || undefined,
    quantity: input.quantity ?? 1,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid item details." };
  }

  const cart = await readCartCookie();
  const existingIdx = cart.items.findIndex(
    (item) =>
      item.variantId === parsed.data.variantId &&
      (item.deviceUnitId ?? "") === (parsed.data.deviceUnitId ?? "")
  );

  const nextItems = cart.items.slice();
  if (existingIdx >= 0) {
    const existing = nextItems[existingIdx];
    const nextQty = parsed.data.deviceUnitId
      ? 1
      : Math.min(20, (existing?.quantity ?? 0) + parsed.data.quantity);
    nextItems[existingIdx] = {
      variantId: parsed.data.variantId,
      deviceUnitId: parsed.data.deviceUnitId || undefined,
      dealId: input.dealId || existing?.dealId || undefined,
      quantity: nextQty,
    };
  } else {
    nextItems.push({
      variantId: parsed.data.variantId,
      deviceUnitId: parsed.data.deviceUnitId || undefined,
      dealId: input.dealId || undefined,
      quantity: parsed.data.deviceUnitId ? 1 : parsed.data.quantity,
    });
  }

  await writeCartCookie({
    branchId: input.branchId || cart.branchId,
    fulfillmentType: input.fulfillmentType ?? cart.fulfillmentType,
    items: nextItems,
  });

  revalidatePath("/", "layout");
  revalidatePath("/cart");
  const itemCount = nextItems.reduce((sum, x) => sum + x.quantity, 0);
  return { success: "Added to cart.", itemCount };
}

export async function updateCartQuantityAction(
  lineKey: string,
  quantity: number
): Promise<CommerceActionResult> {
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > 20) {
    return { error: "Quantity must be between 0 and 20." };
  }

  const cart = await readCartCookie();
  const nextItems = cart.items
    .map((item) => {
      const key = `${item.variantId}:${item.deviceUnitId ?? "std"}`;
      if (key !== lineKey) return item;
      if (quantity === 0) return null;
      return {
        ...item,
        quantity: item.deviceUnitId ? 1 : quantity,
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  await writeCartCookie({
    ...cart,
    items: nextItems,
  });

  revalidatePath("/", "layout");
  revalidatePath("/cart");
  revalidatePath("/checkout");
  return { success: "Cart updated." };
}

export async function removeCartLineAction(lineKey: string): Promise<CommerceActionResult> {
  return updateCartQuantityAction(lineKey, 0);
}

export async function setCartFulfillmentAction(input: {
  branchId: string;
  fulfillmentType: FulfillmentType;
}): Promise<CommerceActionResult> {
  const cart = await readCartCookie();
  await writeCartCookie({
    ...cart,
    branchId: input.branchId,
    fulfillmentType: input.fulfillmentType,
  });
  revalidatePath("/cart");
  revalidatePath("/checkout");
  return { success: "Fulfillment preference updated." };
}

export async function placeOnlineOrderAction(payload: unknown): Promise<
  CommerceActionResult & { orderNumber?: string; trackingToken?: string }
> {
  const parsed = placeOnlineOrderSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please complete all required checkout fields." };
  }

  const cart = await readCartCookie();
  if (cart.items.length === 0) {
    return { error: "Your cart is empty." };
  }

  const [supabase, brand] = await Promise.all([
    createSupabaseServerClient(),
    getActiveBrandConfig(),
  ]);
  const { data: claims } = await supabase.auth.getClaims();
  let customerJwt: string | undefined;
  if (claims?.claims?.sub) {
    const { data: sessionData } = await supabase.auth.getSession();
    customerJwt = sessionData.session?.access_token;
  }

  const { supabaseUrl, supabaseKey } = getPublicEnv();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: supabaseKey,
    Authorization: `Bearer ${supabaseKey}`,
  };
  if (customerJwt) {
    headers["x-customer-jwt"] = customerJwt;
  }

  try {
    const response = await fetch(`${supabaseUrl}/functions/v1/commerce-checkout`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        action: "place_order",
        branchId: parsed.data.branchId,
        fulfillmentType: parsed.data.fulfillmentType,
        paymentMethod: parsed.data.paymentMethod,
        paymentRef: parsed.data.paymentRef || null,
        customerName: parsed.data.customerName,
        customerPhone: parsed.data.customerPhone,
        customerEmail: parsed.data.customerEmail ?? "",
        shippingAddress: parsed.data.shippingAddress ?? null,
        notes: parsed.data.notes ?? null,
        orderPrefix: brand.idPrefixes.order,
        items: cart.items.map((item) => ({
          variant_id: item.variantId,
          device_unit_id: item.deviceUnitId ?? null,
          deal_id: item.dealId ?? null,
          quantity: item.quantity,
        })),
      }),
      cache: "no-store",
    });

    const data = (await response.json()) as {
      error?: string;
      orderNumber?: string;
      trackingToken?: string;
    };

    if (!response.ok || !data.orderNumber || !data.trackingToken) {
      return { error: data.error ?? "Unable to place order right now." };
    }

    await clearCartCookie();
    revalidatePath("/", "layout");
    revalidatePath("/cart");
    revalidatePath("/checkout");
    revalidatePath("/store");
    revalidatePath("/deals");
    revalidatePath("/admin/deals");
    revalidatePath("/staff/orders");
    revalidatePath("/admin/orders");

    return {
      success: `Order ${data.orderNumber} confirmed.`,
      orderNumber: data.orderNumber,
      trackingToken: data.trackingToken,
    };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Network error while placing order." };
  }
}

export async function completePosSaleAction(payload: unknown): Promise<
  CommerceActionResult & {
    saleId?: string;
    invoiceNumber?: string;
    totalPaise?: number;
    taxPaise?: number;
    warrantyNumbers?: string[];
  }
> {
  const viewer = await requirePortalAccess("staff");
  const parsed = createPosSaleSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid POS sale details." };
  }

  if (!viewerHasBranchPermission(viewer, parsed.data.branchId, "pos.create_sale")) {
    return { error: "Missing pos.create_sale permission for selected branch." };
  }

  let rpcPayments: { method: string; amount_paise: number; provider_ref?: string }[];
  try {
    rpcPayments = parsed.data.payments.map((p) => {
      const amountPaise = rupeesToPaise(p.amountRupees);
      if (amountPaise <= 0) {
        throw new Error("Each payment tranche must be greater than ₹0");
      }
      return {
        method: p.method,
        amount_paise: amountPaise,
        provider_ref: p.providerRef || undefined,
      };
    });
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Invalid payment amount." };
  }

  const [supabase, brand] = await Promise.all([
    createSupabaseServerClient(),
    getActiveBrandConfig(),
  ]);
  const { data, error } = await supabase.rpc("complete_pos_sale", {
    p_branch_id: parsed.data.branchId,
    p_customer_name: parsed.data.customerName,
    p_customer_phone: parsed.data.customerPhone,
    p_customer_email: parsed.data.customerEmail || "",
    p_customer_gstin: parsed.data.customerGstin || "",
    p_items: parsed.data.items.map((item) => ({
      variant_id: item.variantId,
      device_unit_id: item.deviceUnitId || null,
      quantity: item.quantity,
    })),
    p_payments: rpcPayments,
    p_notes: parsed.data.notes ?? undefined,
    p_invoice_prefix: brand.idPrefixes.sale,
    p_warranty_prefix: brand.idPrefixes.warranty,
  });

  if (error) {
    return { error: error.message };
  }

  const res = (data ?? {}) as {
    sale_id?: string;
    invoice_number?: string;
    total_paise?: number;
    tax_paise?: number;
    warranty_numbers?: string[];
  };

  revalidatePath("/staff/sales");
  revalidatePath("/staff/inventory");
  revalidatePath("/staff/customers");
  revalidatePath("/admin/sales");
  revalidatePath("/admin/payments");
  revalidatePath("/admin/inventory");
  revalidatePath("/store");

  return {
    success: `Invoice ${res.invoice_number ?? ""} completed.`,
    saleId: res.sale_id,
    invoiceNumber: res.invoice_number,
    totalPaise: res.total_paise,
    taxPaise: res.tax_paise,
    warrantyNumbers: res.warranty_numbers ?? [],
  };
}

export async function transitionOrderStatusAction(
  payload: unknown
): Promise<CommerceActionResult> {
  await requireViewer("/staff/orders");
  const parsed = transitionOrderSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid order transition." };
  }

  const [supabase, brand] = await Promise.all([
    createSupabaseServerClient(),
    getActiveBrandConfig(),
  ]);
  const { error } = await supabase.rpc("transition_order_status", {
    p_order_id: parsed.data.orderId,
    p_next_status: parsed.data.nextStatus,
    p_courier_name: parsed.data.courierName || undefined,
    p_tracking_awb: parsed.data.trackingAwb || undefined,
    p_collect_payment_method: parsed.data.collectPaymentMethod || undefined,
    p_payment_ref: parsed.data.paymentRef || undefined,
    p_note: parsed.data.notes || undefined,
    p_invoice_prefix: brand.idPrefixes.sale,
    p_warranty_prefix: brand.idPrefixes.warranty,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/staff/orders");
  revalidatePath("/staff/sales");
  revalidatePath("/staff/inventory");
  revalidatePath("/admin/orders");
  revalidatePath("/admin/sales");
  revalidatePath("/admin/payments");
  revalidatePath("/admin/inventory");
  revalidatePath("/store");

  return { success: `Order marked ${parsed.data.nextStatus.replace(/_/g, " ")}.` };
}

export async function upsertBranchCustomerAction(
  _prev: CommerceActionResult,
  formData: FormData
): Promise<CommerceActionResult> {
  const viewer = await requirePortalAccess("staff");
  const parsed = upsertCustomerSchema.safeParse({
    branchId: formData.get("branchId"),
    fullName: formData.get("fullName"),
    phone: formData.get("phone"),
    email: formData.get("email") || "",
    gstin: formData.get("gstin") || "",
    notes: formData.get("notes") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid customer details." };
  }

  if (!viewerHasBranchPermission(viewer, parsed.data.branchId, "customers.write")) {
    return { error: "Missing customers.write permission for this branch." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("upsert_branch_customer", {
    p_branch_id: parsed.data.branchId,
    p_full_name: parsed.data.fullName,
    p_phone: parsed.data.phone,
    p_email: parsed.data.email || undefined,
    p_gstin: parsed.data.gstin || undefined,
    p_notes: parsed.data.notes || undefined,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/staff/customers");
  revalidatePath("/staff/sales");
  revalidatePath("/admin/customers");
  return { success: `Saved customer profile "${parsed.data.fullName}".` };
}

export async function createSaleRefundAction(
  _prev: CommerceActionResult,
  formData: FormData
): Promise<CommerceActionResult> {
  const viewer = await requirePortalAccess("admin");
  const parsed = createRefundSchema.safeParse({
    paymentId: formData.get("paymentId"),
    amountRupees: formData.get("amountRupees"),
    method: formData.get("method"),
    reason: formData.get("reason"),
    providerRef: formData.get("providerRef") || undefined,
    restockInventory: formData.get("restockInventory") === "on",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid refund details." };
  }

  const canRefund =
    viewer.isOrgOwner ||
    viewer.branchMemberships.some((b) => b.permissions.includes("finance.refund"));
  if (!canRefund) {
    return { error: "Missing finance.refund permission." };
  }

  let amountPaise: number;
  try {
    amountPaise = rupeesToPaise(parsed.data.amountRupees);
    if (amountPaise <= 0) throw new Error("Refund amount must exceed ₹0");
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Invalid refund amount." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("create_sale_refund", {
    p_payment_id: parsed.data.paymentId,
    p_amount_paise: amountPaise,
    p_method: parsed.data.method,
    p_reason: parsed.data.reason,
    p_provider_ref: parsed.data.providerRef || undefined,
    p_restock_inventory: parsed.data.restockInventory,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/payments");
  revalidatePath("/admin/sales");
  revalidatePath("/admin/inventory");
  revalidatePath("/store");
  return { success: "Refund recorded cleanly." };
}

export async function recordExpenseAction(
  _prev: CommerceActionResult,
  formData: FormData
): Promise<CommerceActionResult> {
  const viewer = await requirePortalAccess("admin");
  const orgId = viewer.organizationIds[0];
  if (!orgId) return { error: "No active organization." };

  const parsed = recordExpenseSchema.safeParse({
    branchId: formData.get("branchId"),
    category: formData.get("category"),
    title: formData.get("title"),
    vendorName: formData.get("vendorName") || undefined,
    amountRupees: formData.get("amountRupees"),
    paymentMethod: formData.get("paymentMethod"),
    expenseDate: formData.get("expenseDate"),
    receiptRef: formData.get("receiptRef") || undefined,
    notes: formData.get("notes") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid expense entry." };
  }

  if (!viewerHasBranchPermission(viewer, parsed.data.branchId, "expenses.manage")) {
    return { error: "Missing expenses.manage permission for selected branch." };
  }

  let amountPaise: number;
  try {
    amountPaise = rupeesToPaise(parsed.data.amountRupees);
    if (amountPaise <= 0) throw new Error("Amount must be greater than ₹0");
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Invalid expense amount." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("expenses").insert({
    organization_id: orgId,
    branch_id: parsed.data.branchId,
    category: parsed.data.category,
    title: parsed.data.title,
    vendor_name: parsed.data.vendorName || null,
    amount_paise: amountPaise,
    payment_method: parsed.data.paymentMethod,
    expense_date: parsed.data.expenseDate,
    receipt_ref: parsed.data.receiptRef || null,
    notes: parsed.data.notes || null,
    recorded_by: viewer.userId,
    status: "recorded",
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/expenses");
  return { success: `Expense "${parsed.data.title}" recorded.` };
}

export async function updateExpenseStatusAction(
  expenseId: string,
  nextStatus: "approved" | "voided"
): Promise<CommerceActionResult> {
  const viewer = await requirePortalAccess("admin");
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("expenses")
    .update({
      status: nextStatus,
      approved_by: nextStatus === "approved" ? viewer.userId : null,
    })
    .eq("id", expenseId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/expenses");
  return { success: `Expense marked ${nextStatus}.` };
}

export async function verifyManualPaymentAction(input: {
  paymentId: string;
  decision: "captured" | "failed";
  verifiedRef?: string;
  note?: string;
}): Promise<CommerceActionResult> {
  const viewer = await requirePortalAccess("admin");
  const canVerify =
    viewer.isOrgOwner ||
    viewer.branchMemberships.some(
      (b) => b.permissions.includes("orders.manage") || b.permissions.includes("finance.refund")
    );
  if (!canVerify) {
    return { error: "Missing permission to verify manual payments." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("verify_manual_order_payment", {
    p_payment_id: input.paymentId,
    p_decision: input.decision,
    p_verified_ref: input.verifiedRef || undefined,
    p_note: input.note || undefined,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/payments");
  revalidatePath("/admin/orders");
  revalidatePath("/staff/orders");
  revalidatePath("/admin/analytics");
  revalidatePath("/admin");
  return {
    success:
      input.decision === "captured"
        ? "Manual payment verified and marked captured."
        : "Manual UTR entry marked failed.",
  };
}
