export interface BrandModelGroup {
  brandName: string;
  brandSlug: string;
  models: string[];
}

export const DEVICE_BRAND_MODEL_CATALOG: BrandModelGroup[] = [
  {
    brandName: "Apple",
    brandSlug: "apple",
    models: [
      "iPhone 16 Pro Max",
      "iPhone 16 Pro",
      "iPhone 16 Plus",
      "iPhone 16",
      "iPhone 15 Pro Max",
      "iPhone 15 Pro",
      "iPhone 15 Plus",
      "iPhone 15",
      "iPhone 14 Pro Max",
      "iPhone 14 Pro",
      "iPhone 14",
      "iPhone 13",
      "iPhone 12",
      "iPhone SE (3rd Gen)",
    ],
  },
  {
    brandName: "Samsung",
    brandSlug: "samsung",
    models: [
      "Galaxy S24 Ultra",
      "Galaxy S24+",
      "Galaxy S24",
      "Galaxy S23 Ultra",
      "Galaxy S23",
      "Galaxy Z Fold 6",
      "Galaxy Z Flip 6",
      "Galaxy A55 5G",
      "Galaxy A35 5G",
      "Galaxy M55 5G",
    ],
  },
  {
    brandName: "OnePlus",
    brandSlug: "oneplus",
    models: [
      "OnePlus 13",
      "OnePlus 12",
      "OnePlus 12R",
      "OnePlus 11",
      "OnePlus Nord 4",
      "OnePlus Nord CE4",
      "OnePlus Open",
    ],
  },
  {
    brandName: "Google",
    brandSlug: "google",
    models: [
      "Pixel 9 Pro XL",
      "Pixel 9 Pro",
      "Pixel 9",
      "Pixel 8 Pro",
      "Pixel 8a",
      "Pixel 7a",
    ],
  },
  {
    brandName: "Xiaomi",
    brandSlug: "xiaomi",
    models: [
      "Xiaomi 14 Ultra",
      "Xiaomi 14",
      "Redmi Note 13 Pro+",
      "Redmi Note 13 Pro",
      "POCO X6 Pro",
    ],
  },
  {
    brandName: "Vivo",
    brandSlug: "vivo",
    models: [
      "Vivo X100 Pro",
      "Vivo V40 Pro",
      "Vivo V30 Pro",
      "Vivo T3 Ultra",
    ],
  },
  {
    brandName: "Realme",
    brandSlug: "realme",
    models: [
      "Realme GT 6",
      "Realme 13 Pro+",
      "Realme Narzo 70 Pro",
    ],
  },
  {
    brandName: "Nothing",
    brandSlug: "nothing",
    models: [
      "Nothing Phone (2)",
      "Nothing Phone (2a) Plus",
      "Nothing Phone (2a)",
    ],
  },
];

/**
 * Merges active DB smartphone brands/models with the comprehensive multi-brand
 * service/exchange model catalog so customers & staff always see radio options
 * for both stocked catalogue phones and supported repair/buyback models.
 */
export function mergeDeviceBrandCatalog(
  dbBrands: Array<{ id?: string; name: string; slug: string }> = [],
  dbProducts: Array<{ brandId?: string | null; brandName?: string | null; name: string }> = []
): BrandModelGroup[] {
  const map = new Map<string, BrandModelGroup>();

  for (const b of DEVICE_BRAND_MODEL_CATALOG) {
    map.set(b.brandName.toLowerCase(), {
      brandName: b.brandName,
      brandSlug: b.brandSlug,
      models: [...b.models],
    });
  }

  for (const dbBrand of dbBrands) {
    const key = dbBrand.name.trim().toLowerCase();
    if (!key) continue;
    if (!map.has(key)) {
      map.set(key, {
        brandName: dbBrand.name.trim(),
        brandSlug: dbBrand.slug,
        models: [],
      });
    }
  }

  for (const prod of dbProducts) {
    const cleanModel = prod.name.trim();
    if (!cleanModel) continue;

    let matchedBrandKey = prod.brandName?.trim().toLowerCase() ?? "";
    if (!matchedBrandKey && prod.brandId) {
      const found = dbBrands.find((b) => b.id === prod.brandId);
      matchedBrandKey = found?.name.trim().toLowerCase() ?? "";
    }
    if (!matchedBrandKey || !map.has(matchedBrandKey)) continue;

    const group = map.get(matchedBrandKey)!;
    const normalizedModel = cleanModel.replace(/\s*\(Certified Pre-Owned\)\s*/i, "").trim();
    if (
      normalizedModel &&
      !group.models.some((m) => m.toLowerCase() === normalizedModel.toLowerCase())
    ) {
      group.models.unshift(normalizedModel);
    }
  }

  return Array.from(map.values());
}
