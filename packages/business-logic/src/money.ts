import type { Paise } from "@platform/types";

/**
 * Parses a decimal INR string or number safely into integer paise without floating-point drift.
 * Example: "199.99" -> 19999, "71900" -> 7190000.
 */
export function rupeesToPaise(input: string | number): Paise {
  const normalized = typeof input === "number" ? String(input) : input.trim().replace(/,/g, "");
  if (!/^-?\d+(\.\d{1,2})?$/.test(normalized)) {
    throw new Error(`Invalid INR amount: "${input}" (up to 2 decimal places allowed)`);
  }
  const negative = normalized.startsWith("-");
  const unsigned = negative ? normalized.slice(1) : normalized;
  const [wholePart = "0", fracPart = ""] = unsigned.split(".");
  const paddedFrac = (fracPart + "00").slice(0, 2);
  const paise = Number(wholePart) * 100 + Number(paddedFrac);
  if (!Number.isSafeInteger(paise)) {
    throw new Error("INR amount exceeds safe integer paise bounds");
  }
  return negative ? -paise : paise;
}

/**
 * Computes discount percentage (integer 0..100) cleanly from integer paise.
 */
export function calculateDiscountPercent(mrpPaise: Paise, sellingPricePaise: Paise): number {
  if (!Number.isSafeInteger(mrpPaise) || !Number.isSafeInteger(sellingPricePaise)) {
    throw new Error("Prices must be safe integer paise");
  }
  if (mrpPaise <= 0 || sellingPricePaise >= mrpPaise) return 0;
  return Math.round(((mrpPaise - sellingPricePaise) * 100) / mrpPaise);
}

/**
 * Extracts GST tax component from a GST-inclusive integer-paise price.
 * rateBps: 1800 means 18.00% GST.
 */
export function extractInclusiveGstPaise(
  grossPaise: Paise,
  rateBps: number
): { taxablePaise: Paise; gstPaise: Paise; grossPaise: Paise } {
  if (!Number.isSafeInteger(grossPaise) || grossPaise < 0) {
    throw new Error("Gross amount must be a non-negative safe integer in paise");
  }
  if (!Number.isInteger(rateBps) || rateBps < 0 || rateBps > 2800) {
    throw new Error("GST rate basis points must be between 0 and 2800");
  }
  if (rateBps === 0) {
    return { taxablePaise: grossPaise, gstPaise: 0, grossPaise };
  }
  const taxablePaise = Math.round((grossPaise * 10000) / (10000 + rateBps));
  const gstPaise = grossPaise - taxablePaise;
  return { taxablePaise, gstPaise, grossPaise };
}

export function formatInrFromPaise(amountPaise: Paise): string {
  if (!Number.isSafeInteger(amountPaise)) {
    throw new Error("Monetary amounts must be safe integer paise");
  }
  const rupees = amountPaise / 100;
  const hasPaise = amountPaise % 100 !== 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: hasPaise ? 2 : 0,
    maximumFractionDigits: hasPaise ? 2 : 0,
  }).format(rupees);
}
