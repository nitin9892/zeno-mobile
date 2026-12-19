import { NextResponse } from "next/server";
import { getPublicEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const { supabaseUrl, supabaseKey } = getPublicEnv();
  const contentType = request.headers.get("content-type") ?? "";

  if (!contentType.includes("multipart/form-data")) {
    return NextResponse.json(
      { error: "Expected multipart/form-data for exchange submission" },
      { status: 400 }
    );
  }

  let inboundForm: FormData;
  try {
    inboundForm = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form payload" }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  const { data: claims } = await supabase.auth.getClaims();
  let customerJwt: string | undefined;
  if (claims?.claims?.sub) {
    const { data: sessionData } = await supabase.auth.getSession();
    customerJwt = sessionData.session?.access_token;
  }

  const headers: Record<string, string> = {
    apikey: supabaseKey,
    Authorization: `Bearer ${supabaseKey}`,
  };
  if (customerJwt) {
    headers["x-customer-jwt"] = customerJwt;
  }

  try {
    const upstream = await fetch(`${supabaseUrl}/functions/v1/exchange-portal`, {
      method: "POST",
      headers,
      body: inboundForm,
      cache: "no-store",
    });

    const data = (await upstream.json()) as Record<string, unknown>;
    return NextResponse.json(data, { status: upstream.status });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to reach exchange service" },
      { status: 502 }
    );
  }
}
