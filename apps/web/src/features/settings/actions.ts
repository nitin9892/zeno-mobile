"use server";

import { revalidatePath } from "next/cache";
import { defaultBrandConfig, type BrandConfig } from "@platform/config";
import type { Json } from "@platform/types";
import { updateOrganizationSettingsSchema } from "@platform/validation";
import { requireViewer } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface SettingsActionState {
  error?: string;
  success?: string;
}

export async function updateOrganizationSettingsAction(
  payload: unknown
): Promise<SettingsActionState> {
  const viewer = await requireViewer();
  const canManageSettings =
    viewer.isOrgOwner ||
    viewer.branchMemberships.some((b) => b.permissions.includes("settings.manage"));

  if (!canManageSettings) {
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
