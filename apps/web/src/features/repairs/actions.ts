"use server";

import { revalidatePath } from "next/cache";
import { rupeesToPaise } from "@platform/business-logic";
import {
  createRepairQuotationSchema,
  repairBookingSchema,
  repairDiagnosisSchema,
  repairHandoverSchema,
  repairIntakeSchema,
  sparePartSchema,
  trackRepairSchema,
} from "@platform/validation";
import { lookupTrackedRepair } from "./queries";
import type { TrackedRepairTicketDTO } from "./types";
import {
  requirePortalAccess,
  requireViewer,
  viewerHasBranchPermission,
} from "@/lib/auth/dal";
import { getPublicEnv } from "@/lib/env";
import { getActiveBrandConfig } from "@/lib/settings/brand";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface RepairActionState {
  error?: string;
  success?: string;
}

export async function submitRepairBookingAction(payload: unknown): Promise<
  RepairActionState & {
    repairCode?: string;
    branchName?: string;
    branchCity?: string;
  }
> {
  const parsed = repairBookingSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please complete all required repair booking fields." };
  }

  const [supabase, brand] = await Promise.all([
    createSupabaseServerClient(),
    getActiveBrandConfig(),
  ]);
  const { data: claims } = await supabase.auth.getClaims();
  let customerJwt: string | undefined;
  if (claims?.claims?.sub) {
    const { data: sessionData } = await supabase.auth.getSession();
    customerJwt = sessionData.session?.access_token;
  }

  const { supabaseUrl, supabaseKey } = getPublicEnv();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: supabaseKey,
    Authorization: `Bearer ${supabaseKey}`,
  };
  if (customerJwt) {
    headers["x-customer-jwt"] = customerJwt;
  }

  try {
    const res = await fetch(`${supabaseUrl}/functions/v1/repair-portal`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        action: "book_repair",
        ...parsed.data,
        repairPrefix: brand.idPrefixes.repair,
      }),
      cache: "no-store",
    });

    const data = (await res.json()) as {
      error?: string;
      booking?: { repair_code?: string; branch_name?: string; branch_city?: string };
    };

    if (!res.ok || !data.booking?.repair_code) {
      return { error: data.error ?? "Unable to create repair booking." };
    }

    revalidatePath("/staff/quotations");
    revalidatePath("/admin/repairs");
    return {
      success: `Repair ticket ${data.booking.repair_code} created.`,
      repairCode: data.booking.repair_code,
      branchName: data.booking.branch_name,
      branchCity: data.booking.branch_city,
    };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Network error during repair booking." };
  }
}

export async function decideRepairQuotationAction(input: {
  repairCode: string;
  phone: string;
  quotationId: string;
  decision: "approved" | "rejected";
  note?: string;
}): Promise<RepairActionState> {
  const { supabaseUrl, supabaseKey } = getPublicEnv();
  try {
    const res = await fetch(`${supabaseUrl}/functions/v1/repair-portal`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
      },
      body: JSON.stringify({
        action: "decide_quotation",
        ...input,
      }),
      cache: "no-store",
    });

    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      return { error: data.error ?? "Unable to record decision." };
    }

    revalidatePath("/track-repair");
    revalidatePath("/staff/quotations");
    revalidatePath("/admin/repairs");
    revalidatePath("/technician/jobs");
    return {
      success:
        input.decision === "approved"
          ? "Quotation approved — technician repair bench work authorized."
          : "Quotation declined — branch team notified.",
    };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Unable to contact server." };
  }
}

export async function trackRepairLookupAction(input: {
  repairCode: string;
  phone: string;
}): Promise<{ ticket?: TrackedRepairTicketDTO; error?: string }> {
  const parsed = trackRepairSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Enter valid Repair ID and 10-digit mobile." };
  }
  return lookupTrackedRepair(parsed.data.repairCode, parsed.data.phone);
}

export async function intakeRepairDeviceAction(
  _prev: RepairActionState,
  formData: FormData
): Promise<RepairActionState> {
  const viewer = await requirePortalAccess("staff");
  const rawAcc = String(formData.get("accessoriesLeft") || "").trim();

  const parsed = repairIntakeSchema.safeParse({
    branchId: formData.get("branchId"),
    ticketId: formData.get("ticketId") || undefined,
    customerName: formData.get("customerName") || undefined,
    customerPhone: formData.get("customerPhone") || undefined,
    deviceBrand: formData.get("deviceBrand") || undefined,
    deviceModel: formData.get("deviceModel") || undefined,
    issueCategory: formData.get("issueCategory") || undefined,
    reportedIssue: formData.get("reportedIssue") || undefined,
    imeiLast4: formData.get("imeiLast4") || undefined,
    intakeConditionNotes: formData.get("intakeConditionNotes"),
    accessoriesLeft: rawAcc || undefined,
    assignedTechnicianId: formData.get("assignedTechnicianId") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid repair intake details." };
  }

  if (!viewerHasBranchPermission(viewer, parsed.data.branchId, "repairs.intake")) {
    return { error: "Missing repairs.intake permission for this branch." };
  }

  const accessoriesArray = rawAcc
    ? rawAcc
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const [supabase, brand] = await Promise.all([
    createSupabaseServerClient(),
    getActiveBrandConfig(),
  ]);
  const { data, error } = await supabase.rpc("intake_repair_device", {
    p_branch_id: parsed.data.branchId,
    p_ticket_id: parsed.data.ticketId || undefined,
    p_customer_name: parsed.data.customerName || undefined,
    p_customer_phone: parsed.data.customerPhone || undefined,
    p_device_brand: parsed.data.deviceBrand || undefined,
    p_device_model: parsed.data.deviceModel || undefined,
    p_issue_category: parsed.data.issueCategory || undefined,
    p_reported_issue: parsed.data.reportedIssue || undefined,
    p_imei_last4: parsed.data.imeiLast4 || undefined,
    p_intake_condition_notes: parsed.data.intakeConditionNotes,
    p_accessories_left: accessoriesArray,
    p_assigned_technician_id: parsed.data.assignedTechnicianId || undefined,
    p_repair_prefix: brand.idPrefixes.repair,
  });

  if (error) return { error: error.message };

  const code = (data as { repair_code?: string } | null)?.repair_code ?? "";
  revalidatePath("/staff/quotations");
  revalidatePath("/admin/repairs");
  revalidatePath("/technician");
  revalidatePath("/technician/jobs");
  return { success: `Device checked in (${code}).` };
}

export async function assignTechnicianAction(
  ticketId: string,
  technicianId: string
): Promise<RepairActionState> {
  await requireViewer("/staff/quotations");
  if (!technicianId) return { error: "Select a technician to assign." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("assign_repair_technician", {
    p_ticket_id: ticketId,
    p_technician_id: technicianId,
  });

  if (error) return { error: error.message };
  revalidatePath("/staff/quotations");
  revalidatePath("/admin/repairs");
  revalidatePath("/technician/jobs");
  revalidatePath(`/technician/job/${ticketId}`);
  return { success: "Technician assigned to repair ticket." };
}

export async function createRepairQuotationAction(payload: unknown): Promise<RepairActionState> {
  await requireViewer("/staff/quotations");
  const parsed = createRepairQuotationSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid quotation lines." };
  }

  let rpcItems: {
    item_type: string;
    spare_part_id: string | null;
    description: string;
    quantity: number;
    unit_price_paise: number;
  }[];

  try {
    rpcItems = parsed.data.items.map((item) => ({
      item_type: item.itemType,
      spare_part_id: item.sparePartId || null,
      description: item.description,
      quantity: item.quantity,
      unit_price_paise: rupeesToPaise(item.unitPriceRupees),
    }));
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Invalid quotation unit price." };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("create_repair_quotation", {
    p_ticket_id: parsed.data.ticketId,
    p_items: rpcItems,
    p_gst_rate_bps: parsed.data.gstRateBps,
    p_notes: parsed.data.notes || undefined,
  });

  if (error) return { error: error.message };

  const qNum = (data as { quote_number?: string } | null)?.quote_number ?? "";
  revalidatePath("/staff/quotations");
  revalidatePath("/admin/repairs");
  revalidatePath("/track-repair");
  return { success: `Quotation ${qNum} sent for customer approval.` };
}

export async function issueRepairPartAction(partUsageId: string): Promise<RepairActionState> {
  await requireViewer("/staff/quotations");
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("issue_repair_spare_part", {
    p_part_usage_id: partUsageId,
  });
  if (error) return { error: error.message };

  revalidatePath("/staff/quotations");
  revalidatePath("/admin/repairs");
  revalidatePath("/technician/jobs");
  return { success: "Spare part issued to repair job." };
}

export async function reviewRepairQcAction(
  ticketId: string,
  passed: boolean,
  qcNotes: string
): Promise<RepairActionState> {
  await requireViewer("/staff/quotations");
  if (!qcNotes.trim()) return { error: "Enter quality inspection notes." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("review_repair_quality_check", {
    p_ticket_id: ticketId,
    p_passed: passed,
    p_qc_notes: qcNotes,
  });
  if (error) return { error: error.message };

  revalidatePath("/staff/quotations");
  revalidatePath("/admin/repairs");
  revalidatePath("/technician/jobs");
  revalidatePath(`/technician/job/${ticketId}`);
  return {
    success: passed
      ? "Quality inspection passed — ticket ready for customer pickup."
      : "Sent back to technician bench for rework.",
  };
}

export async function completeRepairHandoverAction(
  _prev: RepairActionState,
  formData: FormData
): Promise<RepairActionState> {
  await requireViewer("/staff/quotations");
  const parsed = repairHandoverSchema.safeParse({
    ticketId: formData.get("ticketId"),
    paymentMethod: formData.get("paymentMethod"),
    amountRupees: formData.get("amountRupees"),
    providerRef: formData.get("providerRef") || undefined,
    notes: formData.get("notes") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid handover payment details." };
  }

  let amountPaise: number;
  try {
    amountPaise = rupeesToPaise(parsed.data.amountRupees);
    if (amountPaise < 0) throw new Error("Amount cannot be negative");
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Invalid amount." };
  }

  const [supabase, brand] = await Promise.all([
    createSupabaseServerClient(),
    getActiveBrandConfig(),
  ]);
  const { data, error } = await supabase.rpc("complete_repair_handover", {
    p_ticket_id: parsed.data.ticketId,
    p_payment_method: parsed.data.paymentMethod,
    p_amount_paise: amountPaise,
    p_provider_ref: parsed.data.providerRef || undefined,
    p_warranty_days: brand.warrantyDefaults.repairServiceDays,
    p_warranty_prefix: brand.idPrefixes.warranty,
  });

  if (error) return { error: error.message };

  const wrn = (data as { warranty_number?: string } | null)?.warranty_number;
  revalidatePath("/staff/quotations");
  revalidatePath("/admin/repairs");
  revalidatePath("/admin/payments");
  return {
    success: wrn
      ? `Handover complete — ${brand.warrantyDefaults.repairServiceDays}-day service warranty ${wrn} issued.`
      : "Repair handover completed.",
  };
}

export async function cancelRepairTicketAction(
  ticketId: string,
  reason: string
): Promise<RepairActionState> {
  await requireViewer("/staff/quotations");
  if (reason.trim().length < 3) return { error: "Enter cancellation reason." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("cancel_repair_ticket", {
    p_ticket_id: ticketId,
    p_reason: reason,
  });
  if (error) return { error: error.message };

  revalidatePath("/staff/quotations");
  revalidatePath("/admin/repairs");
  return { success: "Repair ticket cancelled." };
}

export async function upsertBranchSparePartAction(
  _prev: RepairActionState,
  formData: FormData
): Promise<RepairActionState> {
  const viewer = await requirePortalAccess("admin");
  const parsed = sparePartSchema.safeParse({
    branchId: formData.get("branchId"),
    partSku: formData.get("partSku"),
    name: formData.get("name"),
    compatibleModels: formData.get("compatibleModels") || undefined,
    initialQty: Number(formData.get("initialQty") || 0),
    lowStockThreshold: Number(formData.get("lowStockThreshold") || 3),
    unitSellingRupees: formData.get("unitSellingRupees"),
    unitCostRupees: formData.get("unitCostRupees") || "",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid spare part entry." };
  }

  if (
    !viewerHasBranchPermission(viewer, parsed.data.branchId, "inventory.adjust") &&
    !viewerHasBranchPermission(viewer, parsed.data.branchId, "purchases.manage")
  ) {
    return { error: "Missing inventory permission to save spare parts." };
  }

  let sellingPaise: number;
  let costPaise: number | undefined;
  try {
    sellingPaise = rupeesToPaise(parsed.data.unitSellingRupees);
    costPaise = parsed.data.unitCostRupees
      ? rupeesToPaise(parsed.data.unitCostRupees)
      : undefined;
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Invalid spare part price." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("upsert_branch_spare_part", {
    p_branch_id: parsed.data.branchId,
    p_part_sku: parsed.data.partSku,
    p_name: parsed.data.name,
    p_compatible_models: parsed.data.compatibleModels || "",
    p_qty_delta: parsed.data.initialQty,
    p_low_stock_threshold: parsed.data.lowStockThreshold,
    p_unit_selling_paise: sellingPaise,
    p_unit_cost_paise: costPaise,
  });

  if (error) return { error: error.message };
  revalidatePath("/admin/repairs");
  revalidatePath("/staff/quotations");
  return { success: `Spare part "${parsed.data.partSku}" saved.` };
}

// --- Technician Workbench Actions ---

export async function submitDiagnosisAction(
  _prev: RepairActionState,
  formData: FormData
): Promise<RepairActionState> {
  await requirePortalAccess("technician");
  const parsed = repairDiagnosisSchema.safeParse({
    ticketId: formData.get("ticketId"),
    findings: formData.get("findings"),
    recommendedAction: formData.get("recommendedAction") || undefined,
    estimatedHours: formData.get("estimatedHours"),
    isLiquidDamaged: formData.get("isLiquidDamaged") === "on",
    isPowerOn: formData.get("isPowerOn") !== "off",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid diagnostic inputs." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("submit_repair_diagnosis", {
    p_ticket_id: parsed.data.ticketId,
    p_findings: parsed.data.findings,
    p_recommended_action: parsed.data.recommendedAction || undefined,
    p_estimated_hours: parsed.data.estimatedHours,
    p_is_liquid_damaged: parsed.data.isLiquidDamaged,
    p_is_power_on: parsed.data.isPowerOn,
  });

  if (error) return { error: error.message };
  revalidatePath("/technician");
  revalidatePath("/technician/jobs");
  revalidatePath(`/technician/job/${parsed.data.ticketId}`);
  revalidatePath("/staff/quotations");
  revalidatePath("/admin/repairs");
  return { success: "Diagnostic report saved." };
}

export async function requestTechnicianPartAction(
  _prev: RepairActionState,
  formData: FormData
): Promise<RepairActionState> {
  const viewer = await requirePortalAccess("technician");
  const ticketId = String(formData.get("ticketId") || "").trim();
  const sparePartId = String(formData.get("sparePartId") || "").trim();
  const quantity = Number(formData.get("quantity") || 1);

  if (!ticketId || !sparePartId || !Number.isInteger(quantity) || quantity <= 0 || quantity > 10) {
    return { error: "Choose a valid spare part and quantity (1–10)." };
  }

  const supabase = await createSupabaseServerClient();
  const [{ data: ticket }, { data: part }] = await Promise.all([
    supabase
      .from("repair_tickets")
      .select("id, organization_id, branch_id")
      .eq("id", ticketId)
      .maybeSingle(),
    supabase
      .from("spare_parts")
      .select("id, unit_selling_paise")
      .eq("id", sparePartId)
      .maybeSingle(),
  ]);

  if (!ticket || !part) {
    return { error: "Unable to verify repair ticket or spare part at branch." };
  }

  const { error } = await supabase.from("part_usage").insert({
    organization_id: ticket.organization_id,
    branch_id: ticket.branch_id,
    ticket_id: ticket.id,
    spare_part_id: part.id,
    quantity,
    unit_selling_paise: part.unit_selling_paise,
    status: "requested",
    requested_by: viewer.userId,
  });

  if (error) return { error: error.message };
  revalidatePath(`/technician/job/${ticketId}`);
  revalidatePath("/staff/quotations");
  revalidatePath("/admin/repairs");
  return { success: "Spare part requisition submitted to branch counter." };
}

export async function uploadRepairPhotoAction(
  _prev: RepairActionState,
  formData: FormData
): Promise<RepairActionState> {
  const viewer = await requirePortalAccess("technician");
  const ticketId = String(formData.get("ticketId") || "").trim();
  const stage = String(formData.get("photoStage") || "repair") as
    | "intake"
    | "diagnosis"
    | "repair"
    | "qc";
  const caption = String(formData.get("caption") || "").trim();
  const file = formData.get("file");

  if (!ticketId || !(file instanceof File) || file.size === 0) {
    return { error: "Choose a valid repair photo file." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: ticket } = await supabase
    .from("repair_tickets")
    .select("id, organization_id, branch_id")
    .eq("id", ticketId)
    .maybeSingle();

  if (!ticket) {
    return { error: "Assigned ticket not found." };
  }

  const safeExt = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const storagePath = `${ticket.organization_id}/${ticket.branch_id}/repairs/${ticket.id}/${Date.now()}.${safeExt}`;

  const { error: uploadErr } = await supabase.storage
    .from("private-operations")
    .upload(storagePath, file, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadErr) return { error: uploadErr.message };

  const { error: insertErr } = await supabase.from("repair_photos").insert({
    organization_id: ticket.organization_id,
    branch_id: ticket.branch_id,
    ticket_id: ticket.id,
    photo_stage: stage,
    storage_path: storagePath,
    caption: caption || null,
    uploaded_by: viewer.userId,
  });

  if (insertErr) return { error: insertErr.message };
  revalidatePath(`/technician/job/${ticketId}`);
  revalidatePath("/admin/repairs");
  return { success: "Repair photo uploaded securely to private operations storage." };
}

export async function submitRepairForQcAction(
  _prev: RepairActionState,
  formData: FormData
): Promise<RepairActionState> {
  await requirePortalAccess("technician");
  const ticketId = String(formData.get("ticketId") || "").trim();
  const benchNotes = String(formData.get("benchNotes") || "").trim();

  if (!ticketId || benchNotes.length < 3) {
    return { error: "Provide completion notes before submitting for quality inspection." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("submit_repair_for_qc", {
    p_ticket_id: ticketId,
    p_bench_notes: benchNotes,
  });

  if (error) return { error: error.message };
  revalidatePath("/technician");
  revalidatePath("/technician/jobs");
  revalidatePath(`/technician/job/${ticketId}`);
  revalidatePath("/staff/quotations");
  revalidatePath("/admin/repairs");
  return { success: "Job submitted to branch Quality Check queue." };
}
