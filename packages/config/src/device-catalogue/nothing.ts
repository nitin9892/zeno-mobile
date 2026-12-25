import type { DeviceFamilyEntry, DeviceVariantEntry } from "./types";

function nthVariant(
  id: string,
  series: string,
  familySlug: string,
  modelName: string,
  variantName: string,
  releaseYear: number,
  assetSlug: string,
  opts?: {
    availability?: DeviceVariantEntry["availability"];
    note?: string;
    popular?: boolean;
  }
): DeviceVariantEntry {
  return {
    id,
    brand: "nothing",
    brandName: "Nothing",
    series,
    familySlug,
    modelName,
    variantName,
    releaseYear,
    assetSlug,
    imageFilename: `${assetSlug}.webp`,
    availability: opts?.availability ?? "supported",
    note: opts?.note,
    popular: opts?.popular,
  };
}

export const NOTHING_DEVICE_FAMILIES: DeviceFamilyEntry[] = [
  {
    slug: "nothing-phone-4a",
    brand: "nothing",
    brandName: "Nothing",
    series: "Nothing Phone",
    name: "Phone (4a) Series",
    yearLabel: "2026",
    releaseYear: 2026,
    coverAssetSlug: "nothing-phone-4a-pro",
    coverImageFilename: "nothing-phone-4a-pro.webp",
    popular: true,
    variants: [
      nthVariant("NTH-P4AP-2026", "Nothing Phone", "nothing-phone-4a", "Phone (4a)", "Nothing Phone (4a) Pro", 2026, "nothing-phone-4a-pro", { popular: true }),
      nthVariant("NTH-P4A-2026", "Nothing Phone", "nothing-phone-4a", "Phone (4a)", "Nothing Phone (4a)", 2026, "nothing-phone-4a", { popular: true }),
    ],
  },
  {
    slug: "nothing-phone-3",
    brand: "nothing",
    brandName: "Nothing",
    series: "Nothing Phone",
    name: "Phone (3) Series",
    yearLabel: "2025",
    releaseYear: 2025,
    coverAssetSlug: "nothing-phone-3",
    coverImageFilename: "nothing-phone-3.webp",
    popular: true,
    variants: [
      nthVariant("NTH-P3-2025", "Nothing Phone", "nothing-phone-3", "Phone (3)", "Nothing Phone (3)", 2025, "nothing-phone-3", { popular: true }),
      nthVariant("NTH-P3AP-2025", "Nothing Phone", "nothing-phone-3", "Phone (3)", "Nothing Phone (3a) Pro", 2025, "nothing-phone-3a-pro", { popular: true }),
      nthVariant("NTH-P3A-2025", "Nothing Phone", "nothing-phone-3", "Phone (3)", "Nothing Phone (3a)", 2025, "nothing-phone-3a", { popular: true }),
    ],
  },
  {
    slug: "nothing-phone-2",
    brand: "nothing",
    brandName: "Nothing",
    series: "Nothing Phone",
    name: "Phone (2) Series",
    yearLabel: "2023–2024",
    releaseYear: 2023,
    coverAssetSlug: "nothing-phone-2",
    coverImageFilename: "nothing-phone-2.webp",
    popular: true,
    variants: [
      nthVariant("NTH-P2-2023", "Nothing Phone", "nothing-phone-2", "Phone (2)", "Nothing Phone (2)", 2023, "nothing-phone-2", { popular: true }),
      nthVariant("NTH-P2AP-2024", "Nothing Phone", "nothing-phone-2", "Phone (2)", "Nothing Phone (2a) Plus", 2024, "nothing-phone-2a-plus"),
      nthVariant("NTH-P2A-2024", "Nothing Phone", "nothing-phone-2", "Phone (2)", "Nothing Phone (2a)", 2024, "nothing-phone-2a", { popular: true }),
    ],
  },
  {
    slug: "nothing-phone-1",
    brand: "nothing",
    brandName: "Nothing",
    series: "Nothing Phone",
    name: "Phone (1)",
    yearLabel: "2022",
    releaseYear: 2022,
    coverAssetSlug: "nothing-phone-1",
    coverImageFilename: "nothing-phone-1.webp",
    variants: [
      nthVariant("NTH-P1-2022", "Nothing Phone", "nothing-phone-1", "Phone (1)", "Nothing Phone (1)", 2022, "nothing-phone-1"),
    ],
  },
  {
    slug: "cmf-by-nothing",
    brand: "nothing",
    brandName: "Nothing",
    series: "CMF",
    name: "CMF by Nothing",
    yearLabel: "2024–2025",
    releaseYear: 2025,
    coverAssetSlug: "cmf-phone-2-pro",
    coverImageFilename: "cmf-phone-2-pro.webp",
    popular: true,
    variants: [
      nthVariant("NTH-CMF2P-2025", "CMF", "cmf-by-nothing", "CMF Phone", "CMF Phone 2 Pro", 2025, "cmf-phone-2-pro", { popular: true }),
      nthVariant("NTH-CMF1-2024", "CMF", "cmf-by-nothing", "CMF Phone", "CMF Phone 1", 2024, "cmf-phone-1"),
    ],
  },
];
