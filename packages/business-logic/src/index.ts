import type { Paise } from "@platform/types";

/**
 * Formats integer paise into Indian Rupee currency display.
 * Uses integer division & remainder to avoid floating-point drift where possible.
 */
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

export * from "./permissions";
