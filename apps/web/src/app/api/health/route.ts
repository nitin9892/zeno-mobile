import { NextResponse } from "next/server";
import { getPublicEnv } from "@/lib/env";

export async function GET() {
  try {
    const { supabaseUrl, supabaseKey } = getPublicEnv();
    const res = await fetch(`${supabaseUrl}/auth/v1/health`, {
      headers: {
        apikey: supabaseKey,
      },
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json(
        { ok: false, supabase: "degraded", status: res.status },
        { status: 503 }
      );
    }

    return NextResponse.json({
      ok: true,
      environment: process.env.APP_ENV ?? "unknown",
      supabase: "reachable",
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Health check failed",
      },
      { status: 500 }
    );
  }
}
