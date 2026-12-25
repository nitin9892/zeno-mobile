import "server-only";

import fs from "node:fs";
import path from "node:path";
import { ALL_DEVICE_VARIANTS } from "@platform/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const ACCEPTED_EXTS = [".webp", ".avif", ".png", ".jpg", ".jpeg"] as const;

/**
 * Resolves only genuinely present local model-specific assets inside
 * `apps/web/public/images/devices/` so the client never emits 404s, broken
 * `<img>` elements, or repeated placeholder photos.
 */
export function resolveAvailableDeviceImages(): Record<string, string> {
  const candidates = [
    path.join(process.cwd(), "public", "images", "devices"),
    path.join(process.cwd(), "apps", "web", "public", "images", "devices"),
  ];

  const dir = candidates.find((p) => fs.existsSync(p));
  if (!dir) return {};

  let files: string[];
  try {
    files = fs.readdirSync(dir);
  } catch {
    return {};
  }

  const byStem = new Map<string, string>();
  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    if (!ACCEPTED_EXTS.includes(ext as (typeof ACCEPTED_EXTS)[number])) continue;
    const stem = path.basename(file, path.extname(file)).toLowerCase();
    const existing = byStem.get(stem);
    if (!existing) {
      byStem.set(stem, file);
      continue;
    }
    const existingRank = ACCEPTED_EXTS.indexOf(
      path.extname(existing).toLowerCase() as (typeof ACCEPTED_EXTS)[number]
    );
    const nextRank = ACCEPTED_EXTS.indexOf(ext as (typeof ACCEPTED_EXTS)[number]);
    if (nextRank < existingRank) {
      byStem.set(stem, file);
    }
  }

  const resolved: Record<string, string> = {};
  for (const variant of ALL_DEVICE_VARIANTS) {
    const matchedFile = byStem.get(variant.assetSlug.toLowerCase());
    if (matchedFile) {
      resolved[variant.assetSlug] = `/images/devices/${matchedFile}`;
    }
  }

  return resolved;
}

export interface DeviceCatalogueLivePricing {
  /** Lowest real starting repair price from Supabase `repair_issue_catalog`, if available. */
  minRepairStartingPaise: number | null;
  /** Map of normalized model name (lowercase, trimmed) -> lowest active store price in paise + slug. */
  liveStoreProducts: Record<string, { pricePaise: number; slug: string }>;
}

/**
 * Fetches live real pricing from Supabase so pricing pills only reflect
 * verified ZENO database values (never invented EMI or fake prices).
 */
export async function getDeviceCatalogueLivePricing(): Promise<DeviceCatalogueLivePricing> {
  try {
    const supabase = await createSupabaseServerClient();

    const [{ data: issues }, { data: products }] = await Promise.all([
      supabase
        .from("repair_issue_catalog")
        .select("starting_price_paise")
        .eq("is_active", true)
        .order("starting_price_paise", { ascending: true })
        .limit(1),
      supabase
        .from("products")
        .select("name, slug, product_variants(selling_price_paise, is_active)")
        .eq("is_active", true)
        .eq("product_type", "smartphone"),
    ]);

    const minRepairStartingPaise =
      issues && issues[0] && typeof issues[0].starting_price_paise === "number"
        ? issues[0].starting_price_paise
        : null;

    const liveStoreProducts: Record<string, { pricePaise: number; slug: string }> = {};
    for (const product of products ?? []) {
      const normalized = product.name
        .replace(/\s*\(Certified Pre-Owned\)\s*/i, "")
        .trim()
        .toLowerCase();
      const variants = Array.isArray(product.product_variants) ? product.product_variants : [];
      const activePrices = variants
        .filter((v) => v && v.is_active !== false && typeof v.selling_price_paise === "number")
        .map((v) => v.selling_price_paise as number);
      if (activePrices.length === 0) continue;
      const lowest = Math.min(...activePrices);
      const existing = liveStoreProducts[normalized];
      if (!existing || lowest < existing.pricePaise) {
        liveStoreProducts[normalized] = { pricePaise: lowest, slug: product.slug };
      }
    }

    return { minRepairStartingPaise, liveStoreProducts };
  } catch {
    return { minRepairStartingPaise: null, liveStoreProducts: {} };
  }
}
