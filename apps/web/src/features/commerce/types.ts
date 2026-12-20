import type {
  DeviceConditionGrade,
  DeviceConditionType,
  FulfillmentType,
  OrderStatus,
  Paise,
  PaymentMethod,
  PaymentStatus,
} from "@platform/types";

export interface HydratedCartLine {
  lineKey: string;
  variantId: string;
  deviceUnitId?: string;
  dealId?: string;
  dealBadgeText?: string;
  originalUnitPricePaise?: Paise;
  productSlug: string;
  productName: string;
  brandName: string;
  variantTitle: string;
  sku: string;
  conditionType: DeviceConditionType;
  unitCode?: string;
  conditionGrade?: DeviceConditionGrade | null;
  batteryHealthVerified?: boolean;
  batteryHealthPct?: number | null;
  imageUrl?: string;
  quantity: number;
  unitPricePaise: Paise;
  lineTotalPaise: Paise;
  taxablePaise: Paise;
  gstPaise: Paise;
  gstRateBps: number;
  warrantyMonths: number;
  availableAtSelectedBranch: number;
  stockOk: boolean;
  stockMessage?: string;
}

export interface StorefrontBranchOption {
  id: string;
  code: string;
  name: string;
  city: string;
  supportsPickup: boolean;
  supportsPanIndiaShipping: boolean;
}

export interface HydratedCart {
  selectedBranchId: string;
  fulfillmentType: FulfillmentType;
  branches: StorefrontBranchOption[];
  lines: HydratedCartLine[];
  itemCount: number;
  subtotalPaise: Paise;
  taxPaise: Paise;
  shippingPaise: Paise;
  totalPaise: Paise;
  canCheckout: boolean;
  blockingReason?: string;
}

export interface PublicOrderReceiptDTO {
  id: string;
  orderNumber: string;
  fulfillmentType: FulfillmentType;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  courierName: string | null;
  trackingAwb: string | null;
  paymentRef?: string | null;
  surpriseGiftIncluded?: boolean;
  surpriseGiftNote?: string | null;
  subtotalPaise: Paise;
  discountPaise: Paise;
  taxPaise: Paise;
  shippingPaise: Paise;
  totalPaise: Paise;
  placedAt: string;
  branchName: string;
  branchCode: string;
  branchCity: string;
  items: {
    id: string;
    titleSnapshot: string;
    skuSnapshot: string;
    quantity: number;
    unitPricePaise: Paise;
    gstPaise: Paise;
    lineTotalPaise: Paise;
    warrantyMonths: number;
  }[];
}
