"use server";

import { revalidatePath } from "next/cache";
import { warrantyClaimSchema } from "@platform/validation";
import { requireViewer } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface CustomerPortalActionState {
  error?: string;
  success?: string;
}

export async function decideCustomerExchangeOfferAction(input: {
  valuationId: string;
  decision: "accepted" | "declined";
}): Promise<CustomerPortalActionState> {
  await requireViewer();
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.rpc("decide_exchange_offer", {
    p_valuation_id: input.valuationId,
    p_decision: input.decision,
  });

  if (error) return { error: error.message };

  revalidatePath("/account");
  revalidatePath("/exchange");
  revalidatePath("/staff/customers");
  revalidatePath("/admin/customers");
  return {
    success:
      input.decision === "accepted"
        ? "Buyback valuation accepted. Bring your device and photo ID to the inspection branch."
        : "Buyback valuation declined.",
  };
}

export async function submitWarrantyClaimAction(
  payload: unknown
): Promise<CustomerPortalActionState & { claimCode?: string }> {
  const parsed = warrantyClaimSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Provide a concise description of the fault.",
    };
  }

  await requireViewer();
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.rpc("submit_warranty_claim", {
    p_warranty_id: parsed.data.warrantyId,
    p_issue_description: parsed.data.issueDescription,
    p_claim_prefix: "CLM",
  });

  if (error) return { error: error.message };

  const claimCode =
    data && typeof data === "object" && "claim_code" in data
      ? String((data as { claim_code?: string }).claim_code ?? "")
      : "";

  revalidatePath("/account");
  revalidatePath("/staff/customers");
  revalidatePath("/admin/customers");
  return {
    success: `Warranty claim ${claimCode} logged with your branch service team.`,
    claimCode,
  };
}

export async function markNotificationsReadAction(
  notificationIds?: string[]
): Promise<CustomerPortalActionState> {
  const viewer = await requireViewer();
  const supabase = await createSupabaseServerClient();

  if (notificationIds && notificationIds.length > 0) {
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .in("id", notificationIds);
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("profile_id", viewer.userId)
      .eq("is_read", false);
    if (error) return { error: error.message };
  }

  revalidatePath("/account");
  return { success: "Notifications marked as read." };
}
