import { describe, expect, it } from "vitest";
import ref from "./fixtures/scipy-reference.json";
import { buildResults, MIN_COUNT } from "@/lib/results";
import type { ResponseRow } from "@/lib/survey";

// Reference rows converted to survey rows (test data only, never shown on the site).
const toRow = (r: Record<string, number | string>, i: number): ResponseRow => ({
  department: r.group === "engineering" ? (i % 2 ? "ise" : "eng_other") : (r.group as ResponseRow["department"]),
  department_detail: r.group === "engineering" && !(i % 2) ? "Mechanical Engineering" : null,
  academic_year: (["first", "second", "third", "fourth"] as const)[i % 4], class_hours: 10 + (i % 9),
  responsibility_categories: (["employment", "student_org", "research", "family", "volunteering"] as const).slice(0, Number(r.responsibilities) % 6),
  stress: Number(r.stress), study_hours: Number(r.study_hours), work_hours: Number(r.work_hours), responsibilities: Math.min(5, Number(r.responsibilities) % 6),
  task_switching: Number(r.task_switching), deadline_worry: Number(r.deadline_worry), planning_minutes: Number(r.planning_minutes),
  sleep_hours: Number(r.sleep_hours), biggest_source: "academic",
});
const rows = (ref.rows as Record<string, number | string>[]).map(toRow);

describe("live results", () => {
  it("handles zero responses without statistics", () => {
    const r = buildResults([]);
    expect(r.n).toBe(0);
    expect(r.overall).toBeNull();
    expect(r.departmentTest).toBeNull();
    expect(r.regression).toBeNull();
  });
  it("suppresses small groups", () => {
    const r = buildResults(rows.slice(0, 12));
    for (const g of r.groupCounts) if (g.n !== null) expect(g.n).toBeGreaterThanOrEqual(MIN_COUNT);
    for (const g of r.stressByGroup) if (g.stats) expect(g.stats.n).toBeGreaterThanOrEqual(10);
    expect(r.regression).toBeNull();
  });
  it("runs every analysis once there is enough data", () => {
    const r = buildResults(rows);
    expect(r.n).toBe(120);
    expect(r.departmentTest?.groups.length).toBe(4);
    expect(r.regression?.coefs.length).toBe(1 + 8 + 3);
    expect(r.departmentTest?.pPrimary).toBe(r.departmentTest?.kruskal.p);
    expect(r.correlations.every((c) => c.p_holm >= c.p)).toBe(true);
    expect(r.levels?.map((l) => l.value)).toEqual(["low", "moderate", "elevated"]);
    expect(r.engineering.iseVsOther).not.toBeNull();
    expect(r.relationships.every((x) => x.corr !== null)).toBe(true);
  });
});

describe("descriptive extras", () => {
  it("box plot summary matches NumPy (type 7 quartiles, Tukey whiskers)", async () => {
    const { boxOf } = await import("@/lib/results");
    const b = boxOf([0, 2, 3, 3, 4, 5, 5, 6, 7, 30]);
    expect(b.q1).toBeCloseTo(3, 10); expect(b.median).toBeCloseTo(4.5, 10); expect(b.q3).toBeCloseTo(5.75, 10);
    expect(b.min).toBe(0); expect(b.max).toBe(30); expect(b.whisker_low).toBe(0); expect(b.whisker_high).toBe(7); expect(b.outliers).toEqual([30]);
  });
  it("histograms and frequency tables account for every response", () => {
    const r = buildResults(rows);
    for (const h of r.histograms) expect(h.bins.reduce((a, b) => a + b.n, 0)).toBe(r.n);
    for (const f of r.frequencies) { expect(f.rows.reduce((a, b) => a + b.n, 0)).toBe(r.n); expect(f.rows[4].cum_pct).toBeCloseTo(1, 10); }
  });
  it("hypothesis verdicts follow the tests", () => {
    expect(buildResults(rows.slice(0, 12)).hypotheses.every((h) => h.verdict === "pending")).toBe(true);
    const r = buildResults(rows);
    for (const h of r.hypotheses) {
      if (h.kind === "groups") expect(h.verdict).toBe(r.departmentTest!.significant ? "supported" : "not_supported");
      else {
        const c = r.correlations.find((x) => x.key === h.key)!;
        const want = c.p_holm >= 0.05 ? "not_supported" : Math.sign(c.r) === h.direction ? "supported" : "opposite";
        expect(h.verdict).toBe(want);
      }
    }
  });
});

describe("H1 and the ordinal model", () => {
  it("tests H1 only when all four departments meet the reporting rule; otherwise reports a partial comparison", async () => {
    const full = buildResults(rows);
    expect(full.departmentTest?.groups.length).toBe(4);
    expect(full.partialDepartmentTest).toBeNull();
    const fewBio = rows.filter((r, i) => r.department !== "bio" || i % 5 === 0);
    const part = buildResults(fewBio);
    expect(part.departmentTest).toBeNull();
    expect(part.partialDepartmentTest?.groups.length).toBe(3);
    expect(part.partialDepartmentTest?.missing).toEqual(["Biological Sciences"]);
    expect(part.hypotheses.find((h) => h.id === "H1")!.verdict).toBe("pending");
  });
  it("fits the proportional-odds model with Brant check once the regression rule is met", () => {
    const r = buildResults(rows);
    expect(r.ordinal).not.toBeNull();
    expect(r.ordinal!.converged).toBe(true);
    expect(r.ordinal!.coefs.length).toBe(8 + 3);
    expect(r.ordinal!.brant).not.toBeNull();
    expect(buildResults(rows.slice(0, 30)).ordinal).toBeNull();
  });
  it("merges sparse stress levels before modelling", async () => {
    const { mergeSparse } = await import("@/lib/results");
    const m = mergeSparse([1, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 5, 5], 5);
    expect(m.levels).toEqual(["1–2", "3", "4–5"]);
  });
});
