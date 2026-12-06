"use client";

/** Section 2: Results. Descriptive statistics of everyone who has taken the survey so far. */
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { MIN_GROUP } from "@/lib/results";
import { STRESS_LABELS } from "@/lib/survey";
import { AXIS, Card, Empty, LiveSection, MUTED, RED, Rows, TOOLTIP, Table, f, pct, type Payload } from "./shared";
import { BoxPlots, Histogram, niceTicks } from "./charts";

export function LiveResults() {
  return (
    <LiveSection n={2} title="Results" intro="Who took the survey and what they told us, summarized with descriptive statistics. Every number is calculated from the responses stored in our database and updates on its own as more students respond. Small groups stay hidden to protect anonymity.">
      {(d) => <Body d={d} />}
    </LiveSection>
  );
}

const stressColor = (v: number) => (v >= 4 ? RED : v === 3 ? "#9A5A64" : "#5A504C");

function Body({ d }: { d: Payload }) {
  const progress = Math.min(100, (d.n / d.target) * 100);
  const desc = (key: string) => d.descriptives.find((v) => v.key === key);
  return (
    <>
      <div className="grid gap-px overflow-hidden rounded-[3px] border border-rule bg-rule sm:grid-cols-3">
        <div className="bg-card p-5">
          <p className="text-[0.9375rem] text-ink-faint">Sample size (n)</p>
          <p className="text-4xl font-semibold tabular-nums">{d.n} <span className="text-lg font-normal text-ink-faint">of {d.target}</span></p>
          <div className="mt-2 h-1.5 rounded-full bg-rule"><div className="h-full rounded-full bg-burgundy" style={{ width: `${progress}%` }} /></div>
        </div>
        <div className="bg-card p-5">
          <p className="text-[0.9375rem] text-ink-faint">Average stress (1–5)</p>
          <p className="text-4xl font-semibold tabular-nums">{d.overall ? f(d.overall.mean) : "—"}</p>
          <p className="text-[0.9375rem] text-ink-faint">{d.overall ? `95% CI ${f(d.overall.ci_low)} to ${f(d.overall.ci_high)}` : `Shown after ${MIN_GROUP} responses`}</p>
        </div>
        <div className="bg-card p-5">
          <p className="text-[0.9375rem] text-ink-faint">Elevated perceived stress (4–5)</p>
          <p className="text-4xl font-semibold tabular-nums">{d.levels ? pct(d.levels[2].p) : "—"}</p>
          <p className="text-[0.9375rem] text-ink-faint">{d.levels ? `95% CI ${pct(d.levels[2].low)} to ${pct(d.levels[2].high)}` : `Shown after ${MIN_GROUP} responses`}</p>
        </div>
      </div>

      {d.n === 0 ? <Empty>No responses yet. Tables and charts appear here as soon as students start submitting the survey.</Empty> : (
        <>
          <h2 className="pt-6">Who responded</h2>
          <div className="grid gap-5 lg:grid-cols-2">
            <Card title="Responses by department" note={`Target: ${d.targetPerGroup} per department (white line). ${d.groupsAtTarget} of ${d.targetGroups} departments have reached it. Counts under 5 are hidden.`}>
              <Rows max={Math.max(d.targetPerGroup * 1.2, ...d.groupCounts.map((g) => g.n ?? 0))} decimals={0} items={d.groupCounts.map((g) => ({
                label: g.label, color: g.color, value: g.n, target: g.target ? d.targetPerGroup : undefined, note: "Fewer than 5",
                sub: g.value === "engineering" ? `ISE ${d.departments[0].n ?? "<5"}, other engineering ${d.departments[1].n ?? "<5"}` : undefined,
              }))} />
            </Card>
            <Card title="Responses by academic year" note="Question 2. Counts under 5 are hidden.">
              <Rows max={Math.max(1, ...d.years.map((y) => y.n ?? 0))} decimals={0} items={d.years.filter((y) => y.n !== null || y.value !== "other").map((y) => ({ label: y.label, value: y.n, color: MUTED, note: "Fewer than 5" }))} />
            </Card>
          </div>

          <h2 className="pt-6">Descriptive statistics</h2>
          <Card title="Summary of every variable" note={<>Quartiles use linear interpolation (the same method as Excel’s QUARTILE.INC). IQR = Q3 − Q1. The 95% confidence interval for the mean uses the t distribution: mean ± t₀.₉₇₅ × SD / √n. Stress, task switching and deadline worry are 1–5 ratings, so their median and quartiles are the most faithful summary; the mean is shown for comparison.</>}>
            {d.descriptives.length ? (
              <Table min="56rem" head={["Variable", "n", "Mean", "SD", "Min", "Q1", "Median", "Q3", "Max", "IQR", "95% CI (mean)"]}
                rows={d.descriptives.map((v) => [v.label, v.stats.n, f(v.stats.mean), f(v.stats.sd), f(v.box.min, 1), f(v.stats.q1, 1), f(v.stats.median, 1), f(v.stats.q3, 1), f(v.box.max, 1), f(v.box.iqr, 1), `${f(v.stats.ci_low)} to ${f(v.stats.ci_high)}`])} />
            ) : <Empty>Shown after {MIN_GROUP} responses. Currently {d.n}.</Empty>}
          </Card>

          <h2 className="pt-6">Frequency distributions</h2>
          <div className="grid gap-5 lg:grid-cols-2">
            <Card title="How stressed students feel" note={<>Question 3, the past seven days. Descriptive groups: 1–2 low, 3 moderate, 4–5 elevated perceived stress. Not a clinical assessment. {d.levels && d.levels.map((l) => `${l.label}: ${pct(l.p)} (95% CI ${pct(l.low)}–${pct(l.high)})`).join(" · ")}</>}>
              {d.distribution ? (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={d.distribution.map((x) => ({ label: `${x.value}`, name: STRESS_LABELS[x.value - 1], n: x.n }))} margin={{ top: 24, left: -18, right: 8 }}>
                    <CartesianGrid vertical={false} stroke="#3A3230" />
                    <XAxis dataKey="label" {...AXIS} tickLine={false} interval={0} />
                    <YAxis allowDecimals={false} {...AXIS} tickLine={false} axisLine={false} />
                    <Tooltip {...TOOLTIP} labelFormatter={(_l, p) => p?.[0]?.payload?.name ?? ""} formatter={(v) => [v, "Responses"]} />
                    <Bar dataKey="n" isAnimationActive={false}>{d.distribution.map((x) => <Cell key={x.value} fill={stressColor(x.value)} />)}<LabelList dataKey="n" position="top" fontSize={14} fill="#C7BBAE" /></Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : <Empty>Shown after 5 responses.</Empty>}
              <p className="text-center text-sm text-ink-faint">1 = not stressed at all · 5 = extremely stressed</p>
            </Card>
            <Card title="Frequency tables for the 1–5 ratings" note="Count, percentage and cumulative percentage of responses at each level.">
              {d.frequencies.length ? (
                <div className="space-y-5">
                  {d.frequencies.map((t) => (
                    <div key={t.key}>
                      <p className="mb-1 font-semibold">{t.label}</p>
                      <Table min="24rem" head={["Level", "n", "%", "Cumulative %"]} rows={t.rows.map((r) => [`${r.value} · ${r.label}`, r.n, pct(r.pct, 1), pct(r.cum_pct, 1)])} />
                    </div>
                  ))}
                </div>
              ) : <Empty>Shown after {MIN_GROUP} responses.</Empty>}
            </Card>
          </div>

          <h2 className="pt-6">Histograms</h2>
          {d.histograms.length ? (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {d.histograms.map((h) => {
                const s = desc(h.key);
                return (
                  <Card key={h.key} title={h.short} note={s ? `Mean ${f(s.stats.mean, 1)}, median ${f(s.stats.median, 1)}, SD ${f(s.stats.sd, 1)}.` : undefined}>
                    <Histogram bins={h.bins} axis={`${h.label.replace(/ \(.*\)$/, "")}: ${h.unit}`} />
                  </Card>
                );
              })}
            </div>
          ) : <Empty>Histograms appear after {MIN_GROUP} responses.</Empty>}

          <h2 className="pt-6">Box plots</h2>
          {d.descriptives.length ? (
            <Card title="Spread of workload, work, planning and sleep" note="Each variable has its own scale. Box = middle 50% of students (Q1 to Q3); thick line = median; whiskers reach the furthest value within 1.5 × IQR; circles are outliers beyond that.">
              <div className="grid gap-x-10 gap-y-6 lg:grid-cols-2">
                {d.descriptives.filter((v) => ["class_hours", "study_hours", "work_hours", "planning_minutes", "sleep_hours", "responsibilities"].includes(v.key)).map((v) => (
                  <div key={v.key}>
                    <p className="mb-2 font-semibold">{v.short} <span className="font-normal text-ink-faint">({v.unit})</span></p>
                    <BoxPlots items={[{ label: `Median ${f(v.stats.median, 1)}`, sub: `IQR ${f(v.stats.q1, 1)} to ${f(v.stats.q3, 1)}`, box: v.box }]} domain={[0, niceTicks(v.box.max).at(-1)!]} ticks={niceTicks(v.box.max)} />
                  </div>
                ))}
              </div>
            </Card>
          ) : <Empty>Box plots appear after {MIN_GROUP} responses.</Empty>}

          <h2 className="pt-6">What students are carrying</h2>
          <div className="grid gap-5 lg:grid-cols-2">
            <Card title="What students juggle" note="Question 7. Number of students who spent time on each type of responsibility in the past seven days. Students could pick more than one. Counts under 5 are hidden.">
              {d.categories ? <Rows max={Math.max(1, d.n)} decimals={0} items={d.categories.map((c) => ({ label: c.label, value: c.n, color: MUTED, note: "Fewer than 5" }))} /> : <Empty>Shown after 5 responses.</Empty>}
            </Card>
            <Card title="Biggest source of stress" note="Question 12. The most common answer is shown in red. Counts under 5 are hidden.">
              {d.sources ? <Rows max={Math.max(1, ...d.sources.map((s) => s.n ?? 0))} decimals={0} items={d.sources.map((s) => ({ label: s.label, value: s.n, color: s.n !== null && s.n === Math.max(...d.sources!.map((x) => x.n ?? 0)) ? RED : MUTED, note: "Fewer than 5" }))} /> : <Empty>Shown after 5 responses.</Empty>}
            </Card>
          </div>
        </>
      )}
    </>
  );
}
