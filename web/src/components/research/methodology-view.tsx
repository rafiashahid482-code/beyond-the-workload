"use client";

/** Section 1: Research methodology. Open to everyone; it describes the study, not the data. */
import { HYPOTHESES, MIN_CORR, MIN_COUNT, MIN_GROUP, TARGET_PER_GROUP, TARGET_TOTAL } from "@/lib/results";
import { GROUPS, TARGET_GROUPS } from "@/lib/survey";
import { Card, SectionHead, Table } from "@/components/results/shared";
import { SectionPager } from "./section-nav";

const VARIABLES: [string, string, string, string][] = [
  ["Perceived stress", "Q3", "Ordinal, 1–5", "Outcome (dependent variable)"],
  ["Major / department", "Q1", "Nominal", "Grouping variable (H1)"],
  ["Academic year", "Q2", "Ordinal", "Describes the sample"],
  ["Class and lab hours", "Q4", "Ratio, hours in past 7 days", "Predictor (H2a)"],
  ["Study hours outside class", "Q5", "Ratio, hours in past 7 days", "Predictor (H2b)"],
  ["Paid work hours", "Q6", "Ratio, hours in past 7 days", "Predictor (H3)"],
  ["Responsibility categories", "Q7", "Count 0–8, from a select-all list", "Predictor (H4)"],
  ["Task switching", "Q8", "Ordinal, 1–5 (never to very often)", "Predictor (H5)"],
  ["Deadline worry", "Q9", "Ordinal, 1–5 (never to very often)", "Exploratory"],
  ["Planning time", "Q10", "Ratio, minutes per day", "Exploratory"],
  ["Sleep", "Q11", "Ratio, hours per night", "Predictor (H6)"],
  ["Biggest source of stress", "Q12", "Nominal", "Descriptive"],
];

const COLLECTION: [string, string][] = [
  ["Instrument", "A 12-question online questionnaire on this website, about three minutes long. Every time-based question refers to the same period, the past seven days, so answers describe one comparable week."],
  ["Participants and sampling", "Current Rutgers–New Brunswick students who chose to take part through the survey link (a voluntary convenience sample). Each participant confirms they are a current student before starting."],
  ["Anonymity", "No names, NetIDs, RUIDs or email addresses are collected. Each response gets a random ID that is not linked to the person."],
  ["Storage", "Answers go to the website’s server and are stored in a secure Postgres database (Supabase). Raw responses are never public: only the research team can open them after signing in."],
  ["Quality control", "Responses from a browser that already submitted, or completed in under 20 seconds, are flagged for review before they count. Research-team test submissions are recorded separately and always left out of the analysis."],
  ["Analysis", "Statistics are calculated live from the stored responses each time a results page loads, at α = 0.05. Stress is analyzed as an ordered 1–5 rating: Spearman correlations and Kruskal–Wallis tests (both corrected for tied answers), Holm adjustment for multiple tests, and a proportional-odds ordinal logistic regression for all factors together."],
];

export function MethodologyView() {
  return (
    <div className="page py-8 sm:py-10">
      <SectionHead n={1} title="Research methodology" intro="What we set out to learn, what we predicted, what we measured and how we collected the data." />

      <div className="mt-8 grid gap-5 lg:grid-cols-[1.1fr_1fr]">
        <section className="panel p-6 sm:p-8">
          <h2 className="text-[1.75rem]">Research objective</h2>
          <div className="prose-serif mt-4">
            <p>Is student stress about the work itself, or about everything we carry in our heads? Our objective is to find out whether perceived stress among Rutgers students is related to academic workload, or also to the paid work, outside responsibilities and constant task switching that sit on top of it, and whether stress differs between majors.</p>
          </div>
        </section>
        <Card title="Research questions">
          <ol className="space-y-3 text-[1.0625rem] leading-relaxed">
            <li><span className="mr-2 font-serif text-lg text-burgundy-light">RQ1</span>Do students in different majors report different levels of stress?</li>
            <li><span className="mr-2 font-serif text-lg text-burgundy-light">RQ2</span>Is stress related to academic workload, paid work hours, the number of outside responsibilities, task switching and sleep?</li>
          </ol>
        </Card>
      </div>

      <h2 className="pt-10">Hypotheses</h2>
      <div className="mt-4">
        <Card title="What we predicted" note="All tests are two-sided at α = 0.05. The predicted direction is stated in advance; a hypothesis is only counted as supported if the result is significant and runs in that direction.">
          <Table left min="46rem" head={["", "Alternative hypothesis (H₁)", "Null hypothesis (H₀)", "Planned test"]}
            rows={HYPOTHESES.map((h) => [<b key="id">{h.id}</b>, h.claim, h.kind === "groups" ? `${h.h0} Tested only when all four departments meet our reporting rule.` : `No relationship between ${h.title.toLowerCase()} and stress (ρ = 0).`, h.test])} />
        </Card>
      </div>

      <h2 className="pt-10">Survey variables</h2>
      <div className="mt-4">
        <Card title="What each question measures" note="Stress is kept on its original 1–5 scale for every analysis. The low, moderate and elevated groups shown to participants are a descriptive summary only, not a clinical measure.">
          <Table left min="44rem" head={["Variable", "Question", "Type and scale", "Role in the analysis"]} rows={VARIABLES.map((v) => [v[0], v[1], v[2], v[3]])} />
        </Card>
      </div>

      <h2 className="pt-10">Target departments</h2>
      <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {TARGET_GROUPS.map((g) => {
          const grp = GROUPS.find((x) => x.value === g)!;
          return (
            <section key={g} className="rounded-[3px] border border-rule bg-card p-5" style={{ borderTop: `4px solid ${grp.color}` }}>
              <h3 className="text-[1.35rem]">{grp.label}</h3>
              {g === "engineering" && <p className="mt-2 text-base leading-relaxed text-ink-soft">Industrial and Systems Engineering plus every other engineering major. ISE is also compared with the other engineering majors.</p>}
              <p className="mt-3 text-sm text-ink-faint">Target: {TARGET_PER_GROUP} responses</p>
            </section>
          );
        })}
      </div>
      <p className="mt-3 text-[0.9375rem] text-ink-faint">Students in other majors can also take the survey. Their answers count toward overall results (target {TARGET_TOTAL} responses in total) but are not one of the groups compared in H1, because “other” mixes many different programs.</p>

      <h2 className="pt-10">Data collection</h2>
      <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {COLLECTION.map(([t, body]) => (
          <section key={t} className="rounded-[3px] border border-rule bg-card p-5">
            <h3 className="text-[1.25rem]">{t}</h3>
            <p className="mt-2 text-base leading-relaxed text-ink-soft">{body}</p>
          </section>
        ))}
      </div>

      <h2 className="pt-10">Our reporting rules</h2>
      <div className="mt-4">
        <Card title="Minimum sample sizes we set for this study" note="These rules are our own choices for this project. They keep very small groups out of view (protecting anonymity) and stop us from reporting results from a handful of answers. Meeting a rule does not guarantee that a result is statistically reliable: results near the minimum still have wide confidence intervals and limited power.">
          <Table left min="36rem" head={["What is reported", "Our minimum"]} rows={[
            ["Any count shown on the site", `${MIN_COUNT} responses (smaller counts appear as “fewer than ${MIN_COUNT}”)`],
            ["Averages, quartiles, histograms and confidence intervals", `${MIN_GROUP} responses (per group, for group results)`],
            ["Correlations with stress (H2–H6)", `${MIN_CORR} responses`],
            ["H1: comparison of majors", `${MIN_GROUP} responses in every one of the four target departments`],
            ["Combined ordinal regression", "About 10 responses per model term (at least 50); stress levels with fewer than 10 responses are merged with a neighbor"],
          ]} />
        </Card>
      </div>

      <SectionPager />
    </div>
  );
}
