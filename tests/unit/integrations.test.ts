import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  createRazorpayOrder,
  isRazorpayConfigured,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "../../apps/web/src/lib/integrations/razorpay";
import { resolveNotificationChannelStatus } from "../../apps/web/src/lib/notifications/dispatch";
import {
  decryptIntegrationSecrets,
  encryptIntegrationSecrets,
  maskSecretHint,
} from "../../apps/web/src/lib/integrations/settings-crypto";

describe("Stage 11 Payment & Messaging Integration Security", () => {
  it("fails closed when Razorpay credentials are unset", async () => {
    delete process.env.RAZORPAY_KEY_ID;
    delete process.env.RAZORPAY_KEY_SECRET;
    expect(isRazorpayConfigured()).toBe(false);

    const res = await createRazorpayOrder({ amountPaise: 4999900, receipt: "ORD-TEST-1" });
    expect(res.configured).toBe(false);
    expect(res.ok).toBe(false);
  });

  it("verifies Razorpay payment & webhook HMAC-SHA256 signatures strictly", () => {
    const secret = "test_rzp_secret_1234567890";
    const orderId = "order_ABC123";
    const paymentId = "pay_XYZ987";
    const validSig = createHmac("sha256", secret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    expect(
      verifyRazorpayPaymentSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: validSig,
        secret,
      })
    ).toBe(true);

    expect(
      verifyRazorpayPaymentSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: validSig.replace(/^./, (c) => (c === "a" ? "b" : "a")),
        secret,
      })
    ).toBe(false);

    const rawBody = JSON.stringify({ event: "payment.captured", payload: { amount: 4999900 } });
    const whSecret = "whsec_abcdef123456";
    const whSig = createHmac("sha256", whSecret).update(rawBody).digest("hex");
    expect(verifyRazorpayWebhookSignature(rawBody, whSig, whSecret)).toBe(true);
    expect(verifyRazorpayWebhookSignature(`${rawBody} `, whSig, whSecret)).toBe(false);
    expect(verifyRazorpayWebhookSignature(rawBody, null, whSecret)).toBe(false);
  });

  it("reports skipped_no_provider honestly when external messaging keys are absent", () => {
    delete process.env.RESEND_API_KEY;
    delete process.env.SMS_PROVIDER_API_KEY;
    delete process.env.WHATSAPP_API_TOKEN;
    expect(resolveNotificationChannelStatus("in_app")).toBe("delivered");
    expect(resolveNotificationChannelStatus("email")).toBe("skipped_no_provider");
    expect(resolveNotificationChannelStatus("sms")).toBe("skipped_no_provider");
    expect(resolveNotificationChannelStatus("whatsapp")).toBe("skipped_no_provider");
  });

  it("encrypts and decrypts payment/courier credentials with AES-256-GCM and fails closed without key", () => {
    delete process.env.INTEGRATIONS_ENCRYPTION_KEY;
    delete process.env.TRACKING_TOKEN_SECRET;
    delete process.env.IMEI_HMAC_SECRET;

    expect(() =>
      encryptIntegrationSecrets({ apiSecret: "secret_123456" })
    ).toThrow(/encryption key is missing/i);

    process.env.INTEGRATIONS_ENCRYPTION_KEY = "unit-test-integrations-secret-key-32bytes";
    const cipher = encryptIntegrationSecrets({
      apiTokenOrPassword: "shiprocket_api_pass_9876",
      webhookSecret: "whsec_4321",
    });

    expect(cipher).toMatch(/^v1:[0-9a-f]+:[0-9a-f]+:[0-9a-f]+$/);
    expect(cipher).not.toContain("shiprocket_api_pass_9876");

    const plain = decryptIntegrationSecrets(cipher);
    expect(plain.apiTokenOrPassword).toBe("shiprocket_api_pass_9876");
    expect(plain.webhookSecret).toBe("whsec_4321");
    expect(maskSecretHint("shiprocket_api_pass_9876")).toBe("••••9876");

    delete process.env.INTEGRATIONS_ENCRYPTION_KEY;
  });
});
