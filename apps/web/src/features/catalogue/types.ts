import type { DeviceConditionGrade, DeviceConditionType, Paise } from "@platform/types";

export interface CatalogueVariantDTO {
  id: string;
  sku: string;
  title: string;
  conditionType: DeviceConditionType;
  storageLabel: string | null;
  ramLabel: string | null;
  colorName: string | null;
  colorHex: string | null;
  isSerialized: boolean;
  mrpPaise: Paise;
  sellingPricePaise: Paise;
  gstRateBps: number;
  isMarginScheme: boolean;
  warrantyMonths: number;
  isActive: boolean;
  totalAvailableQty: number;
  branchStock: { branchId: string; availableQty: number }[];
}

export interface StorefrontUsedUnitDTO {
  id: string;
  unitCode: string;
  branchId: string;
  branchName: string;
  branchCity: string;
  variantId: string;
  conditionType: DeviceConditionType;
  conditionGrade: DeviceConditionGrade | null;
  batteryHealthVerified: boolean;
  batteryHealthPct: number | null;
  screenCondition: string | null;
  bodyCondition: string | null;
  accessoriesIncluded: string[];
  warrantyMonths: number;
  sellingPricePaise: Paise | null;
  photoUrls: string[];
}

export interface CatalogueImageDTO {
  id: string;
  variantId: string | null;
  deviceUnitId: string | null;
  publicUrl: string;
  altText: string;
  isPrimary: boolean;
}

export interface CatalogueProductDTO {
  id: string;
  name: string;
  slug: string;
  modelCode: string | null;
  productType: string;
  shortSummary: string | null;
  description: string | null;
  specs: Record<string, string>;
  isFeatured: boolean;
  isActive: boolean;
  brand: { id: string; name: string; slug: string };
  category: { id: string; name: string; slug: string };
  variants: CatalogueVariantDTO[];
  images: CatalogueImageDTO[];
  usedUnits: StorefrontUsedUnitDTO[];
  lowestPricePaise: Paise;
  highestMrpPaise: Paise;
  totalAvailableQty: number;
  availableStorages: string[];
  availableConditions: DeviceConditionType[];
}

export interface StorefrontFilters {
  brand?: string;
  category?: string;
  condition?: DeviceConditionType;
  storage?: string;
  inStockOnly?: boolean;
  maxPriceRupees?: number;
  q?: string;
}
