import { APPLE_DEVICE_FAMILIES } from "./apple";
import { SAMSUNG_DEVICE_FAMILIES } from "./samsung";
import type {
  DeviceBrandMeta,
  DeviceBrandSlug,
  DeviceFamilyEntry,
  DeviceVariantEntry,
} from "./types";

export * from "./types";
export { APPLE_DEVICE_FAMILIES } from "./apple";
export { SAMSUNG_DEVICE_FAMILIES } from "./samsung";

export const DEVICE_CATALOGUE_BRANDS: DeviceBrandMeta[] = [
  {
    slug: "apple",
    name: "Apple",
    tagline: "Original iPhone (2007) through iPhone 18 Pro & iPhone Duo (2026)",
    seriesOrder: ["Pro Flagship", "Foldable", "Numbered", "SE", "Classic"],
  },
  {
    slug: "samsung",
    name: "Samsung",
    tagline: "Galaxy S, Z, A, M, F, Note & XCover smartphone history",
    seriesOrder: [
      "Galaxy S",
      "Galaxy Z",
      "Galaxy A",
      "Galaxy M",
      "Galaxy F",
      "Galaxy Note",
      "Galaxy XCover",
    ],
  },
];

export const ALL_DEVICE_FAMILIES: DeviceFamilyEntry[] = [
  ...APPLE_DEVICE_FAMILIES,
  ...SAMSUNG_DEVICE_FAMILIES,
];

export const ALL_DEVICE_VARIANTS: DeviceVariantEntry[] = ALL_DEVICE_FAMILIES.flatMap(
  (family) => family.variants
);

export function getFamiliesByBrand(brand: DeviceBrandSlug): DeviceFamilyEntry[] {
  return ALL_DEVICE_FAMILIES.filter((f) => f.brand === brand);
}

export function getDeviceAssetFilename(assetSlug: string): string {
  return `${assetSlug}.webp`;
}

export function getDeviceImageUrl(assetSlug: string): string {
  return `/images/devices/${assetSlug}.webp`;
}

export function countBrandVariants(brand: DeviceBrandSlug): number {
  return getFamiliesByBrand(brand).reduce((acc, f) => acc + f.variants.length, 0);
}

export function searchDeviceVariants(
  query: string,
  opts?: { brand?: DeviceBrandSlug; limit?: number }
): DeviceVariantEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const limit = opts?.limit ?? 12;

  return ALL_DEVICE_VARIANTS.filter((variant) => {
    if (opts?.brand && variant.brand !== opts.brand) return false;
    return (
      variant.variantName.toLowerCase().includes(q) ||
      variant.modelName.toLowerCase().includes(q) ||
      variant.series.toLowerCase().includes(q) ||
      variant.brandName.toLowerCase().includes(q) ||
      variant.id.toLowerCase().includes(q) ||
      String(variant.releaseYear).includes(q)
    );
  }).slice(0, limit);
}

export function getPopularDeviceVariants(brand?: DeviceBrandSlug): DeviceVariantEntry[] {
  return ALL_DEVICE_VARIANTS.filter(
    (v) => Boolean(v.popular) && (!brand || v.brand === brand)
  );
}
