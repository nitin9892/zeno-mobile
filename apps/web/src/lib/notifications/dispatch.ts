import "server-only";

import type { Json } from "@platform/types";
import {
  sendExternalNotification,
  type MessagingChannel,
} from "@/lib/integrations/messaging";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type NotificationChannel = "in_app" | MessagingChannel;

export interface DispatchNotificationInput {
  organizationId: string;
  branchId?: string | null;
  profileId?: string | null;
  customerId?: string | null;
  recipientContact?: string | null;
  channel?: NotificationChannel;
  eventType: string;
  title: string;
  body: string;
  metadata?: Record<string, string | number | boolean | null>;
}

/**
 * Checks whether an external delivery adapter is configured via server env vars.
 * External channels fail safe to `'skipped_no_provider'` unless live credentials exist.
 */
export function resolveNotificationChannelStatus(
  channel: NotificationChannel
): "delivered" | "queued" | "skipped_no_provider" {
  if (channel === "in_app") return "delivered";
  if (channel === "email") {
    return process.env.RESEND_API_KEY && process.env.EMAIL_FROM_ADDRESS
      ? "queued"
      : "skipped_no_provider";
  }
  if (channel === "sms") {
    return process.env.SMS_PROVIDER_API_KEY && process.env.SMS_PROVIDER_WEBHOOK_URL
      ? "queued"
      : "skipped_no_provider";
  }
  return process.env.WHATSAPP_API_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
    ? "queued"
    : "skipped_no_provider";
}

export async function dispatchNotification(
  input: DispatchNotificationInput
): Promise<{ ok: boolean; deliveryStatus: string; error?: string }> {
  const channel = input.channel ?? "in_app";
  let deliveryStatus = resolveNotificationChannelStatus(channel);

  if (channel !== "in_app" && input.recipientContact && deliveryStatus === "queued") {
    const ext = await sendExternalNotification({
      channel,
      recipient: input.recipientContact,
      subject: input.title,
      body: input.body,
    });
    if (ext.status === "delivered") {
      deliveryStatus = "delivered";
    }
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("notifications").insert({
    organization_id: input.organizationId,
    branch_id: input.branchId ?? null,
    profile_id: input.profileId ?? null,
    customer_id: input.customerId ?? null,
    channel,
    event_type: input.eventType,
    title: input.title,
    body: input.body,
    metadata: (input.metadata ?? {}) as NonNullable<Json>,
    delivery_status: deliveryStatus,
  });

  if (error) {
    return { ok: false, deliveryStatus, error: error.message };
  }

  return { ok: true, deliveryStatus };
}
