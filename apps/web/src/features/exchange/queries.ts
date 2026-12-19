import "server-only";

import { getPublicEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  ExchangeAdmitVariantOption,
  ExchangeBranchOption,
  ExchangeStatus,
  ExchangeValuationDTO,
  StaffExchangeRequestDTO,
  StaffWarrantyClaimDTO,
  TrackedExchangeDTO,
  WarrantyClaimStatus,
} from "./types";

export async function getBuybackBranches(): Promise<ExchangeBranchOption[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("storefront_branches_v")
    .select("id, code, name, city")
    .eq("supports_buyback", true)
    .order("name");

  return (data ?? [])
    .filter((b): b is { id: string; code: string; name: string; city: string } =>
      Boolean(b.id && b.code && b.name && b.city)
    )
    .map((b) => ({ id: b.id, code: b.code, name: b.name, city: b.city }));
}

export async function lookupTrackedExchange(
  exchangeCode: string,
  phone: string
): Promise<{ error?: string; request?: TrackedExchangeDTO }> {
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
        action: "lookup_exchange",
        exchangeCode: exchangeCode.trim().toUpperCase(),
        phone,
      }),
      cache: "no-store",
    });

    const data = (await res.json()) as {
      error?: string;
      request?: {
        id: string;
        exchange_code: string;
        device_brand: string;
        device_model: string;
        storage_label: string;
        device_age_months: number;
        declared_condition: string;
        defects_summary: string | null;
        repair_history: string | null;
        expected_price_paise: number | null;
        status: ExchangeStatus;
        submitted_at: string;
        completed_at: string | null;
        branches?:
          | { code: string; name: string; city: string }
          | Array<{ code: string; name: string; city: string }>
          | null;
        exchange_valuations?: Array<{
          id: string;
          inspection_grade: "A+" | "A" | "B" | "C";
          battery_verified: boolean;
          battery_pct: number | null;
          screen_condition: string;
          body_condition: string;
          defects_found: string | null;
          inspector_notes: string | null;
          offered_amount_paise: number;
          status: "offered" | "accepted" | "declined" | "superseded";
          customer_responded_at: string | null;
          created_at: string;
        }>;
      };
      photoUrls?: string[];
    };

    if (!res.ok || !data.request) {
      return { error: data.error ?? "Exchange request could not be verified." };
    }

    const r = data.request;
    const br = Array.isArray(r.branches) ? r.branches[0] : r.branches;
    const valuations: ExchangeValuationDTO[] = (r.exchange_valuations ?? [])
      .slice()
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .map((v) => ({
        id: v.id,
        inspectionGrade: v.inspection_grade,
        batteryVerified: v.battery_verified,
        batteryPct: v.battery_pct,
        screenCondition: v.screen_condition,
        bodyCondition: v.body_condition,
        defectsFound: v.defects_found,
        inspectorNotes: v.inspector_notes,
        offeredAmountPaise: v.offered_amount_paise,
        status: v.status,
        customerRespondedAt: v.customer_responded_at,
        createdAt: v.created_at,
      }));

    return {
      request: {
        id: r.id,
        exchangeCode: r.exchange_code,
        deviceBrand: r.device_brand,
        deviceModel: r.device_model,
        storageLabel: r.storage_label,
        deviceAgeMonths: r.device_age_months,
        declaredCondition: r.declared_condition,
        defectsSummary: r.defects_summary,
        repairHistory: r.repair_history,
        expectedPricePaise: r.expected_price_paise,
        status: r.status,
        submittedAt: r.submitted_at,
        completedAt: r.completed_at,
        branchName: br?.name ?? "Branch",
        branchCode: br?.code ?? "",
        branchCity: br?.city ?? "",
        photoUrls: data.photoUrls ?? [],
        valuations,
      },
    };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Network error checking exchange" };
  }
}

export async function getStaffExchangeAndWarrantyDesk(branchId: string | null): Promise<{
  requests: StaffExchangeRequestDTO[];
  variants: ExchangeAdmitVariantOption[];
  claims: StaffWarrantyClaimDTO[];
}> {
  const supabase = await createSupabaseServerClient();

  let reqQuery = supabase
    .from("exchange_requests")
    .select(
      `
      id, branch_id, exchange_code, device_brand, device_model, storage_label,
      device_age_months, declared_condition, defects_summary, repair_history,
      expected_price_paise, photo_paths, status, admitted_device_unit_id,
      submitted_at, completed_at,
      branches ( code, name, city ),
      customers ( full_name, phone, email ),
      exchange_valuations (
        id, inspection_grade, battery_verified, battery_pct,
        screen_condition, body_condition, defects_found, inspector_notes,
        offered_amount_paise, status, customer_responded_at, created_at
      )
    `
    )
    .order("submitted_at", { ascending: false })
    .limit(50);

  if (branchId) {
    reqQuery = reqQuery.eq("branch_id", branchId);
  }

  let claimsQuery = supabase
    .from("warranty_claims")
    .select(
      `
      id, claim_code, branch_id, warranty_id, issue_description,
      status, resolution_notes, submitted_at, resolved_at,
      warranties ( warranty_number, device_label, imei_last4, ends_at ),
      customers ( full_name, phone ),
      branches ( code, name )
    `
    )
    .order("submitted_at", { ascending: false })
    .limit(50);

  if (branchId) {
    claimsQuery = claimsQuery.eq("branch_id", branchId);
  }

  const [{ data: reqRows }, { data: variantsRaw }, { data: claimsRaw }] = await Promise.all([
    reqQuery,
    supabase
      .from("product_variants")
      .select("id, sku, title, condition_type, selling_price_paise, products!inner(name, brands(name))")
      .eq("is_active", true)
      .order("title")
      .limit(200),
    claimsQuery,
  ]);

  const rawPhotoPaths = new Set<string>();
  for (const r of reqRows ?? []) {
    if (Array.isArray(r.photo_paths)) {
      for (const p of r.photo_paths) {
        if (typeof p === "string") rawPhotoPaths.add(p);
      }
    }
  }

  const signedMap = new Map<string, string>();
  if (rawPhotoPaths.size > 0) {
    const pathList = Array.from(rawPhotoPaths);
    const { data: signed } = await supabase.storage
      .from("private-operations")
      .createSignedUrls(pathList, 900);
    (signed ?? []).forEach((item, idx) => {
      const path = pathList[idx];
      if (path && item.signedUrl) {
        signedMap.set(path, item.signedUrl);
      }
    });
  }

  const requests: StaffExchangeRequestDTO[] = (reqRows ?? []).map((r) => {
    const br = Array.isArray(r.branches) ? r.branches[0] : r.branches;
    const cust = Array.isArray(r.customers) ? r.customers[0] : r.customers;
    const photoUrls = Array.isArray(r.photo_paths)
      ? r.photo_paths
          .filter((p): p is string => typeof p === "string")
          .map((p) => signedMap.get(p))
          .filter((u): u is string => Boolean(u))
      : [];

    const valuations: ExchangeValuationDTO[] = (r.exchange_valuations ?? [])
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
      id: r.id,
      branchId: r.branch_id,
      exchangeCode: r.exchange_code,
      deviceBrand: r.device_brand,
      deviceModel: r.device_model,
      storageLabel: r.storage_label,
      deviceAgeMonths: r.device_age_months,
      declaredCondition: r.declared_condition,
      defectsSummary: r.defects_summary,
      repairHistory: r.repair_history,
      expectedPricePaise: r.expected_price_paise,
      status: r.status as ExchangeStatus,
      admittedDeviceUnitId: r.admitted_device_unit_id,
      submittedAt: r.submitted_at,
      completedAt: r.completed_at,
      branchCode: br?.code ?? "",
      branchName: br?.name ?? "Branch",
      branchCity: br?.city ?? "",
      customerName: cust?.full_name ?? "Customer",
      customerPhone: cust?.phone ?? "—",
      customerEmail: cust?.email ?? null,
      photoUrls,
      valuations,
    };
  });

  const variants: ExchangeAdmitVariantOption[] = (variantsRaw ?? [])
    .map((v) => {
      const prod = Array.isArray(v.products) ? v.products[0] : v.products;
      const brand = prod?.brands ? (Array.isArray(prod.brands) ? prod.brands[0] : prod.brands) : null;
      return {
        id: v.id,
        sku: v.sku,
        title: v.title,
        productName: prod?.name ?? "Model",
        brandName: brand?.name ?? null,
        conditionType: v.condition_type as "new" | "pre_owned" | "refurbished",
        sellingPricePaise: v.selling_price_paise,
      };
    })
    .sort((a, b) => {
      const aRank = a.conditionType === "new" ? 1 : 0;
      const bRank = b.conditionType === "new" ? 1 : 0;
      if (aRank !== bRank) return aRank - bRank;
      return a.productName.localeCompare(b.productName);
    });

  const claims: StaffWarrantyClaimDTO[] = (claimsRaw ?? []).map((c) => {
    const w = Array.isArray(c.warranties) ? c.warranties[0] : c.warranties;
    const cust = Array.isArray(c.customers) ? c.customers[0] : c.customers;
    const br = Array.isArray(c.branches) ? c.branches[0] : c.branches;
    return {
      id: c.id,
      claimCode: c.claim_code,
      warrantyId: c.warranty_id,
      warrantyNumber: w?.warranty_number ?? "—",
      deviceLabel: w?.device_label ?? "Device",
      imeiLast4: w?.imei_last4 ?? null,
      warrantyEndsAt: w?.ends_at ?? c.submitted_at,
      branchId: c.branch_id,
      branchCode: br?.code ?? "",
      branchName: br?.name ?? "Branch",
      customerName: cust?.full_name ?? "Customer",
      customerPhone: cust?.phone ?? "—",
      issueDescription: c.issue_description,
      status: c.status as WarrantyClaimStatus,
      resolutionNotes: c.resolution_notes,
      submittedAt: c.submitted_at,
      resolvedAt: c.resolved_at,
    };
  });

  return { requests, variants, claims };
}
