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
