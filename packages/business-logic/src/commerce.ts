import type { FulfillmentType, OrderStatus, Paise } from "@platform/types";
import { extractInclusiveGstPaise } from "./money";

/** Orders at or above ₹5,000 qualify for complimentary insured Pan-India courier delivery. */
export const SHIPPING_FREE_THRESHOLD_PAISE: Paise = 500000;
export const STANDARD_DELIVERY_FEE_PAISE: Paise = 19900;

export function calculateShippingPaise(
  fulfillmentType: FulfillmentType,
  subtotalPaise: Paise
): Paise {
  if (!Number.isSafeInteger(subtotalPaise) || subtotalPaise < 0) {
    throw new Error("Subtotal must be a non-negative safe integer in paise");
  }
  if (fulfillmentType === "pickup" || subtotalPaise === 0) {
    return 0;
  }
  return subtotalPaise >= SHIPPING_FREE_THRESHOLD_PAISE ? 0 : STANDARD_DELIVERY_FEE_PAISE;
}

/**
 * India GST Rule 32(5) margin scheme extraction for second-hand goods:
 * GST is levied only on positive gross margin (selling price minus purchase cost).
 */
export function extractMarginSchemeGstPaise(
  sellingPricePaise: Paise,
  purchasePricePaise: Paise | null | undefined,
  rateBps: number
): { marginPaise: Paise; taxablePaise: Paise; gstPaise: Paise } {
  if (!Number.isSafeInteger(sellingPricePaise) || sellingPricePaise < 0) {
    throw new Error("Selling price must be a non-negative safe integer in paise");
  }
  if (purchasePricePaise === null || purchasePricePaise === undefined) {
    // Unknown purchase cost fallback when unallocated at checkout: treat taxable base cleanly
    const standard = extractInclusiveGstPaise(sellingPricePaise, rateBps);
    return {
      marginPaise: sellingPricePaise,
      taxablePaise: standard.taxablePaise,
      gstPaise: standard.gstPaise,
    };
  }
  if (!Number.isSafeInteger(purchasePricePaise) || purchasePricePaise < 0) {
    throw new Error("Purchase price must be a non-negative safe integer in paise");
  }
  const marginPaise = Math.max(0, sellingPricePaise - purchasePricePaise);
  if (marginPaise === 0 || rateBps === 0) {
    return { marginPaise: 0, taxablePaise: sellingPricePaise, gstPaise: 0 };
  }
  const extracted = extractInclusiveGstPaise(marginPaise, rateBps);
  return {
    marginPaise,
    taxablePaise: sellingPricePaise - extracted.gstPaise,
    gstPaise: extracted.gstPaise,
  };
}

export function computeCommerceLineBreakdown(args: {
  unitPricePaise: Paise;
  quantity: number;
  gstRateBps: number;
  isMarginScheme: boolean;
  purchasePricePaise?: Paise | null;
}): {
  lineTotalPaise: Paise;
  taxablePaise: Paise;
  gstPaise: Paise;
} {
  if (!Number.isInteger(args.quantity) || args.quantity <= 0) {
    throw new Error("Quantity must be a positive integer");
  }
  if (!Number.isSafeInteger(args.unitPricePaise) || args.unitPricePaise < 0) {
    throw new Error("Unit price must be a non-negative safe integer in paise");
  }
  const lineTotalPaise = args.unitPricePaise * args.quantity;
  if (args.isMarginScheme) {
    const unitMargin = extractMarginSchemeGstPaise(
      args.unitPricePaise,
      args.purchasePricePaise,
      args.gstRateBps
    );
    const gstPaise = unitMargin.gstPaise * args.quantity;
    return {
      lineTotalPaise,
      taxablePaise: lineTotalPaise - gstPaise,
      gstPaise,
    };
  }
  const standard = extractInclusiveGstPaise(lineTotalPaise, args.gstRateBps);
  return {
    lineTotalPaise,
    taxablePaise: standard.taxablePaise,
    gstPaise: standard.gstPaise,
  };
}

export function validateSplitPayments(
  totalPaise: Paise,
  payments: { method: string; amountPaise: Paise }[]
): { valid: boolean; paidPaise: Paise; differencePaise: Paise } {
  if (!Number.isSafeInteger(totalPaise) || totalPaise < 0) {
    throw new Error("Total amount must be a non-negative safe integer in paise");
  }
  if (payments.length === 0) {
    return { valid: false, paidPaise: 0, differencePaise: totalPaise };
  }
  let paidPaise = 0;
  for (const p of payments) {
    if (!Number.isSafeInteger(p.amountPaise) || p.amountPaise <= 0) {
      return { valid: false, paidPaise: 0, differencePaise: totalPaise };
    }
    paidPaise += p.amountPaise;
  }
  return {
    valid: paidPaise === totalPaise,
    paidPaise,
    differencePaise: totalPaise - paidPaise,
  };
}

const PICKUP_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending_payment: ["confirmed", "packing", "cancelled"],
  confirmed: ["packing", "ready_for_pickup", "cancelled"],
  packing: ["ready_for_pickup", "cancelled"],
  ready_for_pickup: ["delivered", "cancelled"],
  shipped: [],
  delivered: ["refunded"],
  cancelled: [],
  refunded: [],
};

const DELIVERY_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending_payment: ["confirmed", "packing", "cancelled"],
  confirmed: ["packing", "cancelled"],
  packing: ["shipped", "cancelled"],
  ready_for_pickup: [],
  shipped: ["delivered"],
  delivered: ["refunded"],
  cancelled: [],
  refunded: [],
};

export function canTransitionOrderStatus(
  from: OrderStatus,
  to: OrderStatus,
  fulfillmentType: FulfillmentType
): boolean {
  const table = fulfillmentType === "pickup" ? PICKUP_TRANSITIONS : DELIVERY_TRANSITIONS;
  return table[from].includes(to);
}

export function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  const tenDigits = digits.length >= 10 ? digits.slice(-10) : digits;
  if (!/^[6-9]\d{9}$/.test(tenDigits)) {
    throw new Error("Enter a valid 10-digit Indian mobile number");
  }
  return `+91${tenDigits}`;
}
