"use client";

import { useCallback, useEffect, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { Button } from "@/components/ui/button";
import { departmentLabel, FREQUENCY, SOURCES, STRESS_LABELS, responsibilityLabel, yearLabel } from "@/lib/survey";
import { markCompleted } from "@/lib/completion";
import { CLASSIFICATION_LABEL, type Classification } from "@/lib/scoring";

type Row = Record<string, string | number | null> & { id: string; status: string };

export function AdminApp({ email }: { email: string }) {
  const [filter, setFilter] = useState("");
  const [idQuery, setIdQuery] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<{ rows: Row[]; count: number; summary: { valid: number; flagged: number; excluded: number; test: number } } | null>(null);
  const [health, setHealth] = useState<Record<string, string | number | boolean | null> | null>(null);
  const checkDb = useCallback(async () => {
    setHealth(null);
    const res = await fetch("/api/admin/health", { cache: "no-store" });
    setHealth(await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` })));
  }, []);
  useEffect(() => { checkDb(); }, [checkDb]);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<"forms" | "table">("forms");

  const load = useCallback(async () => {
    const params = new URLSearchParams({ page: String(page) });
    if (filter) params.set("status", filter);
    if (idQuery.trim()) params.set("id", idQuery.trim());
    const res = await fetch(`/api/admin/responses?${params}`);
    const json = await res.json();
    if (!res.ok) return setError(json.error);
    setError(null);
    setData(json);
  }, [filter, page, idQuery]);
  useEffect(() => { load(); }, [load]);

  async function setStatus(id: string, status?: string, is_test?: boolean) {
    const note = status === "excluded" ? window.prompt("Reason for excluding (optional)") ?? undefined : undefined;
    const res = await fetch("/api/admin/responses", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status, is_test, admin_note: note }) });
    if (!res.ok) setError((await res.json()).error);
    load();
  }
  async function signOut() {
    await createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!).auth.signOut();
    window.location.href = "/";
  }
  const src = (v: unknown) => SOURCES.find((s) => s.value === v)?.label ?? String(v);

  return (
    <div className="page py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-title">Survey responses</h1><p className="mt-1 text-sm text-ink-faint">Signed in as {email}</p></div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => { markCompleted(); window.location.href = "/results"; }}>Open results</Button>
          <Button variant="outline" size="sm" onClick={signOut}>Sign out</Button>
        </div>
      </div>

      <section className="mt-8 grid gap-4 md:grid-cols-3">
        {[
          ["/api/admin/export?format=csv", "Study dataset (CSV)", "Valid responses to the current survey. Test records, flagged and excluded responses are left out."],
          ["/api/admin/export?format=csv&include=all", "Every record (CSV)", "All stored records, including test, flagged, excluded and earlier survey versions, with their status."],
          ["/api/admin/export?format=backup", "Full backup (JSON)", "Every stored field. Keep it somewhere private."],
        ].map(([href, t, d]) => (
          <div key={href} className="rounded-[3px] border border-rule bg-card p-4">
            <p className="font-semibold">{t}</p>
            <p className="mt-1 text-sm text-ink-faint">{d}</p>
            <Button asChild size="sm" className="mt-3"><a href={href}>Download</a></Button>
          </div>
        ))}
      </section>

      <section className="panel mt-6 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="font-serif text-2xl">Database connection</h2>
          <button className="link text-sm" onClick={checkDb}>Check again</button>
        </div>
        {!health ? <p className="mt-3 text-sm text-ink-faint">Checking…</p> : health.ok ? (
          <>
            <p className="mt-3 text-[0.9375rem]"><span className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-[#8FB083]" />Connected to <b className="font-mono text-sm">{String(health.host)}</b>, table <span className="font-mono text-sm">{String(health.table)}</span>. Checked {new Date(String(health.checkedAt)).toLocaleTimeString()} ({String(health.ms)} ms).</p>
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-5">
              {[["Stored in total", health.total], ["In the study", health.study], ["Flagged", health.flagged], ["Test records", health.tests], ["Different browsers", health.browsers]].map(([k, v]) => (
                <div key={String(k)}><dt className="text-ink-faint">{k}</dt><dd className="font-serif text-2xl">{String(v)}</dd></div>
              ))}
            </dl>
            <p className="mt-3 text-sm text-ink-faint">Latest submission: {health.latest ? new Date(String(health.latest)).toLocaleString() : "none yet"}. To confirm storage across devices, submit a test from your phone (open the survey with <span className="font-mono">?test=1</span>), then press “Check again” here on your laptop: the test count should go up.</p>
          </>
        ) : <p className="mt-3 text-[0.9375rem] text-burgundy-light">Not connected{health.host ? ` (${String(health.host)})` : ""}: {String(health.error)}. Check the Supabase variables in Vercel.</p>}
      </section>

      {error && <p className="mt-6 text-burgundy-light">{error}</p>}
      {data && (
        <>
          <dl className="mt-8 grid grid-cols-2 gap-px sm:grid-cols-4 overflow-hidden rounded-[3px] border border-rule bg-rule">
            {[["Valid (all versions)", data.summary.valid], ["Flagged for review", data.summary.flagged], ["Excluded", data.summary.excluded], ["Test records", data.summary.test]].map(([k, v]) => (
              <div key={k} className="bg-card p-4"><dt className="text-sm text-ink-faint">{k}</dt><dd className="text-2xl font-semibold tabular-nums">{v}</dd></div>
            ))}
          </dl>
          <p className="mt-2 text-sm text-ink-faint">Flagged responses (same browser submitted twice, or finished in under 20 seconds) are left out of the live results until you mark them valid.</p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <select value={filter} onChange={(e) => { setPage(0); setFilter(e.target.value); }} className="h-10 rounded-[3px] border border-rule bg-card px-2 text-sm">
              <option value="">All records</option><option value="valid">Valid</option><option value="flagged">Flagged</option><option value="excluded">Excluded</option><option value="test">Test records</option>
            </select>
            <input value={idQuery} onChange={(e) => { setPage(0); setIdQuery(e.target.value); }} placeholder="Find by response ID" className="h-10 w-80 max-w-full rounded-[3px] border border-rule bg-card px-3 text-sm" />
            <div className="ml-auto flex overflow-hidden rounded-[3px] border border-rule text-sm" role="group" aria-label="View">
              {(["forms", "table"] as const).map((v) => (
                <button key={v} onClick={() => setView(v)} aria-pressed={view === v} className={view === v ? "bg-burgundy px-4 py-2 text-cream" : "bg-card px-4 py-2 text-ink-soft hover:text-ink"}>{v === "forms" ? "Survey forms" : "Table"}</button>
              ))}
            </div>
          </div>

          {view === "forms" && (
            <div className="mt-6 grid gap-5 lg:grid-cols-2">
              {data.rows.length === 0 && <p className="text-ink-faint">No responses yet.</p>}
              {data.rows.map((r) => (
                <article key={r.id} className="panel p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-serif text-2xl leading-tight">{CLASSIFICATION_LABEL[r.classification as Classification] ?? r.classification}</p>
                      <p className="mt-1 text-xs text-ink-faint">{new Date(String(r.created_at)).toLocaleString()}{r.completion_seconds !== null ? ` · took ${r.completion_seconds}s` : ""} · <span className="font-mono">{r.id}</span></p>
                    </div>
                    <span className={r.status === "valid" ? "rounded-[3px] bg-paper-deep px-2 py-1 text-xs" : r.status === "flagged" ? "rounded-[3px] bg-rose-pale px-2 py-1 text-xs text-burgundy-light" : "rounded-[3px] bg-ink px-2 py-1 text-xs text-paper"}>
                      {r.is_test ? "test record" : `${r.status}${r.flag_reason ? `: ${String(r.flag_reason).replace("_", " ")}` : ""}`}
                    </span>
                  </div>
                  <dl className="mt-4 divide-y divide-rule border-y border-rule text-sm">
                    {[
                      ["1. Department or major", `${departmentLabel(String(r.department))}${r.department_detail ? `: ${r.department_detail}` : ""}`],
                      ["2. Academic year", r.academic_year ? yearLabel(String(r.academic_year)) : "—"],
                      ["3. Stress, past 7 days", `${r.stress} of 5 (${STRESS_LABELS[Number(r.stress) - 1]})`],
                      ["4. Class and lab hours", r.class_hours === null || r.class_hours === undefined ? "—" : `${r.class_hours} h`],
                      ["5. Study hours outside class", `${r.study_hours} h`],
                      ["6. Paid work hours", `${r.work_hours} h`],
                      ["7. Responsibility categories", Array.isArray(r.responsibility_categories) ? (r.responsibility_categories.length ? `${r.responsibility_categories.map((c: string) => responsibilityLabel(c)).join(", ")} (${r.responsibilities})` : "None (0)") : String(r.responsibilities)],
                      ["8. Switching between responsibilities", FREQUENCY[Number(r.task_switching) - 1]],
                      ["9. Worry about deadlines", FREQUENCY[Number(r.deadline_worry) - 1]],
                      ["10. Planning time per day", `${r.planning_minutes} min`],
                      ["11. Sleep per night", `${r.sleep_hours} h`],
                      ["12. Biggest source of stress", src(r.biggest_source)],
                    ].map(([q, a]) => (
                      <div key={q} className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 py-1.5"><dt className="text-ink-soft">{q}</dt><dd className="text-right font-medium">{a}</dd></div>
                    ))}
                  </dl>
                  {r.admin_note && <p className="mt-2 text-sm text-ink-soft">Note: {r.admin_note}</p>}
                  <div className="mt-3 flex gap-4 text-sm">
                    {r.status !== "valid" && <button className="link" onClick={() => setStatus(r.id, "valid")}>Mark valid</button>}
                    {r.status !== "excluded" && <button className="link" onClick={() => setStatus(r.id, "excluded")}>Exclude</button>}
                    <button className="link" onClick={() => setStatus(r.id, undefined, !r.is_test)}>{r.is_test ? "Not a test record" : "Mark as test record"}</button>
                  </div>
                </article>
              ))}
            </div>
          )}

          {view === "table" && <div className="mt-4 overflow-x-auto">
            <table className="data-table min-w-[70rem]">
              <thead><tr><th>Submitted</th><th>Response ID</th><th>Department</th><th>Stress</th><th>Study h</th><th>Work h</th><th>Resp.</th><th>Switch</th><th>Worry</th><th>Plan min</th><th>Sleep</th><th>Biggest source</th><th>Secs</th><th>Status</th><th /></tr></thead>
              <tbody>
                {data.rows.map((r) => (
                  <tr key={r.id}>
                    <td className="whitespace-nowrap">{new Date(String(r.created_at)).toLocaleString()}</td>
                    <td className="font-mono text-xs">{r.id.slice(0, 8)}…</td>
                    <td>{departmentLabel(String(r.department))}{r.department_detail ? `: ${r.department_detail}` : ""}</td>
                    <td>{r.stress}</td><td>{r.study_hours}</td><td>{r.work_hours}</td><td>{r.responsibilities}</td><td>{r.task_switching}</td><td>{r.deadline_worry}</td><td>{r.planning_minutes}</td><td>{r.sleep_hours}</td>
                    <td>{src(r.biggest_source)}</td><td>{r.completion_seconds}</td>
                    <td>{r.status}{r.flag_reason ? ` (${r.flag_reason})` : ""}{r.admin_note ? `: ${r.admin_note}` : ""}</td>
                    <td className="space-x-2 whitespace-nowrap">
                      {r.status !== "valid" && <button className="link text-xs" onClick={() => setStatus(r.id, "valid")}>Mark valid</button>}
                      {r.status !== "excluded" && <button className="link text-xs" onClick={() => setStatus(r.id, "excluded")}>Exclude</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>}
          <div className="mt-4 flex items-center gap-3 text-sm">
            <Button size="sm" variant="ghost" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
            <span className="text-ink-faint">Page {page + 1} of {Math.max(1, Math.ceil(data.count / 50))}</span>
            <Button size="sm" variant="ghost" disabled={(page + 1) * 50 >= data.count} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        </>
      )}
    </div>
  );
}
