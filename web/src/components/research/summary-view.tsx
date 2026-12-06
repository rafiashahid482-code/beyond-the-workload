"use client";

/**
 * Printable research summary. Same live data as the four sections, laid out
 * as a short report. Printing uses the print stylesheet in globals.css
 * (dark text on white paper).
 */
import Link from "next/link";
import { MIN_CORR, MIN_GROUP } from "@/lib/results";
import { STRESS_LABELS } from "@/lib/survey";
import { useCompleted } from "@/lib/completion";
import { Button } from "@/components/ui/button";
import { Card, Empty, Rows, Table, f, pct, ruleText, useResults, type Payload } from "@/components/results/shared";
import { BoxPlots, CountBars, MeanBars } from "@/components/results/charts";
import { ConclusionText, HypothesisVerdicts, learnedItems } from "@/components/results/findings-view";

export const TEAM = "Syeda Rafia Shahid, Joshua Kim, Sami Karvan and Nitza Quezada";
export const AFFILIATION = "Rutgers University–New Brunswick";

const REFERENCES = [
  "Barbayannis, G., Bandari, M., Zheng, X., Baquerizo, H., Pecor, K. W., & Ming, X. (2022). Academic stress and mental well-being in college students: Correlations, affected groups, and COVID-19. Frontiers in Psychology, 13, 886344. https://doi.org/10.3389/fpsyg.2022.886344",
  "Bonett, D. G., & Wright, T. A. (2000). Sample size requirements for estimating Pearson, Kendall and Spearman correlations. Psychometrika, 65(1), 23–28. https://doi.org/10.1007/BF02294183",
  "Brant, R. (1990). Assessing proportionality in the proportional odds model for ordinal logistic regression. Biometrics, 46(4), 1171–1178. https://doi.org/10.2307/2532457",
  "Cohen, S., Kamarck, T., & Mermelstein, R. (1983). A global measure of perceived stress. Journal of Health and Social Behavior, 24(4), 385–396. https://doi.org/10.2307/2136404",
  "Dunn, O. J. (1964). Multiple comparisons using rank sums. Technometrics, 6(3), 241–252. https://doi.org/10.1080/00401706.1964.10490181",
  "Holm, S. (1979). A simple sequentially rejective multiple test procedure. Scandinavian Journal of Statistics, 6(2), 65–70.",
  "Hyndman, R. J., & Fan, Y. (1996). Sample quantiles in statistical packages. The American Statistician, 50(4), 361–365. https://doi.org/10.1080/00031305.1996.10473566",
  "Kruskal, W. H., & Wallis, W. A. (1952). Use of ranks in one-criterion variance analysis. Journal of the American Statistical Association, 47(260), 583–621. https://doi.org/10.1080/01621459.1952.10483441",
  "Mark, G., Gudith, D., & Klocke, U. (2008). The cost of interrupted work: More speed and stress. Proceedings of the SIGCHI Conference on Human Factors in Computing Systems, 107–110. https://doi.org/10.1145/1357054.1357072",
  "Masicampo, E. J., & Baumeister, R. F. (2011). Consider it done! Plan making can eliminate the cognitive effects of unfulfilled goals. Journal of Personality and Social Psychology, 101(4), 667–683. https://doi.org/10.1037/a0024192",
  "McCullagh, P. (1980). Regression models for ordinal data. Journal of the Royal Statistical Society: Series B, 42(2), 109–142. https://doi.org/10.1111/j.2517-6161.1980.tb01109.x",
  "Spearman, C. (1904). The proof and measurement of association between two things. The American Journal of Psychology, 15(1), 72–101. https://doi.org/10.2307/1412159",
  "Tomczak, M., & Tomczak, E. (2014). The need to report effect size estimates revisited: An overview of some recommended measures of effect size. Trends in Sport Sciences, 21(1), 19–25.",
  "Wilson, E. B. (1927). Probable inference, the law of succession, and statistical inference. Journal of the American Statistical Association, 22(158), 209–212. https://doi.org/10.1080/01621459.1927.10502953",
];

export function SummaryView() {
  const done = useCompleted();
  if (done === null) return <div className="page py-16 text-ink-faint">Loading…</div>;
  if (!done) return (
    <div className="page max-w-2xl py-16">
      <p className="font-serif text-lg italic text-burgundy-light">No peeking, sorry.</p>
      <h1 className="mt-2 text-title">The summary unlocks after you take the survey</h1>
      <div className="mt-8"><Button asChild size="lg"><Link href="/survey">Take the survey</Link></Button></div>
    </div>
  );
  return <Summary />;
}

function Summary() {
  const { data: d, error } = useResults();
  return (
    <div className="page max-w-5xl py-8 sm:py-10">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-rule pb-4">
        <Link href="/findings" className="text-ink-soft hover:text-ink">← Findings & conclusion</Link>
        <Button onClick={() => window.print()}>Print or save as PDF</Button>
      </div>
      {error && !d && <p className="text-burgundy-light">{error}</p>}
      {!d && !error && <p className="text-ink-faint">Loading the latest responses…</p>}
      {d && <Report d={d} />}
    </div>
  );
}

function Report({ d }: { d: Payload }) {
  const desc = (k: string) => d.descriptives.find((v) => v.key === k);
  const keyVars = ["stress", "class_hours", "study_hours", "work_hours", "responsibilities", "task_switching", "sleep_hours"];
  const corrHyp = d.hypotheses.filter((h) => h.kind === "corr");
  const generated = new Date(d.updatedAt);
  return (
    <article className="space-y-6">
      <div className="border-b border-rule pb-5">
        <p className="font-serif text-lg italic text-burgundy-light">Research summary</p>
        <h1 className="mt-1 text-title">Beyond the Workload</h1>
        <p className="mt-2 font-serif text-xl italic text-ink-soft">Is it the work itself, or everything we carry in our heads?</p>
        <p className="mt-4 text-base text-ink-soft">{TEAM} · {AFFILIATION}</p>
        <p className="mt-1 text-sm text-ink-faint">Generated {generated.toLocaleString()} from n = {d.n} survey responses (research-team test records excluded). Figures update as responses arrive; this copy reflects the data at the time shown.</p>
      </div>

      <section>
        <h2 className="text-[1.75rem]">1. Objective and hypotheses</h2>
        <p className="mt-3 max-w-3xl text-base leading-relaxed">We asked whether perceived stress among Rutgers students is associated with academic workload alone, or also with paid work, outside responsibilities, task switching and sleep, and whether stress differs between four target majors. Each student described the past seven days.</p>
        <div className="mt-4"><HypothesisVerdicts d={d} /></div>
      </section>

      <section>
        <h2 className="text-[1.75rem]">2. Method</h2>
        <p className="mt-3 max-w-3xl text-base leading-relaxed">An anonymous 12-question online survey of current Rutgers–New Brunswick students (voluntary convenience sample). Stress is a 1–5 rating analyzed as ordinal: Spearman correlations and Kruskal–Wallis tests with tie corrections, Holm adjustment across the eight factors, and proportional-odds ordinal logistic regression with a Brant check. α = 0.05, two-sided. Our reporting rules (minimums we set, not reliability guarantees): {MIN_GROUP} responses per group, {MIN_CORR} for correlations, and all four departments at {MIN_GROUP}+ before H1 is tested.</p>
      </section>

      <section>
        <h2 className="text-[1.75rem]">3. Results</h2>
        <ul className="mt-3 space-y-2 text-base leading-relaxed">
          {learnedItems(d).map((x, i) => <li key={i} className="flex gap-3"><span className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full bg-burgundy-light" /><span>{x}</span></li>)}
        </ul>
        <div className="mt-5">
          {d.descriptives.length ? (
            <Table min="44rem" head={["Variable", "n", "Mean", "SD", "Q1", "Median", "Q3", "95% CI (mean)"]}
              rows={keyVars.map((k) => desc(k)!).map((v) => [v.label, v.stats.n, f(v.stats.mean), f(v.stats.sd), f(v.stats.q1, 1), f(v.stats.median, 1), f(v.stats.q3, 1), `${f(v.stats.ci_low)} to ${f(v.stats.ci_high)}`])} />
          ) : <Empty>{ruleText(MIN_GROUP, "responses", d.n)}</Empty>}
        </div>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <Card title="Stress ratings" n={`n = ${d.n} students`}>
            {d.distribution ? <CountBars gap="18%" xTitle="Stress rating: 1 = not stressed at all, 5 = extremely stressed" bins={d.distribution.map((x) => ({ label: `${x.value}`, name: STRESS_LABELS[x.value - 1], n: x.n }))} /> : <Empty>Not enough responses yet.</Empty>}
            {d.levels && <p className="mt-2 text-sm text-ink-soft">Elevated (4–5): {pct(d.levels[2].p)} (95% CI {pct(d.levels[2].low)}–{pct(d.levels[2].high)}).</p>}
          </Card>
          <Card title="Stress by department" n={d.groupCounts.filter((g) => g.target).map((g) => `${g.label} ${g.n ?? "<5"}`).join(" · ")}>
            <BoxPlots items={d.stressByGroup.filter((g) => g.value !== "other").map((g) => ({ label: g.label, color: g.color, box: g.box, sub: g.stats ? `Mean ${f(g.stats.mean)} (${f(g.stats.ci_low)}–${f(g.stats.ci_high)})` : undefined }))} domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} axisTitle="Stress rating (1–5)" />
          </Card>
        </div>
        <div className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {corrHyp.map((h) => {
            const rel = d.relationships.find((r) => r.key === h.key)!;
            return (
              <Card key={h.id} title={`${h.id} · ${h.title}`} n={h.corr ? `n = ${h.corr.n}; ρ = ${f(h.corr.r)} (95% CI ${f(h.corr.ci_low)} to ${f(h.corr.ci_high)})` : `n = ${d.n}; test waits for ${MIN_CORR}+ responses`}>
                <MeanBars bins={rel.bins} xTitle={rel.axis} height={190} />
              </Card>
            );
          })}
        </div>
        {d.departmentTest ? (
          <p className="mt-4 text-base">H1, all four departments: Kruskal–Wallis H({d.departmentTest.kruskal.df}) = {f(d.departmentTest.kruskal.H)}, p = {f(d.departmentTest.kruskal.p, 3)}, ε² = {f(d.departmentTest.kruskal.epsilon2, 3)}.</p>
        ) : <p className="mt-4 text-base text-ink-soft">H1 is not tested yet: {d.eligibleDepartments} of 4 departments meet our reporting rule of {MIN_GROUP} responses.{d.partialDepartmentTest && <> A partial comparison of {d.partialDepartmentTest.groups.length} departments gave Kruskal–Wallis p = {f(d.partialDepartmentTest.kruskal.p, 3)}; it is not a test of H1.</>}</p>}
        {d.ordinal && d.ordinal.stable && (
          <p className="mt-2 text-base">All factors together (ordinal logistic regression, n = {d.ordinal.n}): likelihood-ratio χ²({d.ordinal.lr_df}) = {f(d.ordinal.lr)}, p = {f(d.ordinal.lr_p, 3)}, McFadden R² = {f(d.ordinal.mcfadden, 3)}; proportional-odds assumption {d.ordinal.proportionalOdds === null ? "could not be checked" : d.ordinal.proportionalOdds ? "reasonable" : "not met, so odds ratios are not interpreted"}.</p>
        )}
      </section>

      <section>
        <h2 className="text-[1.75rem]">4. Conclusion</h2>
        <ConclusionText d={d} />
        <h3 className="mt-5">Limitations</h3>
        <p className="mt-2 max-w-3xl text-base leading-relaxed">Voluntary convenience sample; self-reported estimates of a single week, which may not be typical; unequal department sizes; associations rather than causes; minimum-size reporting rules that do not by themselves make a result reliable{d.n < d.target ? `; ${d.n} of a targeted ${d.target} responses so far` : ""}.</p>
      </section>

      <section>
        <h2 className="text-[1.75rem]">References</h2>
        <ol className="mt-3 space-y-2 text-[0.9375rem] leading-relaxed text-ink-soft">
          {REFERENCES.map((r) => <li key={r} className="pl-6 -indent-6">{r}</li>)}
        </ol>
      </section>
    </article>
  );
}
