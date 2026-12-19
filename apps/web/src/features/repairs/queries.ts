import "server-only";

import type { RepairStatus } from "@platform/types";
import { getPublicEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { TechnicianJobRow, TrackedRepairTicketDTO } from "./types";

export async function getRepairBookingPageData() {
  const supabase = await createSupabaseServerClient();

  const [{ data: issues }, { data: branches }, { data: brands }] = await Promise.all([
    supabase
      .from("repair_issue_catalog")
      .select("id, slug, title, description, estimated_turnaround_hours, starting_price_paise")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("storefront_branches_v")
      .select("id, code, name, city, address_line1, phone")
      .eq("supports_repairs", true)
      .order("name", { ascending: true }),
    supabase
      .from("brands")
      .select("id, name, slug")
      .eq("is_active", true)
      .order("name", { ascending: true }),
  ]);

  return {
    issues: issues ?? [],
    branches: (branches ?? []).filter(
      (b): b is NonNullable<typeof b> & { id: string; code: string; name: string; city: string } =>
        Boolean(b.id && b.code && b.name && b.city)
    ),
    brands: brands ?? [],
  };
}

export async function lookupTrackedRepair(
  repairCode: string,
  phone: string
): Promise<{ ticket?: TrackedRepairTicketDTO; error?: string }> {
  const { supabaseUrl, supabaseKey } = getPublicEnv();
  try {
    const response = await fetch(`${supabaseUrl}/functions/v1/repair-portal`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
      },
      body: JSON.stringify({
        action: "lookup_repair",
        repairCode,
        phone,
      }),
      cache: "no-store",
    });

    const data = (await response.json()) as {
      error?: string;
      ticket?: Record<string, unknown>;
    };

    if (!response.ok || !data.ticket) {
      return { error: data.error ?? "Repair ticket not found." };
    }

    const t = data.ticket as {
      id: string;
      repair_code: string;
      device_brand: string;
      device_model: string;
      device_color: string | null;
      imei_last4: string | null;
      issue_category: string;
      reported_issue: string;
      intake_condition_notes: string | null;
      accessories_left: unknown;
      status: RepairStatus;
      payment_status: string;
      booked_at: string;
      received_at: string | null;
      diagnosed_at: string | null;
      approved_at: string | null;
      qc_passed_at: string | null;
      ready_at: string | null;
      delivered_at: string | null;
      branches: { code: string; name: string; city: string } | { code: string; name: string; city: string }[] | null;
      diagnostics: {
        findings: string;
        recommended_action: string | null;
        estimated_hours: number;
        is_liquid_damaged: boolean;
        is_power_on: boolean;
        created_at: string;
      }[];
      repair_quotations: {
        id: string;
        quote_number: string;
        status: "draft" | "sent" | "approved" | "rejected" | "superseded";
        gst_rate_bps: number;
        subtotal_paise: number;
        tax_paise: number;
        total_paise: number;
        notes: string | null;
        customer_decision_note: string | null;
        decided_at: string | null;
        created_at: string;
        repair_quotation_items: {
          id: string;
          item_type: string;
          description: string;
          quantity: number;
          unit_price_paise: number;
          line_total_paise: number;
        }[];
      }[];
      repair_status_history: {
        id: number;
        from_status: RepairStatus | null;
        to_status: RepairStatus;
        actor_role: string | null;
        note: string | null;
        created_at: string;
      }[];
      warranties: {
        warranty_number: string;
        starts_at: string;
        ends_at: string;
        terms_summary: string;
        status: string;
      }[];
    };

    const branchObj = Array.isArray(t.branches) ? t.branches[0] : t.branches;
    const warrantyObj = Array.isArray(t.warranties) ? t.warranties[0] ?? null : t.warranties ?? null;

    return {
      ticket: {
        id: t.id,
        repairCode: t.repair_code,
        deviceBrand: t.device_brand,
        deviceModel: t.device_model,
        deviceColor: t.device_color,
        imeiLast4: t.imei_last4,
        issueCategory: t.issue_category,
        reportedIssue: t.reported_issue,
        intakeConditionNotes: t.intake_condition_notes,
        accessoriesLeft: Array.isArray(t.accessories_left)
          ? t.accessories_left.filter((x): x is string => typeof x === "string")
          : [],
        status: t.status,
        paymentStatus: t.payment_status,
        bookedAt: t.booked_at,
        receivedAt: t.received_at,
        diagnosedAt: t.diagnosed_at,
        approvedAt: t.approved_at,
        qcPassedAt: t.qc_passed_at,
        readyAt: t.ready_at,
        deliveredAt: t.delivered_at,
        branch: {
          code: branchObj?.code ?? "",
          name: branchObj?.name ?? "Service Center",
          city: branchObj?.city ?? "",
        },
        diagnostics: (t.diagnostics ?? []).map((d) => ({
          findings: d.findings,
          recommendedAction: d.recommended_action,
          estimatedHours: Number(d.estimated_hours),
          isLiquidDamaged: Boolean(d.is_liquid_damaged),
          isPowerOn: Boolean(d.is_power_on),
          createdAt: d.created_at,
        })),
        quotations: (t.repair_quotations ?? [])
          .slice()
          .sort((a, b) => b.created_at.localeCompare(a.created_at))
          .map((q) => ({
            id: q.id,
            quoteNumber: q.quote_number,
            status: q.status,
            gstRateBps: q.gst_rate_bps,
            subtotalPaise: q.subtotal_paise,
            taxPaise: q.tax_paise,
            totalPaise: q.total_paise,
            notes: q.notes,
            customerDecisionNote: q.customer_decision_note,
            decidedAt: q.decided_at,
            createdAt: q.created_at,
            items: (q.repair_quotation_items ?? []).map((i) => ({
              id: i.id,
              itemType: i.item_type,
              description: i.description,
              quantity: i.quantity,
              unitPricePaise: i.unit_price_paise,
              lineTotalPaise: i.line_total_paise,
            })),
          })),
        history: (t.repair_status_history ?? [])
          .slice()
          .sort((a, b) => a.id - b.id)
          .map((h) => ({
            id: h.id,
            fromStatus: h.from_status,
            toStatus: h.to_status,
            actorRole: h.actor_role,
            note: h.note,
            createdAt: h.created_at,
          })),
        warranty: warrantyObj
          ? {
              warrantyNumber: warrantyObj.warranty_number,
              startsAt: warrantyObj.starts_at,
              endsAt: warrantyObj.ends_at,
              termsSummary: warrantyObj.terms_summary,
              status: warrantyObj.status,
            }
          : null,
      },
    };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Failed to track repair." };
  }
}

export async function getRepairsManagementData(branchFilterId?: string | null) {
  const supabase = await createSupabaseServerClient();

  let ticketsQuery = supabase
    .from("repair_tickets")
    .select(
      `
      id, organization_id, branch_id, repair_code, device_brand, device_model, device_color,
      imei_last4, issue_category, reported_issue, customer_notes, intake_condition_notes,
      accessories_left, booking_source, status, assigned_technician_id, approved_quotation_id,
      payment_status, booked_at, received_at, diagnosed_at, approved_at, qc_passed_at,
      ready_at, delivered_at,
      branches ( id, code, name ),
      customers ( id, full_name, phone ),
      diagnostics ( id, findings, recommended_action, estimated_hours, is_liquid_damaged, is_power_on, created_at ),
      repair_quotations!repair_quotations_ticket_id_fkey (
        id, quote_number, status, gst_rate_bps, subtotal_paise, tax_paise, total_paise, created_at,
        repair_quotation_items ( id, item_type, description, quantity, unit_price_paise, line_total_paise )
      ),
      repair_jobs ( id, status, bench_notes, qc_notes, submitted_qc_at, qc_reviewed_at ),
      part_usage (
        id, spare_part_id, quantity, unit_selling_paise, status, created_at,
        spare_parts ( id, part_sku, name, on_hand_qty )
      ),
      repair_status_history ( id, from_status, to_status, actor_role, note, created_at ),
      warranties ( warranty_number, status, ends_at )
    `
    )
    .order("booked_at", { ascending: false })
    .limit(60);

  let partsQuery = supabase
    .from("spare_parts")
    .select(
      "id, branch_id, part_sku, name, compatible_models, on_hand_qty, reserved_qty, low_stock_threshold, unit_selling_paise, spare_part_costs ( unit_cost_paise )"
    )
    .eq("is_active", true)
    .order("name", { ascending: true });

  let techQuery = supabase
    .from("branch_memberships")
    .select("branch_id, user_id, role, profiles ( id, full_name )")
    .in("role", ["technician", "branch_manager"])
    .eq("is_active", true);

  if (branchFilterId) {
    ticketsQuery = ticketsQuery.eq("branch_id", branchFilterId);
    partsQuery = partsQuery.eq("branch_id", branchFilterId);
    techQuery = techQuery.eq("branch_id", branchFilterId);
  }

  const [{ data: tickets }, { data: spareParts }, { data: techs }, { data: branches }, { data: issues }] =
    await Promise.all([
      ticketsQuery,
      partsQuery,
      techQuery,
      supabase.from("branches").select("id, code, name").eq("is_active", true).order("name"),
      supabase
        .from("repair_issue_catalog")
        .select("id, title")
        .eq("is_active", true)
        .order("sort_order"),
    ]);

  return {
    tickets: tickets ?? [],
    spareParts: spareParts ?? [],
    technicians: (techs ?? []).map((t) => {
      const prof = Array.isArray(t.profiles) ? t.profiles[0] : t.profiles;
      return {
        branchId: t.branch_id,
        userId: t.user_id,
        role: t.role,
        fullName: prof?.full_name ?? `Bench Tech (${t.user_id.slice(0, 6)})`,
      };
    }),
    branches: branches ?? [],
    issues: issues ?? [],
  };
}

/**
 * Strictly technician-scoped query: NEVER touches `customers`, `repair_quotations`,
 * `spare_part_costs`, `payments`, or unassigned tickets.
 */
export async function getTechnicianJobs(branchId?: string | null): Promise<TechnicianJobRow[]> {
  const supabase = await createSupabaseServerClient();

  let query = supabase
    .from("repair_tickets")
    .select(
      `
      id, organization_id, branch_id, repair_code, device_brand, device_model, device_color,
      imei_last4, issue_category, reported_issue, intake_condition_notes, accessories_left,
      status, approved_quotation_id, booked_at, received_at,
      branches ( code, name ),
      diagnostics ( id, findings, recommended_action, estimated_hours, is_liquid_damaged, is_power_on, created_at ),
      repair_jobs ( status, bench_notes, qc_notes ),
      part_usage ( id, spare_part_id, quantity, status, created_at, spare_parts ( part_sku, name ) ),
      repair_photos ( id, photo_stage, storage_path, caption, created_at ),
      repair_status_history ( id, to_status, note, created_at )
    `
    )
    .order("booked_at", { ascending: false })
    .limit(50);

  if (branchId) {
    query = query.eq("branch_id", branchId);
  }

  const { data: rows } = await query;
  if (!rows) return [];

  const result: TechnicianJobRow[] = [];
  for (const r of rows) {
    const branch = Array.isArray(r.branches) ? r.branches[0] : r.branches;
    const job = Array.isArray(r.repair_jobs) ? r.repair_jobs[0] : r.repair_jobs;

    const photoItems = await Promise.all(
      (r.repair_photos ?? []).map(async (p) => {
        const { data: signed } = await supabase.storage
          .from("private-operations")
          .createSignedUrl(p.storage_path, 300);
        return {
          id: p.id,
          photoStage: p.photo_stage,
          caption: p.caption,
          signedUrl: signed?.signedUrl ?? null,
          createdAt: p.created_at,
        };
      })
    );

    result.push({
      id: r.id,
      organizationId: r.organization_id,
      branchId: r.branch_id,
      branchCode: branch?.code ?? "",
      branchName: branch?.name ?? "Branch",
      repairCode: r.repair_code,
      deviceBrand: r.device_brand,
      deviceModel: r.device_model,
      deviceColor: r.device_color,
      imeiLast4: r.imei_last4,
      issueCategory: r.issue_category,
      reportedIssue: r.reported_issue,
      intakeConditionNotes: r.intake_condition_notes,
      accessoriesLeft: Array.isArray(r.accessories_left)
        ? r.accessories_left.filter((x): x is string => typeof x === "string")
        : [],
      status: r.status as RepairStatus,
      hasApprovedQuote: Boolean(r.approved_quotation_id),
      jobStatus: job?.status ?? "queued",
      benchNotes: job?.bench_notes ?? null,
      qcNotes: job?.qc_notes ?? null,
      bookedAt: r.booked_at,
      receivedAt: r.received_at,
      diagnostics: (r.diagnostics ?? []).map((d) => ({
        id: d.id,
        findings: d.findings,
        recommendedAction: d.recommended_action,
        estimatedHours: Number(d.estimated_hours),
        isLiquidDamaged: Boolean(d.is_liquid_damaged),
        isPowerOn: Boolean(d.is_power_on),
        createdAt: d.created_at,
      })),
      partUsages: (r.part_usage ?? []).map((pu) => {
        const sp = Array.isArray(pu.spare_parts) ? pu.spare_parts[0] : pu.spare_parts;
        return {
          id: pu.id,
          sparePartId: pu.spare_part_id,
          partSku: sp?.part_sku ?? "",
          partName: sp?.name ?? "Spare Part",
          quantity: pu.quantity,
          status: pu.status,
          createdAt: pu.created_at,
        };
      }),
      photos: photoItems,
      history: (r.repair_status_history ?? [])
        .slice()
        .sort((a, b) => a.id - b.id)
        .map((h) => ({
          id: h.id,
          toStatus: h.to_status as RepairStatus,
          note: h.note,
          createdAt: h.created_at,
        })),
    });
  }

  return result;
}

export async function getTechnicianSingleJob(ticketId: string): Promise<{
  job: TechnicianJobRow | null;
  branchParts: { id: string; partSku: string; name: string; compatibleModels: string | null; availableQty: number }[];
}> {
  const jobs = await getTechnicianJobs();
  const job = jobs.find((j) => j.id === ticketId) ?? null;
  if (!job) {
    return { job: null, branchParts: [] };
  }

  const supabase = await createSupabaseServerClient();
  const { data: parts } = await supabase
    .from("spare_parts")
    .select("id, part_sku, name, compatible_models, on_hand_qty, reserved_qty")
    .eq("branch_id", job.branchId)
    .eq("is_active", true)
    .order("name");

  return {
    job,
    branchParts: (parts ?? []).map((p) => ({
      id: p.id,
      partSku: p.part_sku,
      name: p.name,
      compatibleModels: p.compatible_models,
      availableQty: Math.max(0, p.on_hand_qty - p.reserved_qty),
    })),
  };
}
