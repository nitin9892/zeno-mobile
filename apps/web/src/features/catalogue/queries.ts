import "server-only";

import { getPublicEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { DeviceConditionType } from "@platform/types";
import type {
  CatalogueImageDTO,
  CatalogueProductDTO,
  CatalogueVariantDTO,
  StorefrontFilters,
} from "./types";

export function getPublicCatalogueImageUrl(storagePath: string): string {
  if (storagePath.startsWith("http://") || storagePath.startsWith("https://")) {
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
    storage_path: string;
    alt_text: string;
    sort_order: number;
    is_primary: boolean;
  }[];
}

function mapProductRow(row: RawProductRow, onlyActiveVariants: boolean): CatalogueProductDTO {
  const brandObj = Array.isArray(row.brands) ? row.brands[0] : row.brands;
  const catObj = Array.isArray(row.categories) ? row.categories[0] : row.categories;

  const variants: CatalogueVariantDTO[] = (row.product_variants ?? [])
    .filter((v) => !onlyActiveVariants || v.is_active)
    .sort((a, b) => a.selling_price_paise - b.selling_price_paise)
    .map((v) => ({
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
    }));

  const images: CatalogueImageDTO[] = (row.product_images ?? [])
    .slice()
    .sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order)
    .map((img) => ({
      id: img.id,
      variantId: img.variant_id,
      publicUrl: getPublicCatalogueImageUrl(img.storage_path),
      altText: img.alt_text,
      isPrimary: img.is_primary,
    }));

  const lowestPricePaise = variants[0]?.sellingPricePaise ?? 0;
  const highestMrpPaise = variants.reduce(
    (max, v) => (v.mrpPaise > max ? v.mrpPaise : max),
    0
  );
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
    images,
    lowestPricePaise,
    highestMrpPaise,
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
    id, variant_id, storage_path, alt_text, sort_order, is_primary
  )
`;

export async function getStorefrontCatalogue(filters: StorefrontFilters = {}) {
  const supabase = await createSupabaseServerClient();

  const [{ data: brands }, { data: categories }, { data: productsRaw }] = await Promise.all([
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
  ]);

  const mapped = ((productsRaw ?? []) as RawProductRow[])
    .map((r) => mapProductRow(r, true))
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
  const { data } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("is_active", true)
    .eq("is_featured", true)
    .order("name", { ascending: true })
    .limit(limit);

  return ((data ?? []) as RawProductRow[])
    .map((r) => mapProductRow(r, true))
    .filter((p) => p.variants.length > 0);
}

export async function getProductDetailBySlug(slug: string): Promise<CatalogueProductDTO | null> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (!data) return null;
  return mapProductRow(data as RawProductRow, true);
}

export async function getProductsForCompare(slugs: string[]): Promise<CatalogueProductDTO[]> {
  const cleanSlugs = Array.from(new Set(slugs.map((s) => s.trim()).filter(Boolean))).slice(0, 4);
  if (cleanSlugs.length === 0) return [];

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("is_active", true)
    .in("slug", cleanSlugs);

  return ((data ?? []) as RawProductRow[]).map((r) => mapProductRow(r, true));
}

export async function getAdminCatalogueOverview() {
  const supabase = await createSupabaseServerClient();
  const [{ data: brands }, { data: categories }, { data: productsRaw }] = await Promise.all([
    supabase.from("brands").select("id, name, slug, is_active").order("name"),
    supabase.from("categories").select("id, name, slug, sort_order, is_active").order("sort_order"),
    supabase.from("products").select(PRODUCT_SELECT).order("created_at", { ascending: false }),
  ]);

  return {
    brands: brands ?? [],
    categories: categories ?? [],
    products: ((productsRaw ?? []) as RawProductRow[]).map((r) => mapProductRow(r, false)),
  };
}
