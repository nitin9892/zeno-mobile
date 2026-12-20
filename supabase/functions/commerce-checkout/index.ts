import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-customer-jwt",
};

const ALLOWED_PROOF_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const MAX_PROOF_BYTES = 4 * 1024 * 1024;

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function generateSecureToken(): string {
  const buf = new Uint8Array(24);
  crypto.getRandomValues(buf);
  return Array.from(buf)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function extractClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for") ?? req.headers.get("cf-connecting-ip") ?? "";
  return (fwd.split(",")[0] ?? "unknown").trim().slice(0, 64) || "unknown";
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: "Supabase runtime secrets unavailable" }, 500);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const contentType = req.headers.get("content-type") ?? "";
  let body: Record<string, unknown> = {};
  let proofFile: File | null = null;

  if (contentType.includes("multipart/form-data")) {
    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      return jsonResponse({ error: "Invalid multipart form data" }, 400);
    }

    const rawPayload = formData.get("payload");
    if (typeof rawPayload !== "string") {
      return jsonResponse({ error: "Missing checkout payload field" }, 400);
    }
    try {
      body = JSON.parse(rawPayload) as Record<string, unknown>;
    } catch {
      return jsonResponse({ error: "Invalid JSON inside checkout payload" }, 400);
    }

    const maybeFile = formData.get("paymentScreenshot");
    if (maybeFile instanceof File && maybeFile.size > 0) {
      if (!ALLOWED_PROOF_MIME[maybeFile.type]) {
        return jsonResponse(
          { error: "Only JPG, PNG, or WebP payment screenshots are allowed" },
          400
        );
      }
      if (maybeFile.size > MAX_PROOF_BYTES) {
        return jsonResponse({ error: "Payment screenshot must be 4 MB or smaller" }, 400);
      }
      proofFile = maybeFile;
    }
  } else {
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      return jsonResponse({ error: "Invalid JSON body" }, 400);
    }
  }

  const action = typeof body.action === "string" ? body.action : "place_order";
  const clientIp = extractClientIp(req);
  const maxHits = action === "lookup_order" ? 30 : 10;
  const { data: rl } = await adminClient.rpc("consume_edge_rate_limit", {
    p_bucket_key: `commerce:${action}:${clientIp}`,
    p_max_hits: maxHits,
    p_window_seconds: 60,
  });
  if (rl && typeof rl === "object" && (rl as { allowed?: boolean }).allowed === false) {
    return jsonResponse(
      { error: "Too many requests. Please wait a minute and retry." },
      429
    );
  }

  if (action === "lookup_order") {
    const orderNumber =
      typeof body.orderNumber === "string" ? body.orderNumber.trim().toUpperCase() : "";
    const trackingToken =
      typeof body.trackingToken === "string" ? body.trackingToken.trim() : "";

    if (!orderNumber || trackingToken.length < 16) {
      return jsonResponse({ error: "Valid order number and tracking token required" }, 400);
    }

    const tokenHash = await sha256Hex(trackingToken);

    const { data: order, error } = await adminClient
      .from("orders")
      .select(
        `
        id, order_number, fulfillment_type, status, payment_status, payment_method,
        courier_name, tracking_awb, subtotal_paise, discount_paise, tax_paise,
        shipping_paise, total_paise, surprise_gift_included, surprise_gift_note,
        placed_at, fulfilled_at,
        branches ( code, name, city ),
        payments ( id, method, status, provider, provider_ref, payment_proof_path, amount_paise ),
        order_items (
          id, title_snapshot, sku_snapshot, quantity, unit_price_paise,
          taxable_paise, gst_paise, gst_rate_bps, line_total_paise, warranty_months
        )
      `
      )
      .eq("order_number", orderNumber)
      .eq("tracking_token_hash", tokenHash)
      .maybeSingle();

    if (error) {
      return jsonResponse({ error: error.message }, 500);
    }
    if (!order) {
      return jsonResponse({ error: "Order receipt not found or token expired" }, 404);
    }

    return jsonResponse({ order });
  }

  if (action === "place_order") {
    let verifiedProfileId: string | null = null;
    const customerJwt = req.headers.get("x-customer-jwt")?.trim();
    if (customerJwt && anonKey) {
      const authClient = createClient(supabaseUrl, anonKey, {
        global: { headers: { Authorization: `Bearer ${customerJwt}` } },
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data: userData } = await authClient.auth.getUser();
      if (userData?.user?.id) {
        verifiedProfileId = userData.user.id;
      }
    }

    let uploadedProofPath: string | null = null;
    const branchUuid = typeof body.branchId === "string" ? body.branchId.trim() : "";
    if (proofFile) {
      if (!/^[0-9a-fA-F-]{36}$/.test(branchUuid)) {
        return jsonResponse({ error: "Valid branch selection required before uploading screenshot" }, 400);
      }
      const ext = ALLOWED_PROOF_MIME[proofFile.type] ?? "jpg";
      const filePath = `payment-proofs/${branchUuid}/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await adminClient.storage
        .from("private-operations")
        .upload(filePath, await proofFile.arrayBuffer(), {
          contentType: proofFile.type,
          upsert: false,
        });
      if (upErr) {
        return jsonResponse({ error: `Screenshot upload failed: ${upErr.message}` }, 400);
      }
      uploadedProofPath = filePath;
    }

    const rawToken = generateSecureToken();
    const tokenHash = await sha256Hex(rawToken);

    const { data, error } = await adminClient.rpc("place_online_order_service", {
      p_branch_id: body.branchId,
      p_fulfillment_type: body.fulfillmentType,
      p_payment_method: body.paymentMethod,
      p_customer_name: body.customerName,
      p_customer_phone: body.customerPhone,
      p_customer_email: body.customerEmail ?? "",
      p_profile_id: verifiedProfileId,
      p_shipping_address: body.shippingAddress ?? null,
      p_items: body.items ?? [],
      p_tracking_token_hash: tokenHash,
      p_notes: body.notes ?? null,
      p_order_prefix: typeof body.orderPrefix === "string" ? body.orderPrefix : "ORD",
      p_payment_ref: typeof body.paymentRef === "string" ? body.paymentRef : null,
      p_payment_proof_path: uploadedProofPath,
    });

    if (error) {
      if (uploadedProofPath) {
        await adminClient.storage.from("private-operations").remove([uploadedProofPath]);
      }
      return jsonResponse({ error: error.message }, 400);
    }

    const result = (data ?? {}) as Record<string, unknown>;
    return jsonResponse(
      {
        orderId: result.order_id,
        orderNumber: result.order_number,
        trackingToken: rawToken,
        subtotalPaise: result.subtotal_paise,
        taxPaise: result.tax_paise,
        shippingPaise: result.shipping_paise,
        totalPaise: result.total_paise,
        itemCount: result.item_count,
        branchName: result.branch_name,
        branchCity: result.branch_city,
        paymentRef: result.payment_ref ?? null,
        surpriseGiftIncluded: Boolean(result.surprise_gift_included),
        surpriseGiftNote: result.surprise_gift_note ?? null,
      },
      201
    );
  }

  return jsonResponse({ error: `Unsupported action: ${action}` }, 400);
});
