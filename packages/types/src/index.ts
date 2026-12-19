export type RoleName =
  | "owner"
  | "branch_manager"
  | "sales_executive"
  | "inventory_manager"
  | "accountant"
  | "technician"
  | "customer";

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
