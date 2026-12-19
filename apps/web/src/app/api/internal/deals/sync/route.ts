import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@platform/types";
import { getPublicEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

/**
 * Scheduled reconciliation webhook (secured by CRON_SECRET) backing pg_cron
 * to keep deal statuses in lockstep when deploying via Vercel Schedules.
 */
export async function POST(request: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const auth = request.headers.get("authorization") ?? "";
  if (!cronSecret || auth !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!serviceRoleKey) {
    return NextResponse.json(
      { ok: true, mode: "pg_cron_primary", note: "No service key set in web runtime" },
      { status: 200 }
    );
  }

  const { supabaseUrl } = getPublicEnv();
  const admin = createClient<Database>(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await admin.rpc("sync_daily_deal_statuses");
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, result: data });
}
