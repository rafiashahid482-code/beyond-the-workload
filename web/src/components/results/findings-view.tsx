"use client";

/**
 * Section 4: Findings and conclusion. Every sentence here is assembled from the
 * live statistics; nothing is written in advance, so the conclusions always
 * match the data on screen.
 */
import { MIN_CORR, MIN_GROUP } from "@/lib/results";
import { Card, Empty, LiveSection, Table, f, fp, pct, type Payload } from "./shared";
import { Verdict } from "./analysis-view";

export function FindingsView() {
  return (
    <LiveSection n={4} title="Findings and conclusion" intro="What the data says so far, whether each hypothesis is supported, and how far the results can be trusted. This page is written automatically from the same live statistics as the previous sections, so it changes as new responses come in.">
      {(d) => <Body d={d} />}
    </LiveSection>
  );
}

type Hyp = Payload["hypotheses"][number];

function evidence(h: Hyp, d: Payload) {
  if (h.verdict === "pending") return h.kind === "groups" ? `Needs ${MIN_GROUP}+ responses in at least two target departments` : `Needs ${MIN_CORR}+ responses (currently ${d.n})`;
  if (h.kind === "groups" && h.kruskal) return `Kruskal–Wallis H(${h.kruskal.df}) = ${f(h.kruskal.H)}, p ${fp(h.kruskal.p)}, ε² = ${f(h.kruskal.epsilon2, 3)}`;
  if (h.corr) return `ρ = ${f(h.corr.r)} (95% CI ${f(h.corr.ci_low)} to ${f(h.corr.ci_high)}), Holm p ${fp(h.corr.p_holm)}, n = ${h.corr.n}`;
  return "";
}
const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

function Body({ d }: { d: Payload }) {
  const desc = (k: string) => d.descriptives.find((v) => v.key === k)?.stats;
  const topSource = d.sources?.filter((s) => s.n !== null).sort((a, b) => (b.n ?? 0) - (a.n ?? 0))[0];
  const topCategory = d.categories?.filter((c) => c.n !== null).sort((a, b) => (b.n ?? 0) - (a.n ?? 0))[0];
  const strongest = [...d.correlations].sort((a, b) => Math.abs(b.r) - Math.abs(a.r))[0];
  const groupsKnown = d.groupCounts.filter((g) => g.target);

  const byVerdict = (v: Hyp["verdict"]) => d.hypotheses.filter((h) => h.verdict === v);
  const tested = d.hypotheses.filter((h) => h.verdict !== "pending");
  const name = (h: Hyp) => `${h.id} (${h.title.toLowerCase()})`;
  const workload = d.hypotheses.filter((h) => h.id === "H2a" || h.id === "H2b");
  const juggling = d.hypotheses.filter((h) => ["H3", "H4", "H5"].includes(h.id));
  const allTested = [...workload, ...juggling].every((h) => h.verdict !== "pending");
  const workSupported = workload.some((h) => h.verdict === "supported"), juggleSupported = juggling.some((h) => h.verdict === "supported");

  const learned: React.ReactNode[] = [];
  learned.push(<>{d.n} student{d.n === 1 ? "" : "s"} took the survey, {pct(Math.min(1, d.n / d.target))} of our target of {d.target}. By department: {groupsKnown.map((g) => `${g.label} ${g.n ?? "fewer than 5"}`).join(", ")}.</>);
  if (d.overall) learned.push(<>Average stress was <b>{f(d.overall.mean)}</b> on the 1–5 scale (95% CI {f(d.overall.ci_low)} to {f(d.overall.ci_high)}), with a median of {f(d.overall.median, 1)}.{d.levels && <> {pct(d.levels[2].p)} of students reported elevated stress (4 or 5), and {pct(d.levels[0].p)} reported low stress (1 or 2).</>}</>);
  const study = desc("study_hours"), cls = desc("class_hours"), work = desc("work_hours"), sleep = desc("sleep_hours");
  if (study && cls && work && sleep) learned.push(<>In a typical week, the median student spent {f(cls.median, 1)} hours in classes and labs, {f(study.median, 1)} hours studying outside class and {f(work.median, 1)} hours at a paid job, and slept {f(sleep.median, 1)} hours a night.</>);
  if (topCategory?.n) learned.push(<>The most common responsibility outside coursework was <b>{topCategory.label.toLowerCase()}</b> ({topCategory.n} of {d.n} students).</>);
  if (topSource?.n) learned.push(<>The most common biggest source of stress was <b>{topSource.label.toLowerCase()}</b> ({topSource.n} students).</>);
  if (strongest) learned.push(<>The strongest relationship with stress was {strongest.label.split(" (")[0].toLowerCase()} (ρ = {f(strongest.r)}, Holm p {fp(strongest.p_holm)}){strongest.p_holm < 0.05 ? ", which is statistically significant" : ", which is not statistically significant"}.</>);

  return (
    <>
      <Card title="What we learned">
        {d.n === 0 ? <Empty>No responses yet. Findings will appear here automatically.</Empty> : (
          <ul className="space-y-3 text-[1.0625rem] leading-relaxed">
            {learned.map((x, i) => <li key={i} className="flex gap-3"><span className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full bg-burgundy-light" /><span>{x}</span></li>)}
          </ul>
        )}
      </Card>

      <Card title="Were our hypotheses supported?" note="“Supported” means the Holm-adjusted p is below 0.05 and the relationship runs in the predicted direction. “Not supported” means this sample did not show a clear effect, which is not proof that no effect exists.">
        <Table left min="48rem" head={["", "Hypothesis", "Evidence", "Verdict"]}
          rows={d.hypotheses.map((h) => [<b key="id">{h.id}</b>, <span key="c" className="block text-left">{h.claim}</span>, <span key="e" className="block text-left text-ink-soft">{evidence(h, d)}</span>, <Verdict key="v" v={h.verdict} />])} />
      </Card>

      <section className="panel p-6 sm:p-8">
        <h2 className="text-[1.75rem]">Conclusion</h2>
        <div className="prose-serif mt-4 max-w-3xl">
          {tested.length === 0 ? (
            <p>We can’t draw statistical conclusions yet. With {d.n} response{d.n === 1 ? "" : "s"}, none of our hypothesis tests has enough data to run: the relationship tests need at least {MIN_CORR} responses and the comparison between majors needs at least {MIN_GROUP} in each of two departments. This conclusion will write itself as soon as those thresholds are reached.</p>
          ) : (
            <>
              <p>
                We could test {tested.length} of our {d.hypotheses.length} hypotheses.{" "}
                {byVerdict("supported").length > 0 ? <>The data supports {list(byVerdict("supported").map(name))}. </> : <>None of them is supported by the data so far. </>}
                {byVerdict("not_supported").length > 0 && <>We did not find clear evidence for {list(byVerdict("not_supported").map(name))}. </>}
                {byVerdict("opposite").length > 0 && <>For {list(byVerdict("opposite").map(name))}, the relationship was significant but ran opposite to what we predicted. </>}
                {byVerdict("pending").length > 0 && <>{list(byVerdict("pending").map(name))} still {byVerdict("pending").length === 1 ? "needs" : "need"} more responses.</>}
              </p>
              {allTested && (
                <p>
                  Our central question was whether stress comes from the work itself or from everything students juggle.{" "}
                  {juggleSupported && !workSupported && `In this sample, stress tracked what students were juggling (${list(juggling.filter((h) => h.verdict === "supported").map((h) => h.title.toLowerCase()))}) more closely than their hours of coursework.`}
                  {workSupported && !juggleSupported && "In this sample, stress tracked academic hours more closely than the number of other things students were juggling."}
                  {workSupported && juggleSupported && `In this sample, both academic hours (${list(workload.filter((h) => h.verdict === "supported").map((h) => h.title.toLowerCase()))}) and what students were juggling (${list(juggling.filter((h) => h.verdict === "supported").map((h) => h.title.toLowerCase()))}) were related to stress.`}
                  {!workSupported && !juggleSupported && "In this sample, neither academic hours nor the amount students were juggling showed a clear relationship with stress."}
                </p>
              )}
              <p>These are associations in a self-selected sample. They show which factors go together with stress for the students who responded, not what causes it.</p>
            </>
          )}
        </div>
      </section>

      <section className="panel p-6 sm:p-8">
        <h2 className="text-[1.75rem]">Limitations</h2>
        <dl className="mt-5 grid gap-x-10 gap-y-5 text-base leading-relaxed md:grid-cols-2">
          <div><dt className="font-serif text-xl text-ink">Sample size</dt><dd className="mt-1 text-ink-soft">We have {d.n} of our target {d.target} responses, and {d.groupsAtTarget} of {d.targetGroups} departments have reached {d.targetPerGroup}. Smaller samples give wider confidence intervals and less power, so real but modest effects can go undetected.</dd></div>
          <div><dt className="font-serif text-xl text-ink">Convenience sample</dt><dd className="mt-1 text-ink-soft">Students chose to take part after seeing the survey link, so the results describe the people who responded. They may not represent all Rutgers students, and students who feel more (or less) stressed may have been more likely to answer.</dd></div>
          <div><dt className="font-serif text-xl text-ink">Self-reported answers</dt><dd className="mt-1 text-ink-soft">Every answer is a student’s own estimate of the past seven days. Hours and minutes are approximate, and people interpret a 1–5 stress scale differently.</dd></div>
          <div><dt className="font-serif text-xl text-ink">Unequal group sizes</dt><dd className="mt-1 text-ink-soft">Some departments and majors have many more responses than others. Smaller groups have wider confidence intervals, groups under {MIN_GROUP} are not analyzed separately, and differences involving small groups are less reliable.</dd></div>
          <div><dt className="font-serif text-xl text-ink">Correlation is not causation</dt><dd className="mt-1 text-ink-soft">A relationship between, for example, sleep and stress does not show that one causes the other. Stress could affect sleep, sleep could affect stress, or something else could affect both.</dd></div>
          <div><dt className="font-serif text-xl text-ink">A one-week snapshot</dt><dd className="mt-1 text-ink-soft">Each response describes a single week. A week with an exam or a heavy shift schedule may not be typical for that student, and the timing of data collection in the semester can shift the averages.</dd></div>
        </dl>
      </section>
    </>
  );
}
