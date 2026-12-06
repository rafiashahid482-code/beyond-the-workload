"use client";

/** Section 3: Statistical analysis. Hypothesis tests for majors and for each workload factor. */
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { MIN_CORR, MIN_GROUP } from "@/lib/results";
import { PREDICTORS, groupLabel } from "@/lib/survey";
import { AXIS, Card, ComparisonDetails, Details, Empty, LiveSection, RED, Rows, TOOLTIP, Table, f, fp, fpv, predLabel, sig, strength, type Payload } from "./shared";
import { BoxPlots } from "./charts";

export function AnalysisView() {
  return (
    <LiveSection n={3} title="Statistical analysis" intro="We test each hypothesis against the responses collected so far. Every test is two-sided at α = 0.05. Results recalculate automatically as new responses arrive, so a test that is waiting for more data will run on its own once there are enough responses.">
      {(d) => <Body d={d} />}
    </LiveSection>
  );
}

function Verdict({ v }: { v: Payload["hypotheses"][number]["verdict"] }) {
  const map = {
    supported: ["Supported", "bg-[#8FB083]/20 text-[#B5D0AA] border-[#8FB083]/50"],
    not_supported: ["Not supported", "bg-rule/60 text-ink-soft border-rule"],
    opposite: ["Opposite direction", "bg-burgundy/20 text-burgundy-light border-burgundy/50"],
    pending: ["Waiting for data", "border-dashed border-rule text-ink-faint"],
  } as const;
  const [label, cls] = map[v];
  return <span className={`inline-block whitespace-nowrap rounded-[3px] border px-2 py-0.5 text-sm ${cls}`}>{label}</span>;
}
export { Verdict };

function Body({ d }: { d: Payload }) {
  const h1 = d.hypotheses.find((h) => h.id === "H1")!;
  const t = d.departmentTest;
  const corrHyp = d.hypotheses.filter((h) => h.kind === "corr");
  return (
    <>
      <Card title="Hypotheses and tests" note={<>Stress is a 1–5 rating, so we use rank-based tests: Spearman’s ρ for relationships and Kruskal–Wallis for comparing majors. Eight factors are correlated with stress at once (the six hypotheses plus two exploratory factors), so their p-values are adjusted with Holm’s method to keep the chance of a false positive at 5%. A hypothesis counts as supported only when the adjusted p is below 0.05 <i>and</i> the relationship runs in the predicted direction.</>}>
        <Table left min="46rem" head={["", "Hypothesis (H₁)", "Null hypothesis (H₀)", "Test", "Status"]}
          rows={d.hypotheses.map((h) => [<b key="id">{h.id}</b>, <span key="c" className="block text-left">{h.claim}</span>, <span key="h0" className="block text-left">{h.kind === "groups" ? h.h0 : `No relationship between ${h.title.toLowerCase()} and stress (ρ = 0).`}</span>, <span key="t" className="block text-left">{h.test}</span>, <Verdict key="v" v={h.verdict} />])} />
      </Card>

      <h2 className="pt-6">H1 · Stress across majors</h2>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Stress by department: box plots" note={`Box = middle 50% of ratings, thick line = median, whiskers within 1.5 × IQR, circles = outliers. Departments appear once they have ${MIN_GROUP} responses.`}>
          <BoxPlots items={d.stressByGroup.map((g) => ({ label: g.label, color: g.color, sub: g.n ? `n = ${g.n}` : undefined, box: g.box }))} domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} />
        </Card>
        <Card title="Mean stress by department" note={`Mean stress rating (1–5) with 95% confidence intervals (black whiskers). Departments with fewer than ${MIN_GROUP} responses are not shown.`}>
          <Rows max={5} items={d.stressByGroup.map((g) => ({ label: g.label, color: g.color, sub: g.n ? `n = ${g.n}` : undefined, value: g.stats ? g.stats.mean : null, lo: g.stats?.ci_low, hi: g.stats?.ci_high, note: "Not enough responses yet" }))} />
        </Card>
      </div>
      <Card title="Test result for H1">
        {t ? (
          <div className="space-y-3 text-base leading-relaxed"><ComparisonDetails c={t} what={t.groups.map((g) => g.label).join(", ")} /></div>
        ) : <Empty>The Kruskal–Wallis test runs once at least two of the four target departments have {MIN_GROUP} or more responses. “Other majors” is not included because it mixes many different programs. {h1.verdict === "pending" && "H1 is waiting for data."}</Empty>}
      </Card>

      <Card title="Engineering majors" note="Compares Industrial and Systems Engineering with other engineering majors. Majors with fewer than 10 responses are not shown separately.">
        {d.engineering.majors.length === 0 ? <Empty>No engineering responses yet.</Empty> : (
          <Rows max={5} items={d.engineering.majors.map((m) => ({ label: m.label, sub: m.n ? `n = ${m.n}` : undefined, value: m.stats ? m.stats.mean : null, lo: m.stats?.ci_low, hi: m.stats?.ci_high, color: "#6F95C8", note: "Not enough responses yet" }))} />
        )}
        {d.engineering.iseVsOther ? (() => { const e = d.engineering.iseVsOther!; return (
          <p className="mt-4 text-base">ISE students average {f(e.ise.mean)} and other engineering students average {f(e.other.mean)}. The difference of {f(e.test.diff)} is {sig(e.test.p) ? <b>statistically significant</b> : "not statistically significant"} (Welch’s t = {f(e.test.t)}, df = {f(e.test.df, 1)}, p {fp(e.test.p)}, 95% CI {f(e.test.ci_low)} to {f(e.test.ci_high)}, Hedges’ g = {f(e.test.hedges_g)}).</p>
        ); })() : <p className="mt-4 text-[0.9375rem] text-ink-faint">The ISE versus other engineering comparison runs once each side has at least {MIN_GROUP} responses.</p>}
        {d.engineering.majorTest && <div className="mt-4 space-y-3 border-t border-rule pt-4 text-base"><ComparisonDetails c={d.engineering.majorTest} what="engineering majors" /></div>}
      </Card>

      <h2 className="pt-6">H2–H6 · Workload, work, responsibilities, switching and sleep</h2>
      <p className="-mt-2 max-w-3xl text-ink-soft">Each chart shows the average stress rating for students in each range of the factor, so a rising pattern means students with more of that factor report more stress. The test below each chart uses every individual response, not the group averages.</p>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {corrHyp.map((h) => {
          const rel = d.relationships.find((r) => r.key === h.key)!;
          const c = h.corr;
          return (
            <Card key={h.id} title={`${h.id} · ${h.title}`} note={c ? <>Spearman ρ = {f(c.r)} (95% CI {f(c.ci_low)} to {f(c.ci_high)}), Holm-adjusted p {fp(c.p_holm)}, n = {c.n}. {sig(c.p_holm) ? `${strength(c.r)[0].toUpperCase()}${strength(c.r).slice(1)} ${c.r > 0 ? "positive" : "negative"} relationship that is statistically significant.` : "Not statistically significant."} Association, not cause.</> : `The test runs after ${MIN_CORR} responses. Currently ${d.n}.`}>
              <div className="mb-2 flex items-center justify-between gap-3"><p className="text-sm text-ink-faint">Predicted: {h.direction > 0 ? "more → higher stress" : "less → higher stress"}</p><Verdict v={h.verdict} /></div>
              <ResponsiveContainer width="100%" height={210}>
                <BarChart data={rel.bins.map((b) => ({ label: b.label, mean: b.mean === null ? null : +b.mean.toFixed(2), n: b.n }))} margin={{ top: 22, left: -22, right: 4 }}>
                  <CartesianGrid vertical={false} stroke="#3A3230" />
                  <XAxis dataKey="label" {...AXIS} tickLine={false} interval={0} tick={{ ...AXIS.tick, fontSize: 12 }} />
                  <YAxis domain={[0, 5]} ticks={[0, 1, 2, 3, 4, 5]} {...AXIS} tickLine={false} axisLine={false} />
                  <Tooltip {...TOOLTIP} formatter={(v, _k, item) => [`${v} (n = ${item.payload.n})`, "Average stress"]} />
                  <Bar dataKey="mean" fill={RED} isAnimationActive={false}><LabelList dataKey="mean" position="top" fontSize={13} fill="#C7BBAE" /></Bar>
                </BarChart>
              </ResponsiveContainer>
              <p className="text-center text-sm text-ink-faint">{rel.axis}. Ranges with fewer than 5 responses are left blank.</p>
            </Card>
          );
        })}
      </div>

      <Card title="All relationships with stress" note={<>ρ is the effect size: about 0.1 is small, 0.3 moderate and 0.5 large. The 95% confidence interval for ρ uses Fisher’s z transformation. Deadline worry and planning time are exploratory (no hypothesis was set in advance) but are included in the Holm adjustment.</>}>
        {d.correlations.length ? (
          <Table min="44rem" head={["Factor", "Hypothesis", "Spearman ρ", "95% CI", "p (raw)", "p (Holm)", "n"]}
            rows={d.correlations.map((c) => [c.label, d.hypotheses.find((h) => h.kind === "corr" && h.key === c.key)?.id ?? "Exploratory", f(c.r), `${f(c.ci_low)} to ${f(c.ci_high)}`, fpv(c.p), fpv(c.p_holm), c.n])} />
        ) : <Empty>Correlations are calculated after {MIN_CORR} responses. Currently {d.n}.</Empty>}
      </Card>

      <Details title="Combined model: multiple regression of stress on every factor">
        {d.regression ? (() => {
          const r = d.regression!;
          const sigTerms = r.coefs.filter((c) => c.p_holm !== undefined && sig(c.p_holm));
          return (
            <>
              <p><b>Question.</b> Which factors are associated with stress when all of them are considered together? Each coefficient shows the change in stress (1–5) for a one-unit increase in that factor, holding the others constant. H₀ for each: b = 0. α = 0.05.</p>
              <p>n = {r.n}, R² = {f(r.r2, 3)}, adjusted R² = {f(r.adj_r2, 3)}, F({r.k}, {r.df_resid}) = {f(r.F)}, p {fp(r.F_p)}, Cohen’s f² = {f(r.f2, 3)}.</p>
              <Table min="48rem" head={["Term", "b", "SE", "Std. β", "95% CI", "p (raw)", "p (Holm)", "VIF"]} rows={r.coefs.map((c) => [c.term === "Intercept" ? "Intercept" : predLabel(c.term), f(c.b, 3), f(c.se, 3), c.beta === null ? "" : f(c.beta, 3), `${f(c.ci_low, 3)} to ${f(c.ci_high, 3)}`, fpv(c.p), c.p_holm === undefined ? "" : fpv(c.p_holm), c.vif === null ? "" : f(c.vif, 2)])} />
              <p><b>Result.</b> Together, the factors explain {f(r.r2 * 100, 1)}% of the variation in stress. {sigTerms.length ? <>Statistically significant factors: {sigTerms.map((c) => `${predLabel(c.term).split(" (")[0].toLowerCase()} (b = ${f(c.b, 3)})`).join(", ")}.</> : "No individual factor is statistically significant (Holm-adjusted) once the others are controlled for."} Department terms are compared with {groupLabel(r.reference)}.</p>
              <p><b>Assumption checks.</b> Residual normality (Shapiro–Wilk): W = {f(r.checks.shapiro_resid?.W, 3)}, p {fp(r.checks.shapiro_resid?.p)}. Constant variance (Breusch–Pagan): LM = {f(r.checks.breusch_pagan.LM)}, p {fp(r.checks.breusch_pagan.p)}. Largest VIF: {f(r.checks.max_vif)} {r.checks.max_vif > 5 ? "(some factors overlap heavily, so their individual coefficients are less reliable)" : "(no serious overlap between factors)"}.</p>
              {r.excluded > 0 && <p className="text-ink-faint">{r.excluded} responses from departments with fewer than {MIN_GROUP} responses are left out of this model.</p>}
              <p className="text-ink-faint">Stress is a 1–5 rating treated as a number, which is a simplification. Regression shows association, not cause.</p>
            </>
          );
        })() : <p>The regression has {PREDICTORS.length} factors plus department, so it needs at least {d.minRegression} responses from departments with {MIN_GROUP}+ responses (about 10 per term) before results are reliable. Currently {d.regressionN}.</p>}
      </Details>
    </>
  );
}
