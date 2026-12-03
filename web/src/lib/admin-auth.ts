import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { env, dbConfigured } from "./env";
import { serviceClient } from "./supabase-server";

/** Returns the signed-in researcher's email if they are on the admin allow-list. */
export async function requireAdmin(): Promise<string | null> {
  if (!dbConfigured() || !env.supabaseAnonKey) return null;
  const store = cookies();
  const supabase = createServerClient(env.supabaseUrl, env.supabaseAnonKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: () => {},
    },
  });
  const { data } = await supabase.auth.getUser();
  const email = data.user?.email?.toLowerCase();
  if (!email) return null;
  const { data: row } = await serviceClient().from("admin_users").select("email").eq("email", email).maybeSingle();
  return row ? email : null;
}
