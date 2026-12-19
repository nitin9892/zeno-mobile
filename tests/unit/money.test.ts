import { describe, expect, it } from "vitest";
import { formatInrFromPaise } from "@platform/business-logic";
import { indianPhoneSchema } from "@platform/validation";

describe("Stage 0 platform foundations", () => {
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
