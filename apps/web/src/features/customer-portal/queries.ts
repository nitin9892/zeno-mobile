import "server-only";

import type {
  ExchangeStatus,
  ExchangeValuationDTO,
  WarrantyClaimStatus,
} from "@/features/exchange/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  CustomerNotificationDTO,
  CustomerPortalData,
  CustomerPortalExchangeDTO,
  CustomerPortalOrderDTO,
  CustomerPortalRepairDTO,
  CustomerPortalWarrantyDTO,
} from "./types";

export async function getCustomerPortalData(userId: string): Promise<CustomerPortalData> {
  const supabase = await createSupabaseServerClient();

  const { data: customerRows } = await supabase
    .from("customers")
    .select("id")
    .eq("profile_id", userId);

  const customerIds = (customerRows ?? []).map((c) => c.id);

  let orders: CustomerPortalOrderDTO[] = [];
  let repairs: CustomerPortalRepairDTO[] = [];
  let exchanges: CustomerPortalExchangeDTO[] = [];
  let warranties: CustomerPortalWarrantyDTO[] = [];

  if (customerIds.length > 0) {
    const [{ data: ordersRaw }, { data: repairsRaw }, { data: exchangesRaw }, { data: warrantiesRaw }] =
      await Promise.all([
        supabase
          .from("orders")
          .select(
            `
            id, order_number, status, payment_status, payment_method,
            fulfillment_type, total_paise, placed_at, courier_name, tracking_awb,
            branches ( name, city ),
            order_items ( id )
          `
          )
          .in("customer_id", customerIds)
          .order("placed_at", { ascending: false })
          .limit(30),
        supabase
          .from("repair_tickets")
          .select(
            `
            id, repair_code, device_brand, device_model, issue_category,
            status, payment_status, booked_at,
            branches ( name ),
            repair_quotations!repair_quotations_ticket_id_fkey ( status, total_paise )
          `
          )
          .in("customer_id", customerIds)
          .order("booked_at", { ascending: false })
          .limit(30),
        supabase
          .from("exchange_requests")
          .select(
            `
            id, exchange_code, device_brand, device_model, storage_label,
            status, submitted_at,
            branches ( name, city ),
            exchange_valuations (
              id, inspection_grade, battery_verified, battery_pct,
              screen_condition, body_condition, defects_found, inspector_notes,
              offered_amount_paise, status, customer_responded_at, created_at
            )
          `
          )
          .in("customer_id", customerIds)
          .order("submitted_at", { ascending: false })
          .limit(30),
        supabase
          .from("warranties")
          .select(
            `
            id, warranty_number, branch_id, source_type, device_label,
            imei_last4, coverage_type, starts_at, ends_at, status, terms_summary,
            branches ( name ),
            warranty_claims (
              id, claim_code, issue_description, status, resolution_notes,
              submitted_at, resolved_at
            )
          `
          )
          .in("customer_id", customerIds)
          .order("starts_at", { ascending: false })
          .limit(30),
      ]);

    orders = (ordersRaw ?? []).map((o) => {
      const br = Array.isArray(o.branches) ? o.branches[0] : o.branches;
      return {
        id: o.id,
        orderNumber: o.order_number,
        status: o.status,
        paymentStatus: o.payment_status,
        paymentMethod: o.payment_method,
        fulfillmentType: o.fulfillment_type,
        totalPaise: o.total_paise,
        placedAt: o.placed_at,
        courierName: o.courier_name,
        trackingAwb: o.tracking_awb,
        branchName: br?.name ?? "Branch",
        branchCity: br?.city ?? "",
        itemsCount: (o.order_items ?? []).length,
      };
    });

    repairs = (repairsRaw ?? []).map((r) => {
      const br = Array.isArray(r.branches) ? r.branches[0] : r.branches;
      const pendingQuote = (r.repair_quotations ?? []).find((q) => q.status === "sent");
      return {
        id: r.id,
        repairCode: r.repair_code,
        deviceBrand: r.device_brand,
        deviceModel: r.device_model,
        issueCategory: r.issue_category,
        status: r.status,
        paymentStatus: r.payment_status,
        bookedAt: r.booked_at,
        branchName: br?.name ?? "Branch",
        pendingQuotationTotalPaise: pendingQuote?.total_paise ?? null,
      };
    });

    exchanges = (exchangesRaw ?? []).map((e) => {
      const br = Array.isArray(e.branches) ? e.branches[0] : e.branches;
      const valuations: ExchangeValuationDTO[] = (e.exchange_valuations ?? [])
        .slice()
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .map((v) => ({
          id: v.id,
          inspectionGrade: v.inspection_grade as "A+" | "A" | "B" | "C",
          batteryVerified: v.battery_verified,
          batteryPct: v.battery_pct,
          screenCondition: v.screen_condition,
          bodyCondition: v.body_condition,
          defectsFound: v.defects_found,
          inspectorNotes: v.inspector_notes,
          offeredAmountPaise: v.offered_amount_paise,
          status: v.status as "offered" | "accepted" | "declined" | "superseded",
          customerRespondedAt: v.customer_responded_at,
          createdAt: v.created_at,
        }));
      return {
        id: e.id,
        exchangeCode: e.exchange_code,
        deviceBrand: e.device_brand,
        deviceModel: e.device_model,
        storageLabel: e.storage_label,
        status: e.status as ExchangeStatus,
        submittedAt: e.submitted_at,
        branchName: br?.name ?? "Branch",
        branchCity: br?.city ?? "",
        valuations,
      };
    });

    const nowMs = Date.now();
    warranties = (warrantiesRaw ?? []).map((w) => {
      const br = Array.isArray(w.branches) ? w.branches[0] : w.branches;
      return {
        id: w.id,
        warrantyNumber: w.warranty_number,
        branchId: w.branch_id,
        branchName: br?.name ?? "Branch",
        sourceType: w.source_type,
        deviceLabel: w.device_label,
        imeiLast4: w.imei_last4,
        coverageType: w.coverage_type,
        startsAt: w.starts_at,
        endsAt: w.ends_at,
        status: w.status,
        isActive: w.status === "active" && new Date(w.ends_at).getTime() >= nowMs,
        termsSummary: w.terms_summary,
        claims: (w.warranty_claims ?? [])
          .slice()
          .sort((a, b) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime())
          .map((c) => ({
            id: c.id,
            claimCode: c.claim_code,
            issueDescription: c.issue_description,
            status: c.status as WarrantyClaimStatus,
            resolutionNotes: c.resolution_notes,
            submittedAt: c.submitted_at,
            resolvedAt: c.resolved_at,
          })),
      };
    });
  }

  let notifQuery = supabase
    .from("notifications")
    .select("id, event_type, channel, title, body, is_read, created_at")
    .order("created_at", { ascending: false })
    .limit(40);

  if (customerIds.length > 0) {
    notifQuery = notifQuery.or(
      `profile_id.eq.${userId},customer_id.in.(${customerIds.join(",")})`
    );
  } else {
    notifQuery = notifQuery.eq("profile_id", userId);
  }

  const { data: notifRaw } = await notifQuery;
  const notifications: CustomerNotificationDTO[] = (notifRaw ?? []).map((n) => ({
    id: n.id,
    eventType: n.event_type,
    channel: n.channel,
    title: n.title,
    body: n.body,
    isRead: n.is_read,
    createdAt: n.created_at,
  }));

  return {
    customerIds,
    orders,
    repairs,
    exchanges,
    warranties,
    notifications,
  };
}
