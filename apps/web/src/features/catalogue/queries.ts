import "server-only";

import { getPublicEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { DeviceConditionGrade, DeviceConditionType } from "@platform/types";
import type {
  CatalogueImageDTO,
  CatalogueProductDTO,
  CatalogueVariantDTO,
  StorefrontFilters,
  StorefrontUsedUnitDTO,
} from "./types";

export function getPublicCatalogueImageUrl(storagePath: string): string {
  if (
    storagePath.startsWith("http://") ||
    storagePath.startsWith("https://") ||
    storagePath.startsWith("/images/")
  ) {
    return storagePath;
  }
  const { supabaseUrl } = getPublicEnv();
  return `${supabaseUrl}/storage/v1/object/public/public-catalogue/${storagePath.replace(/^\/+/, "")}`;
}

function normalizeSpecs(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const result: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v === "string" && v.trim()) {
      result[k] = v;
    }
  }
  return result;
}

interface RawProductRow {
  id: string;
  name: string;
  slug: string;
  model_code: string | null;
  product_type: string;
  short_summary: string | null;
  description: string | null;
  specs: unknown;
  is_featured: boolean;
  is_active: boolean;
  brands: { id: string; name: string; slug: string } | { id: string; name: string; slug: string }[] | null;
  categories: { id: string; name: string; slug: string } | { id: string; name: string; slug: string }[] | null;
  product_variants: {
    id: string;
    sku: string;
    title: string;
    condition_type: DeviceConditionType;
    storage_label: string | null;
    ram_label: string | null;
    color_name: string | null;
    color_hex: string | null;
    is_serialized: boolean;
    mrp_paise: number;
    selling_price_paise: number;
    gst_rate_bps: number;
    is_margin_scheme: boolean;
    warranty_months: number;
    is_active: boolean;
  }[];
  product_images: {
    id: string;
    variant_id: string | null;
    device_unit_id: string | null;
    storage_path: string;
    alt_text: string;
    sort_order: number;
    is_primary: boolean;
  }[];
}

function mapProductRow(
  row: RawProductRow,
  onlyActiveVariants: boolean,
  stockByVariant: Map<string, { branchId: string; availableQty: number }[]>,
  usedUnitsByVariant: Map<string, StorefrontUsedUnitDTO[]> = new Map()
): CatalogueProductDTO {
  const brandObj = Array.isArray(row.brands) ? row.brands[0] : row.brands;
  const catObj = Array.isArray(row.categories) ? row.categories[0] : row.categories;

  const images: CatalogueImageDTO[] = (row.product_images ?? [])
    .slice()
    .sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order)
    .map((img) => ({
      id: img.id,
      variantId: img.variant_id,
      deviceUnitId: img.device_unit_id,
      publicUrl: getPublicCatalogueImageUrl(img.storage_path),
      altText: img.alt_text,
      isPrimary: img.is_primary,
    }));

  const unitPhotosByUnitId = new Map<string, string[]>();
  for (const img of images) {
    if (img.deviceUnitId) {
      const list = unitPhotosByUnitId.get(img.deviceUnitId) ?? [];
      list.push(img.publicUrl);
      unitPhotosByUnitId.set(img.deviceUnitId, list);
    }
  }

  const variants: CatalogueVariantDTO[] = (row.product_variants ?? [])
    .filter((v) => !onlyActiveVariants || v.is_active)
    .sort((a, b) => a.selling_price_paise - b.selling_price_paise)
    .map((v) => {
      const branchStock = stockByVariant.get(v.id) ?? [];
      const totalAvailableQty = branchStock.reduce((sum, s) => sum + s.availableQty, 0);
      return {
        id: v.id,
        sku: v.sku,
        title: v.title,
        conditionType: v.condition_type,
        storageLabel: v.storage_label,
        ramLabel: v.ram_label,
        colorName: v.color_name,
        colorHex: v.color_hex,
        isSerialized: v.is_serialized,
        mrpPaise: v.mrp_paise,
        sellingPricePaise: v.selling_price_paise,
        gstRateBps: v.gst_rate_bps,
        isMarginScheme: v.is_margin_scheme,
        warrantyMonths: v.warranty_months,
        isActive: v.is_active,
        totalAvailableQty,
        branchStock,
      };
    });

  const usedUnits: StorefrontUsedUnitDTO[] = variants.flatMap((v) =>
    (usedUnitsByVariant.get(v.id) ?? []).map((u) => ({
      ...u,
      photoUrls: unitPhotosByUnitId.get(u.id) ?? [],
    }))
  );

  const lowestPricePaise = variants[0]?.sellingPricePaise ?? 0;
  const highestMrpPaise = variants.reduce(
    (max, v) => (v.mrpPaise > max ? v.mrpPaise : max),
    0
  );
  const totalAvailableQty = variants.reduce((sum, v) => sum + v.totalAvailableQty, 0);
  const availableStorages = Array.from(
    new Set(variants.map((v) => v.storageLabel).filter((s): s is string => Boolean(s)))
  );
  const availableConditions = Array.from(new Set(variants.map((v) => v.conditionType)));

  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    modelCode: row.model_code,
    productType: row.product_type,
    shortSummary: row.short_summary,
    description: row.description,
    specs: normalizeSpecs(row.specs),
    isFeatured: row.is_featured,
    isActive: row.is_active,
    brand: brandObj ?? { id: "", name: "Unknown", slug: "unknown" },
    category: catObj ?? { id: "", name: "General", slug: "general" },
    variants,
    images: images.filter((img) => !img.deviceUnitId),
    usedUnits,
    lowestPricePaise,
    highestMrpPaise,
    totalAvailableQty,
    availableStorages,
    availableConditions,
  };
}

const PRODUCT_SELECT = `
  id, name, slug, model_code, product_type, short_summary, description,
  specs, is_featured, is_active,
  brands ( id, name, slug ),
  categories ( id, name, slug ),
  product_variants (
    id, sku, title, condition_type, storage_label, ram_label, color_name, color_hex,
    is_serialized, mrp_paise, selling_price_paise, gst_rate_bps, is_margin_scheme,
    warranty_months, is_active
  ),
  product_images (
    id, variant_id, device_unit_id, storage_path, alt_text, sort_order, is_primary
  )
`;

async function getStockMap() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("storefront_branch_stock_v")
    .select("branch_id, variant_id, available_qty");

  const map = new Map<string, { branchId: string; availableQty: number }[]>();
  for (const row of data ?? []) {
    if (!row.variant_id || !row.branch_id || !row.available_qty) continue;
    const list = map.get(row.variant_id) ?? [];
    list.push({ branchId: row.branch_id, availableQty: row.available_qty });
    map.set(row.variant_id, list);
  }
  return map;
}

async function getUsedUnitsMap() {
  const supabase = await createSupabaseServerClient();
  const [{ data: usedRaw }, { data: branchesRaw }] = await Promise.all([
    supabase.from("storefront_used_units_v").select("*"),
    supabase.from("storefront_branches_v").select("id, name, city"),
  ]);

  const branchInfo = new Map<string, { name: string; city: string }>();
  for (const b of branchesRaw ?? []) {
    if (b.id && b.name) {
      branchInfo.set(b.id, { name: b.name, city: b.city ?? "" });
    }
  }

  const usedUnitsByVariant = new Map<string, StorefrontUsedUnitDTO[]>();
  for (const u of usedRaw ?? []) {
    if (!u.id || !u.variant_id || !u.branch_id || !u.unit_code || !u.condition_type) continue;
    const bInfo = branchInfo.get(u.branch_id) ?? { name: "Branch Store", city: "" };
    const accessories = Array.isArray(u.accessories_included)
      ? u.accessories_included.filter((x): x is string => typeof x === "string")
      : [];

    const dto: StorefrontUsedUnitDTO = {
      id: u.id,
      unitCode: u.unit_code,
      branchId: u.branch_id,
      branchName: bInfo.name,
      branchCity: bInfo.city,
      variantId: u.variant_id,
      conditionType: u.condition_type as DeviceConditionType,
      conditionGrade: (u.condition_grade as DeviceConditionGrade | null) ?? null,
      batteryHealthVerified: Boolean(u.battery_health_verified),
      batteryHealthPct: u.battery_health_pct ?? null,
      screenCondition: u.screen_condition ?? null,
      bodyCondition: u.body_condition ?? null,
      accessoriesIncluded: accessories,
      warrantyMonths: u.warranty_months ?? 0,
      sellingPricePaise: u.selling_price_paise ?? null,
      photoUrls: [],
    };
    const list = usedUnitsByVariant.get(u.variant_id) ?? [];
    list.push(dto);
    usedUnitsByVariant.set(u.variant_id, list);
  }

  return usedUnitsByVariant;
}

export async function getStorefrontCatalogue(filters: StorefrontFilters = {}) {
  const supabase = await createSupabaseServerClient();

  const [{ data: brands }, { data: categories }, { data: productsRaw }, stockMap, usedUnitsMap] =
    await Promise.all([
      supabase
        .from("brands")
        .select("id, name, slug")
        .eq("is_active", true)
        .order("name", { ascending: true }),
      supabase
        .from("categories")
        .select("id, name, slug, sort_order")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("products")
        .select(PRODUCT_SELECT)
        .eq("is_active", true)
        .order("is_featured", { ascending: false })
        .order("name", { ascending: true }),
      getStockMap(),
      getUsedUnitsMap(),
    ]);

  const mapped = ((productsRaw ?? []) as RawProductRow[])
    .map((r) => mapProductRow(r, true, stockMap, usedUnitsMap))
    .filter((p) => p.variants.length > 0);

  const allStorages = Array.from(
    new Set(mapped.flatMap((p) => p.availableStorages))
  ).sort();

  const maxPaise =
    filters.maxPriceRupees && filters.maxPriceRupees > 0
      ? Math.round(filters.maxPriceRupees * 100)
      : null;
  const search = filters.q?.trim().toLowerCase() ?? "";

  const filtered = mapped.filter((product) => {
    if (filters.brand && product.brand.slug !== filters.brand) return false;
    if (filters.category && product.category.slug !== filters.category) return false;
    if (filters.condition && !product.availableConditions.includes(filters.condition)) {
      return false;
    }
    if (filters.storage && !product.availableStorages.includes(filters.storage)) {
      return false;
    }
    if (filters.inStockOnly && product.totalAvailableQty <= 0) {
      return false;
    }
    if (maxPaise !== null && product.lowestPricePaise > maxPaise) {
      return false;
    }
    if (search) {
      const hay = `${product.name} ${product.brand.name} ${product.shortSummary ?? ""} ${product.modelCode ?? ""}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  return {
    products: filtered,
    brands: brands ?? [],
    categories: categories ?? [],
    storages: allStorages,
  };
}

export async function getFeaturedCatalogueProducts(limit = 4): Promise<CatalogueProductDTO[]> {
  const supabase = await createSupabaseServerClient();
  const [{ data }, stockMap, usedUnitsMap] = await Promise.all([
    supabase
      .from("products")
      .select(PRODUCT_SELECT)
      .eq("is_active", true)
      .eq("is_featured", true)
      .order("name", { ascending: true })
      .limit(limit),
    getStockMap(),
    getUsedUnitsMap(),
  ]);

  return ((data ?? []) as RawProductRow[])
    .map((r) => mapProductRow(r, true, stockMap, usedUnitsMap))
    .filter((p) => p.variants.length > 0);
}

export async function getHomepageCatalogueSnapshot() {
  const supabase = await createSupabaseServerClient();
  const [
    { data: brands },
    { data: productsRaw },
    { data: branchesRaw },
    stockMap,
    usedUnitsMap,
  ] = await Promise.all([
    supabase
      .from("brands")
      .select("id, name, slug")
      .eq("is_active", true)
      .order("name", { ascending: true }),
    supabase
      .from("products")
      .select(PRODUCT_SELECT)
      .eq("is_active", true)
      .order("is_featured", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(40),
    supabase
      .from("storefront_branches_v")
      .select(
        "id, code, name, city, state, address_line1, phone, supports_retail, supports_repairs, supports_buyback, operating_hours"
      )
      .order("name", { ascending: true }),
    getStockMap(),
    getUsedUnitsMap(),
  ]);

  const allMapped = ((productsRaw ?? []) as RawProductRow[])
    .map((r) => mapProductRow(r, true, stockMap, usedUnitsMap))
    .filter((p) => p.variants.length > 0);

  const newProducts = allMapped
    .filter(
      (p) =>
        p.category.slug !== "accessories-audio" &&
        p.productType !== "accessory" &&
        p.availableConditions.includes("new")
    )
    .slice(0, 8);

  const refurbishedProducts = allMapped
    .filter(
      (p) =>
        p.category.slug !== "accessories-audio" &&
        p.productType !== "accessory" &&
        (p.availableConditions.includes("pre_owned") ||
          p.availableConditions.includes("refurbished"))
    )
    .slice(0, 8);

  const accessoriesProducts = allMapped
    .filter(
      (p) =>
        p.category.slug === "accessories-audio" ||
        p.productType === "accessory" ||
        p.productType === "audio" ||
        p.productType === "wearable"
    )
    .slice(0, 8);

  return {
    brands: brands ?? [],
    newProducts,
    refurbishedProducts,
    accessoriesProducts,
    allProducts: allMapped,
    branches: (branchesRaw ?? []).filter(
      (b): b is NonNullable<typeof b> & { id: string; code: string; name: string; city: string } =>
        Boolean(b.id && b.code && b.name && b.city)
    ),
  };
}

export async function getProductDetailBySlug(slug: string): Promise<CatalogueProductDTO | null> {
  const supabase = await createSupabaseServerClient();
  const [{ data }, stockMap, usedUnitsByVariant] = await Promise.all([
    supabase
      .from("products")
      .select(PRODUCT_SELECT)
      .eq("slug", slug)
      .eq("is_active", true)
      .maybeSingle(),
    getStockMap(),
    getUsedUnitsMap(),
  ]);

  if (!data) return null;

  return mapProductRow(data as RawProductRow, true, stockMap, usedUnitsByVariant);
}

export async function getProductsForCompare(slugs: string[]): Promise<CatalogueProductDTO[]> {
  const cleanSlugs = Array.from(new Set(slugs.map((s) => s.trim()).filter(Boolean))).slice(0, 4);
  if (cleanSlugs.length === 0) return [];

  const supabase = await createSupabaseServerClient();
  const [{ data }, stockMap] = await Promise.all([
    supabase
      .from("products")
      .select(PRODUCT_SELECT)
      .eq("is_active", true)
      .in("slug", cleanSlugs),
    getStockMap(),
  ]);

  return ((data ?? []) as RawProductRow[]).map((r) => mapProductRow(r, true, stockMap));
}

export async function getAdminCatalogueOverview() {
  const supabase = await createSupabaseServerClient();
  const [{ data: brands }, { data: categories }, { data: productsRaw }, stockMap] =
    await Promise.all([
      supabase.from("brands").select("id, name, slug, is_active").order("name"),
      supabase
        .from("categories")
        .select("id, name, slug, sort_order, is_active")
        .order("sort_order"),
      supabase.from("products").select(PRODUCT_SELECT).order("created_at", { ascending: false }),
      getStockMap(),
    ]);

  return {
    brands: brands ?? [],
    categories: categories ?? [],
    products: ((productsRaw ?? []) as RawProductRow[]).map((r) => mapProductRow(r, false, stockMap)),
  };
}
