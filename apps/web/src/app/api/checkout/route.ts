import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { placeOnlineOrderSchema } from "@platform/validation";
import { clearCartCookie, readCartCookie } from "@/lib/cart/cookie";
import { getPublicEnv } from "@/lib/env";
import { getActiveBrandConfig } from "@/lib/settings/brand";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("multipart/form-data")) {
    return NextResponse.json(
      { error: "Expected multipart/form-data for checkout submission" },
      { status: 400 }
    );
  }

  let inboundForm: FormData;
  try {
    inboundForm = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form payload" }, { status: 400 });
  }

  const rawPayload = inboundForm.get("payload");
  if (typeof rawPayload !== "string") {
    return NextResponse.json({ error: "Missing checkout order details" }, { status: 400 });
  }

  let parsedRaw: unknown;
  try {
    parsedRaw = JSON.parse(rawPayload);
  } catch {
    return NextResponse.json({ error: "Invalid checkout order JSON" }, { status: 400 });
  }

  const screenshotEntry = inboundForm.get("paymentScreenshot");
  const hasScreenshot = screenshotEntry instanceof File && screenshotEntry.size > 0;

  const parsed = placeOnlineOrderSchema.safeParse({
    ...(typeof parsedRaw === "object" && parsedRaw ? parsedRaw : {}),
    hasPaymentProof: hasScreenshot,
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Please complete all required checkout fields." },
      { status: 400 }
    );
  }

  const cart = await readCartCookie();
  if (cart.items.length === 0) {
    return NextResponse.json({ error: "Your shopping cart is empty." }, { status: 400 });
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
  const outboundForm = new FormData();
  outboundForm.append(
    "payload",
    JSON.stringify({
      action: "place_order",
      branchId: parsed.data.branchId,
      fulfillmentType: parsed.data.fulfillmentType,
      paymentMethod: parsed.data.paymentMethod,
      paymentRef: parsed.data.paymentRef || null,
      customerName: parsed.data.customerName,
      customerPhone: parsed.data.customerPhone,
      customerEmail: parsed.data.customerEmail ?? "",
      shippingAddress: parsed.data.shippingAddress ?? null,
      notes: parsed.data.notes ?? null,
      orderPrefix: brand.idPrefixes.order,
      items: cart.items.map((item) => ({
        variant_id: item.variantId,
        device_unit_id: item.deviceUnitId ?? null,
        deal_id: item.dealId ?? null,
        quantity: item.quantity,
      })),
    })
  );
  if (hasScreenshot && screenshotEntry instanceof File) {
    outboundForm.append("paymentScreenshot", screenshotEntry);
  }

  const headers: Record<string, string> = {
    apikey: supabaseKey,
    Authorization: `Bearer ${supabaseKey}`,
  };
  if (customerJwt) {
    headers["x-customer-jwt"] = customerJwt;
  }

  try {
    const upstream = await fetch(`${supabaseUrl}/functions/v1/commerce-checkout`, {
      method: "POST",
      headers,
      body: outboundForm,
      cache: "no-store",
    });

    const data = (await upstream.json()) as {
      error?: string;
      orderNumber?: string;
      trackingToken?: string;
    };

    if (!upstream.ok || !data.orderNumber || !data.trackingToken) {
      return NextResponse.json(
        { error: data.error ?? "Unable to place order right now." },
        { status: upstream.status >= 400 ? upstream.status : 400 }
      );
    }

    await clearCartCookie();
    revalidatePath("/", "layout");
    revalidatePath("/cart");
    revalidatePath("/checkout");
    revalidatePath("/store");
    revalidatePath("/deals");
    revalidatePath("/admin/deals");
    revalidatePath("/staff/orders");
    revalidatePath("/admin/orders");
    revalidatePath("/admin/payments");

    return NextResponse.json(data, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to reach checkout service" },
      { status: 502 }
    );
  }
}
