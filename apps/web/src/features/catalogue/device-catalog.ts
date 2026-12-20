import "server-only";

import { mergeDeviceBrandCatalog, type BrandModelGroup } from "@platform/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Loads active brands + smartphone product models from PostgreSQL and merges them
 * with the comprehensive service/buyback model catalog for radio selection UIs.
 */
export async function getMergedDeviceCatalog(): Promise<BrandModelGroup[]> {
  const supabase = await createSupabaseServerClient();

  const [{ data: brandsRaw }, { data: productsRaw }] = await Promise.all([
    supabase
      .from("brands")
      .select("id, name, slug")
      .eq("is_active", true)
      .order("name", { ascending: true }),
    supabase
      .from("products")
      .select("brand_id, name")
      .eq("is_active", true)
      .eq("product_type", "smartphone")
      .order("name", { ascending: true }),
  ]);

  return mergeDeviceBrandCatalog(
    brandsRaw ?? [],
    (productsRaw ?? []).map((p) => ({ brandId: p.brand_id, name: p.name }))
  );
}
