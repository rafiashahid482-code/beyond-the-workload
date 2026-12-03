"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Comparison, Results } from "@/lib/results";
import { MIN_CORR, MIN_GROUP } from "@/lib/results";
import { PREDICTORS, STRESS_LABELS, groupLabel } from "@/lib/survey";
import { Button } from "@/components/ui/button";
import { useCompleted } from "@/lib/completion";

type Payload = Results & { updatedAt: string };
const REFRESH_MS = 30_000;
const RED = "#D35A6E";
const AXIS = { stroke: "#3A3230", tick: { fill: "#C7BBAE", fontSize: 12 } };

const f = (v: number | null | undefined, d = 2) => (v === null || v === undefined || !Number.isFinite(v) ? "—" : v.toFixed(d));
const fp = (p: number | null | undefined) => (p === null || p === undefined || !Number.isFinite(p) ? "—" : p < 0.001 ? "< .001" : p.toFixed(3).replace(/^0/, ""));
const sig = (p: number) => p < 0.05;
const strength = (r: number) => { const a = Math.abs(r); return a < 0.1 ? "almost no" : a < 0.3 ? "a weak" : a < 0.5 ? "a moderate" : "a strong"; };
const predLabel = (k: string) => (k.startsWith("group:") ? groupLabel(k.slice(6)) : PREDICTORS.find((p) => p.key === k)?.label ?? k);

function Card({ title, note, children, className = "" }: { title: string; note?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-[3px] border border-rule bg-card p-5 ${className}`}>
      <h2 className="font-serif text-[1.35rem] leading-snug">{title}</h2>
      <div className="mt-3">{children}</div>
      {note && <p className="mt-3 text-[0.8125rem] leading-relaxed text-ink-faint">{note}</p>}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-[3px] border border-dashed border-rule p-4 text-sm text-ink-faint">{children}</p>;
}

/** Horizontal bar rows with an optional 95% CI whisker. */
function Rows({ items, max, unit = "", decimals = 2 }: { items: { label: string; sub?: string; value: number | null; lo?: number; hi?: number; color?: string; note?: string; target?: number }[]; max: number; unit?: string; decimals?: number }) {
  const pct = (v: number) => `${Math.max(0, Math.min(100, (v / max) * 100))}%`;
  return (
    <div className="space-y-2.5">
      {items.map((it) => (
        <div key={it.label} className="grid grid-cols-[minmax(0,8.5rem)_minmax(0,1fr)_3.25rem] items-center gap-3 text-[0.9375rem] sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)_3.5rem]">
          <div className="leading-tight">{it.label}{it.sub && <span className="block text-xs text-ink-faint">{it.sub}</span>}</div>
          {it.value === null ? (
            <span className="text-xs text-ink-faint">{it.note}</span>
          ) : (
            <div className="relative h-4 rounded-sm bg-rule/60" title={it.lo !== undefined ? `${f(it.value)} (95% CI ${f(it.lo)} to ${f(it.hi)})` : `${it.value}${unit}`}>
              <div className="absolute inset-y-0 left-0 rounded-sm" style={{ width: pct(it.value), background: it.color ?? RED }} />
              {it.target !== undefined && <div className="absolute -inset-y-1 w-0.5 bg-ink" style={{ left: pct(it.target) }} />}
              {it.lo !== undefined && it.hi !== undefined && (
                <div className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-ink" style={{ left: pct(it.lo), width: `calc(${pct(it.hi)} - ${pct(it.lo)})` }}>
                  <span className="absolute -top-1 left-0 h-2.5 w-0.5 bg-ink" /><span className="absolute -top-1 right-0 h-2.5 w-0.5 bg-ink" />
                </div>
              )}
            </div>
          )}
          <span className="text-right tabular-nums">{it.value === null ? "" : `${f(it.value, decimals)}${unit}`}</span>
        </div>
      ))}
    </div>
  );
}

function Details({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="group rounded-[3px] border border-rule bg-card">
      <summary className="cursor-pointer list-none px-5 py-4 font-semibold [&::-webkit-details-marker]:hidden">
        <span className="mr-2 inline-block text-burgundy-light transition-transform group-open:rotate-90">›</span>{title}
      </summary>
      <div className="space-y-3 border-t border-rule px-5 py-4 text-[0.9375rem] leading-relaxed">{children}</div>
    </details>
  );
}

function Table({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="data-table min-w-[32rem]">
        <thead><tr>{head.map((h, i) => <th key={h} className={i ? "text-right" : ""}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={j ? "text-right tabular-nums" : ""}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

function ComparisonDetails({ c, what }: { c: Comparison; what: string }) {
  return (
    <>
      <p><b>Question.</b> Do stress ratings differ between {what}? Stress is an ordinal 1–5 rating, so the primary test is Kruskal–Wallis, which compares ranks rather than means. H₀: the groups have the same distribution of stress ratings. H₁: at least one group differs. α = 0.05.</p>
      <Table head={["Test", "Role", "Statistic", "df", "p", "Effect size"]} rows={[
        ["Kruskal–Wallis", "Primary", `H = ${f(c.kruskal.H)}`, `${c.kruskal.df}`, fp(c.kruskal.p), `ε² = ${f(c.kruskal.epsilon2, 3)}`],
        ["One-way ANOVA", "Supplementary", `F = ${f(c.anova.F)}`, `${c.anova.df1}, ${c.anova.df2}`, fp(c.anova.p), `η² = ${f(c.anova.eta2, 3)}, ω² = ${f(c.anova.omega2, 3)}`],
        ["Welch’s ANOVA", "Supplementary", `F = ${f(c.welch.F)}`, `${c.welch.df1}, ${f(c.welch.df2, 1)}`, fp(c.welch.p), ""],
      ]} />
      <p><b>Result.</b> The Kruskal–Wallis test is {c.significant ? <b>statistically significant</b> : "not statistically significant"} (H = {f(c.kruskal.H)}, p {fp(c.kruskal.p)}, ε² = {f(c.kruskal.epsilon2, 3)}). {c.significant ? "At least one group’s stress ratings differ from another’s; the pairwise tests below show which." : "This sample does not show a clear difference between groups, which is not the same as showing they are identical."}</p>
      {c.pairwise && (
        <>
          <p><b>Pairwise follow-up.</b> Dunn’s test for each pair of groups, with Holm’s correction because several pairs are tested at once.</p>
          <Table head={["Pair", "Mean rank difference", "z", "p (raw)", "p (Holm)"]} rows={c.pairwise.map((x) => [`${x.a} vs. ${x.b}`, f(x.rank_diff, 1), f(x.z), fp(x.p), fp(x.p_holm)])} />
        </>
      )}
      <p><b>Is the supplementary ANOVA reasonable here?</b> Levene’s test for equal variances: W = {f(c.levene.W)}, p {fp(c.levene.p)} ({c.equalVar ? "variances look similar" : "variances differ"}). Shapiro–Wilk normality in each group: {c.normality.map((x) => `${x.label} (n = ${x.n}) W = ${f(x.W, 3)}, p ${fp(x.p)}`).join("; ")}. {c.anovaAssumptionsReasonable ? "ANOVA’s assumptions look reasonable, so it can be read alongside Kruskal–Wallis." : "At least one ANOVA assumption is not met, so the ANOVA results should only be read as a rough comparison of means."}</p>
    </>
  );
}

export function LiveResults() {
  const done = useCompleted();
  if (done === null) return <div className="page py-16 text-ink-faint">Loading…</div>;
  if (!done) return <ResultsLocked />;
  return <LiveResultsInner />;
}

/** Shown to anyone who has not finished the survey in this browser, so earlier results can’t influence their answers. */
function ResultsLocked() {
  return (
    <div className="page max-w-2xl py-16 sm:py-24">
      <p className="font-serif text-lg italic text-burgundy-light">No peeking, sorry.</p>
      <h1 className="mt-2 text-title">Results unlock after you take the survey</h1>
      <p className="lede mt-5">We keep everyone’s answers hidden until you’ve submitted yours, so what other students said can’t influence how you describe your own week.</p>
      <div className="mt-8"><Button asChild size="lg"><Link href="/survey">Take the survey</Link></Button></div>
      <p className="mt-6 text-sm text-ink-faint">Already took it on another device? Results unlock in the browser you used to submit.</p>
    </div>
  );
}

function LiveResultsInner() {
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/results", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setData(json);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load results.");
    }
  }, []);
  useEffect(() => { load(); const t = setInterval(load, REFRESH_MS); return () => clearInterval(t); }, [load]);

  return (
    <div className="page py-10 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-title">What we’ve found so far</h1>
          <p className="mt-2 max-w-2xl text-ink-soft">Everything here is calculated from real survey responses and updates on its own as more people take it. Only group results are shown, and small groups stay hidden.</p>
        </div>
        <Button asChild><Link href="/survey">Take the survey</Link></Button>
      </div>
      {error && !data && <p className="mt-8 text-burgundy-light">{error}</p>}
      {!data && !error && <p className="mt-8 text-ink-faint" aria-live="polite">Loading the latest responses…</p>}
      {data && <Body d={data} />}
    </div>
  );
}

function Body({ d }: { d: Payload }) {
  const pct = Math.min(100, (d.n / d.target) * 100);
  const eng = d.engineering;
  return (
    <div className="mt-6 space-y-4">
      <p className="text-xs text-ink-faint" aria-live="polite">Updated {new Date(d.updatedAt).toLocaleTimeString()}. Refreshes every 30 seconds.</p>

      <div className="grid gap-px overflow-hidden rounded-[3px] border border-rule bg-rule sm:grid-cols-3">
        <div className="bg-card p-4">
          <p className="text-sm text-ink-faint">Responses</p>
          <p className="text-3xl font-semibold tabular-nums">{d.n} <span className="text-base font-normal text-ink-faint">of {d.target}</span></p>
          <div className="mt-2 h-1.5 rounded-full bg-rule"><div className="h-full rounded-full bg-burgundy" style={{ width: `${pct}%` }} /></div>
        </div>
        <div className="bg-card p-4">
          <p className="text-sm text-ink-faint">Average stress (1–5)</p>
          <p className="text-3xl font-semibold tabular-nums">{d.overall ? f(d.overall.mean) : "—"}</p>
          <p className="text-sm text-ink-faint">{d.overall ? `95% CI ${f(d.overall.ci_low)} to ${f(d.overall.ci_high)}` : `Shown after ${MIN_GROUP} responses`}</p>
        </div>
        <div className="bg-card p-4">
          <p className="text-sm text-ink-faint">Elevated perceived stress (4–5)</p>
          <p className="text-3xl font-semibold tabular-nums">{d.levels ? `${Math.round(d.levels[2].p * 100)}%` : "—"}</p>
          <p className="text-sm text-ink-faint">{d.levels ? `95% CI ${Math.round(d.levels[2].low * 100)}% to ${Math.round(d.levels[2].high * 100)}%` : `Shown after ${MIN_GROUP} responses`}</p>
        </div>
      </div>

      {d.n === 0 ? (
        <Empty>No responses yet. Charts will appear here as soon as students start submitting the survey.</Empty>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Responses by department" note={`Target: ${d.targetPerGroup} per department (white line). ${d.groupsAtTarget} of ${d.targetGroups} departments have reached it. Counts under 5 are hidden.`}>
              <Rows max={Math.max(d.targetPerGroup * 1.2, ...d.groupCounts.map((g) => g.n ?? 0))} decimals={0} items={d.groupCounts.map((g) => ({
                label: g.label, color: g.color, value: g.n, target: g.target ? d.targetPerGroup : undefined, note: "Fewer than 5",
                sub: g.value === "engineering" ? `ISE ${d.departments[0].n ?? "<5"}, other engineering ${d.departments[1].n ?? "<5"}` : undefined,
              }))} />
            </Card>
            <Card title="Average stress by department" note="Mean stress rating (1–5) with 95% confidence intervals. Departments with fewer than 10 responses are not shown.">
              <Rows max={5} items={d.stressByGroup.map((g) => ({ label: g.label, color: g.color, sub: g.n ? `n = ${g.n}` : undefined, value: g.stats ? g.stats.mean : null, lo: g.stats?.ci_low, hi: g.stats?.ci_high, note: "Not enough responses yet" }))} />
            </Card>
          </div>

          <Card title="How stressed students feel" note={<>Question 3, the past seven days. Groups are descriptive: 1–2 low, 3 moderate, 4–5 elevated perceived stress. Not a clinical assessment. {d.levels && d.levels.map((l) => `${l.label}: ${Math.round(l.p * 100)}% (95% CI ${Math.round(l.low * 100)}–${Math.round(l.high * 100)}%)`).join(" · ")}</>}>
            {d.distribution ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={d.distribution.map((x) => ({ label: `${x.value} ${STRESS_LABELS[x.value - 1].replace(" stressed", "").replace(" at all", "")}`, n: x.n, fill: x.value >= 4 ? RED : x.value === 3 ? "#9A5A64" : "#5A504C" }))} margin={{ top: 20, left: -20, right: 8 }}>
                  <CartesianGrid vertical={false} stroke="#3A3230" />
                  <XAxis dataKey="label" {...AXIS} tickLine={false} interval={0} tick={{ ...AXIS.tick, fontSize: 11 }} />
                  <YAxis allowDecimals={false} {...AXIS} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ background: "#231E1D", border: "1px solid #3A3230", color: "#F1E9E0" }} itemStyle={{ color: "#F1E9E0" }} labelStyle={{ color: "#C7BBAE" }} cursor={{ fill: "rgba(232,137,154,0.08)" }} formatter={(v) => [v, "Responses"]} />
                  <Bar dataKey="n" isAnimationActive={false}>{d.distribution.map((x) => <Cell key={x.value} fill={x.value >= 4 ? RED : x.value === 3 ? "#9A5A64" : "#5A504C"} />)}<LabelList dataKey="n" position="top" fontSize={12} fill="#C7BBAE" /></Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <Empty>Shown after 5 responses.</Empty>}
          </Card>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {d.relationships.map((rel) => (
              <Card key={rel.key} title={rel.title} note={rel.corr ? <>Spearman ρ = {f(rel.corr.r)}, Holm-adjusted p {fp(rel.corr.p_holm)}, n = {rel.corr.n}. {sig(rel.corr.p_holm) ? `${strength(rel.corr.r)[0].toUpperCase()}${strength(rel.corr.r).slice(1)} ${rel.corr.r > 0 ? "positive" : "negative"} relationship that is statistically significant.` : "Not statistically significant."} This shows association, not cause.</> : `The correlation is calculated after ${MIN_CORR} responses.`}>
                <p className="mb-1 text-xs text-ink-faint">Average stress (1–5) for each group</p>
                <ResponsiveContainer width="100%" height={190}>
                  <BarChart data={rel.bins.map((b) => ({ label: b.label, mean: b.mean === null ? null : +b.mean.toFixed(2), n: b.n }))} margin={{ top: 18, left: -28, right: 4 }}>
                    <CartesianGrid vertical={false} stroke="#3A3230" />
                    <XAxis dataKey="label" {...AXIS} tickLine={false} interval={0} tick={{ ...AXIS.tick, fontSize: 11 }} />
                    <YAxis domain={[0, 5]} ticks={[0, 1, 2, 3, 4, 5]} {...AXIS} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={{ background: "#231E1D", border: "1px solid #3A3230", color: "#F1E9E0" }} itemStyle={{ color: "#F1E9E0" }} labelStyle={{ color: "#C7BBAE" }} cursor={{ fill: "rgba(232,137,154,0.08)" }} formatter={(v, _k, item) => [`${v} (n = ${item.payload.n})`, "Average stress"]} />
                    <Bar dataKey="mean" fill={RED} isAnimationActive={false}><LabelList dataKey="mean" position="top" fontSize={11} fill="#C7BBAE" /></Bar>
                  </BarChart>
                </ResponsiveContainer>
                <p className="text-center text-xs text-ink-faint">{rel.axis}. Groups with fewer than 5 responses are left blank.</p>
              </Card>
            ))}
            <Card title="What students juggle" note="Question 7. Share of students who spent time on each type of responsibility in the past seven days. Students could pick more than one. Counts under 5 are hidden.">
              {d.categories ? <Rows max={Math.max(1, d.n)} decimals={0} items={d.categories.map((c) => ({ label: c.label, value: c.n, color: "#8C847B", note: "Fewer than 5" }))} /> : <Empty>Shown after 5 responses.</Empty>}
            </Card>
            <Card title="Biggest source of stress" note="Question 12. The most common answer is shown in red. Counts under 5 are hidden.">
              {d.sources ? <Rows max={Math.max(1, ...d.sources.map((s) => s.n ?? 0))} decimals={0} items={d.sources.map((s) => ({ label: s.label, value: s.n, color: s.n !== null && s.n === Math.max(...d.sources!.map((x) => x.n ?? 0)) ? RED : "#8C847B", note: "Fewer than 5" }))} /> : <Empty>Shown after 5 responses.</Empty>}
            </Card>
          </div>

          <Card title="Engineering majors" note="Compares Industrial and Systems Engineering with other engineering majors. Majors with fewer than 10 responses are not shown separately.">
            {eng.majors.length === 0 ? <Empty>No engineering responses yet.</Empty> : (
              <Rows max={5} items={eng.majors.map((m) => ({ label: m.label, sub: m.n ? `n = ${m.n}` : undefined, value: m.stats ? m.stats.mean : null, lo: m.stats?.ci_low, hi: m.stats?.ci_high, color: "#6F95C8", note: "Not enough responses yet" }))} />
            )}
            {eng.iseVsOther ? (
              <p className="mt-4 text-[0.9375rem]">ISE students average {f(eng.iseVsOther.ise.mean)} and other engineering students average {f(eng.iseVsOther.other.mean)}. The difference of {f(eng.iseVsOther.test.diff)} is {sig(eng.iseVsOther.test.p) ? <b>statistically significant</b> : "not statistically significant"} (Welch’s t = {f(eng.iseVsOther.test.t)}, df = {f(eng.iseVsOther.test.df, 1)}, p {fp(eng.iseVsOther.test.p)}, 95% CI {f(eng.iseVsOther.test.ci_low)} to {f(eng.iseVsOther.test.ci_high)}, Hedges’ g = {f(eng.iseVsOther.test.hedges_g)}).</p>
            ) : <p className="mt-4 text-sm text-ink-faint">The ISE versus other engineering comparison runs once each side has at least {MIN_GROUP} responses.</p>}
            {eng.majorTest && <div className="mt-4 space-y-3 border-t border-rule pt-4 text-[0.9375rem]"><ComparisonDetails c={eng.majorTest} what="engineering majors" /></div>}
          </Card>

          <section className="panel mt-6 p-6 sm:p-8">
            <h2 className="text-[1.75rem]">Read these results with care</h2>
            <dl className="mt-5 grid gap-x-10 gap-y-5 text-[0.9375rem] leading-relaxed md:grid-cols-2">
              <div><dt className="font-serif text-lg text-ink">Convenience sample</dt><dd className="mt-1 text-ink-soft">Students chose to take part after seeing the survey link, so the results describe the people who responded. They may not represent all Rutgers students, and students who feel more (or less) stressed may have been more likely to answer.</dd></div>
              <div><dt className="font-serif text-lg text-ink">Self-reported answers</dt><dd className="mt-1 text-ink-soft">Every answer is a student’s own estimate of the past seven days. Hours and minutes are approximate, and people interpret a 1–5 stress scale differently.</dd></div>
              <div><dt className="font-serif text-lg text-ink">Unequal group sizes</dt><dd className="mt-1 text-ink-soft">Some departments and majors have many more responses than others. Smaller groups have wider confidence intervals, groups under 10 are not analyzed separately, and differences involving small groups are less reliable.</dd></div>
              <div><dt className="font-serif text-lg text-ink">Correlation is not causation</dt><dd className="mt-1 text-ink-soft">A relationship between, for example, sleep and stress does not show that one causes the other. Stress could affect sleep, sleep could affect stress, or something else could affect both. This survey cannot tell these apart.</dd></div>
            </dl>
          </section>

          <h2 className="pt-10">The statistics</h2><p className="-mt-1 text-ink-soft">For anyone who wants the details: tests, assumptions and full tables.</p>
          <div className="space-y-3">
            <Details title="Descriptive statistics and 95% confidence intervals">
              {d.descriptives.length ? (
                <Table head={["Variable", "n", "Mean", "95% CI", "SD", "Median"]} rows={d.descriptives.map((v) => [v.label, v.stats.n, f(v.stats.mean), `${f(v.stats.ci_low)} to ${f(v.stats.ci_high)}`, f(v.stats.sd), f(v.stats.median, 1)])} />
              ) : <p>Shown after {MIN_GROUP} responses.</p>}
              <p className="text-ink-faint">Confidence intervals use the t distribution: mean ± t₀.₉₇₅ × SD / √n.</p>
            </Details>

            <Details title="Correlations with stress">
              {d.correlations.length ? (
                <>
                  <Table head={["Factor", "Spearman ρ (effect size)", "95% CI", "p (raw)", "p (Holm)"]} rows={d.correlations.map((c) => [c.label, f(c.r), `${f(c.ci_low)} to ${f(c.ci_high)}`, fp(c.p), fp(c.p_holm)])} />
                  <p className="text-ink-faint">Spearman’s ρ is used because stress and several factors are ratings rather than exact measurements. Because {d.correlations.length} relationships are tested at once, p-values are adjusted with Holm’s method, and a relationship is called significant only if its Holm-adjusted p is below 0.05. ρ itself is the effect size: about 0.1 is small, 0.3 moderate and 0.5 large.</p>
                </>
              ) : <p>Calculated after {MIN_CORR} responses.</p>}
            </Details>

            <Details title="Department comparison: Kruskal–Wallis (primary) and ANOVA (supplementary)">
              {d.departmentTest ? <ComparisonDetails c={d.departmentTest} what="Engineering, Computer Science, Political Science and Biological Sciences" /> : <p>Runs once at least two of the four departments have {MIN_GROUP} or more responses. “Other majors” is not included because it mixes many different programs.</p>}
            </Details>

            <Details title="Multiple regression: which factors are associated with stress?">
              {d.regression ? (() => {
                const r = d.regression!;
                const sigTerms = r.coefs.filter((c) => c.p_holm !== undefined && sig(c.p_holm));
                return (
                  <>
                    <p><b>Question.</b> Which factors are associated with stress when all of them are considered together? Each coefficient shows the change in stress (1–5) for a one-unit increase in that factor, holding the others constant. H₀ for each: b = 0. α = 0.05.</p>
                    <p>n = {r.n}, R² = {f(r.r2, 3)}, adjusted R² = {f(r.adj_r2, 3)}, F({r.k}, {r.df_resid}) = {f(r.F)}, p {fp(r.F_p)}, Cohen’s f² = {f(r.f2, 3)}.</p>
                    <Table head={["Term", "b", "SE", "Std. β", "95% CI", "p (raw)", "p (Holm)", "VIF"]} rows={r.coefs.map((c) => [c.term === "Intercept" ? "Intercept" : predLabel(c.term), f(c.b, 3), f(c.se, 3), c.beta === null ? "" : f(c.beta, 3), `${f(c.ci_low, 3)} to ${f(c.ci_high, 3)}`, fp(c.p), c.p_holm === undefined ? "" : fp(c.p_holm), c.vif === null ? "" : f(c.vif, 2)])} />
                    <p><b>Result.</b> Together, the factors explain {f(r.r2 * 100, 1)}% of the variation in stress. {sigTerms.length ? <>Statistically significant factors: {sigTerms.map((c) => `${predLabel(c.term).split(" (")[0].toLowerCase()} (b = ${f(c.b, 3)})`).join(", ")}.</> : "No individual factor is statistically significant (Holm-adjusted) once the others are controlled for."} Department terms are compared with {groupLabel(r.reference)}.</p>
                    <p><b>Assumption checks.</b> Residual normality (Shapiro–Wilk): W = {f(r.checks.shapiro_resid?.W, 3)}, p {fp(r.checks.shapiro_resid?.p)}. Constant variance (Breusch–Pagan): LM = {f(r.checks.breusch_pagan.LM)}, p {fp(r.checks.breusch_pagan.p)}. Largest VIF: {f(r.checks.max_vif)} {r.checks.max_vif > 5 ? "(some factors overlap heavily, so their individual coefficients are less reliable)" : "(no serious overlap between factors)"}.</p>
                    {r.excluded > 0 && <p className="text-ink-faint">{r.excluded} responses from departments with fewer than {MIN_GROUP} responses are left out of this model.</p>}
                    <p className="text-ink-faint">Stress is a 1–5 rating treated as a number, which is a simplification. Regression shows association, not cause.</p>
                  </>
                );
              })() : <p>The regression has {PREDICTORS.length} factors plus department, so it needs at least {d.minRegression} responses from departments with {MIN_GROUP}+ responses (about 10 per term) before results are reliable. Currently {d.regressionN}.</p>}
            </Details>

            <Details title="Methods">
              <p>Every result on this page is calculated from the responses stored in our database. Responses flagged as possible duplicates or completed in under 20 seconds are reviewed by the research team before they are included, and research-team test records are never included.</p>
              <p>All analyses use the original 1–5 stress rating. The low, moderate and elevated groups are only a descriptive summary. Engineering combines Industrial and Systems Engineering with other engineering majors. The study aims for {d.targetPerGroup} responses each from Engineering, Computer Science, Political Science and Biological Sciences.</p>
            </Details>
          </div>
        </>
      )}
    </div>
  );
}

