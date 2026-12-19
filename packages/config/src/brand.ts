export interface BrandIdPrefixes {
  repair: string;
  order: string;
  sale: string;
  exchange: string;
  transfer: string;
  warranty: string;
}

export interface BrandPalette {
  charcoal: string;
  ivory: string;
  champagne: string;
  orange: string;
}

export interface BrandContact {
  supportEmail: string;
  supportPhone: string;
  whatsappDisplay: string;
  headquartersCity: string;
}

export interface BrandConfig {
  name: string;
  shortMark: string;
  legalName: string;
  tagline: string;
  description: string;
  currency: "INR";
  locale: "en-IN";
  countryCode: "IN";
  idPrefixes: BrandIdPrefixes;
  palette: BrandPalette;
  contact: BrandContact;
  warrantyDefaults: {
    newDeviceMonths: number;
    refurbishedDeviceMonths: number;
    repairServiceDays: number;
  };
}

export const defaultBrandConfig: BrandConfig = {
  name: "ZENO",
  shortMark: "Z",
  legalName: "ZENO Mobile Retail & Precision Care",
  tagline: "Flagship Smartphones, Certified Pre-Owned & Precision Care",
  description:
    "Multi-branch smartphone retail, verified pre-owned devices, expert repairs, and transparent device buyback.",
  currency: "INR",
  locale: "en-IN",
  countryCode: "IN",
  idPrefixes: {
    repair: "REP",
    order: "ORD",
    sale: "INV",
    exchange: "EXC",
    transfer: "TRF",
    warranty: "WRN",
  },
  palette: {
    charcoal: "#15171B",
    ivory: "#F4F0E8",
    champagne: "#C9A96E",
    orange: "#F97316",
  },
  contact: {
    supportEmail: "care@example-retail.in",
    supportPhone: "+91 00000 00000",
    whatsappDisplay: "+91 00000 00000",
    headquartersCity: "India",
  },
  warrantyDefaults: {
    newDeviceMonths: 12,
    refurbishedDeviceMonths: 6,
    repairServiceDays: 90,
  },
};

export interface BrandConfigOverride {
  name?: string;
  shortMark?: string;
  legalName?: string;
  tagline?: string;
  description?: string;
  idPrefixes?: Partial<BrandIdPrefixes>;
  contact?: Partial<BrandContact>;
  warrantyDefaults?: Partial<BrandConfig["warrantyDefaults"]>;
}

/**
 * Merges runtime organization settings over the centralized default config
 * so every UI surface, metadata tag, and document template uses one source of truth.
 */
export function mergeBrandConfig(override?: BrandConfigOverride | null): BrandConfig {
  if (!override) return defaultBrandConfig;
  const trimmedName = override.name?.trim();
  const derivedMark =
    override.shortMark?.trim() ||
    (trimmedName ? trimmedName.slice(0, 1).toUpperCase() : defaultBrandConfig.shortMark);

  return {
    ...defaultBrandConfig,
    ...(trimmedName ? { name: trimmedName } : {}),
    shortMark: derivedMark,
    ...(override.legalName?.trim() ? { legalName: override.legalName.trim() } : {}),
    ...(override.tagline?.trim() ? { tagline: override.tagline.trim() } : {}),
    ...(override.description?.trim() ? { description: override.description.trim() } : {}),
    idPrefixes: {
      ...defaultBrandConfig.idPrefixes,
      ...override.idPrefixes,
    },
    contact: {
      ...defaultBrandConfig.contact,
      ...override.contact,
    },
    warrantyDefaults: {
      ...defaultBrandConfig.warrantyDefaults,
      ...override.warrantyDefaults,
    },
  };
}

export function formatBrandTitle(pageTitle: string, brand: BrandConfig = defaultBrandConfig): string {
  return `${pageTitle} | ${brand.name}`;
}
