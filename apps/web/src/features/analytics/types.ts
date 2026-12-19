import type { Paise } from "@platform/types";

export interface AnalyticsBranchOption {
  id: string;
  code: string;
  name: string;
  city: string;
}

export interface BranchPerformanceRow {
  branchId: string;
  code: string;
  name: string;
  city: string;
  invoicesCount: number;
  retailRevenuePaise: Paise;
  repairRevenuePaise: Paise;
  expensesPaise: Paise;
  netContributionPaise: Paise;
  onHandUnits: number;
  availableUnits: number;
  retailStockValuePaise: Paise;
  lowStockAlerts: number;
  pendingOrders: number;
  openRepairs: number;
  pendingExchanges: number;
}

export interface LowStockAlertRow {
  branchCode: string;
  branchName: string;
  sku: string;
  productName: string;
  variantTitle: string;
  onHandQty: number;
  reservedQty: number;
  availableQty: number;
  threshold: number;
}

export interface TechnicianWorkloadRow {
  technicianId: string;
  name: string;
  assignedOpen: number;
  inQcOrReady: number;
  deliveredCount: number;
  avgTurnaroundHours: number | null;
}

export interface ExecutiveAnalyticsData {
  canViewAnalytics: boolean;
  canViewCosts: boolean;
  branches: AnalyticsBranchOption[];
  selectedBranchId: string | null;

  // Revenue & P&L
  invoicesCount: number;
  grossSalesPaise: Paise;
  refundsTotalPaise: Paise;
  netSalesPaise: Paise;
  repairRevenuePaise: Paise;
  combinedNetRevenuePaise: Paise;
  gstCollectedPaise: Paise;
  discountsGrantedPaise: Paise;
  expensesTotalPaise: Paise;
  operatingContributionPaise: Paise;
  avgInvoicePaise: Paise;

  // COGS Margin (strictly when inventory.view_cost allowed)
  costTrackedRevenuePaise: Paise;
  costTrackedCogsPaise: Paise;
  trackedMarginPaise: Paise;
  trackedUnitsSold: number;
  untrackedLinesSold: number;

  // Inventory Valuation
  totalOnHandQty: number;
  totalReservedQty: number;
  totalAvailableQty: number;
  retailInventoryValuationPaise: Paise;
  costInventoryValuationPaise: Paise;
  costTrackedUnitsInStock: number;
  lowStockAlerts: LowStockAlertRow[];

  // Breakdowns
  expensesByCategory: Array<{ category: string; amountPaise: Paise }>;
  paymentsByMethod: Array<{ method: string; amountPaise: Paise; count: number }>;

  // Operations Queues
  pendingOrdersCount: number;
  openRepairsCount: number;
  waitingApprovalRepairsCount: number;
  deliveredRepairsCount: number;
  avgRepairTurnaroundHours: number | null;
  pendingExchangesCount: number;
  activeDealsCount: number;
  totalDealConversions: number;

  technicians: TechnicianWorkloadRow[];
  branchComparison: BranchPerformanceRow[];
}
