"use server";

import { revalidatePath } from "next/cache";
import { rupeesToPaise } from "@platform/business-logic";
import {
  createBrandSchema,
  createCategorySchema,
  createProductSchema,
  createVariantSchema,
} from "@platform/validation";
import { requirePortalAccess } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface CatalogueActionState {
  error?: string;
  success?: string;
}

function canWriteCatalogue(viewer: Awaited<ReturnType<typeof requirePortalAccess>>) {
  return (
    viewer.isOrgOwner ||
    viewer.branchMemberships.some((b) => b.permissions.includes("catalogue.write"))
  );
}

export async function createBrandAction(
  _prev: CatalogueActionState,
  formData: FormData
): Promise<CatalogueActionState> {
  const viewer = await requirePortalAccess("admin");
  if (!canWriteCatalogue(viewer)) {
    return { error: "Missing catalogue.write permission." };
  }

  const orgId = viewer.organizationIds[0];
  if (!orgId) return { error: "No active organization." };

  const parsed = createBrandSchema.safeParse({
    organizationId: orgId,
    name: formData.get("name"),
    slug: formData.get("slug"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid brand." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("brands").insert({
    organization_id: parsed.data.organizationId,
    name: parsed.data.name,
    slug: parsed.data.slug,
  });

  if (error) return { error: error.message };
  revalidatePath("/admin/products");
  revalidatePath("/store");
  return { success: `Brand "${parsed.data.name}" added.` };
}

export async function createCategoryAction(
  _prev: CatalogueActionState,
  formData: FormData
): Promise<CatalogueActionState> {
  const viewer = await requirePortalAccess("admin");
  if (!canWriteCatalogue(viewer)) {
    return { error: "Missing catalogue.write permission." };
  }

  const orgId = viewer.organizationIds[0];
  if (!orgId) return { error: "No active organization." };

  const parsed = createCategorySchema.safeParse({
    organizationId: orgId,
    name: formData.get("name"),
    slug: formData.get("slug"),
    sortOrder: Number(formData.get("sortOrder") || 0),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid category." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("categories").insert({
    organization_id: parsed.data.organizationId,
    name: parsed.data.name,
    slug: parsed.data.slug,
    sort_order: parsed.data.sortOrder,
  });

  if (error) return { error: error.message };
  revalidatePath("/admin/products");
  revalidatePath("/store");
  return { success: `Category "${parsed.data.name}" added.` };
}

export async function createProductAction(
  _prev: CatalogueActionState,
  formData: FormData
): Promise<CatalogueActionState> {
  const viewer = await requirePortalAccess("admin");
  if (!canWriteCatalogue(viewer)) {
    return { error: "Missing catalogue.write permission." };
  }

  const orgId = viewer.organizationIds[0];
  if (!orgId) return { error: "No active organization." };

  const parsed = createProductSchema.safeParse({
    organizationId: orgId,
    categoryId: formData.get("categoryId"),
    brandId: formData.get("brandId"),
    name: formData.get("name"),
    slug: formData.get("slug"),
    modelCode: formData.get("modelCode") || undefined,
    productType: formData.get("productType"),
    shortSummary: formData.get("shortSummary") || undefined,
    description: formData.get("description") || undefined,
    displaySpec: formData.get("displaySpec") || undefined,
    chipSpec: formData.get("chipSpec") || undefined,
    cameraSpec: formData.get("cameraSpec") || undefined,
    batterySpec: formData.get("batterySpec") || undefined,
    isFeatured: formData.get("isFeatured") === "on",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid product details." };
  }

  const specs: Record<string, string> = {};
  if (parsed.data.displaySpec) specs.display = parsed.data.displaySpec;
  if (parsed.data.chipSpec) specs.chip = parsed.data.chipSpec;
  if (parsed.data.cameraSpec) specs.camera = parsed.data.cameraSpec;
  if (parsed.data.batterySpec) specs.battery = parsed.data.batterySpec;

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("products").insert({
    organization_id: parsed.data.organizationId,
    category_id: parsed.data.categoryId,
    brand_id: parsed.data.brandId,
    name: parsed.data.name,
    slug: parsed.data.slug,
    model_code: parsed.data.modelCode || null,
    product_type: parsed.data.productType,
    short_summary: parsed.data.shortSummary || null,
    description: parsed.data.description || null,
    specs,
    is_featured: parsed.data.isFeatured,
  });

  if (error) return { error: error.message };
  revalidatePath("/admin/products");
  revalidatePath("/store");
  revalidatePath("/");
  return { success: `Product "${parsed.data.name}" created.` };
}

export async function createVariantAction(
  _prev: CatalogueActionState,
  formData: FormData
): Promise<CatalogueActionState> {
  const viewer = await requirePortalAccess("admin");
  if (!canWriteCatalogue(viewer)) {
    return { error: "Missing catalogue.write permission." };
  }

  const orgId = viewer.organizationIds[0];
  if (!orgId) return { error: "No active organization." };

  const parsed = createVariantSchema.safeParse({
    organizationId: orgId,
    productId: formData.get("productId"),
    sku: formData.get("sku"),
    title: formData.get("title"),
    conditionType: formData.get("conditionType"),
    storageLabel: formData.get("storageLabel") || undefined,
    ramLabel: formData.get("ramLabel") || undefined,
    colorName: formData.get("colorName") || undefined,
    colorHex: formData.get("colorHex") || "",
    isSerialized: formData.get("isSerialized") === "on",
    mrpRupees: formData.get("mrpRupees"),
    sellingPriceRupees: formData.get("sellingPriceRupees"),
    gstRateBps: Number(formData.get("gstRateBps") || 1800),
    isMarginScheme: formData.get("isMarginScheme") === "on",
    warrantyMonths: Number(formData.get("warrantyMonths") || 12),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid variant details." };
  }

  let mrpPaise: number;
  let sellingPricePaise: number;
  try {
    mrpPaise = rupeesToPaise(parsed.data.mrpRupees);
    sellingPricePaise = rupeesToPaise(parsed.data.sellingPriceRupees);
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Invalid price format" };
  }

  if (mrpPaise < 0 || sellingPricePaise < 0) {
    return { error: "Prices cannot be negative." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("product_variants").insert({
    organization_id: parsed.data.organizationId,
    product_id: parsed.data.productId,
    sku: parsed.data.sku,
    title: parsed.data.title,
    condition_type: parsed.data.conditionType,
    storage_label: parsed.data.storageLabel || null,
    ram_label: parsed.data.ramLabel || null,
    color_name: parsed.data.colorName || null,
    color_hex: parsed.data.colorHex || null,
    is_serialized: parsed.data.isSerialized,
    mrp_paise: mrpPaise,
    selling_price_paise: sellingPricePaise,
    gst_rate_bps: parsed.data.gstRateBps,
    is_margin_scheme: parsed.data.isMarginScheme,
    warranty_months: parsed.data.warrantyMonths,
  });

  if (error) return { error: error.message };
  revalidatePath("/admin/products");
  revalidatePath("/store");
  revalidatePath("/");
  return { success: `Variant "${parsed.data.sku}" added.` };
}

export async function toggleProductActiveAction(productId: string, nextActive: boolean) {
  const viewer = await requirePortalAccess("admin");
  if (!canWriteCatalogue(viewer)) return;

  const supabase = await createSupabaseServerClient();
  await supabase.from("products").update({ is_active: nextActive }).eq("id", productId);
  revalidatePath("/admin/products");
  revalidatePath("/store");
  revalidatePath("/");
}

export async function uploadProductImageAction(
  _prev: CatalogueActionState,
  formData: FormData
): Promise<CatalogueActionState> {
  const viewer = await requirePortalAccess("admin");
  if (!canWriteCatalogue(viewer)) {
    return { error: "Missing catalogue.write permission." };
  }

  const orgId = viewer.organizationIds[0];
  const productId = String(formData.get("productId") || "").trim();
  const altText = String(formData.get("altText") || "").trim();
  const file = formData.get("file");

  if (!orgId || !productId || !altText || !(file instanceof File) || file.size === 0) {
    return { error: "Select a valid image file and alt text." };
  }

  const safeExt = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const storagePath = `${orgId}/${productId}/${Date.now()}.${safeExt}`;

  const supabase = await createSupabaseServerClient();
  const { error: uploadError } = await supabase.storage
    .from("public-catalogue")
    .upload(storagePath, file, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) return { error: uploadError.message };

  const { error: insertError } = await supabase.from("product_images").insert({
    organization_id: orgId,
    product_id: productId,
    storage_path: storagePath,
    alt_text: altText,
    is_primary: formData.get("isPrimary") === "on",
  });

  if (insertError) return { error: insertError.message };

  revalidatePath("/admin/products");
  revalidatePath("/store");
  revalidatePath("/");
  return { success: "Product image uploaded." };
}
