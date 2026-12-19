import { describe, expect, it } from "vitest";
import {
  calculateDiscountPercent,
  extractInclusiveGstPaise,
  formatInrFromPaise,
  rupeesToPaise,
} from "@platform/business-logic";
import { indianPhoneSchema } from "@platform/validation";

describe("Stage 0 & 3 integer-paise money foundations", () => {
  it("parses decimal INR strings cleanly without float drift", () => {
    expect(rupeesToPaise("19.99")).toBe(1999);
    expect(rupeesToPaise("71,900")).toBe(7190000);
    expect(rupeesToPaise("199.5")).toBe(19950);
    expect(() => rupeesToPaise("12.345")).toThrow();
  });

  it("computes discount percent and GST breakdown identically in integer paise", () => {
    expect(calculateDiscountPercent(7990000, 7190000)).toBe(10);
    expect(calculateDiscountPercent(5000000, 5500000)).toBe(0);

    const gst = extractInclusiveGstPaise(11800, 1800);
    expect(gst.taxablePaise).toBe(10000);
    expect(gst.gstPaise).toBe(1800);
    expect(gst.taxablePaise + gst.gstPaise).toBe(gst.grossPaise);
  });

  it("formats integer paise accurately in INR", () => {
    expect(formatInrFromPaise(7999900)).toBe("₹79,999");
    expect(formatInrFromPaise(19950)).toBe("₹199.50");
  });

  it("rejects non-integer paise amounts", () => {
    expect(() => formatInrFromPaise(199.5)).toThrow();
  });

  it("validates Indian mobile numbers cleanly", () => {
    expect(indianPhoneSchema.safeParse("9876543210").success).toBe(true);
    expect(indianPhoneSchema.safeParse("+919876543210").success).toBe(true);
    expect(indianPhoneSchema.safeParse("12345").success).toBe(false);
  });
});
