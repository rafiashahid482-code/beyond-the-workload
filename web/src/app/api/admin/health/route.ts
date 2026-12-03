import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { serviceClient } from "@/lib/supabase-server";
import { TABLE } from "@/lib/data";
import { adminOr401 } from "../guard";

export const dynamic = "force-dynamic";

/** Research-team check that the site is reading and writing the real database. */
export async function GET() {
  const { res } = await adminOr401();
  if (res) return res;
  const db = serviceClient();
  const started = Date.now();
  const count = async (f: (q: ReturnType<typeof base>) => ReturnType<typeof base>) => (await f(base())).count ?? 0;
  const base = () => db.from(TABLE).select("id", { count: "exact", head: true });
  const probe = await base();
  if (probe.error) return NextResponse.json({ ok: false, host: hostOf(env.supabaseUrl), error: probe.error.message });
  const [total, study, tests, flagged] = await Promise.all([
    count((q) => q),
    count((q) => q.eq("status", "valid").eq("is_test", false).eq("survey_version", "v4")),
    count((q) => q.eq("is_test", true)),
    count((q) => q.eq("status", "flagged").eq("is_test", false)),
  ]);
  const { data: latest } = await db.from(TABLE).select("created_at").order("created_at", { ascending: false }).limit(1);
  const { data: hashes } = await db.from(TABLE).select("client_hash").not("client_hash", "is", null).limit(5000);
  return NextResponse.json({
    ok: true,
    host: hostOf(env.supabaseUrl),
    table: TABLE,
    total, study, tests, flagged,
    browsers: new Set((hashes ?? []).map((h) => h.client_hash)).size,
    latest: latest?.[0]?.created_at ?? null,
    checkedAt: new Date().toISOString(),
    ms: Date.now() - started,
  });
}
const hostOf = (u: string) => { try { return new URL(u).host; } catch { return "not configured"; } };
