import { describe, expect, it } from "vitest";
import {
  approveExchangeSchema,
  exchangeOfferSchema,
  exchangeSubmissionSchema,
  warrantyClaimSchema,
} from "@platform/validation";

describe("Stage 8 Exchange & Warranty Validation", () => {
  it("accepts a valid exchange submission and normalizes phone expectations", () => {
    const valid = exchangeSubmissionSchema.safeParse({
      branchId: "019b0000-0000-7000-8000-000000000101",
      customerName: "Aarav Mehta",
      customerPhone: "9811122233",
      customerEmail: "aarav@example.com",
      deviceBrand: "Apple",
      deviceModel: "iPhone 14 Pro",
      storageLabel: "256GB",
      deviceAgeMonths: 14,
      declaredCondition: "good",
      defectsSummary: "Micro hairline mark near charging port",
    });
    expect(valid.success).toBe(true);
  });

  it("rejects out-of-range device age or invalid declared conditions", () => {
    const bad = exchangeSubmissionSchema.safeParse({
      branchId: "019b0000-0000-7000-8000-000000000101",
      customerName: "Aarav Mehta",
      customerPhone: "9811122233",
      deviceBrand: "Apple",
      deviceModel: "iPhone 14 Pro",
      storageLabel: "256GB",
      deviceAgeMonths: 150,
      declaredCondition: "brand_new",
    });
    expect(bad.success).toBe(false);
  });

  it("enforces battery % bounds on valuation offers and 15-digit IMEIs on buyback admission", () => {
    const badOffer = exchangeOfferSchema.safeParse({
      requestId: "019b0000-0000-7000-8000-000000000901",
      offeredRupees: "36000",
      inspectionGrade: "A",
      batteryVerified: true,
      batteryPct: 105,
      screenCondition: "Clean",
      bodyCondition: "Clean",
    });
    expect(badOffer.success).toBe(false);

    const badImei = approveExchangeSchema.safeParse({
      requestId: "019b0000-0000-7000-8000-000000000901",
      variantId: "019b0000-0000-7000-8000-000000000503",
      imei1: "3599990000111", // 13 digits invalid
      sellingPriceRupees: "48999",
      warrantyMonths: 6,
    });
    expect(badImei.success).toBe(false);

    const goodAdmit = approveExchangeSchema.safeParse({
      requestId: "019b0000-0000-7000-8000-000000000901",
      variantId: "019b0000-0000-7000-8000-000000000503",
      imei1: "359999000011111",
      sellingPriceRupees: "48999",
      warrantyMonths: 6,
    });
    expect(goodAdmit.success).toBe(true);
  });

  it("requires descriptive warranty claim issues of at least 10 characters", () => {
    const tooShort = warrantyClaimSchema.safeParse({
      warrantyId: "019b0000-0000-7000-8000-000000000801",
      branchId: "019b0000-0000-7000-8000-000000000101",
      issueDescription: "broken",
    });
    expect(tooShort.success).toBe(false);
  });
});
