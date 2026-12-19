import { describe, expect, it } from "vitest";
import {
  ALL_REPAIR_STATUSES,
  canTransitionRepairStatus,
  computeRepairQuoteTotals,
} from "../../packages/business-logic/src";

describe("Stage 6 repair workflow & quotation calculations", () => {
  it("contains all 10 mandated repair lifecycle statuses", () => {
    expect(ALL_REPAIR_STATUSES).toEqual([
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
    ]);
  });

  it("blocks repair work starting before customer approves quotation", () => {
    expect(
      canTransitionRepairStatus({
        from: "waiting_for_approval",
        to: "repair_in_progress",
        hasApprovedQuotation: false,
      }).allowed
    ).toBe(false);

    expect(
      canTransitionRepairStatus({
        from: "waiting_for_approval",
        to: "repair_in_progress",
        hasApprovedQuotation: true,
      }).allowed
    ).toBe(true);

    expect(
      canTransitionRepairStatus({
        from: "device_received",
        to: "repair_in_progress",
        hasApprovedQuotation: true,
      }).allowed
    ).toBe(false);
  });

  it("supports quality inspection pass and rework loop", () => {
    expect(
      canTransitionRepairStatus({
        from: "quality_check",
        to: "ready_for_pickup",
        hasApprovedQuotation: true,
      }).allowed
    ).toBe(true);

    expect(
      canTransitionRepairStatus({
        from: "quality_check",
        to: "repair_in_progress",
        hasApprovedQuotation: true,
      }).allowed
    ).toBe(true);
  });

  it("calculates repair quote subtotal + 18% GST cleanly in integer paise", () => {
    const totals = computeRepairQuoteTotals([
      { quantity: 1, unitPricePaise: 450000 }, // ₹4,500 OLED screen
      { quantity: 1, unitPricePaise: 80000 }, // ₹800 technician labor
    ]);
    expect(totals.subtotalPaise).toBe(530000);
    expect(totals.taxPaise).toBe(95400);
    expect(totals.totalPaise).toBe(625400);
  });
});
