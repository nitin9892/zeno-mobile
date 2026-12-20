import { z } from "zod";

export const indianPhoneSchema = z
  .string()
  .trim()
  .refine((val) => {
    const digits = val.replace(/\D/g, "");
    const ten = digits.length >= 10 ? digits.slice(-10) : digits;
    return /^[6-9]\d{9}$/.test(ten);
  }, "Enter a valid 10-digit Indian mobile number");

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

export const quickAddPhoneSchema = z.object({
  organizationId: z.string().uuid(),
  brandId: z.string().uuid(),
  categoryId: z.string().uuid().optional().or(z.literal("")),
  modelName: z.string().trim().min(2, "Select or enter the phone model").max(160),
  conditionType: z.enum(["new", "refurbished", "pre_owned"]).default("pre_owned"),
  sellingPriceRupees: z.string().trim().min(1, "Enter selling price in ₹"),
  mrpRupees: z.string().trim().optional().or(z.literal("")),
  storageLabel: z.string().trim().max(32).optional().or(z.literal("")),
  ramLabel: z.string().trim().max(32).optional().or(z.literal("")),
  colorName: z.string().trim().max(40).optional().or(z.literal("")),
  batteryHealth: z.string().trim().max(40).optional().or(z.literal("")),
  specsNote: z.string().trim().max(220).optional().or(z.literal("")),
  remark: z.string().trim().max(1000).optional().or(z.literal("")),
  branchId: z.string().uuid().optional().or(z.literal("")),
  quantity: z.coerce.number().int().min(1).max(50).default(1),
  warrantyMonths: z.coerce.number().int().min(0).max(60).default(6),
  isFeatured: z.boolean().default(true),
});

export const createSupplierSchema = z.object({
  organizationId: z.string().uuid(),
  name: z.string().trim().min(2).max(120),
  contactName: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(24).optional(),
  email: z.string().trim().email().optional().or(z.literal("")),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[0-9A-Z]{15}$/, "GSTIN must be 15 alphanumeric characters")
    .optional()
    .or(z.literal("")),
  address: z.string().trim().max(300).optional(),
});

export const createPurchaseOrderSchema = z.object({
  organizationId: z.string().uuid(),
  branchId: z.string().uuid(),
  supplierId: z.string().uuid(),
  poNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{3,40}$/, "PO number must be 3–40 uppercase alphanumeric/hyphen chars"),
  variantId: z.string().uuid(),
  orderedQty: z.number().int().positive().max(10000),
  unitCostRupees: z.string().trim().min(1),
  notes: z.string().trim().max(500).optional(),
});

export const receivePurchaseItemSchema = z.object({
  purchaseItemId: z.string().uuid(),
  receiveQty: z.number().int().positive(),
  imei1: z
    .string()
    .trim()
    .regex(/^\d{15}$/, "IMEI-1 must be 15 digits")
    .optional()
    .or(z.literal("")),
  imei2: z
    .string()
    .trim()
    .regex(/^\d{15}$/, "IMEI-2 must be 15 digits")
    .optional()
    .or(z.literal("")),
  serialNumber: z.string().trim().max(64).optional(),
  conditionGrade: z.enum(["A+", "A", "B", "C"]).optional().or(z.literal("")),
  batteryVerified: z.boolean().default(false),
  batteryPct: z.number().int().min(1).max(100).optional(),
  screenCondition: z.string().trim().max(120).optional(),
  bodyCondition: z.string().trim().max(120).optional(),
  sellingPriceRupees: z.string().trim().optional(),
  note: z.string().trim().max(300).optional(),
});

export const adjustInventorySchema = z.object({
  branchId: z.string().uuid(),
  variantId: z.string().uuid(),
  quantityDelta: z.number().int().refine((n) => n !== 0, "Quantity delta cannot be zero"),
  note: z.string().trim().min(3, "Reason note is required").max(300),
});

export const createTransferSchema = z.object({
  fromBranchId: z.string().uuid(),
  toBranchId: z.string().uuid(),
  variantId: z.string().uuid(),
  quantity: z.number().int().positive().max(1000),
  deviceUnitId: z.string().uuid().optional().or(z.literal("")),
  notes: z.string().trim().max(300).optional(),
});

export const cartItemInputSchema = z.object({
  variantId: z.string().uuid(),
  deviceUnitId: z.string().uuid().optional().or(z.literal("")),
  quantity: z.number().int().min(1).max(20).default(1),
});

export const shippingAddressSchema = z.object({
  recipientName: z.string().trim().min(2, "Recipient name is required").max(120),
  phone: indianPhoneSchema,
  line1: z.string().trim().min(5, "Address line 1 is required").max(200),
  line2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2, "City is required").max(80),
  state: z.string().trim().min(2, "State is required").max(80),
  postalCode: z.string().trim().regex(/^\d{6}$/, "Enter a valid 6-digit PIN code"),
});

export const placeOnlineOrderSchema = z
  .object({
    branchId: z.string().uuid(),
    fulfillmentType: z.enum(["pickup", "delivery"]),
    paymentMethod: z.enum([
      "upi",
      "bank_transfer",
      "card",
      "online_gateway",
      "cash_on_delivery",
      "pay_at_branch",
    ]),
    customerName: z.string().trim().min(2, "Full name is required").max(120),
    customerPhone: indianPhoneSchema,
    customerEmail: z.string().trim().email().optional().or(z.literal("")),
    notes: z.string().trim().max(400).optional(),
    shippingAddress: shippingAddressSchema.optional(),
    paymentRef: z.string().trim().max(50, "Reference too long").optional().or(z.literal("")),
    hasPaymentProof: z.boolean().optional(),
  })
  .superRefine((val, ctx) => {
    if (val.paymentMethod === "bank_transfer") {
      const cleanRef = (val.paymentRef ?? "").replace(/\s+/g, "");
      if (cleanRef.length === 0 && !val.hasPaymentProof) {
        ctx.addIssue({
          code: "custom",
          path: ["paymentRef"],
          message: "Submit your UTR / Transaction Reference Number or attach a payment screenshot",
        });
      } else if (cleanRef.length > 0 && cleanRef.length < 6) {
        ctx.addIssue({
          code: "custom",
          path: ["paymentRef"],
          message: "UTR / Transaction Reference number must be at least 6 characters",
        });
      }
    }
    if (val.paymentMethod === "upi" && val.paymentRef && val.paymentRef.replace(/\s+/g, "").length < 6) {
      ctx.addIssue({
        code: "custom",
        path: ["paymentRef"],
        message: "UTR / Transaction Reference number must be at least 6 characters",
      });
    }
    if (val.fulfillmentType === "delivery") {
      if (!val.shippingAddress) {
        ctx.addIssue({
          code: "custom",
          path: ["shippingAddress"],
          message: "Shipping address is required for Pan-India delivery orders",
        });
      }
      if (val.paymentMethod === "pay_at_branch") {
        ctx.addIssue({
          code: "custom",
          path: ["paymentMethod"],
          message: "Pay at branch is available only for store pickup orders",
        });
      }
    }
    if (val.fulfillmentType === "pickup" && val.paymentMethod === "cash_on_delivery") {
      ctx.addIssue({
        code: "custom",
        path: ["paymentMethod"],
        message: "Use Pay at Branch for store pickup orders",
      });
    }
  });

export const posSaleItemSchema = z.object({
  variantId: z.string().uuid(),
  deviceUnitId: z.string().uuid().optional().or(z.literal("")),
  quantity: z.number().int().min(1).max(50),
});

export const posPaymentSplitSchema = z.object({
  method: z.enum(["cash", "upi", "card", "bank_transfer", "exchange_credit"]),
  amountRupees: z.string().trim().min(1),
  providerRef: z.string().trim().max(100).optional(),
});

export const createPosSaleSchema = z.object({
  branchId: z.string().uuid(),
  customerName: z.string().trim().min(2, "Customer name is required").max(120),
  customerPhone: indianPhoneSchema,
  customerEmail: z.string().trim().email().optional().or(z.literal("")),
  customerGstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[0-9A-Z]{15}$/, "GSTIN must be 15 alphanumeric characters")
    .optional()
    .or(z.literal("")),
  items: z.array(posSaleItemSchema).min(1, "Add at least one item to complete a POS sale"),
  payments: z.array(posPaymentSplitSchema).min(1, "Record at least one payment method"),
  notes: z.string().trim().max(400).optional(),
});

export const transitionOrderSchema = z.object({
  orderId: z.string().uuid(),
  nextStatus: z.enum(["confirmed", "packing", "ready_for_pickup", "shipped", "delivered", "cancelled"]),
  courierName: z.string().trim().max(80).optional(),
  trackingAwb: z.string().trim().max(80).optional(),
  collectPaymentMethod: z
    .enum(["cash", "upi", "card", "bank_transfer", "online_gateway"])
    .optional()
    .or(z.literal("")),
  paymentRef: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(300).optional(),
});

export const createRefundSchema = z.object({
  paymentId: z.string().uuid(),
  amountRupees: z.string().trim().min(1),
  method: z.enum(["cash", "upi", "card", "bank_transfer", "online_gateway"]),
  reason: z.string().trim().min(3, "Refund reason is required").max(300),
  providerRef: z.string().trim().max(100).optional(),
  restockInventory: z.boolean().default(false),
});

export const recordExpenseSchema = z.object({
  branchId: z.string().uuid(),
  category: z.enum([
    "rent",
    "utilities",
    "salaries",
    "marketing",
    "parts_local",
    "logistics",
    "maintenance",
    "other",
  ]),
  title: z.string().trim().min(2, "Expense title is required").max(160),
  vendorName: z.string().trim().max(120).optional(),
  amountRupees: z.string().trim().min(1),
  paymentMethod: z.enum(["cash", "upi", "card", "bank_transfer"]),
  expenseDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Valid YYYY-MM-DD date required"),
  receiptRef: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(400).optional(),
});

export const upsertCustomerSchema = z.object({
  branchId: z.string().uuid(),
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  phone: indianPhoneSchema,
  email: z.string().trim().email().optional().or(z.literal("")),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[0-9A-Z]{15}$/, "GSTIN must be 15 alphanumeric characters")
    .optional()
    .or(z.literal("")),
  notes: z.string().trim().max(400).optional(),
});

export const repairBookingSchema = z.object({
  branchId: z.string().uuid(),
  customerName: z.string().trim().min(2, "Full name is required").max(120),
  customerPhone: indianPhoneSchema,
  customerEmail: z.string().trim().email().optional().or(z.literal("")),
  deviceBrand: z.string().trim().min(2, "Device brand is required").max(60),
  deviceModel: z.string().trim().min(2, "Device model is required").max(100),
  deviceColor: z.string().trim().max(40).optional(),
  issueCategory: z.string().trim().min(2, "Issue category is required").max(80),
  reportedIssue: z.string().trim().min(5, "Describe the issue briefly").max(500),
  imeiLast4: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "Optional IMEI last 4 must be 4 digits")
    .optional()
    .or(z.literal("")),
  customerNotes: z.string().trim().max(400).optional(),
});

export const trackRepairSchema = z.object({
  repairCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{6,32}$/, "Enter a valid Repair ID"),
  phone: indianPhoneSchema,
});

export const repairIntakeSchema = z.object({
  branchId: z.string().uuid(),
  ticketId: z.string().uuid().optional().or(z.literal("")),
  customerName: z.string().trim().min(2).max(120).optional(),
  customerPhone: indianPhoneSchema.optional(),
  deviceBrand: z.string().trim().min(2).max(60).optional(),
  deviceModel: z.string().trim().min(2).max(100).optional(),
  issueCategory: z.string().trim().max(80).optional(),
  reportedIssue: z.string().trim().max(500).optional(),
  imeiLast4: z
    .string()
    .trim()
    .regex(/^\d{4}$/)
    .optional()
    .or(z.literal("")),
  intakeConditionNotes: z.string().trim().min(3, "Intake physical condition notes are required").max(500),
  accessoriesLeft: z.string().trim().max(200).optional(),
  assignedTechnicianId: z.string().uuid().optional().or(z.literal("")),
});

export const repairDiagnosisSchema = z.object({
  ticketId: z.string().uuid(),
  findings: z.string().trim().min(5, "Diagnostic findings are required").max(1000),
  recommendedAction: z.string().trim().max(500).optional(),
  estimatedHours: z.coerce.number().min(0.5).max(168).default(2),
  isLiquidDamaged: z.boolean().default(false),
  isPowerOn: z.boolean().default(true),
});

export const repairQuotationItemSchema = z.object({
  itemType: z.enum(["labor", "part"]),
  sparePartId: z.string().uuid().optional().or(z.literal("")),
  description: z.string().trim().min(2).max(160),
  quantity: z.number().int().min(1).max(20),
  unitPriceRupees: z.string().trim().min(1),
});

export const createRepairQuotationSchema = z.object({
  ticketId: z.string().uuid(),
  gstRateBps: z.number().int().min(0).max(2800).default(1800),
  notes: z.string().trim().max(300).optional(),
  items: z.array(repairQuotationItemSchema).min(1, "Add at least one labor or part line item"),
});

export const sparePartSchema = z.object({
  branchId: z.string().uuid(),
  partSku: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{3,40}$/, "Part SKU must be 3–40 uppercase chars"),
  name: z.string().trim().min(2).max(140),
  compatibleModels: z.string().trim().max(240).optional(),
  initialQty: z.number().int().min(0).max(5000).default(0),
  lowStockThreshold: z.number().int().min(0).max(500).default(3),
  unitSellingRupees: z.string().trim().min(1),
  unitCostRupees: z.string().trim().optional().or(z.literal("")),
});

export const repairHandoverSchema = z.object({
  ticketId: z.string().uuid(),
  paymentMethod: z.enum(["cash", "upi", "card", "bank_transfer"]),
  amountRupees: z.string().trim().min(1),
  providerRef: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(300).optional(),
});

export const assignStaffBranchSchema = z.object({
  branchId: z.string().uuid(),
  userEmail: z.string().trim().email("Enter the employee's registered email address"),
  role: z.enum([
    "branch_manager",
    "sales_executive",
    "inventory_manager",
    "accountant",
    "technician",
  ]),
  isActive: z.boolean().default(true),
});

export const permissionOverrideSchema = z.object({
  membershipId: z.string().uuid(),
  permissionKey: z.string().trim().min(3).max(80),
  effect: z.enum(["grant", "revoke", "clear"]),
});

export const WORK_MODULE_IDS = [
  "phones",
  "stock",
  "pos",
  "orders",
  "customers",
  "repair_desk",
  "repair_bench",
  "deals",
  "purchases",
  "finance",
] as const;

export const assignWorkScopeSchema = z.object({
  branchId: z.string().uuid(),
  userEmail: z.string().trim().email("Enter a valid staff email address"),
  fullName: z.string().trim().max(120).optional(),
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72)
    .optional()
    .or(z.literal("")),
  role: z.enum([
    "branch_manager",
    "sales_executive",
    "inventory_manager",
    "accountant",
    "technician",
  ]),
  modules: z.array(z.enum(WORK_MODULE_IDS)),
  isActive: z.boolean().default(true),
});

export const updateBranchCapabilitiesSchema = z.object({
  branchId: z.string().uuid(),
  phone: z.string().trim().max(24).optional(),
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
});

export const exchangeSubmissionSchema = z.object({
  branchId: z.string().uuid(),
  customerName: z.string().trim().min(2, "Full name is required").max(120),
  customerPhone: indianPhoneSchema,
  customerEmail: z.string().trim().email().optional().or(z.literal("")),
  deviceBrand: z.string().trim().min(2, "Brand is required").max(60),
  deviceModel: z.string().trim().min(2, "Model is required").max(100),
  storageLabel: z.string().trim().min(2, "Storage capacity is required").max(32),
  deviceAgeMonths: z.coerce.number().int().min(0).max(120),
  declaredCondition: z.enum(["like_new", "good", "fair", "damaged"]),
  defectsSummary: z.string().trim().max(500).optional(),
  repairHistory: z.string().trim().max(500).optional(),
  expectedPriceRupees: z.string().trim().optional(),
});

export const exchangeOfferSchema = z.object({
  requestId: z.string().uuid(),
  offeredRupees: z.string().trim().min(1),
  inspectionGrade: z.enum(["A+", "A", "B", "C"]),
  batteryVerified: z.boolean().default(false),
  batteryPct: z.coerce.number().int().min(1).max(100).optional(),
  screenCondition: z.string().trim().min(2).max(120),
  bodyCondition: z.string().trim().min(2).max(120),
  defectsFound: z.string().trim().max(400).optional(),
  inspectorNotes: z.string().trim().max(400).optional(),
});

export const approveExchangeSchema = z.object({
  requestId: z.string().uuid(),
  variantId: z.string().uuid(),
  imei1: z.string().trim().regex(/^\d{15}$/, "IMEI-1 must be 15 digits"),
  imei2: z
    .string()
    .trim()
    .regex(/^\d{15}$/, "IMEI-2 must be 15 digits")
    .optional()
    .or(z.literal("")),
  serialNumber: z.string().trim().max(64).optional(),
  sellingPriceRupees: z.string().trim().min(1),
  warrantyMonths: z.coerce.number().int().min(0).max(24).default(6),
});

export const warrantyClaimSchema = z.object({
  warrantyId: z.string().uuid(),
  branchId: z.string().uuid(),
  issueDescription: z.string().trim().min(10, "Describe the warranty defect briefly").max(600),
});

export const dailyDealItemSchema = z.object({
  variantId: z.string().uuid(),
  dealPriceRupees: z.string().trim().min(1, "Deal price required"),
  allocatedQty: z.coerce.number().int().min(1).max(1000),
});

export const dailyDealSchema = z.object({
  dealId: z.string().uuid().optional().or(z.literal("")),
  title: z.string().trim().min(3, "Campaign title is required").max(120),
  slug: z.string().trim().min(2).max(120),
  subtitle: z.string().trim().max(220).optional().or(z.literal("")),
  badgeText: z.string().trim().min(2).max(40).default("Flash Deal"),
  isFeatured: z.boolean().default(false),
  isDraft: z.boolean().default(false),
  startsAt: z.string().trim().min(10, "Start timestamp required"),
  endsAt: z.string().trim().min(10, "End timestamp required"),
  maxPerCustomer: z.coerce.number().int().min(1).max(10).default(1),
  branchIds: z.array(z.string().uuid()).min(1, "Select at least one eligible branch"),
  items: z.array(dailyDealItemSchema).min(1, "Add at least one variant offer"),
});

export const updateOrganizationSettingsSchema = z.object({
  organizationId: z.string().uuid(),
  name: z.string().trim().min(2, "Brand name required").max(80),
  shortMark: z.string().trim().min(1).max(6),
  legalName: z.string().trim().min(2, "Legal name required").max(160),
  tagline: z.string().trim().min(4).max(200),
  description: z.string().trim().min(8).max(500),
  supportEmail: z.string().trim().email("Valid support email required"),
  supportPhone: z.string().trim().min(6).max(24),
  repairPrefix: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{2,6}$/, "2–6 alphanumeric uppercase chars"),
  orderPrefix: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{2,6}$/, "2–6 alphanumeric uppercase chars"),
  salePrefix: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{2,6}$/, "2–6 alphanumeric uppercase chars"),
  exchangePrefix: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{2,6}$/, "2–6 alphanumeric uppercase chars"),
  transferPrefix: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{2,6}$/, "2–6 alphanumeric uppercase chars"),
  warrantyPrefix: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{2,6}$/, "2–6 alphanumeric uppercase chars"),
  newDeviceWarrantyMonths: z.coerce.number().int().min(0).max(36),
  refurbishedWarrantyMonths: z.coerce.number().int().min(0).max(36),
  repairWarrantyDays: z.coerce.number().int().min(0).max(365),
  pricesTaxInclusive: z.boolean(),
  defaultRepairGstBps: z.coerce.number().int().min(0).max(2800),
  requireOtpForQuoteApproval: z.boolean(),
});

export const PAYMENT_GATEWAY_PROVIDERS = [
  "manual_upi_bank",
  "razorpay",
  "cashfree",
  "payu",
  "phonepe",
  "stripe",
  "cod_offline",
] as const;

export const COURIER_PARTNER_PROVIDERS = [
  "store_collect",
  "shiprocket",
  "delhivery",
  "bluedart",
  "dtdc",
  "xpressbees",
  "manual_dispatch",
] as const;

export const paymentGatewayConfigSchema = z.object({
  organizationId: z.string().uuid(),
  provider: z.enum(PAYMENT_GATEWAY_PROVIDERS),
  displayName: z.string().trim().min(2, "Display name required").max(80),
  isEnabled: z.boolean(),
  isDefault: z.boolean(),
  mode: z.enum(["sandbox", "live"]),
  publicKey: z.string().trim().max(180).optional().or(z.literal("")),
  merchantId: z.string().trim().max(180).optional().or(z.literal("")),
  apiSecret: z.string().trim().max(300).optional().or(z.literal("")),
  webhookSecret: z.string().trim().max(300).optional().or(z.literal("")),
  acceptUpi: z.boolean().default(true),
  acceptCards: z.boolean().default(true),
  acceptNetbanking: z.boolean().default(true),
  codMaxOrderRupees: z.coerce.number().int().min(0).max(1000000).optional(),
  upiId: z.string().trim().max(120).optional().or(z.literal("")),
  payeeName: z.string().trim().max(120).optional().or(z.literal("")),
  bankName: z.string().trim().max(120).optional().or(z.literal("")),
  accountNumberPublic: z.string().trim().max(40).optional().or(z.literal("")),
  ifscCode: z.string().trim().toUpperCase().max(20).optional().or(z.literal("")),
  instructions: z.string().trim().max(400).optional().or(z.literal("")),
  qrCodePath: z.string().trim().max(260).optional().or(z.literal("")),
  requireUtrNumber: z.boolean().default(true),
});

export const courierPartnerConfigSchema = z.object({
  organizationId: z.string().uuid(),
  provider: z.enum(COURIER_PARTNER_PROVIDERS),
  displayName: z.string().trim().min(2, "Courier display name required").max(80),
  isEnabled: z.boolean(),
  isDefault: z.boolean(),
  mode: z.enum(["sandbox", "live"]),
  apiEmailOrUser: z.string().trim().max(160).optional().or(z.literal("")),
  pickupLocationCode: z.string().trim().max(120).optional().or(z.literal("")),
  channelId: z.string().trim().max(80).optional().or(z.literal("")),
  accountCode: z.string().trim().max(120).optional().or(z.literal("")),
  trackingUrlTemplate: z.string().trim().max(240).optional().or(z.literal("")),
  apiTokenOrPassword: z.string().trim().max(400).optional().or(z.literal("")),
  apiSecretKey: z.string().trim().max(400).optional().or(z.literal("")),
  codSupported: z.boolean().default(false),
  insuredAirDefault: z.boolean().default(true),
  surpriseGiftEnabled: z.boolean().default(false),
  surpriseGiftTitle: z.string().trim().max(120).optional().or(z.literal("")),
  surpriseGiftDescription: z.string().trim().max(300).optional().or(z.literal("")),
  surpriseGiftMinOrderRupees: z.coerce.number().int().min(0).max(500000).default(0),
});
