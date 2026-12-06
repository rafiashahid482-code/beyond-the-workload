"use client";

/** Section 2: Results. Descriptive statistics of everyone who has taken the survey so far. */
import { MIN_COUNT, MIN_GROUP } from "@/lib/results";
import { STRESS_LABELS } from "@/lib/survey";
import { Card, Empty, LiveSection, MUTED, Plain, RED, Rows, Table, f, pct, ruleText, type Payload } from "./shared";
import { BoxPlots, CountBars, Histogram, niceTicks } from "./charts";

export function LiveResults() {
  return (
    <LiveSection n={2} title="Results" intro="Who took the survey and what they told us about the week before they responded, summarized with descriptive statistics. Every number is calculated from the responses stored in our database and updates on its own as more students respond. Small groups stay hidden to protect anonymity.">
      {(d) => <Body d={d} />}
    </LiveSection>
  );
}

const stressColor = (v: number) => (v >= 4 ? RED : v === 3 ? "#9A5A64" : "#5A504C");
const top = <T extends { n: number | null }>(xs: T[] | null) => (xs ?? []).filter((x) => x.n !== null).sort((a, b) => (b.n ?? 0) - (a.n ?? 0))[0];

function Body({ d }: { d: Payload }) {
  const progress = Math.min(100, (d.n / d.target) * 100);
  const desc = (key: string) => d.descriptives.find((v) => v.key === key);
  const stress = desc("stress"), study = desc("study_hours");
  const nLine = `n = ${d.n} student${d.n === 1 ? "" : "s"}`;
  const modal = d.distribution ? [...d.distribution].sort((a, b) => b.n - a.n)[0] : null;
  const topCat = top(d.categories), topSrc = top(d.sources);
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
          <p className="text-[0.9375rem] text-ink-faint">{d.overall ? `95% CI ${f(d.overall.ci_low)} to ${f(d.overall.ci_high)}` : `Shown from ${MIN_GROUP} responses (our reporting rule)`}</p>
        </div>
        <div className="bg-card p-5">
          <p className="text-[0.9375rem] text-ink-faint">Elevated perceived stress (4–5)</p>
          <p className="text-4xl font-semibold tabular-nums">{d.levels ? pct(d.levels[2].p) : "—"}</p>
          <p className="text-[0.9375rem] text-ink-faint">{d.levels ? `95% CI ${pct(d.levels[2].low)} to ${pct(d.levels[2].high)} (Wilson)` : `Shown from ${MIN_GROUP} responses (our reporting rule)`}</p>
        </div>
      </div>
      {d.overall && d.levels && (
        <Plain>On a 1–5 scale, the students who responded averaged {f(d.overall.mean)} for the surveyed week. Allowing for sampling error, the average for students like them is plausibly between {f(d.overall.ci_low)} and {f(d.overall.ci_high)}, and between {pct(d.levels[2].low)} and {pct(d.levels[2].high)} of them would rate their stress 4 or 5.</Plain>
      )}

      {d.n === 0 ? <Empty>No responses yet. Tables and charts appear here as soon as students start submitting the survey.</Empty> : (
        <>
          <h2 className="pt-6">Who responded</h2>
          <div className="grid gap-5 lg:grid-cols-2">
            <Card title="Responses by department" n={`${nLine} in total`} note={`Target: ${d.targetPerGroup} per department (white line). ${d.groupsAtTarget} of ${d.targetGroups} departments have reached it. Counts under ${MIN_COUNT} are hidden to protect anonymity.`}>
              <Rows max={Math.max(d.targetPerGroup * 1.2, ...d.groupCounts.map((g) => g.n ?? 0))} decimals={0} items={d.groupCounts.map((g) => ({
                label: g.label, color: g.color, value: g.n, target: g.target ? d.targetPerGroup : undefined, note: `Fewer than ${MIN_COUNT}`,
                sub: g.value === "engineering" ? `ISE ${d.departments[0].n ?? `<${MIN_COUNT}`}, other engineering ${d.departments[1].n ?? `<${MIN_COUNT}`}` : undefined,
              }))} />
            </Card>
            <Card title="Responses by academic year" n={`${nLine} in total`} note={`Question 2. Counts under ${MIN_COUNT} are hidden.`}>
              <Rows max={Math.max(1, ...d.years.map((y) => y.n ?? 0))} decimals={0} items={d.years.filter((y) => y.n !== null || y.value !== "other").map((y) => ({ label: y.label, value: y.n, color: MUTED, note: `Fewer than ${MIN_COUNT}` }))} />
            </Card>
          </div>

          <h2 className="pt-6">Descriptive statistics</h2>
          <Card title="Summary of every variable" n={d.descriptives.length ? `${nLine} for every variable` : undefined}
            plain={stress && study ? <>Half of the students rated their stress {f(stress.stats.median, 1)} or lower, and the middle half of answers fell between {f(stress.stats.q1, 1)} and {f(stress.stats.q3, 1)}. During the surveyed week, the middle student studied {f(study.stats.median, 1)} hours outside class.</> : undefined}
            note={<>Quartiles use linear interpolation (the same method as Excel’s QUARTILE.INC). IQR = Q3 − Q1. The 95% confidence interval for the mean uses the t distribution: mean ± t₀.₉₇₅ × SD / √n. Stress, task switching and deadline worry are 1–5 ratings, so their median and quartiles are the most faithful summary; the mean is shown for comparison.</>}>
            {d.descriptives.length ? (
              <Table min="56rem" head={["Variable", "n", "Mean", "SD", "Min", "Q1", "Median", "Q3", "Max", "IQR", "95% CI (mean)"]}
                rows={d.descriptives.map((v) => [v.label, v.stats.n, f(v.stats.mean), f(v.stats.sd), f(v.box.min, 1), f(v.stats.q1, 1), f(v.stats.median, 1), f(v.stats.q3, 1), f(v.box.max, 1), f(v.box.iqr, 1), `${f(v.stats.ci_low)} to ${f(v.stats.ci_high)}`])} />
            ) : <Empty>{ruleText(MIN_GROUP, "responses", d.n)}</Empty>}
          </Card>

          <h2 className="pt-6">Frequency distributions</h2>
          <div className="grid gap-5 lg:grid-cols-2">
            <Card title="How stressed students feel" n={d.distribution ? nLine : undefined}
              plain={modal && d.levels ? <>The most common answer was {modal.value} ({STRESS_LABELS[modal.value - 1].toLowerCase()}, {modal.n} students). {pct(d.levels[2].p)} chose 4 or 5.</> : undefined}
              note={<>Question 3, the past seven days. Descriptive groups: 1–2 low, 3 moderate, 4–5 elevated perceived stress. Not a clinical assessment. {d.levels && d.levels.map((l) => `${l.label}: ${pct(l.p)} (95% CI ${pct(l.low)}–${pct(l.high)})`).join(" · ")}</>}>
              {d.distribution ? (
                <CountBars gap="18%" xTitle="Stress rating: 1 = not stressed at all, 5 = extremely stressed" bins={d.distribution.map((x) => ({ label: `${x.value}`, name: STRESS_LABELS[x.value - 1], n: x.n }))} colors={d.distribution.map((x) => stressColor(x.value))} />
              ) : <Empty>{ruleText(MIN_COUNT, "responses", d.n)}</Empty>}
            </Card>
            <Card title="Frequency tables for the 1–5 ratings" n={d.frequencies.length ? `${nLine} for each question` : undefined}
              plain={d.frequencies.length ? <>The cumulative column adds up the levels: for example, {pct(d.frequencies[0].rows[2].cum_pct)} of students rated their stress 3 or lower.</> : undefined}
              note="Count, percentage and cumulative percentage of responses at each level.">
              {d.frequencies.length ? (
                <div className="space-y-5">
                  {d.frequencies.map((t) => (
                    <div key={t.key}>
                      <p className="mb-1 font-semibold">{t.label}</p>
                      <Table min="24rem" head={["Level", "n", "%", "Cumulative %"]} rows={t.rows.map((r) => [`${r.value} · ${r.label}`, r.n, pct(r.pct, 1), pct(r.cum_pct, 1)])} />
                    </div>
                  ))}
                </div>
              ) : <Empty>{ruleText(MIN_GROUP, "responses", d.n)}</Empty>}
            </Card>
          </div>

          <h2 className="pt-6">Histograms</h2>
          {d.histograms.length ? (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {d.histograms.map((h) => {
                const s = desc(h.key), mode = [...h.bins].sort((a, b) => b.n - a.n)[0];
                return (
                  <Card key={h.key} title={h.short} n={nLine} plain={<>The most common range was {mode.label} ({mode.n} students).</>} note={s ? `Mean ${f(s.stats.mean, 1)}, median ${f(s.stats.median, 1)}, SD ${f(s.stats.sd, 1)}.` : undefined}>
                    <Histogram bins={h.bins} axis={`${h.label.replace(/ \(.*\)$/, "")} (${h.unit})`} />
                  </Card>
                );
              })}
            </div>
          ) : <Empty>{ruleText(MIN_GROUP, "responses", d.n)}</Empty>}

          <h2 className="pt-6">Box plots</h2>
          {d.descriptives.length ? (
            <Card title="Spread of workload, work, planning and sleep" n={`${nLine} for each variable`}
              plain="A wider box means students differed more from one another on that variable; circles mark unusually high or low answers."
              note="Each variable has its own scale. Box = middle 50% of students (Q1 to Q3); thick line = median; whiskers reach the furthest value within 1.5 × IQR; circles are outliers beyond that.">
              <div className="grid gap-x-10 gap-y-6 lg:grid-cols-2">
                {d.descriptives.filter((v) => ["class_hours", "study_hours", "work_hours", "planning_minutes", "sleep_hours", "responsibilities"].includes(v.key)).map((v) => (
                  <div key={v.key}>
                    <p className="mb-2 font-semibold">{v.short}</p>
                    <BoxPlots items={[{ label: `Median ${f(v.stats.median, 1)}`, sub: `IQR ${f(v.stats.q1, 1)} to ${f(v.stats.q3, 1)}`, box: v.box }]} domain={[0, niceTicks(v.box.max).at(-1)!]} ticks={niceTicks(v.box.max)} axisTitle={v.unit} />
                  </div>
                ))}
              </div>
            </Card>
          ) : <Empty>{ruleText(MIN_GROUP, "responses", d.n)}</Empty>}

          <h2 className="pt-6">What students are carrying</h2>
          <div className="grid gap-5 lg:grid-cols-2">
            <Card title="What students juggle" n={`${nLine}; each could choose more than one`}
              plain={topCat?.n ? <>{topCat.label} was the most common responsibility outside coursework ({topCat.n} of {d.n} students).</> : undefined}
              note={`Question 7. Number of students who spent time on each type of responsibility in the past seven days. Counts under ${MIN_COUNT} are hidden.`}>
              {d.categories ? <Rows max={Math.max(1, d.n)} decimals={0} items={d.categories.map((c) => ({ label: c.label, value: c.n, color: MUTED, note: `Fewer than ${MIN_COUNT}` }))} /> : <Empty>{ruleText(MIN_COUNT, "responses", d.n)}</Empty>}
            </Card>
            <Card title="Biggest source of stress" n={nLine}
              plain={topSrc?.n ? <>{topSrc.label} was named most often as the biggest source of stress ({topSrc.n} students).</> : undefined}
              note={`Question 12. The most common answer is shown in red. Counts under ${MIN_COUNT} are hidden.`}>
              {d.sources ? <Rows max={Math.max(1, ...d.sources.map((s) => s.n ?? 0))} decimals={0} items={d.sources.map((s) => ({ label: s.label, value: s.n, color: s.n !== null && s.n === Math.max(...d.sources!.map((x) => x.n ?? 0)) ? RED : MUTED, note: `Fewer than ${MIN_COUNT}` }))} /> : <Empty>{ruleText(MIN_COUNT, "responses", d.n)}</Empty>}
            </Card>
          </div>
        </>
      )}
    </>
  );
}
