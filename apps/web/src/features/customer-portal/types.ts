import type {
  ExchangeStatus,
  ExchangeValuationDTO,
  WarrantyClaimStatus,
} from "@/features/exchange/types";

export interface CustomerPortalOrderDTO {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  fulfillmentType: string;
  totalPaise: number;
  placedAt: string;
  courierName: string | null;
  trackingAwb: string | null;
  branchName: string;
  branchCity: string;
  itemsCount: number;
}

export interface CustomerPortalRepairDTO {
  id: string;
  repairCode: string;
  deviceBrand: string;
  deviceModel: string;
  issueCategory: string;
  status: string;
  paymentStatus: string;
  bookedAt: string;
  branchName: string;
  pendingQuotationTotalPaise: number | null;
}

export interface CustomerPortalExchangeDTO {
  id: string;
  exchangeCode: string;
  deviceBrand: string;
  deviceModel: string;
  storageLabel: string;
  status: ExchangeStatus;
  submittedAt: string;
  branchName: string;
  branchCity: string;
  valuations: ExchangeValuationDTO[];
}

export interface CustomerPortalWarrantyClaimDTO {
  id: string;
  claimCode: string;
  issueDescription: string;
  status: WarrantyClaimStatus;
  resolutionNotes: string | null;
  submittedAt: string;
  resolvedAt: string | null;
}

export interface CustomerPortalWarrantyDTO {
  id: string;
  warrantyNumber: string;
  branchId: string;
  branchName: string;
  sourceType: string;
  deviceLabel: string;
  imeiLast4: string | null;
  coverageType: string;
  startsAt: string;
  endsAt: string;
  status: string;
  isActive: boolean;
  termsSummary: string;
  claims: CustomerPortalWarrantyClaimDTO[];
}

export interface CustomerNotificationDTO {
  id: string;
  eventType: string;
  channel: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

export interface CustomerPortalData {
  customerIds: string[];
  orders: CustomerPortalOrderDTO[];
  repairs: CustomerPortalRepairDTO[];
  exchanges: CustomerPortalExchangeDTO[];
  warranties: CustomerPortalWarrantyDTO[];
  notifications: CustomerNotificationDTO[];
}
