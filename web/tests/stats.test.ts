import { describe as d, expect, it } from "vitest";
import ref from "./fixtures/scipy-reference.json";
import { anova, describe, kruskal, levene, pearson, regress, shapiroWilk, spearman, welchAnova, welchT, wilson } from "@/lib/stats";

// Reference values come from SciPy and statsmodels (tests/fixtures/make_fixture.py).
const rows = ref.rows as Record<string, number | string>[];
const num = (k: string) => rows.map((r) => Number(r[k]));
const groups = ["engineering", "cs", "polisci", "bio"].map((g) => rows.filter((r) => r.group === g).map((r) => Number(r.stress)));
const close = (a: number, b: number, tol = 1e-6) => expect(Math.abs(a - b)).toBeLessThan(tol * Math.max(1, Math.abs(b)));

d("statistics match SciPy and statsmodels", () => {
  it("descriptives and 95% CI", () => {
    const s = describe(num("stress"));
    close(s.mean, ref.describe.mean); close(s.sd, ref.describe.sd); close(s.median, ref.describe.median);
    close(s.ci_low, ref.describe.ci[0], 1e-5); close(s.ci_high, ref.describe.ci[1], 1e-5);
  });
  it("correlations", () => {
    const sp = spearman(num("study_hours"), num("stress"));
    close(sp.r, ref.spearman[0]); close(sp.p, ref.spearman[1], 1e-5);
    const pe = pearson(num("sleep_hours"), num("stress"));
    close(pe.r, ref.pearson[0]); close(pe.p, ref.pearson[1], 1e-5);
  });
  it("ANOVA, Welch, Levene, Kruskal–Wallis, Welch t", () => {
    const a = anova(groups); close(a.F, ref.anova[0]); close(a.p, ref.anova[1], 1e-5);
    const w = welchAnova(groups); close(w.F, ref.welch[0]); close(w.p, ref.welch[1], 1e-5);
    const l = levene(groups); close(l.W, ref.levene[0]); close(l.p, ref.levene[1], 1e-5);
    const k = kruskal(groups); close(k.H, ref.kruskal[0]); close(k.p, ref.kruskal[1], 1e-5);
    const t = welchT(groups[0], groups[1]); close(t.t, ref.welch_t[0]); close(t.p, ref.welch_t[1], 1e-5);
  });
  it("Shapiro–Wilk", () => {
    const samples = [groups[0], num("sleep_hours"), num("stress").slice(0, 9)];
    samples.forEach((x, i) => {
      const r = shapiroWilk(x)!;
      close(r.W, ref.shapiro[i][0], 1e-4);
      close(r.p, ref.shapiro[i][1], 2e-3);
    });
  });
  it("multiple regression with diagnostics", () => {
    const preds = ["study_hours", "work_hours", "responsibilities", "task_switching", "deadline_worry", "planning_minutes", "sleep_hours"];
    const dums = ["bio", "cs", "polisci"];
    const X = rows.map((r) => [...dums.map((g) => (r.group === g ? 1 : 0)), ...preds.map((p) => Number(r[p]))]);
    const m = regress(num("stress"), X, [...dums, ...preds], [...dums.map(() => false), ...preds.map(() => true)])!;
    m.coefs.forEach((c, i) => { close(c.b, ref.ols.params[i]); close(c.se, ref.ols.bse[i], 1e-5); close(c.p, ref.ols.pvalues[i], 1e-4); });
    close(m.r2, ref.ols.r2); close(m.adj_r2, ref.ols.adj); close(m.F, ref.ols.F); close(m.F_p, ref.ols.Fp, 1e-4);
    close(m.checks.breusch_pagan.LM, ref.ols.bp[0]); close(m.checks.breusch_pagan.p, ref.ols.bp[1], 1e-5);
    m.coefs.slice(4).forEach((c, i) => close(c.vif!, ref.ols.vif[i], 1e-5));
    close(m.checks.shapiro_resid!.W, ref.ols.shapiro_resid[0], 1e-4);
  });
  it("Wilson interval", () => {
    const w = wilson(50, 120); close(w.low, ref.wilson[0]); close(w.high, ref.wilson[1]);
  });
});

import { dunn, holm } from "@/lib/stats";
d("multiple comparisons match statsmodels and scikit-posthocs", () => {
  it("Holm adjustment", () => holm(ref.holm_in).forEach((p, i) => close(p, ref.holm_out[i], 1e-9)));
  it("Dunn's test with Holm", () => {
    const labels = ["engineering", "cs", "polisci", "bio"];
    for (const x of dunn(groups, labels)) close(x.p_holm, (ref.dunn_holm as Record<string, number>)[`${x.a}|${x.b}`], 1e-5);
  });
});
