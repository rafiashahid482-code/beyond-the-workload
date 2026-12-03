import { NextResponse } from "next/server";
import { submissionSchema, MIN_PLAUSIBLE_SECONDS, countCategories } from "@/lib/validation";
import { NO_RESPONSIBILITIES } from "@/lib/survey";
import { classify } from "@/lib/scoring";
import { dbConfigured, env } from "@/lib/env";
import { serviceClient } from "@/lib/supabase-server";
import { TABLE } from "@/lib/data";
import { clientIp, saltedHash } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "The request body must be JSON." }, { status: 400 });
  }
  const parsed = submissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Some answers are missing or out of range. Please go back and check them." }, { status: 400 });
  }
  const s = parsed.data;
  if (!dbConfigured() || !env.hashSalt) {
    return NextResponse.json({ error: "The survey is not accepting responses yet because the database is not connected." }, { status: 503 });
  }

  const db = serviceClient();
  const { data: allowed, error: guardErr } = await db.rpc("guard_submission", { p_key: saltedHash(clientIp(req.headers), "ratelimit"), p_limit: env.dailyLimit });
  if (guardErr) return NextResponse.json({ error: "Your response could not be checked. Please try again in a minute." }, { status: 500 });
  if (!allowed) return NextResponse.json({ error: "Too many submissions from this network today. Please try again tomorrow." }, { status: 429 });

  const clientHash = saltedHash(s.client_token, "client");
  // Repeat submissions from the same browser are flagged. Test records never count against real ones.
  const { count } = await db.from(TABLE).select("id", { count: "exact", head: true }).eq("client_hash", clientHash).eq("is_test", s.is_test);
  let status: "valid" | "flagged" = "valid";
  let flag_reason: string | null = null;
  if ((count ?? 0) > 0) [status, flag_reason] = ["flagged", "repeat_browser"];
  else if (s.completion_seconds < MIN_PLAUSIBLE_SECONDS) [status, flag_reason] = ["flagged", "fast_completion"];

  const classification = classify(s.stress);
  const { data, error } = await db
    .from(TABLE)
    .insert({
      survey_version: s.survey_version,
      department: s.department,
      department_detail: s.department === "eng_other" || s.department === "other" ? s.department_detail : null,
      academic_year: s.academic_year,
      stress: s.stress,
      class_hours: s.class_hours,
      study_hours: s.study_hours,
      work_hours: s.work_hours,
      responsibility_categories: s.responsibility_categories.filter((c) => c !== NO_RESPONSIBILITIES),
      responsibilities: countCategories(s.responsibility_categories),
      task_switching: s.task_switching,
      deadline_worry: s.deadline_worry,
      planning_minutes: s.planning_minutes,
      sleep_hours: s.sleep_hours,
      biggest_source: s.biggest_source,
      classification,
      client_hash: clientHash,
      completion_seconds: s.completion_seconds,
      status,
      flag_reason,
      is_test: s.is_test,
    })
    .select("id")
    .single();
  if (error || !data) return NextResponse.json({ error: "Your response could not be saved. Please try again in a minute." }, { status: 500 });
  return NextResponse.json({ stored: true, id: data.id, classification });
}
