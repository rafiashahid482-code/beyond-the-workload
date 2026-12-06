import { describe, expect, it } from "vitest";
import ref from "./fixtures/ordinal-reference.json";
import { describe as describeStats, holm, kruskal, spearman, wilson, dunn } from "@/lib/stats";
import { ordinalLogit } from "@/lib/ordinal";

// Tied ordinal reference data (stress 1–5, whole-hour predictors, many zeros); answers from SciPy / statsmodels / scikit-posthocs.
type Row = Record<string, number | string>;
const rows = ref.rows as Row[];
const col = (k: string) => rows.map((r) => Number(r[k]));
const stress = col("stress");
const preds = ["class_hours", "study_hours", "work_hours", "responsibilities", "task_switching", "sleep_hours"];

describe("statistics on tied ordinal responses", () => {
  it("descriptives: mean, SD, t-based 95% CI and type-7 quartiles", () => {
    const d = describeStats(stress);
    expect(d.mean).toBeCloseTo(ref.describe.mean, 10); expect(d.sd).toBeCloseTo(ref.describe.sd, 10);
    expect(d.ci_low).toBeCloseTo(ref.describe.ci[0], 8); expect(d.ci_high).toBeCloseTo(ref.describe.ci[1], 8);
    expect(d.q1).toBe(ref.describe.q1); expect(d.median).toBe(ref.describe.median); expect(d.q3).toBe(ref.describe.q3);
    const s = describeStats(col("study_hours"));
    expect(s.q1).toBeCloseTo(ref.describe_study.q1, 10); expect(s.median).toBeCloseTo(ref.describe_study.median, 10); expect(s.q3).toBeCloseTo(ref.describe_study.q3, 10);
  });
  it("Spearman ρ with average ranks for ties, p-value, 95% CI and Holm adjustment", () => {
    const got = preds.map((k) => spearman(col(k), stress));
    got.forEach((g, i) => {
      expect(g.r).toBeCloseTo(ref.spearman[i].r, 10);
      expect(g.p).toBeCloseTo(ref.spearman[i].p, 8);
      expect(g.ci_low).toBeCloseTo(ref.spearman[i].ci[0], 10); expect(g.ci_high).toBeCloseTo(ref.spearman[i].ci[1], 10);
    });
    holm(got.map((g) => g.p)).forEach((p, i) => expect(p).toBeCloseTo(ref.holm[i], 8));
  });
  it("Kruskal–Wallis with tie correction, ε², and Dunn–Holm", () => {
    const groups = ["engineering", "cs", "polisci", "bio"];
    const g = groups.map((k) => rows.filter((r) => r.group === k).map((r) => Number(r.stress)));
    const k = kruskal(g);
    expect(k.H).toBeCloseTo(ref.kruskal.H, 8); expect(k.p).toBeCloseTo(ref.kruskal.p, 8); expect(k.epsilon2).toBeCloseTo(ref.kruskal.epsilon2, 10);
    for (const x of dunn(g, groups)) expect(x.p_holm).toBeCloseTo((ref.dunn_holm as Record<string, number>)[`${x.a}|${x.b}`], 6);
  });
  it("Wilson 95% CI for a proportion", () => {
    const w = wilson(ref.wilson.k, ref.wilson.n);
    expect(w.low).toBeCloseTo(ref.wilson.ci[0], 10); expect(w.high).toBeCloseTo(ref.wilson.ci[1], 10);
  });
  it("ordinal logistic regression matches statsmodels OrderedModel", () => {
    const m = ordinalLogit(stress.map((v) => v - 1), rows.map((r) => preds.map((k) => Number(r[k]))), preds)!;
    expect(m.converged).toBe(true);
    expect(m.logLik).toBeCloseTo(ref.ordinal.llf, 6);
    m.coefs.forEach((c, i) => { expect(c.b).toBeCloseTo(ref.ordinal.params[i], 5); expect(c.se).toBeCloseTo(ref.ordinal.bse[i], 4); });
    m.thresholds.forEach((t, i) => expect(t).toBeCloseTo(ref.ordinal.thresholds[i], 4));
  });
  it("Brant test of proportional odds matches an independent NumPy implementation", () => {
    const m = ordinalLogit(stress.map((v) => v - 1), rows.map((r) => preds.map((k) => Number(r[k]))), preds)!;
    expect(m.brant!.df).toBe(ref.brant.df);
    expect(m.brant!.chi2).toBeCloseTo(ref.brant.chi2, 4);
    expect(m.brant!.p).toBeCloseTo(ref.brant.p, 5);
  });
});
