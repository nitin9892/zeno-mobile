import type { Paise } from "@platform/types";

export type DealStatus =
  | "draft"
  | "scheduled"
  | "active"
  | "paused"
  | "expired"
  | "cancelled";

export interface PublicDealBranchDTO {
  id: string;
  code: string;
  name: string;
  city: string;
  supportsPickup: boolean;
  supportsPanIndiaShipping: boolean;
}

export interface PublicDealItemDTO {
  id: string;
  dealId: string;
  variantId: string;
  productId: string;
  productSlug: string;
  productName: string;
  brandName: string;
  variantTitle: string;
  sku: string;
  conditionType: "new" | "pre_owned" | "refurbished";
  originalPricePaise: Paise;
  dealPricePaise: Paise;
  discountPercent: number;
  allocatedQty: number;
  remainingQty: number;
  imageUrl?: string;
  branchStockByBranchId: Record<string, number>;
}

export interface PublicDealDTO {
  id: string;
  title: string;
  slug: string;
  subtitle: string | null;
  badgeText: string;
  bannerUrl?: string;
  isFeatured: boolean;
  startsAt: string;
  endsAt: string;
  maxPerCustomer: number;
  eligibleBranches: PublicDealBranchDTO[];
  items: PublicDealItemDTO[];
}

export interface AdminDealItemDTO {
  id: string;
  variantId: string;
  sku: string;
  productName: string;
  variantTitle: string;
  originalPricePaise: Paise;
  dealPricePaise: Paise;
  allocatedQty: number;
  reservedQty: number;
  redeemedQty: number;
  remainingQty: number;
}

export interface AdminDealCampaignDTO {
  id: string;
  organizationId: string;
  title: string;
  slug: string;
  subtitle: string | null;
  badgeText: string;
  bannerStoragePath: string | null;
  bannerUrl?: string;
  status: DealStatus;
  isFeatured: boolean;
  startsAt: string;
  endsAt: string;
  maxPerCustomer: number;
  cancelledAt: string | null;
  branchIds: string[];
  branchCodes: string[];
  items: AdminDealItemDTO[];
  impressions: number;
  clicks: number;
  conversions: number;
}

export interface AdminDealVariantOption {
  id: string;
  sku: string;
  productName: string;
  title: string;
  sellingPricePaise: Paise;
  conditionType: "new" | "pre_owned" | "refurbished";
}

export interface AdminDealBranchOption {
  id: string;
  code: string;
  name: string;
  city: string;
}

export interface AdminDealsPageData {
  organizationId: string;
  campaigns: AdminDealCampaignDTO[];
  variants: AdminDealVariantOption[];
  branches: AdminDealBranchOption[];
}
