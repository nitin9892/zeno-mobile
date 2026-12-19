"use server";

import { revalidatePath } from "next/cache";
import { rupeesToPaise } from "@platform/business-logic";
import { dailyDealSchema } from "@platform/validation";
import { requireViewer, viewerHasBranchPermission } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface DealActionState {
  error?: string;
  success?: string;
}

const ALLOWED_BANNER_MIME = new Map<string, string>([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

function viewerCanManageDeals(viewer: Awaited<ReturnType<typeof requireViewer>>): boolean {
  if (viewer.isOrgOwner) return true;
  return viewer.branchMemberships.some((b) =>
    viewerHasBranchPermission(viewer, b.branchId, "deals.manage")
  );
}

export async function upsertDailyDealAction(formData: FormData): Promise<DealActionState> {
  const viewer = await requireViewer();
  if (!viewerCanManageDeals(viewer)) {
    return { error: "Missing deals.manage permission." };
  }

  const rawJson = formData.get("payload");
  if (typeof rawJson !== "string") {
    return { error: "Malformed campaign submission." };
  }

  let parsedPayload: unknown;
  try {
    parsedPayload = JSON.parse(rawJson);
  } catch {
    return { error: "Malformed JSON payload." };
  }

  const parsed = dailyDealSchema.safeParse(parsedPayload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check deal campaign fields." };
  }

  const itemsJson: Array<{ variant_id: string; deal_price_paise: number; allocated_qty: number }> =
    [];
  for (const item of parsed.data.items) {
    try {
      const paise = rupeesToPaise(item.dealPriceRupees);
      if (paise <= 0) throw new Error("Deal price must exceed Rs 0");
      itemsJson.push({
        variant_id: item.variantId,
        deal_price_paise: paise,
        allocated_qty: item.allocatedQty,
      });
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Invalid deal price." };
    }
  }

  const supabase = await createSupabaseServerClient();
  let bannerStoragePath: string | undefined;

  const bannerFile = formData.get("banner");
  if (bannerFile instanceof File && bannerFile.size > 0) {
    const ext = ALLOWED_BANNER_MIME.get(bannerFile.type);
    if (!ext) {
      return { error: "Banner image must be JPG, PNG, or WebP." };
    }
    if (bannerFile.size > 4 * 1024 * 1024) {
      return { error: "Promotional banner must be 4 MB or smaller." };
    }

    const { data: orgs } = await supabase.from("organizations").select("id").limit(1);
    const orgId = orgs?.[0]?.id ?? viewer.organizationIds[0];
    if (!orgId) {
      return { error: "Unable to resolve organization for banner upload." };
    }

    const path = `${orgId}/deals/${Date.now()}-${parsed.data.slug.replace(/[^a-z0-9-]/g, "")}.${ext}`;
    const bytes = new Uint8Array(await bannerFile.arrayBuffer());
    const { error: uploadErr } = await supabase.storage
      .from("public-catalogue")
      .upload(path, bytes, { contentType: bannerFile.type, upsert: true });

    if (uploadErr) {
      return { error: `Banner upload failed: ${uploadErr.message}` };
    }
    bannerStoragePath = path;
  }

  const { error } = await supabase.rpc("upsert_daily_deal", {
    p_deal_id: parsed.data.dealId || undefined,
    p_title: parsed.data.title,
    p_slug: parsed.data.slug,
    p_subtitle: parsed.data.subtitle || undefined,
    p_badge_text: parsed.data.badgeText,
    p_banner_storage_path: bannerStoragePath,
    p_is_featured: parsed.data.isFeatured,
    p_is_draft: parsed.data.isDraft,
    p_starts_at: new Date(parsed.data.startsAt).toISOString(),
    p_ends_at: new Date(parsed.data.endsAt).toISOString(),
    p_max_per_customer: parsed.data.maxPerCustomer,
    p_branch_ids: parsed.data.branchIds,
    p_items: itemsJson,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/");
  revalidatePath("/deals");
  revalidatePath("/cart");
  revalidatePath("/admin/deals");
  return { success: parsed.data.dealId ? "Campaign updated." : "Daily deal campaign saved." };
}

export async function cancelDailyDealAction(dealId: string): Promise<DealActionState> {
  const viewer = await requireViewer();
  if (!viewerCanManageDeals(viewer)) {
    return { error: "Missing deals.manage permission." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("cancel_daily_deal", { p_deal_id: dealId });
  if (error) return { error: error.message };

  revalidatePath("/");
  revalidatePath("/deals");
  revalidatePath("/admin/deals");
  return { success: "Campaign cancelled cleanly while preserving history." };
}

export async function toggleDailyDealPauseAction(
  dealId: string,
  pause: boolean
): Promise<DealActionState> {
  const viewer = await requireViewer();
  if (!viewerCanManageDeals(viewer)) {
    return { error: "Missing deals.manage permission." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("toggle_daily_deal_pause", {
    p_deal_id: dealId,
    p_pause: pause,
  });
  if (error) return { error: error.message };

  revalidatePath("/");
  revalidatePath("/deals");
  revalidatePath("/admin/deals");
  return { success: pause ? "Deal paused." : "Deal resumed." };
}

export async function trackDealEventAction(input: {
  dealId: string;
  eventType: "impression" | "click";
  branchId?: string;
  sessionKey?: string;
}): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.rpc("record_deal_event", {
    p_deal_id: input.dealId,
    p_event_type: input.eventType,
    p_branch_id: input.branchId || undefined,
    p_session_key: input.sessionKey || undefined,
  });
}
