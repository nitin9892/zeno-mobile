import type { Paise, RepairStatus } from "@platform/types";

export const ALL_REPAIR_STATUSES: readonly RepairStatus[] = [
  "booking_received",
  "device_received",
  "under_diagnosis",
  "quotation_sent",
  "waiting_for_approval",
  "repair_in_progress",
  "quality_check",
  "ready_for_pickup",
  "delivered",
  "cancelled",
] as const;

const REPAIR_TRANSITIONS: Record<RepairStatus, RepairStatus[]> = {
  booking_received: ["device_received", "cancelled"],
  device_received: ["under_diagnosis", "cancelled"],
  under_diagnosis: ["quotation_sent", "waiting_for_approval", "cancelled"],
  quotation_sent: ["waiting_for_approval", "cancelled"],
  waiting_for_approval: ["repair_in_progress", "quotation_sent", "cancelled"],
  repair_in_progress: ["quality_check", "cancelled"],
  quality_check: ["ready_for_pickup", "repair_in_progress"],
  ready_for_pickup: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};

export function canTransitionRepairStatus(args: {
  from: RepairStatus;
  to: RepairStatus;
  hasApprovedQuotation: boolean;
}): { allowed: boolean; reason?: string } {
  const validTargets = REPAIR_TRANSITIONS[args.from];
  if (!validTargets.includes(args.to)) {
    return {
      allowed: false,
      reason: `Cannot move repair from ${args.from.replace(/_/g, " ")} to ${args.to.replace(/_/g, " ")}`,
    };
  }
  if (args.to === "repair_in_progress" && args.from === "waiting_for_approval" && !args.hasApprovedQuotation) {
    return {
      allowed: false,
      reason: "Customer quotation approval is required before starting repair work",
    };
  }
  return { allowed: true };
}

/** Repair labor and parts quotation summary with 18% service GST. */
export function computeRepairQuoteTotals(
  items: { quantity: number; unitPricePaise: Paise }[],
  gstRateBps = 1800
): {
  subtotalPaise: Paise;
  taxPaise: Paise;
  totalPaise: Paise;
} {
  if (!Number.isInteger(gstRateBps) || gstRateBps < 0 || gstRateBps > 2800) {
    throw new Error("Invalid GST rate basis points");
  }
  let subtotalPaise = 0;
  for (const item of items) {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new Error("Quote line quantity must be positive");
    }
    if (!Number.isSafeInteger(item.unitPricePaise) || item.unitPricePaise < 0) {
      throw new Error("Quote unit price must be non-negative safe integer paise");
    }
    subtotalPaise += item.quantity * item.unitPricePaise;
  }
  // Repair estimates are presented as subtotal + 18% GST OR inclusive? Keep transparent: inclusive or exclusive.
  // India service invoice standard: quoted base parts/labor + 18% GST itemized cleanly before approval.
  const taxPaise = Math.round((subtotalPaise * gstRateBps) / 10000);
  return {
    subtotalPaise,
    taxPaise,
    totalPaise: subtotalPaise + taxPaise,
  };
}
