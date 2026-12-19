"use server";

import { revalidatePath } from "next/cache";
import { createBranchSchema, updateBranchCapabilitiesSchema } from "@platform/validation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requirePortalAccess, viewerHasBranchPermission } from "@/lib/auth/dal";

export interface BranchActionState {
  error?: string;
  success?: string;
}

export async function createBranchAction(
  _prev: BranchActionState,
  formData: FormData
): Promise<BranchActionState> {
  const viewer = await requirePortalAccess("admin");
  if (!viewer.isOrgOwner) {
    return { error: "Only organization owners can create branches." };
  }

  const orgId = viewer.organizationIds[0];
  if (!orgId) {
    return { error: "No active organization membership found." };
  }

  const parsed = createBranchSchema.safeParse({
    organizationId: orgId,
    code: formData.get("code"),
    name: formData.get("name"),
    slug: formData.get("slug"),
    city: formData.get("city"),
    state: formData.get("state"),
    addressLine1: formData.get("addressLine1"),
    addressLine2: formData.get("addressLine2") || undefined,
    postalCode: formData.get("postalCode"),
    phone: formData.get("phone") || undefined,
    email: formData.get("email") || "",
    gstin: formData.get("gstin") || "",
    supportsRetail: formData.get("supportsRetail") === "on",
    supportsRepairs: formData.get("supportsRepairs") === "on",
    supportsBuyback: formData.get("supportsBuyback") === "on",
    supportsPickup: formData.get("supportsPickup") === "on",
    supportsPanIndiaShipping: formData.get("supportsPanIndiaShipping") === "on",
    isWarehouse: formData.get("isWarehouse") === "on",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid branch details." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("branches").insert({
    organization_id: parsed.data.organizationId,
    code: parsed.data.code,
    name: parsed.data.name,
    slug: parsed.data.slug,
    city: parsed.data.city,
    state: parsed.data.state,
    address_line1: parsed.data.addressLine1,
    address_line2: parsed.data.addressLine2 || null,
    postal_code: parsed.data.postalCode,
    phone: parsed.data.phone || null,
    email: parsed.data.email || null,
    gstin: parsed.data.gstin || null,
    supports_retail: parsed.data.supportsRetail,
    supports_repairs: parsed.data.supportsRepairs,
    supports_buyback: parsed.data.supportsBuyback,
    supports_pickup: parsed.data.supportsPickup,
    supports_pan_india_shipping: parsed.data.supportsPanIndiaShipping,
    is_warehouse: parsed.data.isWarehouse,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/branches");
  revalidatePath("/contact");
  return { success: `Branch ${parsed.data.code} created.` };
}

export async function toggleBranchStatusAction(branchId: string, nextActive: boolean) {
  const viewer = await requirePortalAccess("admin");
  if (!viewerHasBranchPermission(viewer, branchId, "branches.manage")) {
    return;
  }

  const supabase = await createSupabaseServerClient();
  await supabase.from("branches").update({ is_active: nextActive }).eq("id", branchId);
  revalidatePath("/admin/branches");
  revalidatePath("/contact");
}

export async function updateBranchCapabilitiesAction(
  _prev: BranchActionState,
  formData: FormData
): Promise<BranchActionState> {
  const viewer = await requirePortalAccess("admin");
  const parsed = updateBranchCapabilitiesSchema.safeParse({
    branchId: formData.get("branchId"),
    phone: formData.get("phone") || undefined,
    gstin: formData.get("gstin") || "",
    supportsRetail: formData.get("supportsRetail") === "on",
    supportsRepairs: formData.get("supportsRepairs") === "on",
    supportsBuyback: formData.get("supportsBuyback") === "on",
    supportsPickup: formData.get("supportsPickup") === "on",
    supportsPanIndiaShipping: formData.get("supportsPanIndiaShipping") === "on",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid branch capability update." };
  }

  if (!viewerHasBranchPermission(viewer, parsed.data.branchId, "branches.manage")) {
    return { error: "Missing branches.manage permission for this branch." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("branches")
    .update({
      phone: parsed.data.phone || null,
      gstin: parsed.data.gstin || null,
      supports_retail: parsed.data.supportsRetail,
      supports_repairs: parsed.data.supportsRepairs,
      supports_buyback: parsed.data.supportsBuyback,
      supports_pickup: parsed.data.supportsPickup,
      supports_pan_india_shipping: parsed.data.supportsPanIndiaShipping,
    })
    .eq("id", parsed.data.branchId);

  if (error) return { error: error.message };
  revalidatePath("/admin/branches");
  revalidatePath("/contact");
  revalidatePath("/staff");
  return { success: "Branch capabilities updated." };
}
