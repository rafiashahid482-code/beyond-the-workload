"use client";

/**
 * Pieces shared by the Results, Statistical analysis and Findings sections:
 * the live data hook, the "take the survey first" gate, and the small
 * building blocks (cards, bar rows, tables) every section uses.
 */
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Comparison, Results } from "@/lib/results";
import { PREDICTORS, groupLabel } from "@/lib/survey";
import { Button } from "@/components/ui/button";
import { useCompleted } from "@/lib/completion";
import { SectionNav, SectionPager } from "@/components/research/section-nav";
import { usePresentation } from "@/lib/presentation";

export type Payload = Results & { updatedAt: string };
export const REFRESH_MS = 30_000;
export const RED = "#D35A6E";
export const MUTED = "#8C847B";
/** Chart text sized for a classroom projector. */
export const AXIS = { stroke: "#3A3230", tick: { fill: "#C7BBAE", fontSize: 14 } };

/** Axis, label and height settings for charts, enlarged in presentation mode. */
export function useChart() {
  const on = usePresentation();
  const fs = (base: number) => (on ? Math.round(base * 1.3) : base);
  return {
    on, fs, h: (base: number) => Math.round(base * (on ? 1.35 : 1)),
    axis: { stroke: "#3A3230", tick: { fill: "#D7CCC0", fontSize: fs(14) } },
    yTitle: (value: string) => ({ value, angle: -90, position: "insideLeft" as const, offset: 14, style: { textAnchor: "middle" as const, fill: "#C7BBAE", fontSize: fs(13) } }),
  };
}

/** Our reporting rule for a minimum sample size. A rule we chose, not a guarantee of reliability. */
export const ruleText = (min: number, what = "responses", current?: number) =>
  `Our reporting rule: shown once there are at least ${min} ${what}${current !== undefined ? ` (currently ${current})` : ""}. This is a minimum we set for the study, not a guarantee that the result is reliable.`;

/** One- or two-sentence explanation of a result in everyday language. */
export function Plain({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 border-l-2 border-burgundy/60 pl-3 text-base leading-relaxed text-ink-soft"><b className="font-semibold text-ink">In plain terms: </b>{children}</p>;
}

/** Sample size line shown directly under a graph. */
export function SampleSize({ children }: { children: React.ReactNode }) {
  return <p className="mt-2 text-[0.9375rem] font-medium tabular-nums text-ink-soft">{children}</p>;
}
export const TOOLTIP = {
  contentStyle: { background: "#231E1D", border: "1px solid #3A3230", color: "#F1E9E0", fontSize: 14 },
  itemStyle: { color: "#F1E9E0" }, labelStyle: { color: "#C7BBAE" }, cursor: { fill: "rgba(232,137,154,0.08)" },
};

export const f = (v: number | null | undefined, d = 2) => (v === null || v === undefined || !Number.isFinite(v) ? "—" : v.toFixed(d));
/** p-value for a table cell: ".034" or "< .001". */
export const fpv = (p: number | null | undefined) => (p === null || p === undefined || !Number.isFinite(p) ? "—" : p < 0.001 ? "< .001" : p.toFixed(3).replace(/^0/, ""));
/** p-value inside a sentence, after the letter p: "= .034" or "< .001". */
export const fp = (p: number | null | undefined) => { const v = fpv(p); return v === "—" || v.startsWith("<") ? v : `= ${v}`; };
export const pct = (v: number, d = 0) => `${(v * 100).toFixed(d)}%`;
export const sig = (p: number) => p < 0.05;
export const strength = (r: number) => { const a = Math.abs(r); return a < 0.1 ? "almost no" : a < 0.3 ? "a weak" : a < 0.5 ? "a moderate" : "a strong"; };
/** Rough size words for ε² (Kruskal–Wallis effect size). */
export const epsLabel = (e: number) => (e < 0.01 ? "a negligible" : e < 0.06 ? "a small" : e < 0.14 ? "a moderate" : "a large");
export const predLabel = (k: string) => (k.startsWith("group:") ? groupLabel(k.slice(6)) : PREDICTORS.find((p) => p.key === k)?.label ?? k);

/** Live results from the database, refreshed every 30 seconds. */
export function useResults() {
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
  return { data, error };
}

/** Opening of every research section: tabs, a small numbered eyebrow, title and intro. */
export function SectionHead({ n, title, intro, action }: { n: number; title: string; intro: React.ReactNode; action?: React.ReactNode }) {
  return (
    <>
      <SectionNav />
      <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-serif text-lg italic text-burgundy-light">Section {n} of 4</p>
          <h1 className="mt-1 text-title">{title}</h1>
          <div className="mt-3 max-w-3xl text-[1.0625rem] leading-relaxed text-ink-soft">{intro}</div>
        </div>
        {action}
      </div>
    </>
  );
}

/**
 * Shows a section built from live data. Data sections stay hidden until this
 * browser has submitted the survey, so earlier results can't influence answers.
 * The research team opens them from the admin page.
 */
export function LiveSection({ n, title, intro, children }: { n: number; title: string; intro: React.ReactNode; children: (d: Payload) => React.ReactNode }) {
  const done = useCompleted();
  if (done === null) return <div className="page py-16 text-ink-faint">Loading…</div>;
  if (!done) return <ResultsLocked n={n} />;
  return <LiveSectionInner n={n} title={title} intro={intro}>{children}</LiveSectionInner>;
}

function LiveSectionInner({ n, title, intro, children }: { n: number; title: string; intro: React.ReactNode; children: (d: Payload) => React.ReactNode }) {
  const { data, error } = useResults();
  return (
    <div className="page py-8 sm:py-10">
      <SectionHead n={n} title={title} intro={intro} />
      {data && <p className="mt-4 text-sm text-ink-faint" aria-live="polite">Calculated from {data.n} response{data.n === 1 ? "" : "s"}. Updated {new Date(data.updatedAt).toLocaleTimeString()}, refreshes every 30 seconds.</p>}
      {error && !data && <p className="mt-8 text-burgundy-light">{error}</p>}
      {!data && !error && <p className="mt-8 text-ink-faint" aria-live="polite">Loading the latest responses…</p>}
      {data && <div className="mt-6 space-y-5">{children(data)}</div>}
      <SectionPager />
    </div>
  );
}

function ResultsLocked({ n }: { n: number }) {
  return (
    <div className="page py-8 sm:py-10">
      <SectionNav />
      <div className="max-w-2xl py-12 sm:py-16">
        <p className="font-serif text-lg italic text-burgundy-light">No peeking, sorry.</p>
        <h1 className="mt-2 text-title">This section unlocks after you take the survey</h1>
        <p className="lede mt-5">We keep everyone’s answers hidden until you’ve submitted yours, so what other students said can’t influence how you describe your own week.</p>
        <div className="mt-8"><Button asChild size="lg"><Link href="/survey">Take the survey</Link></Button></div>
        <p className="mt-6 text-sm text-ink-faint">Already took it on another device? Results unlock in the browser you used to submit. {n > 1 && <>The <Link className="link" href="/methodology">methodology</Link> is open to everyone.</>}</p>
      </div>
    </div>
  );
}

export function Card({ title, note, n, plain, children, className = "" }: { title: string; note?: React.ReactNode; n?: React.ReactNode; plain?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`min-w-0 break-inside-avoid rounded-[3px] border border-rule bg-card p-5 sm:p-6 ${className}`}>
      <h2 className="font-serif text-[1.45rem] leading-snug">{title}</h2>
      <div className="mt-3">{children}</div>
      {n && <SampleSize>{n}</SampleSize>}
      {plain && <Plain>{plain}</Plain>}
      {note && <p className="mt-3 text-sm leading-relaxed text-ink-faint">{note}</p>}
    </section>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-[3px] border border-dashed border-rule p-4 text-[0.9375rem] text-ink-faint">{children}</p>;
}

/** Horizontal bar rows with an optional 95% CI whisker. */
export function Rows({ items, max, unit = "", decimals = 2 }: { items: { label: string; sub?: string; value: number | null; lo?: number; hi?: number; color?: string; note?: string; target?: number }[]; max: number; unit?: string; decimals?: number }) {
  const at = (v: number) => `${Math.max(0, Math.min(100, (v / max) * 100))}%`;
  return (
    <div className="space-y-3">
      {items.map((it) => (
        <div key={it.label} className="grid grid-cols-[minmax(0,8.5rem)_minmax(0,1fr)_3.5rem] items-center gap-3 text-base sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)_3.75rem]">
          <div className="leading-tight">{it.label}{it.sub && <span className="block text-[0.8125rem] text-ink-faint">{it.sub}</span>}</div>
          {it.value === null ? (
            <span className="text-sm text-ink-faint">{it.note}</span>
          ) : (
            <div className="relative h-5 rounded-sm bg-rule/60" title={it.lo !== undefined ? `${f(it.value)} (95% CI ${f(it.lo)} to ${f(it.hi)})` : `${it.value}${unit}`}>
              <div className="absolute inset-y-0 left-0 rounded-sm" style={{ width: at(it.value), background: it.color ?? RED }} />
              {it.target !== undefined && <div className="absolute -inset-y-1 w-0.5 bg-ink" style={{ left: at(it.target) }} />}
              {it.lo !== undefined && it.hi !== undefined && (
                <div className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-ink" style={{ left: at(it.lo), width: `calc(${at(it.hi)} - ${at(it.lo)})` }}>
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

export function Details({ title, children, open = false }: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details className="group rounded-[3px] border border-rule bg-card" open={open}>
      <summary className="cursor-pointer list-none px-5 py-4 text-[1.0625rem] font-semibold [&::-webkit-details-marker]:hidden">
        <span className="mr-2 inline-block text-burgundy-light transition-transform group-open:rotate-90">›</span>{title}
      </summary>
      <div className="space-y-3 border-t border-rule px-5 py-4 text-base leading-relaxed">{children}</div>
    </details>
  );
}

/** Data table. Numbers right-align; pass left for tables of text. */
export function Table({ head, rows, min = "32rem", left = false }: { head: string[]; rows: React.ReactNode[][]; min?: string; left?: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="data-table text-[0.9375rem] sm:text-base" style={{ minWidth: min }}>
        <thead><tr>{head.map((h, i) => <th key={h + i} className={i && !left ? "text-right" : ""}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={j && !left ? "text-right tabular-nums" : ""}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export function ComparisonDetails({ c, what }: { c: Comparison; what: string }) {
  return (
    <>
      <p><b>Question.</b> Do stress ratings differ between {what}? Stress is an ordinal 1–5 rating, so the primary test is Kruskal–Wallis, which compares ranks rather than means. H₀: the groups have the same distribution of stress ratings. H₁: at least one group differs. α = 0.05.</p>
      <Table head={["Test", "Role", "Statistic", "df", "p", "Effect size"]} rows={[
        ["Kruskal–Wallis", "Primary", `H = ${f(c.kruskal.H)}`, `${c.kruskal.df}`, fpv(c.kruskal.p), `ε² = ${f(c.kruskal.epsilon2, 3)}`],
        ["One-way ANOVA", "Supplementary", `F = ${f(c.anova.F)}`, `${c.anova.df1}, ${c.anova.df2}`, fpv(c.anova.p), `η² = ${f(c.anova.eta2, 3)}, ω² = ${f(c.anova.omega2, 3)}`],
        ["Welch’s ANOVA", "Supplementary", `F = ${f(c.welch.F)}`, `${c.welch.df1}, ${f(c.welch.df2, 1)}`, fpv(c.welch.p), ""],
      ]} />
      <p><b>Result.</b> The Kruskal–Wallis test is {c.significant ? <b>statistically significant</b> : "not statistically significant"} (H = {f(c.kruskal.H)}, p {fp(c.kruskal.p)}, ε² = {f(c.kruskal.epsilon2, 3)}). {c.significant ? "At least one group’s stress ratings differ from another’s; the pairwise tests below show which." : "This sample does not show a clear difference between groups, which is not the same as showing they are identical."}</p>
      <Plain>{c.significant
        ? <>Stress ratings were not the same across these groups: a difference this large would be unlikely if the groups really had the same stress levels. The effect size (ε² = {f(c.kruskal.epsilon2, 3)}) says group membership accounts for {epsLabel(c.kruskal.epsilon2)} share of the differences in stress ranks.</>
        : <>The groups’ stress ratings were similar enough that the differences we see could easily come from chance. Group membership accounts for {epsLabel(c.kruskal.epsilon2)} share of the differences in stress ranks (ε² = {f(c.kruskal.epsilon2, 3)}).</>}</Plain>
      {c.pairwise && (
        <>
          <p><b>Pairwise follow-up.</b> Dunn’s test for each pair of groups, with Holm’s correction because several pairs are tested at once.</p>
          <Table head={["Pair", "Mean rank difference", "z", "p (raw)", "p (Holm)"]} rows={c.pairwise.map((x) => [`${x.a} vs. ${x.b}`, f(x.rank_diff, 1), f(x.z), fpv(x.p), fpv(x.p_holm)])} />
        </>
      )}
      <p><b>Is the supplementary ANOVA reasonable here?</b> Levene’s test for equal variances: W = {f(c.levene.W)}, p {fp(c.levene.p)} ({c.equalVar ? "variances look similar" : "variances differ"}). Shapiro–Wilk normality in each group: {c.normality.map((x) => `${x.label} (n = ${x.n}) W = ${f(x.W, 3)}, p ${fp(x.p)}`).join("; ")}. {c.anovaAssumptionsReasonable ? "ANOVA’s assumptions look reasonable, so it can be read alongside Kruskal–Wallis." : "At least one ANOVA assumption is not met, so the ANOVA results should only be read as a rough comparison of means."}</p>
    </>
  );
}
