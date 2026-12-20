import "server-only";

import { mergeBrandConfig, type BrandConfig } from "@platform/config";
import { getPublicCatalogueImageUrl } from "@/features/catalogue/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface OrganizationSettingsDTO {
  organizationId: string;
  organizationName: string;
  brand: BrandConfig;
  gstConfig: {
    pricesTaxInclusive: boolean;
    defaultDeviceGstBps: number;
    defaultRepairGstBps: number;
  };
  repairConfig: {
    collectPasscodes: boolean;
    requireOtpForQuoteApproval: boolean;
  };
  updatedAt: string;
}

export type IntegrationCategory = "payment_gateway" | "courier_partner";

export interface OrganizationIntegrationDTO {
  id: string;
  organizationId: string;
  category: IntegrationCategory;
  provider: string;
  displayName: string;
  isEnabled: boolean;
  isDefault: boolean;
  mode: "sandbox" | "live";
  publicConfig: Record<string, unknown>;
  secretHints: Record<string, string>;
  lastVerifiedAt: string | null;
  lastVerificationStatus: "untested" | "valid" | "configured" | "failed";
  lastVerificationMessage: string | null;
  updatedAt: string;
}

export interface ActiveCourierOptionDTO {
  provider: string;
  displayName: string;
  isDefault: boolean;
  pickupLocationCode: string;
  trackingUrlTemplate: string;
}

export interface StorefrontPaymentOptionDTO {
  provider: string;
  displayName: string;
  isEnabled: boolean;
  isDefault: boolean;
  mode: string;
  publicDetails: {
    upiId?: string;
    payeeName?: string;
    bankName?: string;
    accountNumberPublic?: string;
    ifscCode?: string;
    instructions?: string;
    qrCodePath?: string;
    qrCodeUrl?: string;
    requireUtrNumber?: boolean;
    codMaxOrderRupees?: number;
  };
}

export interface StorefrontPickupSettingsDTO {
  storeCollectEnabled: boolean;
  storeCollectLabel: string;
  surpriseGiftEnabled: boolean;
  surpriseGiftTitle: string;
  surpriseGiftDescription: string;
  surpriseGiftMinOrderPaise: number;
}

export async function getOrganizationSettings(): Promise<OrganizationSettingsDTO | null> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("organization_settings")
    .select(
      `
      organization_id, brand_config, gst_config, repair_config, updated_at,
      organizations ( name )
    `
    )
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!data) return null;
  const org = Array.isArray(data.organizations) ? data.organizations[0] : data.organizations;
  const gst = (data.gst_config ?? {}) as Record<string, unknown>;
  const rep = (data.repair_config ?? {}) as Record<string, unknown>;

  return {
    organizationId: data.organization_id,
    organizationName: org?.name ?? "Organization",
    brand: mergeBrandConfig((data.brand_config ?? {}) as Partial<BrandConfig>),
    gstConfig: {
      pricesTaxInclusive: Boolean(gst.prices_tax_inclusive ?? true),
      defaultDeviceGstBps: Number(gst.default_device_gst_bps ?? 1800),
      defaultRepairGstBps: Number(gst.default_repair_gst_bps ?? 1800),
    },
    repairConfig: {
      collectPasscodes: Boolean(rep.collect_passcodes ?? false),
      requireOtpForQuoteApproval: Boolean(rep.require_otp_for_quote_approval ?? true),
    },
    updatedAt: data.updated_at,
  };
}

/**
 * Loads non-secret public metadata and masked secret hints for owner settings UI.
 * Deliberately excludes `encrypted_secrets` so raw/cipher keys never leave the server.
 */
export async function getOrganizationIntegrations(
  category: IntegrationCategory
): Promise<OrganizationIntegrationDTO[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("organization_integrations")
    .select(
      `
      id, organization_id, category, provider, display_name,
      is_enabled, is_default, mode, public_config, secret_hints,
      last_verified_at, last_verification_status, last_verification_message, updated_at
    `
    )
    .eq("category", category)
    .order("is_default", { ascending: false })
    .order("display_name", { ascending: true });

  return (data ?? []).map((row) => {
    const rawHints =
      row.secret_hints && typeof row.secret_hints === "object" && !Array.isArray(row.secret_hints)
        ? (row.secret_hints as Record<string, unknown>)
        : {};
    const secretHints: Record<string, string> = {};
    for (const [k, v] of Object.entries(rawHints)) {
      if (typeof v === "string" && v) secretHints[k] = v;
    }

    return {
      id: row.id,
      organizationId: row.organization_id,
      category: row.category as IntegrationCategory,
      provider: row.provider,
      displayName: row.display_name,
      isEnabled: row.is_enabled,
      isDefault: row.is_default,
      mode: row.mode === "live" ? "live" : "sandbox",
      publicConfig:
        row.public_config && typeof row.public_config === "object" && !Array.isArray(row.public_config)
          ? (row.public_config as Record<string, unknown>)
          : {},
      secretHints,
      lastVerifiedAt: row.last_verified_at,
      lastVerificationStatus: row.last_verification_status as
        | "untested"
        | "valid"
        | "configured"
        | "failed",
      lastVerificationMessage: row.last_verification_message,
      updatedAt: row.updated_at,
    };
  });
}

export async function getActiveCourierDirectoryOptions(): Promise<ActiveCourierOptionDTO[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("organization_courier_directory")
    .select("provider, display_name, is_default, pickup_location_code, tracking_url_template")
    .eq("is_enabled", true)
    .order("is_default", { ascending: false })
    .order("display_name", { ascending: true });

  return (data ?? []).map((c) => ({
    provider: c.provider,
    displayName: c.display_name,
    isDefault: c.is_default,
    pickupLocationCode: c.pickup_location_code,
    trackingUrlTemplate: c.tracking_url_template,
  }));
}

export async function getStorefrontPaymentOptions(): Promise<StorefrontPaymentOptionDTO[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("storefront_payment_directory")
    .select("provider, display_name, is_enabled, is_default, mode, public_details")
    .eq("is_enabled", true)
    .order("is_default", { ascending: false })
    .order("display_name", { ascending: true });

  return (data ?? []).map((row) => {
    const det =
      row.public_details && typeof row.public_details === "object" && !Array.isArray(row.public_details)
        ? (row.public_details as Record<string, unknown>)
        : {};
    const qrPath = typeof det.qrCodePath === "string" ? det.qrCodePath.trim() : "";
    return {
      provider: row.provider,
      displayName: row.display_name,
      isEnabled: row.is_enabled,
      isDefault: row.is_default,
      mode: row.mode,
      publicDetails: {
        upiId: typeof det.upiId === "string" ? det.upiId : undefined,
        payeeName: typeof det.payeeName === "string" ? det.payeeName : undefined,
        bankName: typeof det.bankName === "string" ? det.bankName : undefined,
        accountNumberPublic:
          typeof det.accountNumberPublic === "string" ? det.accountNumberPublic : undefined,
        ifscCode: typeof det.ifscCode === "string" ? det.ifscCode : undefined,
        instructions: typeof det.instructions === "string" ? det.instructions : undefined,
        qrCodePath: qrPath || undefined,
        qrCodeUrl: qrPath ? getPublicCatalogueImageUrl(qrPath) : undefined,
        requireUtrNumber: det.requireUtrNumber !== false,
        codMaxOrderRupees:
          typeof det.codMaxOrderRupees === "number" ? det.codMaxOrderRupees : undefined,
      },
    };
  });
}

export async function getStorefrontPickupSettings(): Promise<StorefrontPickupSettingsDTO> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("storefront_pickup_settings")
    .select(
      "store_collect_enabled, store_collect_label, surprise_gift_enabled, surprise_gift_title, surprise_gift_description, surprise_gift_min_order_paise"
    )
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!data) {
    return {
      storeCollectEnabled: true,
      storeCollectLabel: "Store Collect (Branch Pickup)",
      surpriseGiftEnabled: false,
      surpriseGiftTitle: "Complimentary Store Collect Surprise Gift",
      surpriseGiftDescription:
        "Pick up your device at our store counter and receive a surprise gift!",
      surpriseGiftMinOrderPaise: 0,
    };
  }

  return {
    storeCollectEnabled: data.store_collect_enabled,
    storeCollectLabel: data.store_collect_label,
    surpriseGiftEnabled: data.surprise_gift_enabled,
    surpriseGiftTitle: data.surprise_gift_title,
    surpriseGiftDescription: data.surprise_gift_description,
    surpriseGiftMinOrderPaise: data.surprise_gift_min_order_paise,
  };
}
