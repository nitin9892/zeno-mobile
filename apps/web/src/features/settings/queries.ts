import "server-only";

import { mergeBrandConfig, type BrandConfig } from "@platform/config";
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
