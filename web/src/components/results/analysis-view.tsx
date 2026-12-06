"use client";

/** Section 3: Statistical analysis. Hypothesis tests for majors and for each workload factor. */
import { MIN_CORR, MIN_GROUP } from "@/lib/results";
import { PREDICTORS, groupLabel } from "@/lib/survey";
import { Card, ComparisonDetails, Details, Empty, LiveSection, Plain, Rows, Table, f, fp, fpv, predLabel, ruleText, sig, strength, type Payload } from "./shared";
import { BoxPlots, MeanBars } from "./charts";

export function AnalysisView() {
  return (
    <LiveSection n={3} title="Statistical analysis" intro="We test each hypothesis against the responses collected so far. Every test is two-sided at α = 0.05. Results recalculate automatically as new responses arrive, so a test that is waiting for more data will run on its own once our reporting rules are met.">
      {(d) => <Body d={d} />}
    </LiveSection>
  );
}

export function Verdict({ v }: { v: Payload["hypotheses"][number]["verdict"] }) {
  const map = {
    supported: ["Supported", "bg-[#8FB083]/20 text-[#B5D0AA] border-[#8FB083]/50"],
    not_supported: ["Not supported", "bg-rule/60 text-ink-soft border-rule"],
    opposite: ["Opposite direction", "bg-burgundy/20 text-burgundy-light border-burgundy/50"],
    pending: ["Waiting for data", "border-dashed border-rule text-ink-faint"],
  } as const;
  const [label, cls] = map[v];
  return <span className={`inline-block whitespace-nowrap rounded-[3px] border px-2 py-0.5 text-sm ${cls}`}>{label}</span>;
}

/** How each factor reads in a sentence ("students with more …"). */
export const MORE: Record<string, string> = {
  class_hours: "more class and lab hours", study_hours: "more study hours", work_hours: "more paid work hours", responsibilities: "more types of responsibilities",
  task_switching: "more frequent task switching", deadline_worry: "more deadline worry", planning_minutes: "more planning time", sleep_hours: "more sleep",
};

/** Plain-language reading of a Spearman result. */
export function corrPlain(key: string, c: { r: number; p_holm: number }) {
  const more = MORE[key] ?? "more of this factor", dir = c.r > 0 ? "higher" : "lower";
  return sig(c.p_holm)
    ? <>Students with {more} tended to report {dir} stress. The relationship is {strength(c.r).replace(/^an? /, "")} and unlikely to be explained by chance alone, but it shows that the two go together, not that one causes the other.</>
    : <>In this sample we can’t tell this relationship apart from chance: students with {more} did not reliably report higher or lower stress (the slight {c.r > 0 ? "upward" : "downward"} pattern could easily be random).</>;
}

const groupCounts = (d: Payload) => d.groupCounts.filter((g) => g.target).map((g) => `${g.label} ${g.n ?? "<5"}`).join(" · ");

function Body({ d }: { d: Payload }) {
  const t = d.departmentTest, part = d.partialDepartmentTest;
  const corrHyp = d.hypotheses.filter((h) => h.kind === "corr");
  const sigCorr = d.correlations.filter((c) => sig(c.p_holm));
  const nLine = `n = ${d.n} student${d.n === 1 ? "" : "s"}`;
  return (
    <>
      <Card title="Hypotheses and tests" note={<>Stress is a 1–5 rating, so we use rank-based tests: Spearman’s ρ for relationships (tied answers get average ranks) and Kruskal–Wallis with a tie correction for comparing majors. Eight factors are correlated with stress at once (the six hypotheses plus two exploratory factors), so their p-values are adjusted with Holm’s method to keep the overall chance of a false positive at 5%. A hypothesis counts as supported only when the adjusted p is below 0.05 <i>and</i> the relationship runs in the predicted direction.</>}>
        <Table left min="46rem" head={["", "Hypothesis (H₁)", "Null hypothesis (H₀)", "Test", "Status"]}
          rows={d.hypotheses.map((h) => [<b key="id">{h.id}</b>, h.claim, h.kind === "groups" ? h.h0 : `No relationship between ${h.title.toLowerCase()} and stress (ρ = 0).`, h.test, <Verdict key="v" v={h.verdict} />])} />
      </Card>

      <h2 className="pt-6">H1 · Stress across majors</h2>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Stress by department: box plots" n={groupCounts(d)} note={`Box = middle 50% of ratings, thick line = median, whiskers within 1.5 × IQR, circles = outliers. A department appears once it has ${MIN_GROUP} responses (our reporting rule).`}>
          <BoxPlots items={d.stressByGroup.map((g) => ({ label: g.label, color: g.color, sub: g.n ? `n = ${g.n}` : undefined, box: g.box }))} domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} axisTitle="Stress rating (1–5)" />
        </Card>
        <Card title="Mean stress by department" n={groupCounts(d)} note={`Mean stress rating (1–5) with 95% confidence intervals (black whiskers). A department appears once it has ${MIN_GROUP} responses (our reporting rule).`}>
          <Rows max={5} items={d.stressByGroup.map((g) => ({ label: g.label, color: g.color, sub: g.n ? `n = ${g.n}` : undefined, value: g.stats ? g.stats.mean : null, lo: g.stats?.ci_low, hi: g.stats?.ci_high, note: "Not enough responses yet" }))} />
          <p className="mt-2 text-center text-[0.9375rem] text-ink-soft">Average stress (1–5)</p>
        </Card>
      </div>
      <Card title="Test result for H1: all four target departments" n={t ? `n = ${t.groups.reduce((a, g) => a + g.n, 0)} (${t.groups.map((g) => `${g.label} ${g.n}`).join(" · ")})` : undefined}>
        {t ? (
          <div className="space-y-3 text-base leading-relaxed"><ComparisonDetails c={t} what={t.groups.map((g) => g.label).join(", ")} /></div>
        ) : <Empty>H1 compares all four target departments, so it is tested only when Engineering, Computer Science, Political Science and Biological Sciences each have at least {MIN_GROUP} responses (our reporting rule, not a guarantee of reliability). Currently {d.eligibleDepartments} of 4 do. “Other majors” is never part of H1 because it mixes many different programs.</Empty>}
      </Card>
      {part && (
        <Card title={`Partial comparison: ${part.groups.length} of 4 departments (not a test of H1)`} n={`n = ${part.groups.reduce((a, g) => a + g.n, 0)} (${part.groups.map((g) => `${g.label} ${g.n}`).join(" · ")})`}
          note={`${part.missing.join(" and ")} ${part.missing.length === 1 ? "has" : "have"} fewer than ${MIN_GROUP} responses, so this comparison leaves ${part.missing.length === 1 ? "it" : "them"} out. It is reported separately and does not count as evidence for or against H1.`}>
          <div className="space-y-3 text-base leading-relaxed"><ComparisonDetails c={part} what={part.groups.map((g) => g.label).join(", ")} /></div>
        </Card>
      )}

      <Card title="Engineering majors" n={d.engineering.n ? `n = ${d.engineering.n} engineering students` : undefined} note={`Compares Industrial and Systems Engineering with other engineering majors. A major is shown separately once it has ${MIN_GROUP} responses (our reporting rule).`}>
        {d.engineering.majors.length === 0 ? <Empty>No engineering responses yet.</Empty> : (
          <Rows max={5} items={d.engineering.majors.map((m) => ({ label: m.label, sub: m.n ? `n = ${m.n}` : undefined, value: m.stats ? m.stats.mean : null, lo: m.stats?.ci_low, hi: m.stats?.ci_high, color: "#6F95C8", note: "Not enough responses yet" }))} />
        )}
        {d.engineering.iseVsOther ? (() => { const e = d.engineering.iseVsOther!; const zeroIn = e.test.ci_low <= 0 && e.test.ci_high >= 0; return (
          <>
            <p className="mt-4 text-base">ISE students average {f(e.ise.mean)} and other engineering students average {f(e.other.mean)}. The difference of {f(e.test.diff)} is {sig(e.test.p) ? <b>statistically significant</b> : "not statistically significant"} (Welch’s t = {f(e.test.t)}, df = {f(e.test.df, 1)}, p {fp(e.test.p)}, 95% CI {f(e.test.ci_low)} to {f(e.test.ci_high)}, Hedges’ g = {f(e.test.hedges_g)}).</p>
            <Plain>ISE students rated their stress {f(Math.abs(e.test.diff))} points {e.test.diff > 0 ? "higher" : "lower"} on average. {zeroIn ? "The confidence interval includes zero, so the true difference could be nothing at all." : "The confidence interval does not include zero, so a real difference is likely for students like these."}</Plain>
          </>
        ); })() : <p className="mt-4 text-[0.9375rem] text-ink-faint">The ISE versus other engineering comparison runs once each side has at least {MIN_GROUP} responses (our reporting rule).</p>}
        {d.engineering.majorTest && <div className="mt-4 space-y-3 border-t border-rule pt-4 text-base"><ComparisonDetails c={d.engineering.majorTest} what="engineering majors" /></div>}
      </Card>

      <h2 className="pt-6">H2–H6 · Workload, work, responsibilities, switching and sleep</h2>
      <p className="-mt-2 max-w-3xl text-ink-soft">Each chart shows the average stress rating for students in each range of the factor, so a rising pattern means students with more of that factor report more stress. The test below each chart uses every individual response, not the group averages.</p>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {corrHyp.map((h) => {
          const rel = d.relationships.find((r) => r.key === h.key)!;
          const c = h.corr;
          return (
            <Card key={h.id} title={`${h.id} · ${h.title}`} n={`${nLine}; ranges with fewer than 5 are left blank`} plain={c ? corrPlain(h.key, c) : undefined}
              note={c ? <>Spearman ρ = {f(c.r)} (95% CI {f(c.ci_low)} to {f(c.ci_high)}), Holm-adjusted p {fp(c.p_holm)}. {sig(c.p_holm) ? `${strength(c.r)[0].toUpperCase()}${strength(c.r).slice(1)} ${c.r > 0 ? "positive" : "negative"} relationship that is statistically significant.` : "Not statistically significant."}</> : ruleText(MIN_CORR, "responses", d.n)}>
              <div className="mb-2 flex items-center justify-between gap-3"><p className="text-sm text-ink-faint">Predicted: {h.direction > 0 ? "more → higher stress" : "less → higher stress"}</p><Verdict v={h.verdict} /></div>
              <MeanBars bins={rel.bins} xTitle={rel.axis} />
            </Card>
          );
        })}
      </div>

      <Card title="All relationships with stress" n={d.correlations.length ? `${nLine} for every factor` : undefined}
        plain={d.correlations.length ? (sigCorr.length ? <>After adjusting for testing eight factors at once, {sigCorr.length} of them showed a relationship with stress that is unlikely to be chance: {sigCorr.map((c) => `${c.label.split(" (")[0].toLowerCase()} (${c.r > 0 ? "higher" : "lower"} stress)`).join(", ")}.</> : <>After adjusting for testing eight factors at once, none of them showed a relationship with stress that we can tell apart from chance.</>) : undefined}
        note={<>ρ is the effect size: about 0.1 is small, 0.3 moderate and 0.5 large. Its 95% confidence interval uses Fisher’s z transformation with the Bonett–Wright standard error for Spearman’s ρ. Deadline worry and planning time are exploratory (no hypothesis was set in advance) but are included in the Holm adjustment.</>}>
        {d.correlations.length ? (
          <Table min="44rem" head={["Factor", "Hypothesis", "Spearman ρ", "95% CI", "p (raw)", "p (Holm)", "n"]}
            rows={d.correlations.map((c) => [c.label, d.hypotheses.find((h) => h.kind === "corr" && h.key === c.key)?.id ?? "Exploratory", f(c.r), `${f(c.ci_low)} to ${f(c.ci_high)}`, fpv(c.p), fpv(c.p_holm), c.n])} />
        ) : <Empty>{ruleText(MIN_CORR, "responses", d.n)}</Empty>}
      </Card>

      <h2 className="pt-6">All factors together</h2>
      <OrdinalModelCard d={d} />

      <Details title="Supplementary: linear regression treating stress as a number">
        <p className="text-ink-soft">This model treats the 1–5 rating as if the gaps between levels were equal, which is a simplification for an ordinal outcome. It is shown only as a check on the ordinal model above.</p>
        {d.regression ? (() => {
          const r = d.regression!;
          const sigTerms = r.coefs.filter((c) => c.p_holm !== undefined && sig(c.p_holm));
          return (
            <>
              <p>n = {r.n}, R² = {f(r.r2, 3)}, adjusted R² = {f(r.adj_r2, 3)}, F({r.k}, {r.df_resid}) = {f(r.F)}, p {fp(r.F_p)}, Cohen’s f² = {f(r.f2, 3)}.</p>
              <Table min="48rem" head={["Term", "b", "SE", "Std. β", "95% CI", "p (raw)", "p (Holm)", "VIF"]} rows={r.coefs.map((c) => [c.term === "Intercept" ? "Intercept" : predLabel(c.term), f(c.b, 3), f(c.se, 3), c.beta === null ? "" : f(c.beta, 3), `${f(c.ci_low, 3)} to ${f(c.ci_high, 3)}`, fpv(c.p), c.p_holm === undefined ? "" : fpv(c.p_holm), c.vif === null ? "" : f(c.vif, 2)])} />
              <p><b>Result.</b> Together, the factors explain {f(r.r2 * 100, 1)}% of the variation in stress. {sigTerms.length ? <>Statistically significant factors: {sigTerms.map((c) => `${predLabel(c.term).split(" (")[0].toLowerCase()} (b = ${f(c.b, 3)})`).join(", ")}.</> : "No individual factor is statistically significant (Holm-adjusted) once the others are controlled for."} Department terms are compared with {groupLabel(r.reference)}.</p>
              <p><b>Assumption checks.</b> Residual normality (Shapiro–Wilk): W = {f(r.checks.shapiro_resid?.W, 3)}, p {fp(r.checks.shapiro_resid?.p)}. Constant variance (Breusch–Pagan): LM = {f(r.checks.breusch_pagan.LM)}, p {fp(r.checks.breusch_pagan.p)}. Largest VIF: {f(r.checks.max_vif)} {r.checks.max_vif > 5 ? "(some factors overlap heavily, so their individual coefficients are less reliable)" : "(no serious overlap between factors)"}.</p>
              <Plain>Taken together, the factors account for {f(r.r2 * 100, 0)}% of the differences in stress between students; the rest comes from things the survey did not measure.</Plain>
            </>
          );
        })() : <p>{ruleText(d.minRegression, `responses from departments with ${MIN_GROUP}+ responses (about 10 per model term)`, d.regressionN)}</p>}
      </Details>
    </>
  );
}

function OrdinalModelCard({ d }: { d: Payload }) {
  const o = d.ordinal;
  if (!o) return (
    <Card title="Ordinal logistic regression">
      <Empty>The combined model has {PREDICTORS.length} factors plus department. {ruleText(d.minRegression, `responses from departments with ${MIN_GROUP}+ responses (about 10 per model term)`, d.regressionN)}</Empty>
    </Card>
  );
  const usable = o.stable && o.proportionalOdds !== false;
  const sigTerms = o.coefs.filter((c) => c.p_holm !== undefined && sig(c.p_holm));
  const brantP = (term: string) => o.brant?.terms.find((x) => x.term === term)?.p;
  return (
    <Card title="Ordinal logistic regression (proportional odds)" n={`n = ${o.n} students; stress levels modelled: ${o.levelLabels.join(", ")}`}
      plain={!o.stable
        ? <>The model did not settle on stable estimates with the current data, so we do not interpret it. The individual tests for H2–H6 above remain the main evidence.</>
        : o.proportionalOdds === false
          ? <>The model’s key assumption, that each factor shifts stress by the same amount across all levels, does not hold here (Brant p {fp(o.brant!.p)}). A single odds ratio per factor would be misleading, so we rely on the individual tests for H2–H6 instead.</>
          : sigTerms.length
            ? <>{o.proportionalOdds === null && "The proportional-odds assumption could not be checked with the current data, so read this with caution. "}Holding the other factors constant, {sigTerms.map((c) => `each extra unit of ${predLabel(c.term).split(" (")[0].toLowerCase()} multiplies the odds of a higher stress rating by ${f(c.or)}`).join("; ")}. These are associations, not causes.</>
            : <>{o.proportionalOdds === null && "The proportional-odds assumption could not be checked with the current data. "}Once all factors are considered together, none of them is significantly associated with stress after the Holm adjustment.</>}
      note={<>This model suits an ordered 1–5 outcome: it estimates how each factor changes the odds of a higher stress rating, holding the others constant. Odds ratio (OR) above 1 = higher stress; below 1 = lower stress. Stress levels with fewer than {MIN_GROUP} responses are merged with a neighboring level. Wald p-values; Holm adjustment across the eight factors. Department terms are compared with {groupLabel(o.reference)}.</>}>
      <p className="text-base">Model fit: likelihood-ratio χ²({o.lr_df}) = {f(o.lr)}, p {fp(o.lr_p)}; McFadden pseudo-R² = {f(o.mcfadden, 3)}. Proportional-odds check (Brant): {o.brant ? <>χ²({o.brant.df}) = {f(o.brant.chi2)}, p {fp(o.brant.p)}: {o.proportionalOdds ? "assumption reasonable" : <b>assumption not met</b>}</> : "could not be computed with the current data"}.</p>
      <div className={`mt-3 ${usable ? "" : "opacity-60"}`}>
        <Table min="50rem" head={["Term", "b (log-odds)", "Odds ratio", "95% CI (OR)", "p (raw)", "p (Holm)", "Brant p"]}
          rows={o.coefs.map((c) => [predLabel(c.term), f(c.b, 3), f(c.or, 3), `${f(c.or_low, 3)} to ${f(c.or_high, 3)}`, fpv(c.p), c.p_holm === undefined ? "" : fpv(c.p_holm), fpv(brantP(c.term))])} />
      </div>
    </Card>
  );
}
