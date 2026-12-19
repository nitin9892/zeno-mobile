import { z } from "zod";

export const indianPhoneSchema = z
  .string()
  .trim()
  .regex(/^(\+91)?[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number");

export const nonNegativePaiseSchema = z.number().int().nonnegative();
export const positiveQuantitySchema = z.number().int().positive();

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  next: z.string().optional(),
});

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(100),
  email: z.string().trim().email("Enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Za-z]/, "Include at least one letter")
    .regex(/[0-9]/, "Include at least one number"),
});

export const createBranchSchema = z.object({
  organizationId: z.string().uuid(),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{3,16}$/, "Branch code must be 3–16 alphanumeric/hyphen characters"),
  name: z.string().trim().min(3, "Branch name is required").max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{3,80}$/, "Slug must contain lowercase letters, numbers, or hyphens"),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  addressLine1: z.string().trim().min(5).max(200),
  addressLine2: z.string().trim().max(200).optional(),
  postalCode: z.string().trim().regex(/^\d{6}$/, "Enter a valid 6-digit Indian PIN code"),
  phone: z.string().trim().max(20).optional(),
  email: z.string().trim().email().optional().or(z.literal("")),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[0-9A-Z]{15}$/, "GSTIN must be 15 alphanumeric characters")
    .optional()
    .or(z.literal("")),
  supportsRetail: z.boolean(),
  supportsRepairs: z.boolean(),
  supportsBuyback: z.boolean(),
  supportsPickup: z.boolean(),
  supportsPanIndiaShipping: z.boolean(),
  isWarehouse: z.boolean(),
});
