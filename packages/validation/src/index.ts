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

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9-]{2,100}$/, "Slug must use lowercase letters, numbers, and hyphens");

export const createBrandSchema = z.object({
  organizationId: z.string().uuid(),
  name: z.string().trim().min(2).max(80),
  slug: slugSchema,
});

export const createCategorySchema = z.object({
  organizationId: z.string().uuid(),
  name: z.string().trim().min(2).max(80),
  slug: slugSchema,
  sortOrder: z.number().int().min(0).max(999).default(0),
});

export const createProductSchema = z.object({
  organizationId: z.string().uuid(),
  categoryId: z.string().uuid(),
  brandId: z.string().uuid(),
  name: z.string().trim().min(2).max(160),
  slug: slugSchema,
  modelCode: z.string().trim().max(60).optional(),
  productType: z.enum(["smartphone", "accessory", "tablet", "audio", "wearable"]),
  shortSummary: z.string().trim().max(220).optional(),
  description: z.string().trim().max(4000).optional(),
  displaySpec: z.string().trim().max(160).optional(),
  chipSpec: z.string().trim().max(160).optional(),
  cameraSpec: z.string().trim().max(160).optional(),
  batterySpec: z.string().trim().max(160).optional(),
  isFeatured: z.boolean().default(false),
});

export const createVariantSchema = z.object({
  organizationId: z.string().uuid(),
  productId: z.string().uuid(),
  sku: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{3,40}$/, "SKU must be 3–40 uppercase alphanumeric/hyphen characters"),
  title: z.string().trim().min(2).max(120),
  conditionType: z.enum(["new", "refurbished", "pre_owned"]),
  storageLabel: z.string().trim().max(32).optional(),
  ramLabel: z.string().trim().max(32).optional(),
  colorName: z.string().trim().max(40).optional(),
  colorHex: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Color hex must be #RRGGBB")
    .optional()
    .or(z.literal("")),
  isSerialized: z.boolean().default(true),
  mrpRupees: z.string().trim().min(1),
  sellingPriceRupees: z.string().trim().min(1),
  gstRateBps: z.number().int().min(0).max(2800).default(1800),
  isMarginScheme: z.boolean().default(false),
  warrantyMonths: z.number().int().min(0).max(60).default(12),
});
