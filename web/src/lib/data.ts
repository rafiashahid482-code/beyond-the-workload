import "server-only";
import { dbConfigured } from "./env";
import { serviceClient } from "./supabase-server";
import type { ResponseRow } from "./survey";

export const TABLE = "survey_responses";
const COLUMNS =
  "department,department_detail,academic_year,stress,class_hours,study_hours,work_hours,responsibility_categories,responsibilities,task_switching,deadline_worry,planning_minutes,sleep_hours,biggest_source";

/** Valid v4 study responses only: flagged, excluded and test records are left out. */
export async function getResponses(): Promise<ResponseRow[] | null> {
  if (!dbConfigured()) return null;
  const db = serviceClient();
  const all: ResponseRow[] = [];
  const page = 1000;
  for (let from = 0; ; from += page) {
    const { data, error } = await db.from(TABLE).select(COLUMNS).eq("status", "valid").eq("is_test", false).eq("survey_version", "v4").order("created_at").range(from, from + page - 1);
    if (error) throw new Error(`Could not load responses: ${error.message}`);
    for (const r of data ?? []) all.push({ ...r, class_hours: Number(r.class_hours), study_hours: Number(r.study_hours), work_hours: Number(r.work_hours), sleep_hours: Number(r.sleep_hours), responsibility_categories: r.responsibility_categories ?? [] } as ResponseRow);
    if (!data || data.length < page) break;
  }
  return all;
}
