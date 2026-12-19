import "server-only";

export type MessagingChannel = "email" | "sms" | "whatsapp";

export interface MessagingDispatchResult {
  channel: MessagingChannel;
  status: "delivered" | "skipped_no_provider" | "failed";
  providerId?: string;
  error?: string;
}

export async function sendExternalNotification(input: {
  channel: MessagingChannel;
  recipient: string;
  subject: string;
  body: string;
}): Promise<MessagingDispatchResult> {
  if (!input.recipient.trim()) {
    return { channel: input.channel, status: "failed", error: "Missing recipient contact" };
  }

  if (input.channel === "email") {
    const apiKey = process.env.RESEND_API_KEY?.trim();
    const from = process.env.EMAIL_FROM_ADDRESS?.trim();
    if (!apiKey || !from) {
      return { channel: "email", status: "skipped_no_provider" };
    }
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [input.recipient.trim()],
          subject: input.subject,
          text: input.body,
        }),
        cache: "no-store",
      });
      const json = (await res.json()) as { id?: string; message?: string };
      if (!res.ok) {
        return { channel: "email", status: "failed", error: json.message ?? `HTTP ${res.status}` };
      }
      return { channel: "email", status: "delivered", providerId: json.id };
    } catch (err) {
      return {
        channel: "email",
        status: "failed",
        error: err instanceof Error ? err.message : "Email dispatch failed",
      };
    }
  }

  if (input.channel === "whatsapp") {
    const token = process.env.WHATSAPP_API_TOKEN?.trim();
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
    if (!token || !phoneNumberId) {
      return { channel: "whatsapp", status: "skipped_no_provider" };
    }
    try {
      const toDigits = input.recipient.replace(/\D/g, "");
      const res = await fetch(
        `https://graph.facebook.com/v20.0/${phoneNumberId}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: toDigits,
            type: "text",
            text: { body: `${input.subject}\n${input.body}`.slice(0, 1024) },
          }),
          cache: "no-store",
        }
      );
      if (!res.ok) {
        return { channel: "whatsapp", status: "failed", error: `HTTP ${res.status}` };
      }
      return { channel: "whatsapp", status: "delivered" };
    } catch (err) {
      return {
        channel: "whatsapp",
        status: "failed",
        error: err instanceof Error ? err.message : "WhatsApp dispatch failed",
      };
    }
  }

  const smsKey = process.env.SMS_PROVIDER_API_KEY?.trim();
  const smsEndpoint = process.env.SMS_PROVIDER_WEBHOOK_URL?.trim();
  if (!smsKey || !smsEndpoint) {
    return { channel: "sms", status: "skipped_no_provider" };
  }
  try {
    const res = await fetch(smsEndpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${smsKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        to: input.recipient.trim(),
        message: `${input.subject}: ${input.body}`.slice(0, 320),
      }),
      cache: "no-store",
    });
    if (!res.ok) {
      return { channel: "sms", status: "failed", error: `HTTP ${res.status}` };
    }
    return { channel: "sms", status: "delivered" };
  } catch (err) {
    return {
      channel: "sms",
      status: "failed",
      error: err instanceof Error ? err.message : "SMS dispatch failed",
    };
  }
}
