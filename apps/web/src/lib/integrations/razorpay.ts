import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

export interface RazorpayOrderCreateResult {
  configured: boolean;
  ok: boolean;
  razorpayOrderId?: string;
  amountPaise?: number;
  currency?: "INR";
  error?: string;
}

export function isRazorpayConfigured(): boolean {
  return Boolean(
    process.env.RAZORPAY_KEY_ID?.trim() && process.env.RAZORPAY_KEY_SECRET?.trim()
  );
}

export function verifyRazorpayPaymentSignature(input: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  secret?: string;
}): boolean {
  const keySecret = (input.secret ?? process.env.RAZORPAY_KEY_SECRET ?? "").trim();
  if (!keySecret || !input.razorpayOrderId || !input.razorpayPaymentId || !input.razorpaySignature) {
    return false;
  }

  const expectedHex = createHmac("sha256", keySecret)
    .update(`${input.razorpayOrderId}|${input.razorpayPaymentId}`)
    .digest("hex");

  const actualBuf = Buffer.from(input.razorpaySignature.trim(), "utf8");
  const expectedBuf = Buffer.from(expectedHex, "utf8");
  return actualBuf.length === expectedBuf.length && timingSafeEqual(actualBuf, expectedBuf);
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret?: string
): boolean {
  const webhookSecret = (secret ?? process.env.RAZORPAY_WEBHOOK_SECRET ?? "").trim();
  if (!webhookSecret || !signatureHeader || !rawBody) {
    return false;
  }

  const expectedHex = createHmac("sha256", webhookSecret).update(rawBody).digest("hex");
  const actualBuf = Buffer.from(signatureHeader.trim(), "utf8");
  const expectedBuf = Buffer.from(expectedHex, "utf8");
  return actualBuf.length === expectedBuf.length && timingSafeEqual(actualBuf, expectedBuf);
}

export async function createRazorpayOrder(input: {
  amountPaise: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<RazorpayOrderCreateResult> {
  if (!Number.isInteger(input.amountPaise) || input.amountPaise <= 0) {
    return { configured: isRazorpayConfigured(), ok: false, error: "Amount must be positive integer paise" };
  }

  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) {
    return {
      configured: false,
      ok: false,
      error: "Razorpay gateway credentials are not configured in server environment.",
    };
  }

  try {
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: input.amountPaise,
        currency: "INR",
        receipt: input.receipt.slice(0, 40),
        notes: input.notes ?? {},
      }),
      cache: "no-store",
    });

    const data = (await res.json()) as { id?: string; amount?: number; error?: { description?: string } };
    if (!res.ok || !data.id) {
      return {
        configured: true,
        ok: false,
        error: data.error?.description ?? `Razorpay HTTP ${res.status}`,
      };
    }

    return {
      configured: true,
      ok: true,
      razorpayOrderId: data.id,
      amountPaise: data.amount ?? input.amountPaise,
      currency: "INR",
    };
  } catch (err) {
    return {
      configured: true,
      ok: false,
      error: err instanceof Error ? err.message : "Network error calling Razorpay",
    };
  }
}

export async function testRazorpayCredentials(input: {
  keyId: string;
  keySecret: string;
}): Promise<{ ok: boolean; status: "valid" | "failed"; message: string }> {
  const keyId = input.keyId.trim();
  const keySecret = input.keySecret.trim();
  if (!keyId || !keySecret) {
    return {
      ok: false,
      status: "failed",
      message: "Provide both Razorpay Key ID and Key Secret.",
    };
  }

  try {
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const res = await fetch("https://api.razorpay.com/v1/orders?count=1", {
      method: "GET",
      headers: { Authorization: `Basic ${auth}` },
      cache: "no-store",
    });
    if (res.ok) {
      return {
        ok: true,
        status: "valid",
        message: "Razorpay Key ID and Key Secret verified against Razorpay Orders API.",
      };
    }
    const json = (await res.json().catch(() => ({}))) as { error?: { description?: string } };
    return {
      ok: false,
      status: "failed",
      message: json.error?.description ?? `Razorpay authentication rejected (HTTP ${res.status}).`,
    };
  } catch (err) {
    return {
      ok: false,
      status: "failed",
      message: err instanceof Error ? `Network error: ${err.message}` : "Failed calling Razorpay API.",
    };
  }
}
