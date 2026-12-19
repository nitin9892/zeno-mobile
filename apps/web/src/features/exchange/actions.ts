"use server";

import { revalidatePath } from "next/cache";
import { rupeesToPaise } from "@platform/business-logic";
import {
  approveExchangeSchema,
  exchangeOfferSchema,
} from "@platform/validation";
import { requireViewer, viewerHasBranchPermission } from "@/lib/auth/dal";
import { getPublicEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { lookupTrackedExchange } from "./queries";
import type { TrackedExchangeDTO, WarrantyClaimStatus } from "./types";

export interface ExchangeActionState {
  error?: string;
  success?: string;
}

export async function lookupTrackedExchangeAction(input: {
  exchangeCode: string;
  phone: string;
}): Promise<ExchangeActionState & { request?: TrackedExchangeDTO }> {
  const res = await lookupTrackedExchange(input.exchangeCode, input.phone);
  if (res.error || !res.request) {
    return { error: res.error ?? "Exchange request not found." };
  }
  return { request: res.request };
}

export async function decideGuestExchangeOfferAction(input: {
  exchangeCode: string;
  phone: string;
  valuationId: string;
  decision: "accepted" | "declined";
}): Promise<ExchangeActionState> {
  const { supabaseUrl, supabaseKey } = getPublicEnv();
  try {
    const res = await fetch(`${supabaseUrl}/functions/v1/exchange-portal`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
      },
      body: JSON.stringify({
        action: "decide_offer",
        exchangeCode: input.exchangeCode,
        phone: input.phone,
        valuationId: input.valuationId,
        decision: input.decision,
      }),
      cache: "no-store",
    });

    const data = (await res.json()) as { error?: string; result?: { status?: string } };
    if (!res.ok) {
      return { error: data.error ?? "Unable to record offer response." };
    }

    revalidatePath("/staff/customers");
    revalidatePath("/admin/customers");
    revalidatePath("/account");
    return {
      success:
        input.decision === "accepted"
          ? "Offer accepted. Visit the selected branch with your government ID and device to complete handover."
          : "Offer declined. Request marked as rejected.",
    };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Network error submitting offer decision" };
  }
}

export async function startExchangeInspectionAction(
  requestId: string,
  branchId: string
): Promise<ExchangeActionState> {
  const viewer = await requireViewer();
  if (!viewerHasBranchPermission(viewer, branchId, "exchange.inspect")) {
    return { error: "Missing exchange.inspect permission for this branch." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("start_exchange_inspection", {
    p_request_id: requestId,
  });

  if (error) return { error: error.message };

  revalidatePath("/staff/customers");
  revalidatePath("/admin/customers");
  revalidatePath("/account");
  return { success: "Exchange moved to Under Inspection." };
}

export async function submitExchangeOfferAction(
  payload: unknown,
  branchId: string
): Promise<ExchangeActionState> {
  const parsed = exchangeOfferSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please complete all valuation fields." };
  }

  const viewer = await requireViewer();
  if (!viewerHasBranchPermission(viewer, branchId, "exchange.inspect")) {
    return { error: "Missing exchange.inspect permission for this branch." };
  }

  let offeredPaise: number;
  try {
    offeredPaise = rupeesToPaise(parsed.data.offeredRupees);
    if (offeredPaise <= 0) throw new Error("Offer amount must be positive");
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Invalid offer amount" };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("submit_exchange_offer", {
    p_request_id: parsed.data.requestId,
    p_offered_amount_paise: offeredPaise,
    p_grade: parsed.data.inspectionGrade,
    p_battery_verified: parsed.data.batteryVerified,
    p_battery_pct:
      parsed.data.batteryVerified && parsed.data.batteryPct != null
        ? parsed.data.batteryPct
        : 0,
    p_screen_condition: parsed.data.screenCondition,
    p_body_condition: parsed.data.bodyCondition,
    p_defects_found: parsed.data.defectsFound || undefined,
    p_inspector_notes: parsed.data.inspectorNotes || undefined,
  });

  if (error) return { error: error.message };

  revalidatePath("/staff/customers");
  revalidatePath("/admin/customers");
  revalidatePath("/account");
  return { success: "Buyback valuation offer sent to customer." };
}

export async function approveExchangeBuybackAction(
  payload: unknown,
  branchId: string
): Promise<ExchangeActionState & { unitCode?: string }> {
  const parsed = approveExchangeSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please verify all buyback admission details." };
  }

  const viewer = await requireViewer();
  if (!viewerHasBranchPermission(viewer, branchId, "exchange.approve")) {
    return { error: "Missing exchange.approve permission for this branch." };
  }

  let sellingPricePaise: number;
  try {
    sellingPricePaise = rupeesToPaise(parsed.data.sellingPriceRupees);
    if (sellingPricePaise <= 0) throw new Error("Resale price must be greater than zero");
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Invalid resale price" };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("approve_exchange_buyback", {
    p_request_id: parsed.data.requestId,
    p_variant_id: parsed.data.variantId,
    p_imei_1: parsed.data.imei1,
    p_imei_2: parsed.data.imei2 || "",
    p_serial_number: parsed.data.serialNumber || "",
    p_selling_price_paise: sellingPricePaise,
    p_warranty_months: parsed.data.warrantyMonths,
  });

  if (error) return { error: error.message };

  const unitCode =
    data && typeof data === "object" && "unit_code" in data
      ? String((data as { unit_code?: string }).unit_code ?? "")
      : "";

  revalidatePath("/staff/customers");
  revalidatePath("/admin/customers");
  revalidatePath("/staff/inventory");
  revalidatePath("/admin/inventory");
  revalidatePath("/store");
  revalidatePath("/account");
  return {
    success: `Device admitted into branch stock (${unitCode || "unit created"}).`,
    unitCode,
  };
}

export async function updateWarrantyClaimStatusAction(input: {
  claimId: string;
  branchId: string;
  status: WarrantyClaimStatus;
  resolutionNotes?: string;
}): Promise<ExchangeActionState> {
  const viewer = await requireViewer();
  if (
    !viewerHasBranchPermission(viewer, input.branchId, "repairs.intake") &&
    !viewerHasBranchPermission(viewer, input.branchId, "orders.manage")
  ) {
    return { error: "Missing permission to update warranty claim." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("update_warranty_claim_status", {
    p_claim_id: input.claimId,
    p_status: input.status,
    p_resolution_notes: input.resolutionNotes || undefined,
  });

  if (error) return { error: error.message };

  revalidatePath("/staff/customers");
  revalidatePath("/admin/customers");
  revalidatePath("/account");
  return { success: `Warranty claim marked ${input.status}.` };
}
