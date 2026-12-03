import { serviceClient } from "@/lib/supabase-server";
import { TABLE } from "@/lib/data";
import { adminOr401 } from "../guard";

export const dynamic = "force-dynamic";

/** Research-team export. Behind researcher sign-in, so individual responses are never public. */
const CSV_COLS = ["response_id", "submitted_date", "survey_version", "department", "department_detail", "academic_year", "stress", "classification", "class_hours", "study_hours", "work_hours", "responsibility_categories", "responsibilities", "task_switching", "deadline_worry", "planning_minutes", "sleep_hours", "biggest_source", "status", "flag_reason", "is_test"];
const esc = (v: unknown) => {
  const s = v === null || v === undefined ? "" : String(v);
  // Neutralize spreadsheet formulas in free-text fields.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export async function GET(req: Request) {
  const { email, res } = await adminOr401();
  if (res) return res;
  const url = new URL(req.url);
  const format = url.searchParams.get("format") ?? "csv";
  const stamp = new Date().toISOString().slice(0, 10);
  const db = serviceClient();
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; ; from += 1000) {
    let q = db.from(TABLE).select("*").order("created_at").range(from, from + 999);
    // Default export = the study dataset: valid, non-test responses. include=all adds everything with its status.
    if (format === "csv" && url.searchParams.get("include") !== "all") q = q.eq("status", "valid").eq("is_test", false).eq("survey_version", "v4");
    const { data, error } = await q;
    if (error) return new Response(`Export failed: ${error.message}`, { status: 500 });
    rows.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  if (format === "backup") {
    const body = JSON.stringify({ exported_at: new Date().toISOString(), exported_by: email, table: TABLE, survey_responses: rows }, null, 2);
    return new Response(body, { headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="btw-backup-${stamp}.json"` } });
  }
  const lines = [CSV_COLS.join(",")];
  for (const r of rows) {
    const row = { ...r, response_id: r.id, submitted_date: String(r.created_at).slice(0, 10), responsibility_categories: Array.isArray(r.responsibility_categories) ? (r.responsibility_categories as string[]).join(";") : "" } as Record<string, unknown>;
    lines.push(CSV_COLS.map((c) => esc(row[c])).join(","));
  }
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="btw-survey-responses-${stamp}.csv"` } });
}
