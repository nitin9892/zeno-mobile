import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-customer-jwt",
};

const ALLOWED_IMAGE_MIME = new Map<string, string>([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

const MAX_PHOTOS = 4;
const MAX_PHOTO_BYTES = 3 * 1024 * 1024;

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

  const contentType = req.headers.get("content-type") ?? "";
  let body: Record<string, unknown> = {};
  const uploadFiles: File[] = [];

  try {
    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      const payloadRaw = form.get("payload");
      if (typeof payloadRaw === "string") {
        body = JSON.parse(payloadRaw) as Record<string, unknown>;
      }
      for (const entry of form.getAll("photos")) {
        if (entry instanceof File && entry.size > 0) {
          uploadFiles.push(entry);
        }
      }
    } else {
      body = (await req.json()) as Record<string, unknown>;
    }
  } catch {
    return jsonResponse({ error: "Malformed request payload" }, 400);
  }

  const action = typeof body.action === "string" ? body.action : "lookup_exchange";
  const clientIp = extractClientIp(req);
  const maxHits = action === "lookup_exchange" ? 30 : 10;
  const { data: rl } = await adminClient.rpc("consume_edge_rate_limit", {
    p_bucket_key: `exchange:${action}:${clientIp}`,
    p_max_hits: maxHits,
    p_window_seconds: 60,
  });
  if (rl && typeof rl === "object" && (rl as { allowed?: boolean }).allowed === false) {
    return jsonResponse(
      { error: "Too many requests. Please wait a minute and retry." },
      429
    );
  }

  if (action === "submit_exchange") {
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

    const branchId = typeof body.branchId === "string" ? body.branchId : "";
    if (!branchId) return jsonResponse({ error: "Preferred branch is required" }, 400);

    const { data: branch, error: branchErr } = await adminClient
      .from("branches")
      .select("id, organization_id, is_active, supports_buyback")
      .eq("id", branchId)
      .maybeSingle();

    if (branchErr || !branch || !branch.is_active || !branch.supports_buyback) {
      return jsonResponse({ error: "Selected branch does not accept exchange buyback requests" }, 400);
    }

    if (uploadFiles.length > MAX_PHOTOS) {
      return jsonResponse({ error: `Up to ${MAX_PHOTOS} device photographs permitted` }, 400);
    }

    const uploadedPaths: string[] = [];
    const batchId = crypto.randomUUID();
    for (let idx = 0; idx < uploadFiles.length; idx += 1) {
      const file = uploadFiles[idx];
      const ext = ALLOWED_IMAGE_MIME.get(file.type);
      if (!ext) {
        return jsonResponse({ error: "Only JPG, PNG, and WebP photos are supported" }, 400);
      }
      if (file.size > MAX_PHOTO_BYTES) {
        return jsonResponse({ error: "Each device photograph must be 3 MB or smaller" }, 400);
      }
      const path = `${branch.organization_id}/${branch.id}/exchanges/${batchId}/photo_${idx + 1}.${ext}`;
      const bytes = new Uint8Array(await file.arrayBuffer());
      const { error: uploadErr } = await adminClient.storage
        .from("private-operations")
        .upload(path, bytes, { contentType: file.type, upsert: false });

      if (uploadErr) {
        return jsonResponse({ error: `Photo upload failed: ${uploadErr.message}` }, 500);
      }
      uploadedPaths.push(path);
    }

    const { data, error } = await adminClient.rpc("submit_exchange_request_service", {
      p_branch_id: branch.id,
      p_customer_name: body.customerName,
      p_customer_phone: body.customerPhone,
      p_customer_email: body.customerEmail ?? "",
      p_profile_id: verifiedProfileId,
      p_device_brand: body.deviceBrand,
      p_device_model: body.deviceModel,
      p_storage_label: body.storageLabel,
      p_device_age_months: body.deviceAgeMonths,
      p_declared_condition: body.declaredCondition,
      p_defects_summary: body.defectsSummary ?? null,
      p_repair_history: body.repairHistory ?? null,
      p_expected_price_paise: body.expectedPricePaise ?? null,
      p_photo_paths: uploadedPaths,
      p_exchange_prefix: typeof body.exchangePrefix === "string" ? body.exchangePrefix : "EXC",
    });

    if (error) {
      if (uploadedPaths.length > 0) {
        await adminClient.storage.from("private-operations").remove(uploadedPaths);
      }
      return jsonResponse({ error: error.message }, 400);
    }
    return jsonResponse({ submission: data }, 201);
  }

  if (action === "lookup_exchange") {
    const exchangeCode =
      typeof body.exchangeCode === "string" ? body.exchangeCode.trim().toUpperCase() : "";
    const normalizedPhone = normalizePhone(body.phone);
    if (!exchangeCode || !normalizedPhone) {
      return jsonResponse({ error: "Valid Exchange ID and 10-digit mobile number required" }, 400);
    }

    const phoneHash = await sha256Hex(normalizedPhone);
    const { data: requestRow, error } = await adminClient
      .from("exchange_requests")
      .select(
        `
        id, exchange_code, device_brand, device_model, storage_label,
        device_age_months, declared_condition, defects_summary, repair_history,
        expected_price_paise, photo_paths, status, submitted_at, completed_at,
        branches ( code, name, city ),
        exchange_valuations (
          id, inspection_grade, battery_verified, battery_pct,
          screen_condition, body_condition, defects_found, inspector_notes,
          offered_amount_paise, status, customer_responded_at, created_at
        )
      `
      )
      .eq("exchange_code", exchangeCode)
      .eq("tracking_phone_hash", phoneHash)
      .maybeSingle();

    if (error) return jsonResponse({ error: error.message }, 500);
    if (!requestRow) {
      return jsonResponse({ error: "No exchange request matched this ID and phone" }, 404);
    }

    const paths = Array.isArray(requestRow.photo_paths)
      ? requestRow.photo_paths.filter((p): p is string => typeof p === "string")
      : [];
    let photoUrls: string[] = [];
    if (paths.length > 0) {
      const { data: signed } = await adminClient.storage
        .from("private-operations")
        .createSignedUrls(paths, 900);
      photoUrls = (signed ?? [])
        .map((item) => item.signedUrl)
        .filter((url): url is string => Boolean(url));
    }

    return jsonResponse({ request: requestRow, photoUrls });
  }

  if (action === "decide_offer") {
    const normalizedPhone = normalizePhone(body.phone);
    if (
      !normalizedPhone ||
      typeof body.exchangeCode !== "string" ||
      typeof body.valuationId !== "string"
    ) {
      return jsonResponse(
        { error: "Valid Exchange ID, mobile number, and valuation ID required" },
        400
      );
    }

    const { data, error } = await adminClient.rpc("decide_exchange_offer_service", {
      p_exchange_code: body.exchangeCode,
      p_phone: normalizedPhone,
      p_valuation_id: body.valuationId,
      p_decision: body.decision,
    });

    if (error) return jsonResponse({ error: error.message }, 400);
    return jsonResponse({ result: data });
  }

  return jsonResponse({ error: `Unsupported action: ${action}` }, 400);
});
