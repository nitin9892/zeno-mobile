import "server-only";

import {
  calculateShippingPaise,
  computeCommerceLineBreakdown,
} from "@platform/business-logic";
import type {
  DeviceConditionGrade,
  DeviceConditionType,
  FulfillmentType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from "@platform/types";
import { getPublicEnv } from "@/lib/env";
import { readCartCookie } from "@/lib/cart/cookie";
import { getPublicCatalogueImageUrl } from "@/features/catalogue/queries";
import { getStorefrontPickupSettings } from "@/features/settings/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  HydratedCart,
  HydratedCartLine,
  PublicOrderReceiptDTO,
  StorefrontBranchOption,
} from "./types";

export async function getHydratedCart(): Promise<HydratedCart> {
  const cookieCart = await readCartCookie();
  const supabase = await createSupabaseServerClient();

  const [{ data: branchesRaw }, pickupSettings] = await Promise.all([
    supabase
      .from("storefront_branches_v")
      .select("id, code, name, city, supports_pickup, supports_pan_india_shipping")
      .eq("supports_retail", true)
      .order("name"),
    getStorefrontPickupSettings(),
  ]);

  const branches: StorefrontBranchOption[] = (branchesRaw ?? [])
    .filter(
      (b): b is NonNullable<typeof b> & { id: string; code: string; name: string; city: string } =>
        Boolean(b.id && b.code && b.name && b.city)
    )
    .map((b) => ({
      id: b.id,
      code: b.code,
      name: b.name,
      city: b.city,
      supportsPickup: Boolean(b.supports_pickup),
      supportsPanIndiaShipping: Boolean(b.supports_pan_india_shipping),
    }));

  const selectedBranch =
    branches.find((b) => b.id === cookieCart.branchId) ??
    branches.find((b) =>
      cookieCart.fulfillmentType === "pickup" ? b.supportsPickup : b.supportsPanIndiaShipping
    ) ??
    branches[0];

  const selectedBranchId = selectedBranch?.id ?? "";
  const selectedBranchPickupAllowed =
    pickupSettings.storeCollectEnabled && Boolean(selectedBranch?.supportsPickup);
  const selectedBranchDeliveryAllowed = Boolean(selectedBranch?.supportsPanIndiaShipping);

  const fulfillmentType: FulfillmentType =
    cookieCart.fulfillmentType === "pickup" && selectedBranchPickupAllowed
      ? "pickup"
      : cookieCart.fulfillmentType === "delivery" && selectedBranchDeliveryAllowed
        ? "delivery"
        : selectedBranchDeliveryAllowed
          ? "delivery"
          : selectedBranchPickupAllowed
            ? "pickup"
            : cookieCart.fulfillmentType;

  const fulfillmentDisabledReason =
    !selectedBranchPickupAllowed && !selectedBranchDeliveryAllowed
      ? "Selected branch currently has both Store Collect and Delivery disabled."
      : fulfillmentType === "pickup" && !selectedBranchPickupAllowed
        ? "Store Collect is currently disabled. Please select Delivery."
        : undefined;

  if (cookieCart.items.length === 0) {
    return {
      selectedBranchId,
      fulfillmentType,
      branches,
      lines: [],
      itemCount: 0,
      subtotalPaise: 0,
      taxPaise: 0,
      shippingPaise: 0,
      totalPaise: 0,
      canCheckout: false,
      blockingReason: "Your shopping cart is empty.",
    };
  }

  const variantIds = Array.from(new Set(cookieCart.items.map((i) => i.variantId)));
  const unitIds = cookieCart.items
    .map((i) => i.deviceUnitId)
    .filter((id): id is string => Boolean(id));

  const [{ data: variantsRaw }, { data: stockRaw }, { data: usedRaw }, { data: activeDealsRaw }] =
    await Promise.all([
      supabase
        .from("product_variants")
        .select(
          `
          id, sku, title, condition_type, selling_price_paise, gst_rate_bps,
          is_margin_scheme, warranty_months, is_active,
          products!inner (
            id, slug, name, is_active,
            brands ( name ),
            product_images ( storage_path, is_primary, sort_order, device_unit_id )
          )
        `
        )
        .in("id", variantIds)
        .eq("is_active", true),
      selectedBranchId
        ? supabase
            .from("storefront_branch_stock_v")
            .select("branch_id, variant_id, available_qty")
            .eq("branch_id", selectedBranchId)
            .in("variant_id", variantIds)
        : Promise.resolve({ data: [] }),
      unitIds.length > 0
        ? supabase.from("storefront_used_units_v").select("*").in("id", unitIds)
        : Promise.resolve({ data: [] }),
      supabase
        .from("daily_deals")
        .select(
          `
          id, badge_text, max_per_customer, starts_at, ends_at,
          daily_deal_branches ( branch_id ),
          daily_deal_items ( id, variant_id, deal_price_paise, allocated_qty, reserved_qty, redeemed_qty )
        `
        )
        .eq("status", "active"),
    ]);

  const nowIso = new Date().toISOString();
  const activeDealRows = (activeDealsRaw ?? []).filter(
    (d) => d.starts_at <= nowIso && d.ends_at >= nowIso
  );

  const variantMap = new Map((variantsRaw ?? []).map((v) => [v.id, v]));
  const stockMap = new Map(
    (stockRaw ?? [])
      .filter((s): s is { branch_id: string; variant_id: string; available_qty: number } =>
        Boolean(s.variant_id)
      )
      .map((s) => [s.variant_id, s.available_qty ?? 0])
  );
  const unitMap = new Map(
    (usedRaw ?? [])
      .filter((u): u is NonNullable<typeof u> & { id: string } => Boolean(u.id))
      .map((u) => [u.id, u])
  );

  const lines: HydratedCartLine[] = [];
  let hasBlockingStock = false;

  for (const rawItem of cookieCart.items) {
    const v = variantMap.get(rawItem.variantId);
    if (!v) continue;

    const prod = Array.isArray(v.products) ? v.products[0] : v.products;
    if (!prod || !prod.is_active) continue;

    const brandObj = Array.isArray(prod.brands) ? prod.brands[0] : prod.brands;
    type ProdImageRow = {
      storage_path: string;
      is_primary: boolean;
      sort_order: number;
      device_unit_id: string | null;
    };
    const imgs = (((prod as { product_images?: ProdImageRow[] }).product_images ?? []) as ProdImageRow[])
      .slice()
      .sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order);

    const unit = rawItem.deviceUnitId ? unitMap.get(rawItem.deviceUnitId) : undefined;
    const unitImg = rawItem.deviceUnitId
      ? imgs.find((i) => i.device_unit_id === rawItem.deviceUnitId)
      : undefined;
    const prodImg = imgs.find((i) => !i.device_unit_id) ?? imgs[0];
    const imageUrl = (unitImg ?? prodImg)?.storage_path
      ? getPublicCatalogueImageUrl((unitImg ?? prodImg)!.storage_path)
      : undefined;

    const availBranch = stockMap.get(v.id) ?? 0;

    let unitPricePaise = v.selling_price_paise;
    let originalUnitPricePaise: number | undefined;
    let appliedDealId: string | undefined;
    let dealBadgeText: string | undefined;
    let warrantyMonths = v.warranty_months;
    let stockOk = availBranch >= rawItem.quantity;
    let stockMessage: string | undefined = stockOk
      ? undefined
      : availBranch === 0
        ? "Out of stock at selected branch"
        : `Only ${availBranch} ready at selected branch`;

    if (rawItem.deviceUnitId) {
      if (!unit) {
        stockOk = false;
        stockMessage = "This physical device unit is no longer available";
      } else if (unit.branch_id !== selectedBranchId) {
        stockOk = false;
        stockMessage = "Switch to this unit's assigned branch to purchase";
      } else {
        unitPricePaise = unit.selling_price_paise ?? v.selling_price_paise;
        warrantyMonths = unit.warranty_months ?? v.warranty_months;
        stockOk = availBranch >= 1 && rawItem.quantity === 1;
      }
    }

    if (rawItem.dealId) {
      const targetDeal = activeDealRows.find((d) => d.id === rawItem.dealId);
      const branchEligible = targetDeal
        ? (targetDeal.daily_deal_branches ?? []).some((db) => db.branch_id === selectedBranchId)
        : false;
      const dealItem = targetDeal
        ? (targetDeal.daily_deal_items ?? []).find((di) => di.variant_id === v.id)
        : undefined;
      const remainingDealQty = dealItem
        ? dealItem.allocated_qty - dealItem.reserved_qty - dealItem.redeemed_qty
        : 0;

      if (!targetDeal || !dealItem) {
        stockOk = false;
        stockMessage = "Deal campaign has expired — remove line to checkout at standard price";
      } else if (!branchEligible) {
        stockOk = false;
        stockMessage = "Deal pricing is not eligible at the selected branch";
      } else if (remainingDealQty < rawItem.quantity) {
        stockOk = false;
        stockMessage = `Only ${Math.max(remainingDealQty, 0)} deal allocation(s) remaining`;
      } else if (rawItem.quantity > targetDeal.max_per_customer) {
        stockOk = false;
        stockMessage = `Deal limit is ${targetDeal.max_per_customer} per customer`;
      } else if (dealItem.deal_price_paise < unitPricePaise) {
        originalUnitPricePaise = unitPricePaise;
        unitPricePaise = dealItem.deal_price_paise;
        appliedDealId = targetDeal.id;
        dealBadgeText = targetDeal.badge_text;
      }
    } else {
      for (const d of activeDealRows) {
        const eligible = (d.daily_deal_branches ?? []).some((db) => db.branch_id === selectedBranchId);
        if (!eligible || rawItem.quantity > d.max_per_customer) continue;
        const item = (d.daily_deal_items ?? []).find((di) => di.variant_id === v.id);
        if (!item) continue;
        const rem = item.allocated_qty - item.reserved_qty - item.redeemed_qty;
        if (rem >= rawItem.quantity && item.deal_price_paise < unitPricePaise) {
          originalUnitPricePaise = unitPricePaise;
          unitPricePaise = item.deal_price_paise;
          appliedDealId = d.id;
          dealBadgeText = d.badge_text;
        }
      }
    }

    if (!stockOk) hasBlockingStock = true;

    const breakdown = computeCommerceLineBreakdown({
      unitPricePaise,
      quantity: rawItem.quantity,
      gstRateBps: v.gst_rate_bps,
      isMarginScheme: v.is_margin_scheme,
    });

    lines.push({
      lineKey: `${v.id}:${rawItem.deviceUnitId ?? "std"}`,
      variantId: v.id,
      deviceUnitId: rawItem.deviceUnitId,
      dealId: appliedDealId,
      dealBadgeText,
      originalUnitPricePaise,
      productSlug: prod.slug,
      productName: prod.name,
      brandName: brandObj?.name ?? "Brand",
      variantTitle: v.title,
      sku: v.sku,
      conditionType: v.condition_type as DeviceConditionType,
      unitCode: unit?.unit_code ?? undefined,
      conditionGrade: (unit?.condition_grade as DeviceConditionGrade | null) ?? null,
      batteryHealthVerified: Boolean(unit?.battery_health_verified),
      batteryHealthPct: unit?.battery_health_pct ?? null,
      imageUrl,
      quantity: rawItem.quantity,
      unitPricePaise,
      lineTotalPaise: breakdown.lineTotalPaise,
      taxablePaise: breakdown.taxablePaise,
      gstPaise: breakdown.gstPaise,
      gstRateBps: v.gst_rate_bps,
      warrantyMonths,
      availableAtSelectedBranch: availBranch,
      stockOk,
      stockMessage,
    });
  }

  const subtotalPaise = lines.reduce((sum, l) => sum + l.lineTotalPaise, 0);
  const taxPaise = lines.reduce((sum, l) => sum + l.gstPaise, 0);
  const shippingPaise = calculateShippingPaise(fulfillmentType, subtotalPaise);
  const totalPaise = subtotalPaise + shippingPaise;
  const itemCount = lines.reduce((sum, l) => sum + l.quantity, 0);

  return {
    selectedBranchId,
    fulfillmentType,
    branches,
    lines,
    itemCount,
    subtotalPaise,
    taxPaise,
    shippingPaise,
    totalPaise,
    canCheckout:
      lines.length > 0 &&
      Boolean(selectedBranchId) &&
      !hasBlockingStock &&
      !fulfillmentDisabledReason,
    blockingReason: !selectedBranchId
      ? "No active retail branch available."
      : fulfillmentDisabledReason
        ? fulfillmentDisabledReason
        : hasBlockingStock
          ? "One or more cart items exceed available stock at the selected branch."
          : undefined,
  };
}

export async function lookupPublicOrderReceipt(
  orderNumber: string,
  trackingToken: string
): Promise<{ receipt?: PublicOrderReceiptDTO; error?: string }> {
  const { supabaseUrl, supabaseKey } = getPublicEnv();
  try {
    const res = await fetch(`${supabaseUrl}/functions/v1/commerce-checkout`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
      },
      body: JSON.stringify({
        action: "lookup_order",
        orderNumber,
        trackingToken,
      }),
      cache: "no-store",
    });

    const data = (await res.json()) as {
      error?: string;
      order?: {
        id: string;
        order_number: string;
        fulfillment_type: FulfillmentType;
        status: OrderStatus;
        payment_status: PaymentStatus;
        payment_method: PaymentMethod;
        courier_name: string | null;
        tracking_awb: string | null;
        surprise_gift_included?: boolean;
        surprise_gift_note?: string | null;
        subtotal_paise: number;
        discount_paise: number;
        tax_paise: number;
        shipping_paise: number;
        total_paise: number;
        placed_at: string;
        branches: { code: string; name: string; city: string } | { code: string; name: string; city: string }[] | null;
        payments?: { id: string; method: string; status: string; provider: string; provider_ref: string | null; amount_paise: number }[];
        order_items: {
          id: string;
          title_snapshot: string;
          sku_snapshot: string;
          quantity: number;
          unit_price_paise: number;
          gst_paise: number;
          line_total_paise: number;
          warranty_months: number;
        }[];
      };
    };

    if (!res.ok || !data.order) {
      return { error: data.error ?? "Order receipt not found." };
    }

    const b = Array.isArray(data.order.branches) ? data.order.branches[0] : data.order.branches;
    const payRef = data.order.payments?.find((p) => p.provider_ref)?.provider_ref ?? null;

    return {
      receipt: {
        id: data.order.id,
        orderNumber: data.order.order_number,
        fulfillmentType: data.order.fulfillment_type,
        status: data.order.status,
        paymentStatus: data.order.payment_status,
        paymentMethod: data.order.payment_method,
        courierName: data.order.courier_name,
        trackingAwb: data.order.tracking_awb,
        paymentRef: payRef,
        surpriseGiftIncluded: Boolean(data.order.surprise_gift_included),
        surpriseGiftNote: data.order.surprise_gift_note ?? null,
        subtotalPaise: data.order.subtotal_paise,
        discountPaise: data.order.discount_paise,
        taxPaise: data.order.tax_paise,
        shippingPaise: data.order.shipping_paise,
        totalPaise: data.order.total_paise,
        placedAt: data.order.placed_at,
        branchCode: b?.code ?? "",
        branchName: b?.name ?? "Branch Store",
        branchCity: b?.city ?? "",
        items: (data.order.order_items ?? []).map((i) => ({
          id: i.id,
          titleSnapshot: i.title_snapshot,
          skuSnapshot: i.sku_snapshot,
          quantity: i.quantity,
          unitPricePaise: i.unit_price_paise,
          gstPaise: i.gst_paise,
          lineTotalPaise: i.line_total_paise,
          warrantyMonths: i.warranty_months,
        })),
      },
    };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Unable to load order receipt." };
  }
}

export async function getPosTerminalData(branchId: string, includeImei: boolean) {
  const supabase = await createSupabaseServerClient();

  const [{ data: balances }, { data: units }, { data: customers }, { data: recentSales }] =
    await Promise.all([
      supabase
        .from("inventory_balances")
        .select(
          `
          variant_id, on_hand_qty, reserved_qty,
          product_variants!inner (
            id, sku, title, condition_type, is_serialized, selling_price_paise,
            gst_rate_bps, is_margin_scheme, warranty_months, is_active,
            products!inner ( name )
          )
        `
        )
        .eq("branch_id", branchId)
        .gt("on_hand_qty", 0),
      supabase
        .from("device_units")
        .select(
          "id, variant_id, unit_code, imei_last4, condition_type, condition_grade, battery_health_verified, battery_health_pct, selling_price_paise, warranty_months, device_unit_identifiers ( imei_1 )"
        )
        .eq("branch_id", branchId)
        .eq("status", "in_stock")
        .order("created_at", { ascending: false }),
      supabase
        .from("customers")
        .select("id, full_name, phone, email, gstin")
        .order("created_at", { ascending: false })
        .limit(40),
      supabase
        .from("sales")
        .select(
          `
          id, invoice_number, status, subtotal_paise, tax_paise, total_paise, sold_at,
          customers ( full_name, phone ),
          sale_items (
            id, title_snapshot, sku_snapshot, unit_code_snapshot, imei_last4_snapshot, quantity, line_total_paise,
            warranties ( warranty_number )
          ),
          payments ( method, amount_paise, provider_ref )
        `
        )
        .eq("branch_id", branchId)
        .order("sold_at", { ascending: false })
        .limit(12),
    ]);

  return {
    balances: balances ?? [],
    units: (units ?? []).map((u) => ({
      ...u,
      device_unit_identifiers: includeImei ? u.device_unit_identifiers : null,
    })),
    customers: customers ?? [],
    recentSales: recentSales ?? [],
  };
}

export async function getOrdersDirectory(branchFilterId?: string | null) {
  const supabase = await createSupabaseServerClient();

  let query = supabase
    .from("orders")
    .select(
      `
      id, branch_id, order_number, fulfillment_type, status, payment_status, payment_method,
      shipping_address, courier_name, tracking_awb, surprise_gift_included, surprise_gift_note, subtotal_paise, tax_paise, shipping_paise, total_paise,
      placed_at, fulfilled_at, notes,
      branches ( id, code, name ),
      customers ( id, full_name, phone, email ),
      order_items ( id, title_snapshot, sku_snapshot, quantity, line_total_paise, device_unit_id ),
      payments ( id, method, status, amount_paise, provider_ref )
    `
    )
    .order("placed_at", { ascending: false })
    .limit(60);

  if (branchFilterId) {
    query = query.eq("branch_id", branchFilterId);
  }

  const [{ data: orders }, { data: branches }] = await Promise.all([
    query,
    supabase.from("branches").select("id, code, name").eq("is_active", true).order("name"),
  ]);

  return {
    orders: orders ?? [],
    branches: branches ?? [],
  };
}

export async function getSalesDirectory(branchFilterId?: string | null) {
  const supabase = await createSupabaseServerClient();

  let query = supabase
    .from("sales")
    .select(
      `
      id, branch_id, invoice_number, order_id, status, subtotal_paise, discount_paise,
      tax_paise, total_paise, sold_at, notes,
      branches ( id, code, name ),
      customers ( id, full_name, phone, gstin ),
      profiles ( full_name ),
      sale_items (
        id, title_snapshot, sku_snapshot, unit_code_snapshot, imei_last4_snapshot,
        quantity, unit_price_paise, gst_paise, line_total_paise, warranty_months,
        warranties ( id, warranty_number, ends_at, status )
      ),
      payments ( id, method, status, amount_paise, provider_ref )
    `
    )
    .order("sold_at", { ascending: false })
    .limit(60);

  if (branchFilterId) {
    query = query.eq("branch_id", branchFilterId);
  }

  const [{ data: sales }, { data: branches }] = await Promise.all([
    query,
    supabase.from("branches").select("id, code, name").eq("is_active", true).order("name"),
  ]);

  return {
    sales: sales ?? [],
    branches: branches ?? [],
  };
}

export async function getPaymentsAndRefundsLedger(branchFilterId?: string | null) {
  const supabase = await createSupabaseServerClient();

  let payQuery = supabase
    .from("payments")
    .select(
      `
      id, branch_id, order_id, sale_id, method, status, amount_paise, provider, provider_ref, payment_proof_path, paid_at, notes,
      branches ( code, name ),
      customers ( full_name, phone ),
      orders ( order_number ),
      sales ( invoice_number ),
      refunds ( id, amount_paise, method, reason, provider_ref, restock_inventory, refunded_at )
    `
    )
    .order("paid_at", { ascending: false })
    .limit(80);

  if (branchFilterId) {
    payQuery = payQuery.eq("branch_id", branchFilterId);
  }

  const [{ data: payments }, { data: branches }] = await Promise.all([
    payQuery,
    supabase.from("branches").select("id, code, name").eq("is_active", true).order("name"),
  ]);

  const paymentRows = payments ?? [];
  const uniqueProofPaths = Array.from(
    new Set(
      paymentRows
        .map((p) => p.payment_proof_path)
        .filter((path): path is string => typeof path === "string" && path.length > 0)
    )
  );

  const proofUrlsByPaymentId: Record<string, string> = {};
  if (uniqueProofPaths.length > 0) {
    const { data: signedUrls } = await supabase.storage
      .from("private-operations")
      .createSignedUrls(uniqueProofPaths, 900);
    if (signedUrls) {
      const urlByPath = new Map<string, string>();
      for (const item of signedUrls) {
        if (item.path && item.signedUrl) {
          urlByPath.set(item.path, item.signedUrl);
        }
      }
      for (const p of paymentRows) {
        if (p.payment_proof_path) {
          const signedUrl = urlByPath.get(p.payment_proof_path);
          if (signedUrl) {
            proofUrlsByPaymentId[p.id] = signedUrl;
          }
        }
      }
    }
  }

  return {
    payments: paymentRows,
    branches: branches ?? [],
    proofUrlsByPaymentId,
  };
}

export async function getExpensesDirectory(branchFilterId?: string | null) {
  const supabase = await createSupabaseServerClient();

  let expQuery = supabase
    .from("expenses")
    .select(
      `
      id, branch_id, category, title, vendor_name, amount_paise, payment_method,
      expense_date, receipt_ref, notes, status, created_at,
      branches ( code, name )
    `
    )
    .order("expense_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(80);

  if (branchFilterId) {
    expQuery = expQuery.eq("branch_id", branchFilterId);
  }

  const [{ data: expenses }, { data: branches }] = await Promise.all([
    expQuery,
    supabase.from("branches").select("id, code, name").eq("is_active", true).order("name"),
  ]);

  return {
    expenses: expenses ?? [],
    branches: branches ?? [],
  };
}

export async function getCustomersDirectory(branchFilterId?: string | null) {
  const supabase = await createSupabaseServerClient();

  let query = supabase
    .from("customers")
    .select(
      `
      id, primary_branch_id, full_name, phone, email, gstin, notes, created_at,
      branches:primary_branch_id ( code, name ),
      orders ( id, total_paise, status ),
      sales ( id, total_paise, status ),
      warranties ( id, warranty_number, status, ends_at )
    `
    )
    .order("created_at", { ascending: false })
    .limit(80);

  if (branchFilterId) {
    query = query.eq("primary_branch_id", branchFilterId);
  }

  const [{ data: customers }, { data: branches }] = await Promise.all([
    query,
    supabase.from("branches").select("id, code, name").eq("is_active", true).order("name"),
  ]);

  return {
    customers: customers ?? [],
    branches: branches ?? [],
  };
}
