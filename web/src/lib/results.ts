import { ordinalLogit, type OrdinalModel } from "./ordinal";
import { classify, CLASSIFICATIONS, CLASSIFICATION_LABEL } from "./scoring";
import { anova, describe, dunn, holm, kruskal, levene, regress, shapiroWilk, spearman, welchAnova, welchT, wilson, type Describe, type Regression } from "./stats";
import { ACADEMIC_YEARS, DEPARTMENTS, ENGINEERING_MAJORS, FREQUENCY, GROUPS, PREDICTORS, STRESS_LABELS, RESPONSIBILITY_CATEGORIES, SOURCES, TARGET_GROUPS, groupOf, type Group, type ResponseRow } from "./survey";

export const TARGET_TOTAL = 160;
export const TARGET_PER_GROUP = 30;
/** Counts below this are shown as "fewer than 5". */
export const MIN_COUNT = 5;
/** Group means, CIs and tests need at least this many responses per group. */
export const MIN_GROUP = 10;
/** Correlations need at least this many responses overall. */
export const MIN_CORR = 20;
export const ALPHA = 0.05;

const count = (n: number) => (n >= MIN_COUNT ? n : null);
const stressOf = (rows: ResponseRow[]) => rows.map((r) => r.stress);

type Bin = { label: string; test: (v: number) => boolean };
const BINS: Record<string, Bin[]> = {
  class_hours: [
    { label: "0–4", test: (v) => v < 5 }, { label: "5–9", test: (v) => v >= 5 && v < 10 }, { label: "10–14", test: (v) => v >= 10 && v < 15 },
    { label: "15–19", test: (v) => v >= 15 && v < 20 }, { label: "20+", test: (v) => v >= 20 },
  ],
  study_hours: [
    { label: "0–4", test: (v) => v < 5 }, { label: "5–9", test: (v) => v >= 5 && v < 10 }, { label: "10–14", test: (v) => v >= 10 && v < 15 },
    { label: "15–19", test: (v) => v >= 15 && v < 20 }, { label: "20–29", test: (v) => v >= 20 && v < 30 }, { label: "30+", test: (v) => v >= 30 },
  ],
  work_hours: [
    { label: "0", test: (v) => v === 0 }, { label: "0.5–9", test: (v) => v > 0 && v < 10 }, { label: "10–19", test: (v) => v >= 10 && v < 20 }, { label: "20+", test: (v) => v >= 20 },
  ],
  responsibilities: [
    { label: "0", test: (v) => v === 0 }, { label: "1", test: (v) => v === 1 }, { label: "2", test: (v) => v === 2 }, { label: "3", test: (v) => v === 3 }, { label: "4+", test: (v) => v >= 4 },
  ],
  task_switching: ["Never", "Rarely", "Sometimes", "Often", "Very often"].map((l, i) => ({ label: l, test: (v: number) => v === i + 1 })),
  sleep_hours: [
    { label: "Under 5", test: (v) => v < 5 }, { label: "5–5.5", test: (v) => v >= 5 && v < 6 }, { label: "6–6.5", test: (v) => v >= 6 && v < 7 },
    { label: "7–7.5", test: (v) => v >= 7 && v < 8 }, { label: "8+", test: (v) => v >= 8 },
  ],
};
BINS.planning_minutes = [
  { label: "0", test: (v) => v === 0 }, { label: "1–14", test: (v) => v > 0 && v < 15 }, { label: "15–29", test: (v) => v >= 15 && v < 30 },
  { label: "30–59", test: (v) => v >= 30 && v < 60 }, { label: "60–119", test: (v) => v >= 60 && v < 120 }, { label: "120+", test: (v) => v >= 120 },
];

/** Five-number summary for a box plot. Whiskers reach the furthest value within 1.5 × IQR of the box (Tukey); values beyond are outliers. */
export type Box = { min: number; q1: number; median: number; q3: number; max: number; iqr: number; whisker_low: number; whisker_high: number; outliers: number[] };
export function boxOf(x: number[]): Box {
  const d = describe(x), s = [...x].sort((a, b) => a - b), iqr = d.q3 - d.q1;
  const loFence = d.q1 - 1.5 * iqr, hiFence = d.q3 + 1.5 * iqr;
  const inside = s.filter((v) => v >= loFence && v <= hiFence);
  return { min: s[0], q1: d.q1, median: d.median, q3: d.q3, max: s[s.length - 1], iqr, whisker_low: inside[0] ?? d.q1, whisker_high: inside[inside.length - 1] ?? d.q3, outliers: s.filter((v) => v < loFence || v > hiFence) };
}

/** Variables summarized on the Results page: the outcome first, then every predictor. */
export const NUMERIC_VARS = [
  { key: "stress", label: "Stress (1–5)", short: "Stress", unit: "rating 1–5" },
  ...PREDICTORS.map((p) => ({ key: p.key as string, label: p.label as string, short: p.short as string, unit: p.key === "planning_minutes" ? "minutes per day" : p.key === "sleep_hours" ? "hours per night" : p.key === "task_switching" || p.key === "deadline_worry" ? "rating 1–5" : p.key === "responsibilities" ? "categories (0–8)" : "hours, past 7 days" })),
];
/** Variables shown as histograms (measured quantities, not 1–5 ratings). */
export const HISTOGRAM_VARS = ["class_hours", "study_hours", "work_hours", "responsibilities", "planning_minutes", "sleep_hours"] as const;
/** 1–5 rating questions shown as frequency tables. */
export const RATING_VARS = [
  { key: "stress", label: "Q3. Stress", levels: STRESS_LABELS },
  { key: "task_switching", label: "Q8. Task switching", levels: FREQUENCY },
  { key: "deadline_worry", label: "Q9. Deadline worry", levels: FREQUENCY },
] as const;

/**
 * The study's hypotheses. Each correlation hypothesis is tested two-sided with
 * Spearman's rho (Holm-adjusted across all eight factors); it counts as supported
 * only when the adjusted p is below alpha AND the relationship runs in the predicted direction.
 */
export const HYPOTHESES = [
  { id: "H1", kind: "groups" as const, title: "Stress differs across majors", claim: "Perceived stress differs between Engineering, Computer Science, Political Science and Biological Sciences students.", h0: "All four groups have the same distribution of stress ratings.", h1: "At least one group’s stress ratings differ.", test: "Kruskal–Wallis with tie correction (primary), one-way ANOVA (supplementary)" },
  { id: "H2a", kind: "corr" as const, key: "class_hours", direction: 1, title: "Class and lab hours", claim: "Students who spend more hours in classes and labs report higher stress.", h0: "ρ = 0", h1: "ρ ≠ 0 (predicted positive)", test: "Spearman’s ρ, Holm-adjusted" },
  { id: "H2b", kind: "corr" as const, key: "study_hours", direction: 1, title: "Study hours", claim: "Students who spend more hours studying outside class report higher stress.", h0: "ρ = 0", h1: "ρ ≠ 0 (predicted positive)", test: "Spearman’s ρ, Holm-adjusted" },
  { id: "H3", kind: "corr" as const, key: "work_hours", direction: 1, title: "Paid work hours", claim: "Students who work more paid hours report higher stress.", h0: "ρ = 0", h1: "ρ ≠ 0 (predicted positive)", test: "Spearman’s ρ, Holm-adjusted" },
  { id: "H4", kind: "corr" as const, key: "responsibilities", direction: 1, title: "Responsibilities", claim: "Students with more types of outside responsibilities report higher stress.", h0: "ρ = 0", h1: "ρ ≠ 0 (predicted positive)", test: "Spearman’s ρ, Holm-adjusted" },
  { id: "H5", kind: "corr" as const, key: "task_switching", direction: 1, title: "Task switching", claim: "Students who switch between responsibilities more often report higher stress.", h0: "ρ = 0", h1: "ρ ≠ 0 (predicted positive)", test: "Spearman’s ρ, Holm-adjusted" },
  { id: "H6", kind: "corr" as const, key: "sleep_hours", direction: -1, title: "Sleep", claim: "Students who sleep fewer hours report higher stress.", h0: "ρ = 0", h1: "ρ ≠ 0 (predicted negative)", test: "Spearman’s ρ, Holm-adjusted" },
];
export type Verdict = "supported" | "not_supported" | "opposite" | "pending";

export const RELATIONSHIPS = [
  { key: "class_hours", title: "Class and lab hours vs. stress", axis: "Hours in classes and labs, past 7 days" },
  { key: "study_hours", title: "Study hours vs. stress", axis: "Study hours outside class, past 7 days" },
  { key: "work_hours", title: "Paid work hours vs. stress", axis: "Paid work hours, past 7 days" },
  { key: "responsibilities", title: "Responsibility categories vs. stress", axis: "Number of responsibility categories selected (0–8)" },
  { key: "task_switching", title: "Task switching vs. stress", axis: "How often students switched between responsibilities" },
  { key: "sleep_hours", title: "Sleep vs. stress", axis: "Average hours of sleep per night" },
] as const;

export type GroupStat = { value: string; label: string; color?: string; n: number | null; stats: Describe | null; box: Box | null };

function groupStats(rows: ResponseRow[], groups: readonly { value: string; label: string; color?: string }[], pick: (r: ResponseRow) => string): GroupStat[] {
  return groups.map((g) => {
    const s = stressOf(rows.filter((r) => pick(r) === g.value));
    return { value: g.value, label: g.label, color: g.color, n: count(s.length), stats: s.length >= MIN_GROUP ? describe(s) : null, box: s.length >= MIN_GROUP ? boxOf(s) : null };
  });
}

/**
 * Department comparison for ordinal 1–5 stress ratings. Kruskal–Wallis is the
 * primary test; Dunn's pairwise tests (Holm-adjusted) follow a significant
 * result. One-way ANOVA and Welch's ANOVA are supplementary, with a note on
 * whether ANOVA's assumptions look reasonable.
 */
function compareGroups(samples: { label: string; values: number[] }[]) {
  const groups = samples.map((s) => s.values);
  const a = anova(groups), w = welchAnova(groups), l = levene(groups), k = kruskal(groups);
  const normality = samples.map((s) => ({ label: s.label, n: s.values.length, ...(shapiroWilk(s.values) ?? { W: NaN, p: NaN }) }));
  const equalVar = l.p >= ALPHA, normal = normality.every((x) => !(x.p < ALPHA));
  const significant = k.p < ALPHA;
  return {
    groups: samples.map((s) => ({ label: s.label, n: s.values.length })),
    kruskal: k, anova: a, welch: w, levene: l, normality, equalVar, normal,
    anovaAssumptionsReasonable: equalVar && normal,
    significant, pPrimary: k.p,
    pairwise: significant ? dunn(groups, samples.map((s) => s.label)) : null,
  };
}
export type Comparison = ReturnType<typeof compareGroups>;

/**
 * Codes stress ratings 0 … J−1 for the ordinal model. A level with fewer than
 * `min` responses is merged into its neighbor (the smaller one, for middle levels).
 */
export function mergeSparse(values: number[], min: number) {
  let groups = [1, 2, 3, 4, 5].map((v) => [v]).filter((g) => values.some((x) => g.includes(x)));
  const size = (g: number[]) => values.filter((x) => g.includes(x)).length;
  while (groups.length > 2) {
    const i = groups.findIndex((g) => size(g) < min);
    if (i < 0) break;
    const j = i === 0 ? 1 : i === groups.length - 1 ? i - 1 : size(groups[i - 1]) <= size(groups[i + 1]) ? i - 1 : i + 1;
    const [a, b] = [Math.min(i, j), Math.max(i, j)];
    groups = [...groups.slice(0, a), [...groups[a], ...groups[b]], ...groups.slice(b + 1)];
  }
  const codes = values.map((x) => groups.findIndex((g) => g.includes(x)));
  return { codes, levels: groups.map((g) => (g.length === 1 ? `${g[0]}` : `${g[0]}–${g[g.length - 1]}`)) };
}

export function buildResults(rows: ResponseRow[]) {
  const n = rows.length;
  const byGroup = (g: Group) => rows.filter((r) => groupOf(r.department) === g);

  const departments = DEPARTMENTS.map((d) => ({ value: d.value, label: d.label, n: count(rows.filter((r) => r.department === d.value).length) }));
  const groupCounts = GROUPS.map((g) => ({ value: g.value, label: g.label, color: g.color, n: count(byGroup(g.value).length), target: TARGET_GROUPS.includes(g.value) }));
  const groupsAtTarget = TARGET_GROUPS.filter((g) => byGroup(g).length >= TARGET_PER_GROUP).length;

  const distribution = [1, 2, 3, 4, 5].map((v) => ({ value: v, n: rows.filter((r) => r.stress === v).length }));
  const stressLevels = CLASSIFICATIONS.map((c) => ({ value: c, label: CLASSIFICATION_LABEL[c], k: rows.filter((r) => classify(r.stress) === c).length }));

  const relationships = RELATIONSHIPS.map((rel) => {
    const key = rel.key as keyof ResponseRow;
    const xs = rows.map((r) => Number(r[key]));
    const bins = BINS[rel.key].map((b) => {
      const s = rows.filter((r) => b.test(Number(r[key]))).map((r) => r.stress);
      return { label: b.label, n: count(s.length), mean: s.length >= MIN_COUNT ? describe(s).mean : null };
    });
    return { ...rel, bins, corr: n >= MIN_CORR ? spearman(xs, stressOf(rows)) : null };
  });

  const sources = SOURCES.map((s) => ({ value: s.value, label: s.label, n: count(rows.filter((r) => r.biggest_source === s.value).length) }));

  /* descriptive statistics */
  const descriptives = n >= MIN_GROUP
    ? NUMERIC_VARS.map((v) => { const x = rows.map((r) => Number(r[v.key as keyof ResponseRow])); return { ...v, stats: describe(x), box: boxOf(x) }; })
    : [];
  const histograms = n >= MIN_GROUP
    ? HISTOGRAM_VARS.map((key) => { const v = NUMERIC_VARS.find((x) => x.key === key)!; return { key, label: v.label, short: v.short, unit: v.unit, bins: BINS[key].map((b) => ({ label: b.label, n: rows.filter((r) => b.test(Number(r[key]))).length })) }; })
    : [];
  const frequencies = n >= MIN_GROUP
    ? RATING_VARS.map((v) => {
        let cum = 0;
        return { key: v.key, label: v.label, rows: v.levels.map((lvl, i) => { const k = rows.filter((r) => Number(r[v.key as keyof ResponseRow]) === i + 1).length; cum += k; return { value: i + 1, label: lvl, n: k, pct: k / n, cum_pct: cum / n }; }) };
      })
    : [];
  // Eight relationships are tested at once, so p-values are Holm-adjusted for multiple comparisons.
  const rawCorr = n >= MIN_CORR ? PREDICTORS.map((p) => ({ key: p.key as string, label: p.label, ...spearman(rows.map((r) => Number(r[p.key])), stressOf(rows)) })) : [];
  const corrHolm = holm(rawCorr.map((c) => c.p));
  const correlations = rawCorr.map((c, i) => ({ ...c, p_holm: corrHolm[i] }));
  const holmFor = (key: string) => correlations.find((c) => c.key === key)?.p_holm ?? NaN;

  /*
   * Department comparison. H1 is about all four target departments, so it is only
   * tested once every one of them meets the reporting rule. With two or three
   * eligible departments, the same test is reported separately as a partial
   * comparison that does not count as a test of H1.
   */
  const eligible = TARGET_GROUPS.filter((g) => byGroup(g).length >= MIN_GROUP);
  const runComparison = () => compareGroups(eligible.map((g) => ({ label: GROUPS.find((x) => x.value === g)!.label, values: stressOf(byGroup(g)) })));
  const departmentTest = eligible.length === TARGET_GROUPS.length ? runComparison() : null;
  const partialDepartmentTest = eligible.length >= 2 && eligible.length < TARGET_GROUPS.length
    ? { ...runComparison(), missing: TARGET_GROUPS.filter((g) => !eligible.includes(g)).map((g) => GROUPS.find((x) => x.value === g)!.label) }
    : null;

  /* multiple regression: stress on every predictor, plus department indicators */
  const levels = GROUPS.map((g) => g.value).filter((g) => byGroup(g).length >= MIN_GROUP);
  const ref = levels.slice().sort((a, b) => byGroup(b).length - byGroup(a).length)[0];
  const dummies = levels.filter((g) => g !== ref);
  const modelRows = rows.filter((r) => levels.includes(groupOf(r.department)));
  const k = PREDICTORS.length + dummies.length;
  const minRegression = Math.max(50, 10 * k);
  let regression: (Regression & { reference: string; dummies: string[]; excluded: number }) | null = null;
  let ordinal: (OrdinalModel & { reference: string; levelLabels: string[]; stable: boolean; proportionalOdds: boolean | null }) | null = null;
  if (modelRows.length >= minRegression) {
    const X = modelRows.map((r) => [...PREDICTORS.map((p) => Number(r[p.key])), ...dummies.map((g) => (groupOf(r.department) === g ? 1 : 0))]);
    const names = [...PREDICTORS.map((p) => p.key as string), ...dummies.map((g) => `group:${g}`)];
    const m = regress(stressOf(modelRows), X, names, names.map((x) => !x.startsWith("group:")));
    if (m) {
      // Holm adjustment across the eight predictor coefficients (department terms and intercept excluded).
      const idx = m.coefs.map((c, i) => (PREDICTORS.some((p) => p.key === c.term) ? i : -1)).filter((i) => i >= 0);
      const adj = holm(idx.map((i) => m.coefs[i].p));
      idx.forEach((i, j) => ((m.coefs[i] as typeof m.coefs[number] & { p_holm?: number }).p_holm = adj[j]));
    }
    if (m) regression = { ...m, checks: { ...m.checks, residuals: m.checks.residuals.slice(0, 400) }, reference: ref, dummies, excluded: n - modelRows.length };

    /*
     * Primary multivariable model: proportional-odds ordinal logistic regression,
     * which respects that stress is an ordered 1–5 rating. Stress levels with
     * fewer than MIN_GROUP responses are merged with their neighbor so every
     * cut-point, and the Brant check, can be estimated.
     */
    const { codes, levels: modelLevels } = mergeSparse(stressOf(modelRows), MIN_GROUP);
    const om = ordinalLogit(codes, X, names);
    if (om) {
      const idx = om.coefs.map((c, i) => (PREDICTORS.some((p) => p.key === c.term) ? i : -1)).filter((i) => i >= 0);
      const adj = holm(idx.map((i) => om.coefs[i].p));
      idx.forEach((i, j) => (om.coefs[i].p_holm = adj[j]));
      const stable = om.converged && om.coefs.every((c) => Number.isFinite(c.se) && Math.abs(Math.log(c.or_sd)) < 10);
      ordinal = { ...om, reference: ref, levelLabels: modelLevels, stable, proportionalOdds: om.brant ? om.brant.p >= ALPHA : null };
    }
  }

  /* engineering subsection: ISE compared with each other engineering major */
  const eng = byGroup("engineering");
  const majors = [{ value: "ise", label: "Industrial and Systems Engineering" }, ...ENGINEERING_MAJORS.map((m) => ({ value: m, label: m }))];
  const majorOf = (r: ResponseRow) => (r.department === "ise" ? "ise" : r.department_detail ?? "");
  const engineering = {
    n: count(eng.length),
    majors: groupStats(eng, majors, majorOf).filter((m) => m.n !== null || eng.some((r) => majorOf(r) === m.value)),
    iseVsOther: (() => {
      const ise = stressOf(eng.filter((r) => r.department === "ise")), other = stressOf(eng.filter((r) => r.department !== "ise"));
      return ise.length >= MIN_GROUP && other.length >= MIN_GROUP ? { ise: describe(ise), other: describe(other), test: welchT(ise, other) } : null;
    })(),
    majorTest: (() => {
      const ok = majors.map((m) => ({ label: m.label, values: stressOf(eng.filter((r) => majorOf(r) === m.value)) })).filter((m) => m.values.length >= MIN_GROUP);
      return ok.length >= 3 ? compareGroups(ok) : null;
    })(),
  };

  /* hypothesis verdicts, worked out from the tests above (never set by hand) */
  const hypotheses = HYPOTHESES.map((h) => {
    if (h.kind === "groups") {
      const t = departmentTest;
      const verdict: Verdict = !t ? "pending" : t.significant ? "supported" : "not_supported";
      return { ...h, verdict, groups: t ? t.groups : null, kruskal: t ? t.kruskal : null, anova: t ? t.anova : null, corr: null };
    }
    const c = correlations.find((x) => x.key === h.key) ?? null;
    const verdict: Verdict = !c ? "pending" : c.p_holm < ALPHA ? (Math.sign(c.r) === h.direction ? "supported" : "opposite") : "not_supported";
    return { ...h, verdict, corr: c, groups: null, kruskal: null, anova: null };
  });

  return {
    n, target: TARGET_TOTAL, targetPerGroup: TARGET_PER_GROUP, groupsAtTarget, targetGroups: TARGET_GROUPS.length,
    departments, groupCounts,
    stressByGroup: groupStats(rows, GROUPS, (r) => groupOf(r.department)),
    overall: n >= MIN_GROUP ? describe(stressOf(rows)) : null,
    distribution: n >= MIN_COUNT ? distribution : null,
    levels: n >= MIN_GROUP ? stressLevels.map((l) => ({ ...l, ...wilson(l.k, n) })) : null,
    categories: n >= MIN_COUNT ? RESPONSIBILITY_CATEGORIES.map((c) => ({ value: c.value, label: c.label, n: count(rows.filter((r) => r.responsibility_categories.includes(c.value)).length) })) : null,
    years: ACADEMIC_YEARS.map((y) => ({ value: y.value, label: y.label, n: count(rows.filter((r) => r.academic_year === y.value).length) })),
    relationships: relationships.map((rel) => (rel.corr ? { ...rel, corr: { ...rel.corr, p_holm: holmFor(rel.key) } } : { ...rel, corr: null })), sources: n >= MIN_COUNT ? sources : null,
    descriptives, histograms, frequencies, hypotheses, correlations, departmentTest, partialDepartmentTest, ordinal, eligibleDepartments: eligible.length, regression, minRegression, regressionN: modelRows.length, engineering,
  };
}
export type Results = ReturnType<typeof buildResults>;
