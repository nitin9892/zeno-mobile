export type { Database, Json, Tables, TablesInsert, TablesUpdate, Enums } from "./database";

export type RoleName =
  | "owner"
  | "branch_manager"
  | "sales_executive"
  | "inventory_manager"
  | "accountant"
  | "technician"
  | "customer";

export type PermissionKey =
  | "branches.view"
  | "branches.manage"
  | "settings.manage"
  | "staff.view"
  | "staff.manage"
  | "catalogue.read"
  | "catalogue.write"
  | "inventory.read"
  | "inventory.adjust"
  | "inventory.view_cost"
  | "inventory.view_imei"
  | "purchases.manage"
  | "transfers.request"
  | "transfers.approve"
  | "transfers.execute"
  | "orders.read"
  | "orders.manage"
  | "pos.create_sale"
  | "customers.read"
  | "customers.write"
  | "exchange.inspect"
  | "exchange.approve"
  | "repairs.intake"
  | "repairs.work"
  | "repairs.quote"
  | "repairs.qc"
  | "repairs.handover"
  | "deals.read"
  | "deals.manage"
  | "finance.view"
  | "finance.refund"
  | "expenses.manage"
  | "analytics.view_branch"
  | "analytics.view_org"
  | "audit.view";

export type RepairStatus =
  | "booking_received"
  | "device_received"
  | "under_diagnosis"
  | "quotation_sent"
  | "waiting_for_approval"
  | "repair_in_progress"
  | "quality_check"
  | "ready_for_pickup"
  | "delivered"
  | "cancelled";

export type DeviceConditionType = "new" | "refurbished" | "pre_owned";
export type DeviceConditionGrade = "A+" | "A" | "B" | "C";

/** Monetary amount represented strictly as integer paise (1 INR = 100 paise). */
export type Paise = number;
