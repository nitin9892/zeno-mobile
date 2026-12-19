import "server-only";

import { cache } from "react";
import {
  defaultBrandConfig,
  mergeBrandConfig,
  type BrandConfig,
} from "@platform/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Loads organization-customized brand configuration cleanly per request.
 * Falls back to `defaultBrandConfig` during static error generation or offline prerender.
 */
export const getActiveBrandConfig = cache(async (): Promise<BrandConfig> => {
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from("storefront_brand_profiles")
      .select("brand_config")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const raw = data?.brand_config;
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      return mergeBrandConfig(raw as Partial<BrandConfig>);
    }
  } catch {
    // Graceful static fallback during build or missing cookies context
  }
  return defaultBrandConfig;
});
