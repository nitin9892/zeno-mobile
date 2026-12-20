import { describe, expect, it } from "vitest";
import {
  courierPartnerConfigSchema,
  paymentGatewayConfigSchema,
  placeOnlineOrderSchema,
  quickAddPhoneSchema,
} from "@platform/validation";
import {
  calculateShippingPaise,
  canTransitionOrderStatus,
  computeCommerceLineBreakdown,
  extractMarginSchemeGstPaise,
  normalizeIndianPhone,
  validateSplitPayments,
} from "../../packages/business-logic/src";

describe("Stage 5 commerce business logic", () => {
  it("computes free shipping at ₹5,000+ and ₹199 below threshold", () => {
    expect(calculateShippingPaise("pickup", 199900)).toBe(0);
    expect(calculateShippingPaise("delivery", 0)).toBe(0);
    expect(calculateShippingPaise("delivery", 499900)).toBe(19900);
    expect(calculateShippingPaise("delivery", 500000)).toBe(0);
    expect(calculateShippingPaise("delivery", 7190000)).toBe(0);
  });

  it("extracts India GST Rule 32(5) margin-scheme tax accurately in integer paise", () => {
    // Bought pre-owned for ₹50,000 (5000000), sold for ₹64,900 (6490000) -> margin ₹14,900
    const res = extractMarginSchemeGstPaise(6490000, 5000000, 1800);
    expect(res.marginPaise).toBe(1490000);
    expect(res.taxablePaise + res.gstPaise).toBe(6490000);
    expect(res.gstPaise).toBe(227288);

    // Zero or negative margin yields 0 GST
    const lossRes = extractMarginSchemeGstPaise(4500000, 5000000, 1800);
    expect(lossRes.marginPaise).toBe(0);
    expect(lossRes.gstPaise).toBe(0);
    expect(lossRes.taxablePaise).toBe(4500000);
  });

  it("calculates standard inclusive GST line breakdowns cleanly", () => {
    const line = computeCommerceLineBreakdown({
      unitPricePaise: 7190000,
      quantity: 2,
      gstRateBps: 1800,
      isMarginScheme: false,
    });
    expect(line.lineTotalPaise).toBe(14380000);
    expect(line.taxablePaise + line.gstPaise).toBe(14380000);
    expect(line.gstPaise).toBe(2193559);
  });

  it("validates POS split payments against exact total paise", () => {
    expect(
      validateSplitPayments(7190000, [
        { method: "upi", amountPaise: 2500000 },
        { method: "card", amountPaise: 4690000 },
      ])
    ).toEqual({ valid: true, paidPaise: 7190000, differencePaise: 0 });

    expect(
      validateSplitPayments(7190000, [{ method: "cash", amountPaise: 7189900 }])
    ).toEqual({ valid: false, paidPaise: 7189900, differencePaise: 100 });

    expect(validateSplitPayments(7190000, [{ method: "cash", amountPaise: 0 }]).valid).toBe(false);
  });

  it("enforces order state machine transitions per fulfillment type", () => {
    expect(canTransitionOrderStatus("confirmed", "packing", "delivery")).toBe(true);
    expect(canTransitionOrderStatus("packing", "shipped", "delivery")).toBe(true);
    expect(canTransitionOrderStatus("packing", "ready_for_pickup", "delivery")).toBe(false);
    expect(canTransitionOrderStatus("packing", "ready_for_pickup", "pickup")).toBe(true);
    expect(canTransitionOrderStatus("ready_for_pickup", "delivered", "pickup")).toBe(true);
    expect(canTransitionOrderStatus("delivered", "cancelled", "pickup")).toBe(false);
  });

  it("normalizes valid Indian mobile numbers to +91 format", () => {
    expect(normalizeIndianPhone("9820012345")).toBe("+919820012345");
    expect(normalizeIndianPhone("+91 98200-12345")).toBe("+919820012345");
    expect(() => normalizeIndianPhone("1234567890")).toThrow();
  });

  it("enforces UTR or payment screenshot proof on manual bank_transfer checkout orders", () => {
    const base = {
      branchId: "019b0000-0000-7000-8000-000000000101",
      fulfillmentType: "pickup" as const,
      paymentMethod: "bank_transfer" as const,
      customerName: "Aarav Mehta",
      customerPhone: "9811122233",
    };

    expect(placeOnlineOrderSchema.safeParse({ ...base, paymentRef: "" }).success).toBe(false);
    expect(placeOnlineOrderSchema.safeParse({ ...base, paymentRef: "123" }).success).toBe(false);
    expect(
      placeOnlineOrderSchema.safeParse({
        ...base,
        paymentRef: "",
        hasPaymentProof: true,
      }).success
    ).toBe(true);
    expect(
      placeOnlineOrderSchema.safeParse({
        ...base,
        paymentRef: "123",
        hasPaymentProof: true,
      }).success
    ).toBe(false);
    expect(
      placeOnlineOrderSchema.safeParse({ ...base, paymentRef: "435512349876" }).success
    ).toBe(true);
  });

  it("validates Owner payment QR path and Store Collect Surprise Gift configuration", () => {
    const payParsed = paymentGatewayConfigSchema.safeParse({
      organizationId: "019b0000-0000-7000-8000-000000000101",
      provider: "manual_upi_bank",
      displayName: "Store UPI / QR",
      isEnabled: true,
      isDefault: true,
      mode: "live",
      upiId: "zeno@okaxis",
      qrCodePath: "019b0000-0000-7000-8000-000000000101/payment-qr/qr.png",
      requireUtrNumber: true,
    });
    expect(payParsed.success).toBe(true);

    const courierParsed = courierPartnerConfigSchema.safeParse({
      organizationId: "019b0000-0000-7000-8000-000000000101",
      provider: "store_collect",
      displayName: "Store Collect (Branch Pickup)",
      isEnabled: false,
      isDefault: false,
      mode: "live",
      surpriseGiftEnabled: true,
      surpriseGiftTitle: "Free Tempered Glass + Pouch",
      surpriseGiftDescription: "Free gift on Store Collect pickup.",
      surpriseGiftMinOrderRupees: 15000,
    });
    expect(courierParsed.success).toBe(true);
  });

  it("validates 1-step Quick Add Phone schema with minimal photos/price/specs/remark", () => {
    expect(
      quickAddPhoneSchema.safeParse({
        organizationId: "019b0000-0000-7000-8000-000000000001",
        brandId: "019b0000-0000-7000-8000-000000000301",
        modelName: "iPhone 15 Pro",
        conditionType: "pre_owned",
        sellingPriceRupees: "72999",
        storageLabel: "256GB",
        colorName: "Natural Titanium",
        batteryHealth: "92%",
        remark: "Box & cable included, zero scratches",
        branchId: "019b0000-0000-7000-8000-000000000101",
        quantity: 1,
        warrantyMonths: 6,
      }).success
    ).toBe(true);

    expect(
      quickAddPhoneSchema.safeParse({
        organizationId: "019b0000-0000-7000-8000-000000000001",
        brandId: "019b0000-0000-7000-8000-000000000301",
        modelName: "",
        sellingPriceRupees: "72999",
      }).success
    ).toBe(false);
  });
});
