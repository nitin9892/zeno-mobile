export type DeviceBrandSlug =
  | "apple"
  | "samsung"
  | "oneplus"
  | "google"
  | "xiaomi"
  | "vivo"
  | "realme"
  | "nothing";

export type DeviceAvailability =
  | "supported"
  | "legacy"
  | "enterprise"
  | "discontinued";

export interface DeviceVariantEntry {
  /** Stable internal catalog SKU ID (never a fabricated manufacturer A-number/SM-code). */
  id: string;
  brand: DeviceBrandSlug;
  brandName: string;
  series: string;
  familySlug: string;
  modelName: string;
  /** Official variant display label (e.g. "iPhone 17 Pro Max", "Galaxy S26 Ultra"). */
  variantName: string;
  releaseYear: number;
  /** Model-specific asset filename stem without extension (e.g. "iphone-17-pro-max"). */
  assetSlug: string;
  /** Expected file name in `apps/web/public/images/devices/`. */
  imageFilename: string;
  availability: DeviceAvailability;
  /** Optional authentic colour finish hint (for metadata chips). */
  finishNote?: string;
  /** Optional factual context note (e.g. standalone model name or regional release). */
  note?: string;
  popular?: boolean;
}

export interface DeviceFamilyEntry {
  slug: string;
  brand: DeviceBrandSlug;
  brandName: string;
  series: string;
  /** Card display title (e.g. "iPhone 17", "Galaxy S26", "Galaxy A5x"). */
  name: string;
  /** Display release year range (e.g. "2025–2026"). */
  yearLabel: string;
  releaseYear: number;
  /** Asset filename stem representing the family's lead device. */
  coverAssetSlug: string;
  coverImageFilename: string;
  popular?: boolean;
  subtitle?: string;
  variants: DeviceVariantEntry[];
}

export interface DeviceBrandMeta {
  slug: DeviceBrandSlug;
  name: string;
  tagline: string;
  seriesOrder: string[];
}
