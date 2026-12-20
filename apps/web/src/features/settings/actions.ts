"use server";

import { revalidatePath } from "next/cache";
import { defaultBrandConfig, type BrandConfig } from "@platform/config";
import type { Json } from "@platform/types";
import {
  courierPartnerConfigSchema,
  paymentGatewayConfigSchema,
  updateOrganizationSettingsSchema,
} from "@platform/validation";
import { requireViewer, type ViewerContext } from "@/lib/auth/dal";
import { testCourierPartnerConnection } from "@/lib/integrations/courier";
import { testRazorpayCredentials } from "@/lib/integrations/razorpay";
import {
  decryptIntegrationSecrets,
  encryptIntegrationSecrets,
  maskSecretHint,
} from "@/lib/integrations/settings-crypto";
import { getPublicCatalogueImageUrl } from "@/features/catalogue/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface SettingsActionState {
  error?: string;
  success?: string;
  status?: "valid" | "configured" | "failed";
}

function canViewerManageSettings(viewer: ViewerContext): boolean {
  return (
    viewer.isOrgOwner ||
    viewer.branchMemberships.some((b) => b.permissions.includes("settings.manage"))
  );
}

export async function updateOrganizationSettingsAction(
  payload: unknown
): Promise<SettingsActionState> {
  const viewer = await requireViewer();
  if (!canViewerManageSettings(viewer)) {
    return { error: "Missing settings.manage permission to alter organization configuration." };
  }

  const parsed = updateOrganizationSettingsSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check settings fields." };
  }

  const d = parsed.data;
  const brandConfig: BrandConfig = {
    ...defaultBrandConfig,
    name: d.name,
    shortMark: d.shortMark.toUpperCase(),
    legalName: d.legalName,
    tagline: d.tagline,
    description: d.description,
    contact: {
      ...defaultBrandConfig.contact,
      supportEmail: d.supportEmail,
      supportPhone: d.supportPhone,
    },
    idPrefixes: {
      repair: d.repairPrefix,
      order: d.orderPrefix,
      sale: d.salePrefix,
      exchange: d.exchangePrefix,
      transfer: d.transferPrefix,
      warranty: d.warrantyPrefix,
    },
    warrantyDefaults: {
      newDeviceMonths: d.newDeviceWarrantyMonths,
      refurbishedDeviceMonths: d.refurbishedWarrantyMonths,
      repairServiceDays: d.repairWarrantyDays,
    },
    palette: defaultBrandConfig.palette,
  };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("organization_settings")
    .update({
      brand_config: brandConfig as unknown as NonNullable<Json>,
      gst_config: {
        prices_tax_inclusive: d.pricesTaxInclusive,
        default_device_gst_bps: 1800,
        default_repair_gst_bps: d.defaultRepairGstBps,
      },
      repair_config: {
        collect_passcodes: false,
        require_otp_for_quote_approval: d.requireOtpForQuoteApproval,
      },
    })
    .eq("organization_id", d.organizationId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/", "layout");
  revalidatePath("/admin", "layout");
  revalidatePath("/staff", "layout");
  revalidatePath("/technician", "layout");
  revalidatePath("/admin/settings");
  revalidatePath("/admin/audit-logs");
  return { success: "Brand identity and platform policies updated across all portals." };
}

async function upsertEncryptedIntegration(input: {
  organizationId: string;
  viewerId: string;
  category: "payment_gateway" | "courier_partner";
  provider: string;
  displayName: string;
  isEnabled: boolean;
  isDefault: boolean;
  mode: "sandbox" | "live";
  publicConfig: Record<string, string | number | boolean>;
  newSecrets: Record<string, string | undefined>;
}): Promise<SettingsActionState> {
  const supabase = await createSupabaseServerClient();

  const { data: existing } = await supabase
    .from("organization_integrations")
    .select("id, encrypted_secrets")
    .eq("organization_id", input.organizationId)
    .eq("category", input.category)
    .eq("provider", input.provider)
    .maybeSingle();

  let mergedSecrets: Record<string, string> = {};
  try {
    if (existing?.encrypted_secrets) {
      mergedSecrets = decryptIntegrationSecrets(existing.encrypted_secrets);
    }
    for (const [k, raw] of Object.entries(input.newSecrets)) {
      const clean = (raw ?? "").trim();
      if (clean) {
        mergedSecrets[k] = clean;
      }
    }
  } catch (err) {
    return {
      error:
        err instanceof Error
          ? err.message
          : "Unable to read existing encrypted credentials on server.",
    };
  }

  let encryptedSecrets: string | null = null;
  try {
    encryptedSecrets = encryptIntegrationSecrets(mergedSecrets);
  } catch (err) {
    return {
      error:
        err instanceof Error
          ? err.message
          : "Failed encrypting integration credentials on server.",
    };
  }

  const secretHints: Record<string, string> = {};
  for (const [k, val] of Object.entries(mergedSecrets)) {
    const masked = maskSecretHint(val);
    if (masked) secretHints[k] = masked;
  }

  if (input.isDefault) {
    await supabase
      .from("organization_integrations")
      .update({ is_default: false, updated_by: input.viewerId })
      .eq("organization_id", input.organizationId)
      .eq("category", input.category)
      .neq("provider", input.provider);
  }

  const { error } = await supabase.from("organization_integrations").upsert(
    {
      organization_id: input.organizationId,
      category: input.category,
      provider: input.provider,
      display_name: input.displayName,
      is_enabled: input.isEnabled,
      is_default: input.isDefault,
      mode: input.mode,
      public_config: input.publicConfig as unknown as NonNullable<Json>,
      encrypted_secrets: encryptedSecrets,
      secret_hints: secretHints as unknown as NonNullable<Json>,
      updated_by: input.viewerId,
    },
    { onConflict: "organization_id,category,provider" }
  );

  if (error) {
    return { error: error.message };
  }

  return { success: `${input.displayName} configuration saved securely.` };
}

export async function savePaymentGatewayAction(
  payload: unknown
): Promise<SettingsActionState> {
  const viewer = await requireViewer();
  if (!canViewerManageSettings(viewer)) {
    return { error: "Missing settings.manage permission to configure payment gateways." };
  }

  const parsed = paymentGatewayConfigSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check payment gateway fields." };
  }

  const d = parsed.data;
  const result = await upsertEncryptedIntegration({
    organizationId: d.organizationId,
    viewerId: viewer.userId,
    category: "payment_gateway",
    provider: d.provider,
    displayName: d.displayName,
    isEnabled: d.isEnabled,
    isDefault: d.isDefault,
    mode: d.mode,
    publicConfig: {
      publicKey: d.publicKey ?? "",
      merchantId: d.merchantId ?? "",
      acceptUpi: d.acceptUpi,
      acceptCards: d.acceptCards,
      acceptNetbanking: d.acceptNetbanking,
      codMaxOrderRupees: d.codMaxOrderRupees ?? 25000,
      upiId: d.upiId ?? "",
      payeeName: d.payeeName ?? "",
      bankName: d.bankName ?? "",
      accountNumberPublic: d.accountNumberPublic ?? "",
      ifscCode: d.ifscCode ?? "",
      instructions: d.instructions ?? "",
      qrCodePath: d.qrCodePath ?? "",
      requireUtrNumber: d.requireUtrNumber,
    },
    newSecrets: {
      apiSecret: d.apiSecret,
      webhookSecret: d.webhookSecret,
    },
  });

  if (result.error) return result;

  revalidatePath("/admin/settings");
  revalidatePath("/admin/settings/payments");
  revalidatePath("/checkout");
  revalidatePath("/cart");
  revalidatePath("/admin/audit-logs");
  return result;
}

const QR_ALLOWED_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function uploadPaymentQrCodeAction(formData: FormData): Promise<{
  error?: string;
  qrCodePath?: string;
  qrCodeUrl?: string;
}> {
  const viewer = await requireViewer();
  if (!canViewerManageSettings(viewer)) {
    return { error: "Missing settings.manage permission to upload QR image." };
  }

  const organizationId = String(formData.get("organizationId") ?? "").trim();
  const provider = String(formData.get("provider") ?? "manual_upi_bank").trim();
  const file = formData.get("file");

  if (!/^[0-9a-fA-F-]{36}$/.test(organizationId)) {
    return { error: "Valid organization ID required." };
  }
  if (!(file instanceof File) || file.size <= 0) {
    return { error: "Select a QR code PNG, JPG, or WebP image first." };
  }
  if (!QR_ALLOWED_MIME[file.type]) {
    return { error: "Only PNG, JPG, or WebP images are supported for payment QR." };
  }
  if (file.size > 2 * 1024 * 1024) {
    return { error: "QR image must be 2 MB or smaller." };
  }

  const ext = QR_ALLOWED_MIME[file.type] ?? "png";
  const storagePath = `${organizationId}/payment-qr/${provider.replace(/[^a-z0-9_-]/gi, "")}-${Date.now()}.${ext}`;
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.storage
    .from("public-catalogue")
    .upload(storagePath, await file.arrayBuffer(), {
      contentType: file.type,
      upsert: false,
    });

  if (error) {
    return { error: `QR upload failed: ${error.message}` };
  }

  return {
    qrCodePath: storagePath,
    qrCodeUrl: getPublicCatalogueImageUrl(storagePath),
  };
}

export async function saveCourierPartnerAction(
  payload: unknown
): Promise<SettingsActionState> {
  const viewer = await requireViewer();
  if (!canViewerManageSettings(viewer)) {
    return { error: "Missing settings.manage permission to manage courier partner credentials." };
  }

  const parsed = courierPartnerConfigSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check courier credentials." };
  }

  const d = parsed.data;
  const result = await upsertEncryptedIntegration({
    organizationId: d.organizationId,
    viewerId: viewer.userId,
    category: "courier_partner",
    provider: d.provider,
    displayName: d.displayName,
    isEnabled: d.isEnabled,
    isDefault: d.isDefault,
    mode: d.mode,
    publicConfig: {
      apiEmailOrUser: d.apiEmailOrUser ?? "",
      pickupLocationCode: d.pickupLocationCode ?? "",
      channelId: d.channelId ?? "",
      accountCode: d.accountCode ?? "",
      trackingUrlTemplate: d.trackingUrlTemplate ?? "",
      codSupported: d.codSupported,
      insuredAirDefault: d.insuredAirDefault,
      surpriseGiftEnabled: d.surpriseGiftEnabled,
      surpriseGiftTitle: d.surpriseGiftTitle ?? "",
      surpriseGiftDescription: d.surpriseGiftDescription ?? "",
      surpriseGiftMinOrderRupees: d.surpriseGiftMinOrderRupees,
    },
    newSecrets: {
      apiTokenOrPassword: d.apiTokenOrPassword,
      apiSecretKey: d.apiSecretKey,
    },
  });

  if (result.error) return result;

  revalidatePath("/admin/settings");
  revalidatePath("/admin/settings/couriers");
  revalidatePath("/admin/orders");
  revalidatePath("/staff/orders");
  revalidatePath("/cart");
  revalidatePath("/checkout");
  revalidatePath("/admin/audit-logs");
  return result;
}

export async function testPaymentGatewayConnectionAction(input: {
  organizationId: string;
  provider: string;
  mode: "sandbox" | "live";
  publicKey?: string;
  apiSecret?: string;
}): Promise<SettingsActionState> {
  const viewer = await requireViewer();
  if (!canViewerManageSettings(viewer)) {
    return { error: "Missing settings.manage permission." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: existing } = await supabase
    .from("organization_integrations")
    .select("id, encrypted_secrets, public_config")
    .eq("organization_id", input.organizationId)
    .eq("category", "payment_gateway")
    .eq("provider", input.provider)
    .maybeSingle();

  let savedSecrets: Record<string, string> = {};
  if (existing?.encrypted_secrets) {
    try {
      savedSecrets = decryptIntegrationSecrets(existing.encrypted_secrets);
    } catch {
      savedSecrets = {};
    }
  }

  const existingPublic =
    existing?.public_config && typeof existing.public_config === "object"
      ? (existing.public_config as Record<string, unknown>)
      : {};

  const publicKey = (input.publicKey ?? String(existingPublic.publicKey ?? "")).trim();
  const apiSecret = (input.apiSecret ?? savedSecrets.apiSecret ?? "").trim();

  let status: "valid" | "configured" | "failed" = "configured";
  let message = "Gateway configuration validated.";

  if (input.provider === "cod_offline") {
    status = "valid";
    message = "Cash on Delivery & Pay-at-Branch settlement active without API keys.";
  } else if (input.provider === "manual_upi_bank") {
    const upi = String(existingPublic.upiId ?? "").trim();
    const acct = String(existingPublic.accountNumberPublic ?? "").trim();
    if (!upi && !acct) {
      status = "failed";
      message = "Save a UPI ID or Bank Account Number before verifying manual transfer instructions.";
    } else {
      status = "valid";
      message = "Manual UPI / Bank Transfer details verified and ready on customer checkout.";
    }
  } else if (input.provider === "razorpay") {
    const res = await testRazorpayCredentials({ keyId: publicKey, keySecret: apiSecret });
    status = res.status;
    message = res.message;
  } else {
    if (!publicKey || !apiSecret) {
      status = "failed";
      message = `Provide both public/app ID and secret key for ${input.provider.toUpperCase()}.`;
    } else {
      status = "configured";
      message = `${input.provider.toUpperCase()} keys verified structurally (${input.mode.toUpperCase()} mode).`;
    }
  }

  if (existing?.id) {
    await supabase
      .from("organization_integrations")
      .update({
        last_verified_at: new Date().toISOString(),
        last_verification_status: status,
        last_verification_message: message,
        updated_by: viewer.userId,
      })
      .eq("id", existing.id);
    revalidatePath("/admin/settings/payments");
  }

  return status === "failed"
    ? { error: message, status }
    : { success: message, status };
}

export async function testCourierPartnerConnectionAction(input: {
  organizationId: string;
  provider: string;
  mode: "sandbox" | "live";
  apiEmailOrUser?: string;
  apiTokenOrPassword?: string;
  apiSecretKey?: string;
  accountCode?: string;
  pickupLocationCode?: string;
}): Promise<SettingsActionState> {
  const viewer = await requireViewer();
  if (!canViewerManageSettings(viewer)) {
    return { error: "Missing settings.manage permission." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: existing } = await supabase
    .from("organization_integrations")
    .select("id, encrypted_secrets, public_config")
    .eq("organization_id", input.organizationId)
    .eq("category", "courier_partner")
    .eq("provider", input.provider)
    .maybeSingle();

  let savedSecrets: Record<string, string> = {};
  if (existing?.encrypted_secrets) {
    try {
      savedSecrets = decryptIntegrationSecrets(existing.encrypted_secrets);
    } catch {
      savedSecrets = {};
    }
  }

  const existingPublic =
    existing?.public_config && typeof existing.public_config === "object"
      ? (existing.public_config as Record<string, unknown>)
      : {};

  const outcome = await testCourierPartnerConnection({
    provider: input.provider,
    mode: input.mode,
    apiEmailOrUser: input.apiEmailOrUser?.trim() || String(existingPublic.apiEmailOrUser ?? ""),
    apiTokenOrPassword: input.apiTokenOrPassword?.trim() || savedSecrets.apiTokenOrPassword || "",
    apiSecretKey: input.apiSecretKey?.trim() || savedSecrets.apiSecretKey || "",
    accountCode: input.accountCode?.trim() || String(existingPublic.accountCode ?? ""),
    pickupLocationCode:
      input.pickupLocationCode?.trim() || String(existingPublic.pickupLocationCode ?? ""),
  });

  if (existing?.id) {
    await supabase
      .from("organization_integrations")
      .update({
        last_verified_at: new Date().toISOString(),
        last_verification_status: outcome.status,
        last_verification_message: outcome.message,
        updated_by: viewer.userId,
      })
      .eq("id", existing.id);
    revalidatePath("/admin/settings/couriers");
  }

  return outcome.status === "failed"
    ? { error: outcome.message, status: outcome.status }
    : { success: outcome.message, status: outcome.status };
}
