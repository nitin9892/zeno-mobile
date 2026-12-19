import type { Paise, RepairStatus } from "@platform/types";

export interface TrackedRepairTicketDTO {
  id: string;
  repairCode: string;
  deviceBrand: string;
  deviceModel: string;
  deviceColor: string | null;
  imeiLast4: string | null;
  issueCategory: string;
  reportedIssue: string;
  intakeConditionNotes: string | null;
  accessoriesLeft: string[];
  status: RepairStatus;
  paymentStatus: string;
  bookedAt: string;
  receivedAt: string | null;
  diagnosedAt: string | null;
  approvedAt: string | null;
  qcPassedAt: string | null;
  readyAt: string | null;
  deliveredAt: string | null;
  branch: {
    code: string;
    name: string;
    city: string;
  };
  diagnostics: {
    findings: string;
    recommendedAction: string | null;
    estimatedHours: number;
    isLiquidDamaged: boolean;
    isPowerOn: boolean;
    createdAt: string;
  }[];
  quotations: {
    id: string;
    quoteNumber: string;
    status: "draft" | "sent" | "approved" | "rejected" | "superseded";
    gstRateBps: number;
    subtotalPaise: Paise;
    taxPaise: Paise;
    totalPaise: Paise;
    notes: string | null;
    customerDecisionNote: string | null;
    decidedAt: string | null;
    createdAt: string;
    items: {
      id: string;
      itemType: string;
      description: string;
      quantity: number;
      unitPricePaise: Paise;
      lineTotalPaise: Paise;
    }[];
  }[];
  history: {
    id: number;
    fromStatus: RepairStatus | null;
    toStatus: RepairStatus;
    actorRole: string | null;
    note: string | null;
    createdAt: string;
  }[];
  warranty: {
    warrantyNumber: string;
    startsAt: string;
    endsAt: string;
    termsSummary: string;
    status: string;
  } | null;
}

export interface TechnicianJobRow {
  id: string;
  organizationId: string;
  branchId: string;
  branchCode: string;
  branchName: string;
  repairCode: string;
  deviceBrand: string;
  deviceModel: string;
  deviceColor: string | null;
  imeiLast4: string | null;
  issueCategory: string;
  reportedIssue: string;
  intakeConditionNotes: string | null;
  accessoriesLeft: string[];
  status: RepairStatus;
  hasApprovedQuote: boolean;
  jobStatus: string;
  benchNotes: string | null;
  qcNotes: string | null;
  bookedAt: string;
  receivedAt: string | null;
  diagnostics: {
    id: string;
    findings: string;
    recommendedAction: string | null;
    estimatedHours: number;
    isLiquidDamaged: boolean;
    isPowerOn: boolean;
    createdAt: string;
  }[];
  partUsages: {
    id: string;
    sparePartId: string;
    partSku: string;
    partName: string;
    quantity: number;
    status: string;
    createdAt: string;
  }[];
  photos: {
    id: string;
    photoStage: string;
    caption: string | null;
    signedUrl: string | null;
    createdAt: string;
  }[];
  history: {
    id: number;
    toStatus: RepairStatus;
    note: string | null;
    createdAt: string;
  }[];
}
