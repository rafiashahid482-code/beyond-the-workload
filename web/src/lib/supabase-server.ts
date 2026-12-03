import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env } from "./env";

/** Service-role client. Bypasses RLS — server use only. */
export function serviceClient() {
  return createClient(env.supabaseUrl, env.serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    // Always read fresh data; never let Next.js cache database responses.
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
}
