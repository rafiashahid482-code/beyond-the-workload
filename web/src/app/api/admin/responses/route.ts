import { NextResponse } from "next/server";
import { z } from "zod";
import { serviceClient } from "@/lib/supabase-server";
import { TABLE } from "@/lib/data";
import { adminOr401 } from "../guard";

export const dynamic = "force-dynamic";
const COLS = "id,created_at,survey_version,is_test,department,department_detail,academic_year,stress,class_hours,study_hours,work_hours,responsibility_categories,responsibilities,task_switching,deadline_worry,planning_minutes,sleep_hours,biggest_source,classification,completion_seconds,status,flag_reason,admin_note";

export async function GET(req: Request) {
  const { res } = await adminOr401();
  if (res) return res;
  const url = new URL(req.url);
  const status = url.searchParams.get("status");
  const id = url.searchParams.get("id");
  const page = Math.max(0, Number(url.searchParams.get("page") ?? 0));
  const db = serviceClient();
  let q = db.from(TABLE).select(COLS, { count: "exact" }).order("created_at", { ascending: false }).range(page * 50, page * 50 + 49);
  if (status && ["valid", "flagged", "excluded"].includes(status)) q = q.eq("status", status).eq("is_test", false);
  if (status === "test") q = q.eq("is_test", true);
  if (id) {
    if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ error: "That is not a valid response ID." }, { status: 400 });
    q = q.eq("id", id);
  }
  const { data, error, count } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const { data: all } = await db.from(TABLE).select("status,is_test");
  const summary = { valid: 0, flagged: 0, excluded: 0, test: 0 };
  for (const r of all ?? []) { if (r.is_test) summary.test++; else summary[r.status as "valid" | "flagged" | "excluded"]++; }
  return NextResponse.json({ rows: data, count, page, summary });
}

const patchSchema = z.object({ id: z.string().uuid(), status: z.enum(["valid", "flagged", "excluded"]).optional(), is_test: z.boolean().optional(), admin_note: z.string().max(500).optional() });

export async function PATCH(req: Request) {
  const { res } = await adminOr401();
  if (res) return res;
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid update." }, { status: 400 });
  const { id, ...update } = parsed.data;
  const { error } = await serviceClient().from(TABLE).update(update).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
