import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-customer-jwt",
};

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function normalizePhone(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const digits = raw.replace(/\D/g, "");
  const ten = digits.length >= 10 ? digits.slice(-10) : digits;
  if (!/^[6-9]\d{9}$/.test(ten)) return null;
  return `+91${ten}`;
}

async function sha256Hex(input: string): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function extractClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for") ?? req.headers.get("cf-connecting-ip") ?? "";
  return (fwd.split(",")[0] ?? "unknown").trim().slice(0, 64) || "unknown";
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: "Supabase runtime secrets missing" }, 500);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: "Invalid JSON payload" }, 400);
  }

  const action = typeof body.action === "string" ? body.action : "lookup_repair";
  const clientIp = extractClientIp(req);
  const maxHits = action === "lookup_repair" ? 30 : 10;
  const { data: rl } = await adminClient.rpc("consume_edge_rate_limit", {
    p_bucket_key: `repairs:${action}:${clientIp}`,
    p_max_hits: maxHits,
    p_window_seconds: 60,
  });
  if (rl && typeof rl === "object" && (rl as { allowed?: boolean }).allowed === false) {
    return jsonResponse(
      { error: "Too many requests. Please wait a minute and retry." },
      429
    );
  }

  if (action === "book_repair") {
    let verifiedProfileId: string | null = null;
    const customerJwt = req.headers.get("x-customer-jwt")?.trim();
    if (customerJwt && anonKey) {
      const authClient = createClient(supabaseUrl, anonKey, {
        global: { headers: { Authorization: `Bearer ${customerJwt}` } },
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data: userData } = await authClient.auth.getUser();
      if (userData?.user?.id) verifiedProfileId = userData.user.id;
    }

    const { data, error } = await adminClient.rpc("book_repair_service", {
      p_branch_id: body.branchId,
      p_customer_name: body.customerName,
      p_customer_phone: body.customerPhone,
      p_customer_email: body.customerEmail ?? "",
      p_profile_id: verifiedProfileId,
      p_device_brand: body.deviceBrand,
      p_device_model: body.deviceModel,
      p_device_color: body.deviceColor ?? null,
      p_imei_last4: body.imeiLast4 ?? null,
      p_issue_category: body.issueCategory,
      p_reported_issue: body.reportedIssue,
      p_customer_notes: body.customerNotes ?? null,
      p_repair_prefix: typeof body.repairPrefix === "string" ? body.repairPrefix : "REP",
    });

    if (error) return jsonResponse({ error: error.message }, 400);
    return jsonResponse({ booking: data }, 201);
  }

  if (action === "lookup_repair") {
    const repairCode = typeof body.repairCode === "string" ? body.repairCode.trim().toUpperCase() : "";
    const normalizedPhone = normalizePhone(body.phone);
    if (!repairCode || !normalizedPhone) {
      return jsonResponse({ error: "Valid Repair ID and 10-digit mobile number required" }, 400);
    }

    const phoneHash = await sha256Hex(normalizedPhone);
    const { data: ticket, error } = await adminClient
      .from("repair_tickets")
      .select(
        `
        id, repair_code, device_brand, device_model, device_color, imei_last4,
        issue_category, reported_issue, intake_condition_notes, accessories_left,
        status, payment_status, booked_at, received_at, diagnosed_at, approved_at,
        qc_passed_at, ready_at, delivered_at,
        branches ( code, name, city ),
        diagnostics ( findings, recommended_action, estimated_hours, is_liquid_damaged, is_power_on, created_at ),
        repair_quotations!repair_quotations_ticket_id_fkey (
          id, quote_number, status, gst_rate_bps, subtotal_paise, tax_paise, total_paise,
          notes, customer_decision_note, decided_at, created_at,
          repair_quotation_items ( id, item_type, description, quantity, unit_price_paise, line_total_paise )
        ),
        repair_status_history ( id, from_status, to_status, actor_role, note, created_at ),
        warranties ( warranty_number, starts_at, ends_at, terms_summary, status )
      `
      )
      .eq("repair_code", repairCode)
      .eq("tracking_phone_hash", phoneHash)
      .maybeSingle();

    if (error) return jsonResponse({ error: error.message }, 500);
    if (!ticket) {
      return jsonResponse({ error: "No repair ticket matched this Repair ID and mobile number" }, 404);
    }

    return jsonResponse({ ticket });
  }

  if (action === "decide_quotation") {
    const normalizedPhone = normalizePhone(body.phone);
    if (!normalizedPhone || typeof body.repairCode !== "string" || typeof body.quotationId !== "string") {
      return jsonResponse({ error: "Valid Repair ID, mobile number, and quotation ID required" }, 400);
    }

    const { data, error } = await adminClient.rpc("decide_repair_quotation_service", {
      p_repair_code: body.repairCode,
      p_phone: normalizedPhone,
      p_quotation_id: body.quotationId,
      p_decision: body.decision,
      p_note: body.note ?? null,
    });

    if (error) return jsonResponse({ error: error.message }, 400);
    return jsonResponse({ result: data });
  }

  return jsonResponse({ error: `Unsupported action: ${action}` }, 400);
});
