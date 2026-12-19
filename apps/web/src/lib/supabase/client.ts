import { createBrowserClient } from "@supabase/ssr";
import { getPublicEnv } from "@/lib/env";

export function createSupabaseBrowserClient() {
  const { supabaseUrl, supabaseKey } = getPublicEnv();
  return createBrowserClient(supabaseUrl, supabaseKey);
}
