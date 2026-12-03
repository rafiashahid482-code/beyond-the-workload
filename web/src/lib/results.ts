import { classify, CLASSIFICATIONS, CLASSIFICATION_LABEL } from "./scoring";
import { anova, describe, dunn, holm, kruskal, levene, regress, shapiroWilk, spearman, welchAnova, welchT, wilson, type Describe, type Regression } from "./stats";
import { ACADEMIC_YEARS, DEPARTMENTS, ENGINEERING_MAJORS, GROUPS, PREDICTORS, RESPONSIBILITY_CATEGORIES, SOURCES, TARGET_GROUPS, groupOf, type Group, type ResponseRow } from "./survey";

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
export const RELATIONSHIPS = [
  { key: "class_hours", title: "Class and lab hours vs. stress", axis: "Hours in classes and labs, past 7 days" },
  { key: "study_hours", title: "Study hours vs. stress", axis: "Study hours outside class, past 7 days" },
  { key: "work_hours", title: "Paid work hours vs. stress", axis: "Paid work hours, past 7 days" },
  { key: "responsibilities", title: "Responsibility categories vs. stress", axis: "Number of responsibility categories selected (0–8)" },
  { key: "task_switching", title: "Task switching vs. stress", axis: "How often students switched between responsibilities" },
  { key: "sleep_hours", title: "Sleep vs. stress", axis: "Average hours of sleep per night" },
] as const;

export type GroupStat = { value: string; label: string; color?: string; n: number | null; stats: Describe | null };

function groupStats(rows: ResponseRow[], groups: readonly { value: string; label: string; color?: string }[], pick: (r: ResponseRow) => string): GroupStat[] {
  return groups.map((g) => {
    const s = stressOf(rows.filter((r) => pick(r) === g.value));
    return { value: g.value, label: g.label, color: g.color, n: count(s.length), stats: s.length >= MIN_GROUP ? describe(s) : null };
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
    ? [{ key: "stress", label: "Stress (1–5)" }, ...PREDICTORS.map((p) => ({ key: p.key, label: p.label }))].map((v) => ({ ...v, stats: describe(rows.map((r) => Number(r[v.key as keyof ResponseRow]))) }))
    : [];
  // Eight relationships are tested at once, so p-values are Holm-adjusted for multiple comparisons.
  const rawCorr = n >= MIN_CORR ? PREDICTORS.map((p) => ({ key: p.key as string, label: p.label, ...spearman(rows.map((r) => Number(r[p.key])), stressOf(rows)) })) : [];
  const corrHolm = holm(rawCorr.map((c) => c.p));
  const correlations = rawCorr.map((c, i) => ({ ...c, p_holm: corrHolm[i] }));
  const holmFor = (key: string) => correlations.find((c) => c.key === key)?.p_holm ?? NaN;

  /* department comparison: the four target groups with enough responses */
  const eligible = TARGET_GROUPS.filter((g) => byGroup(g).length >= MIN_GROUP);
  const departmentTest = eligible.length >= 2 ? compareGroups(eligible.map((g) => ({ label: GROUPS.find((x) => x.value === g)!.label, values: stressOf(byGroup(g)) }))) : null;

  /* multiple regression: stress on every predictor, plus department indicators */
  const levels = GROUPS.map((g) => g.value).filter((g) => byGroup(g).length >= MIN_GROUP);
  const ref = levels.slice().sort((a, b) => byGroup(b).length - byGroup(a).length)[0];
  const dummies = levels.filter((g) => g !== ref);
  const modelRows = rows.filter((r) => levels.includes(groupOf(r.department)));
  const k = PREDICTORS.length + dummies.length;
  const minRegression = Math.max(50, 10 * k);
  let regression: (Regression & { reference: string; dummies: string[]; excluded: number }) | null = null;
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
    descriptives, correlations, departmentTest, regression, minRegression, regressionN: modelRows.length, engineering,
  };
}
export type Results = ReturnType<typeof buildResults>;
