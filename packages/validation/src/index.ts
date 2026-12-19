import { z } from "zod";

export const indianPhoneSchema = z
  .string()
  .trim()
  .regex(/^(\+91)?[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number");

export const nonNegativePaiseSchema = z.number().int().nonnegative();
export const positiveQuantitySchema = z.number().int().positive();
