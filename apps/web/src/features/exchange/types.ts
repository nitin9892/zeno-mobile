export type ExchangeStatus =
  | "submitted"
  | "under_inspection"
  | "offer_sent"
  | "accepted"
  | "rejected"
  | "completed"
  | "cancelled";

export type WarrantyClaimStatus =
  | "submitted"
  | "reviewing"
  | "approved"
  | "resolved"
  | "rejected";

export interface ExchangeBranchOption {
  id: string;
  code: string;
  name: string;
  city: string;
}

export interface ExchangeValuationDTO {
  id: string;
  inspectionGrade: "A+" | "A" | "B" | "C";
  batteryVerified: boolean;
  batteryPct: number | null;
  screenCondition: string;
  bodyCondition: string;
  defectsFound: string | null;
  inspectorNotes: string | null;
  offeredAmountPaise: number;
  status: "offered" | "accepted" | "declined" | "superseded";
  customerRespondedAt: string | null;
  createdAt: string;
}

export interface TrackedExchangeDTO {
  id: string;
  exchangeCode: string;
  deviceBrand: string;
  deviceModel: string;
  storageLabel: string;
  deviceAgeMonths: number;
  declaredCondition: string;
  defectsSummary: string | null;
  repairHistory: string | null;
  expectedPricePaise: number | null;
  status: ExchangeStatus;
  submittedAt: string;
  completedAt: string | null;
  branchName: string;
  branchCode: string;
  branchCity: string;
  photoUrls: string[];
  valuations: ExchangeValuationDTO[];
}

export interface StaffExchangeRequestDTO extends TrackedExchangeDTO {
  branchId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  admittedDeviceUnitId: string | null;
}

export interface ExchangeAdmitVariantOption {
  id: string;
  sku: string;
  title: string;
  productName: string;
  brandName: string | null;
  conditionType: "new" | "pre_owned" | "refurbished";
  sellingPricePaise: number;
}

export interface StaffWarrantyClaimDTO {
  id: string;
  claimCode: string;
  warrantyId: string;
  warrantyNumber: string;
  deviceLabel: string;
  imeiLast4: string | null;
  warrantyEndsAt: string;
  branchId: string;
  branchCode: string;
  branchName: string;
  customerName: string;
  customerPhone: string;
  issueDescription: string;
  status: WarrantyClaimStatus;
  resolutionNotes: string | null;
  submittedAt: string;
  resolvedAt: string | null;
}
