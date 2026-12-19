import { describe, expect, it } from "vitest";
import { calculateDiscountPercent } from "@platform/business-logic";
import { dailyDealSchema } from "@platform/validation";

describe("Stage 9 Daily Deals Validation & Pricing", () => {
  it("computes discount percentage cleanly from paise integers", () => {
    expect(calculateDiscountPercent(7990000, 6790000)).toBe(15);
    expect(calculateDiscountPercent(5000000, 5000000)).toBe(0);
  });

  it("validates daily deal schedule campaigns, customer limits, and eligible branches", () => {
    const valid = dailyDealSchema.safeParse({
      title: "Weekend Flash Drop",
      slug: "weekend-flash-drop",
      subtitle: "Limited branch stock",
      badgeText: "Flash Deal",
      isFeatured: true,
      isDraft: false,
      startsAt: "2026-12-20T09:00:00Z",
      endsAt: "2026-12-21T21:00:00Z",
      maxPerCustomer: 2,
      branchIds: ["019b0000-0000-7000-8000-000000000101"],
      items: [
        {
          variantId: "019b0000-0000-7000-8000-000000000501",
          dealPriceRupees: "64999",
          allocatedQty: 10,
        },
      ],
    });
    expect(valid.success).toBe(true);
  });

  it("rejects deals without eligible branches or excessive per-customer caps", () => {
    const badBranches = dailyDealSchema.safeParse({
      title: "No Branch Deal",
      slug: "no-branch",
      startsAt: "2026-12-20T09:00:00Z",
      endsAt: "2026-12-21T21:00:00Z",
      maxPerCustomer: 1,
      branchIds: [],
      items: [
        {
          variantId: "019b0000-0000-7000-8000-000000000501",
          dealPriceRupees: "64999",
          allocatedQty: 5,
        },
      ],
    });
    expect(badBranches.success).toBe(false);

    const badCap = dailyDealSchema.safeParse({
      title: "Bad Cap",
      slug: "bad-cap",
      startsAt: "2026-12-20T09:00:00Z",
      endsAt: "2026-12-21T21:00:00Z",
      maxPerCustomer: 25,
      branchIds: ["019b0000-0000-7000-8000-000000000101"],
      items: [
        {
          variantId: "019b0000-0000-7000-8000-000000000501",
          dealPriceRupees: "64999",
          allocatedQty: 5,
        },
      ],
    });
    expect(badCap.success).toBe(false);
  });
});
