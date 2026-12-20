"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { rupeesToPaise } from "@platform/business-logic";
import {
  createBrandSchema,
  createCategorySchema,
  createProductSchema,
  createVariantSchema,
  quickAddPhoneSchema,
} from "@platform/validation";
import { requirePortalAccess, viewerHasBranchPermission } from "@/lib/auth/dal";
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

function toCleanSlug(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
  return base.length >= 2 ? base : `phone-${crypto.randomUUID().slice(0, 6)}`;
}

export async function quickAddPhoneAction(
  _prev: CatalogueActionState,
  formData: FormData
): Promise<CatalogueActionState> {
  const viewer = await requirePortalAccess("admin");
  if (!canWriteCatalogue(viewer)) {
    return { error: "Missing catalogue.write permission." };
  }

  const orgId = viewer.organizationIds[0];
  if (!orgId) return { error: "No active organization." };

  const conditionRaw = String(formData.get("conditionType") || "pre_owned");
  const defaultWarranty = conditionRaw === "new" ? 12 : 6;
  const warrantyRaw = formData.get("warrantyMonths");

  const parsed = quickAddPhoneSchema.safeParse({
    organizationId: orgId,
    brandId: formData.get("brandId"),
    categoryId: formData.get("categoryId") || "",
    modelName: formData.get("modelName"),
    conditionType: conditionRaw,
    sellingPriceRupees: formData.get("sellingPriceRupees"),
    mrpRupees: formData.get("mrpRupees") || "",
    storageLabel: formData.get("storageLabel") || "",
    ramLabel: formData.get("ramLabel") || "",
    colorName: formData.get("colorName") || "",
    batteryHealth: formData.get("batteryHealth") || "",
    specsNote: formData.get("specsNote") || "",
    remark: formData.get("remark") || "",
    branchId: formData.get("branchId") || "",
    quantity: Number(formData.get("quantity") || 1),
    warrantyMonths:
      warrantyRaw !== null && String(warrantyRaw).trim() !== ""
        ? Number(warrantyRaw)
        : defaultWarranty,
    isFeatured: formData.get("isFeatured") !== "off",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please fill phone model and price." };
  }

  let sellingPricePaise: number;
  let mrpPaise: number;
  try {
    sellingPricePaise = rupeesToPaise(parsed.data.sellingPriceRupees);
    mrpPaise = parsed.data.mrpRupees
      ? Math.max(sellingPricePaise, rupeesToPaise(parsed.data.mrpRupees))
      : sellingPricePaise;
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Invalid price format." };
  }

  if (sellingPricePaise <= 0) {
    return { error: "Selling price must be greater than ₹0." };
  }

  const supabase = await createSupabaseServerClient();

  let categoryId = parsed.data.categoryId || "";
  if (!categoryId) {
    const preferredSlug =
      parsed.data.conditionType === "new" ? "smartphones" : "certified-pre-owned";
    const { data: cats } = await supabase
      .from("categories")
      .select("id, slug")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });
    categoryId =
      cats?.find((c) => c.slug === preferredSlug)?.id ??
      cats?.[0]?.id ??
      "";
  }
  if (!categoryId) {
    return { error: "No active category found. Please create a category first." };
  }

  const baseSlug = toCleanSlug(parsed.data.modelName);
  const { data: existingSlug } = await supabase
    .from("products")
    .select("id")
    .eq("slug", baseSlug)
    .maybeSingle();

  const finalSlug = existingSlug ? `${baseSlug}-${crypto.randomUUID().slice(0, 4)}` : baseSlug;

  const specs: Record<string, string> = {};
  if (parsed.data.storageLabel) specs.storage = parsed.data.storageLabel;
  if (parsed.data.ramLabel) specs.ram = parsed.data.ramLabel;
  if (parsed.data.colorName) specs.color = parsed.data.colorName;
  if (parsed.data.batteryHealth) specs.battery = parsed.data.batteryHealth;
  if (parsed.data.specsNote) specs.highlights = parsed.data.specsNote;
  if (parsed.data.remark) specs.remark = parsed.data.remark;

  const condLabel =
    parsed.data.conditionType === "new"
      ? "New"
      : parsed.data.conditionType === "refurbished"
        ? "Refurbished"
        : "Pre-Owned";

  const shortSummaryParts = [
    parsed.data.storageLabel,
    parsed.data.colorName,
    parsed.data.batteryHealth ? `Battery ${parsed.data.batteryHealth}` : "",
    parsed.data.specsNote,
    parsed.data.remark,
  ].filter(Boolean);
  const shortSummary = shortSummaryParts.join(" · ").slice(0, 210) || null;

  const { data: createdProduct, error: prodError } = await supabase
    .from("products")
    .insert({
      organization_id: parsed.data.organizationId,
      category_id: categoryId,
      brand_id: parsed.data.brandId,
      name: parsed.data.modelName,
      slug: finalSlug,
      product_type: "smartphone",
      short_summary: shortSummary,
      description: parsed.data.remark || parsed.data.specsNote || null,
      specs,
      is_featured: parsed.data.isFeatured,
      is_active: true,
    })
    .select("id")
    .single();

  if (prodError || !createdProduct) {
    return { error: prodError?.message ?? "Unable to save phone." };
  }

  const skuBase = parsed.data.modelName
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "")
    .slice(0, 8);
  const storageSku = (parsed.data.storageLabel || "STD").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const condSku =
    parsed.data.conditionType === "new"
      ? "NW"
      : parsed.data.conditionType === "refurbished"
        ? "RF"
        : "PO";
  const generatedSku = `ZNO-${skuBase || "PHN"}-${storageSku}-${condSku}-${crypto
    .randomUUID()
    .slice(0, 4)
    .toUpperCase()}`.slice(0, 40);

  const variantTitle =
    [parsed.data.storageLabel, parsed.data.colorName, condLabel].filter(Boolean).join(" · ") ||
    condLabel;

  const { data: createdVariant, error: varError } = await supabase
    .from("product_variants")
    .insert({
      organization_id: parsed.data.organizationId,
      product_id: createdProduct.id,
      sku: generatedSku,
      title: variantTitle,
      condition_type: parsed.data.conditionType,
      storage_label: parsed.data.storageLabel || null,
      ram_label: parsed.data.ramLabel || null,
      color_name: parsed.data.colorName || null,
      is_serialized: false,
      mrp_paise: mrpPaise,
      selling_price_paise: sellingPricePaise,
      gst_rate_bps: 1800,
      is_margin_scheme: parsed.data.conditionType !== "new",
      warranty_months: parsed.data.warrantyMonths,
    })
    .select("id")
    .single();

  if (varError || !createdVariant) {
    await supabase.from("products").delete().eq("id", createdProduct.id);
    return { error: varError?.message ?? "Unable to create phone pricing variant." };
  }

  // Upload multiple photos (if attached)
  const rawPhotos = formData
    .getAll("photos")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0)
    .slice(0, 6);

  const uploadedLabels: string[] = [];
  for (let i = 0; i < rawPhotos.length; i++) {
    const file = rawPhotos[i]!;
    if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type)) {
      continue;
    }
    if (file.size > 5 * 1024 * 1024) {
      continue;
    }
    const safeExt = (file.name.split(".").pop() || "jpg")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "") || "jpg";
    const storagePath = `${orgId}/${createdProduct.id}/${Date.now()}-${i}-${crypto
      .randomUUID()
      .slice(0, 6)}.${safeExt}`;

    const { error: upErr } = await supabase.storage
      .from("public-catalogue")
      .upload(storagePath, file, {
        contentType: file.type,
        upsert: false,
      });

    if (!upErr) {
      await supabase.from("product_images").insert({
        organization_id: orgId,
        product_id: createdProduct.id,
        variant_id: createdVariant.id,
        storage_path: storagePath,
        alt_text: `${parsed.data.modelName} photo ${i + 1}`,
        sort_order: i,
        is_primary: i === 0,
      });
      uploadedLabels.push(file.name);
    }
  }

  // Set ready stock at selected shop
  if (parsed.data.branchId && viewerHasBranchPermission(viewer, parsed.data.branchId, "inventory.adjust")) {
    const { error: stockErr } = await supabase.rpc("adjust_branch_inventory", {
      p_branch_id: parsed.data.branchId,
      p_variant_id: createdVariant.id,
      p_quantity_delta: parsed.data.quantity,
      p_note: "Initial stock added via Quick Add Phone",
    });
    if (stockErr) {
      return {
        error: `Phone saved, but stock update failed: ${stockErr.message}`,
      };
    }
  }

  revalidatePath("/admin/products");
  revalidatePath("/admin/inventory");
  revalidatePath("/staff/inventory");
  revalidatePath("/staff/sales");
  revalidatePath("/store");
  revalidatePath("/");

  return {
    success: `${parsed.data.modelName} live on Store (${uploadedLabels.length} photo${uploadedLabels.length === 1 ? "" : "s"}, Qty ${parsed.data.quantity}).`,
  };
}
