import { describe, expect, it } from "vitest";
import { countCategories, submissionSchema } from "@/lib/validation";
import { QUESTIONS } from "@/lib/survey";

const valid = {
  survey_version: "v4", enrolled_confirmed: true, department: "ise", department_detail: null, academic_year: "third", stress: 3,
  class_hours: 16, study_hours: 12.5, work_hours: 0, responsibility_categories: ["employment", "student_org"], task_switching: 4, deadline_worry: 3,
  planning_minutes: 20, sleep_hours: 6.5, biggest_source: "multiple",
  client_token: "3b241101-e2bb-4255-8caf-4136c566a962", completion_seconds: 95,
};
const ok = (o: object) => submissionSchema.safeParse({ ...valid, ...o }).success;

describe("submission validation", () => {
  it("has twelve questions, all time-bound ones about the past seven days", () => {
    expect(QUESTIONS).toHaveLength(12);
    for (const q of QUESTIONS) if (!["department", "academic_year"].includes(q.key)) expect(q.prompt).toMatch(/past seven days/);
  });
  it("accepts a complete response", () => expect(ok({})).toBe(true));
  it("requires confirming enrollment", () => expect(ok({ enrolled_confirmed: false })).toBe(false));
  it("requires academic year and class hours", () => {
    expect(ok({ academic_year: "senior" })).toBe(false);
    const { class_hours: _c, ...noClass } = valid;
    expect(submissionSchema.safeParse(noClass).success).toBe(false);
  });
  it("checks ranges and units", () => {
    expect(ok({ stress: 6 })).toBe(false);
    expect(ok({ class_hours: 61 })).toBe(false);
    expect(ok({ study_hours: -1 })).toBe(false);
    expect(ok({ study_hours: 12.3 })).toBe(false);
    expect(ok({ sleep_hours: 15 })).toBe(false);
    expect(ok({ planning_minutes: 301 })).toBe(false);
    expect(ok({ task_switching: 6 })).toBe(false);
  });
  it("handles responsibility categories", () => {
    expect(ok({ responsibility_categories: [] })).toBe(false);
    expect(ok({ responsibility_categories: ["none"] })).toBe(true);
    expect(ok({ responsibility_categories: ["none", "employment"] })).toBe(false);
    expect(ok({ responsibility_categories: ["employment", "employment"] })).toBe(false);
    expect(ok({ responsibility_categories: ["babysitting"] })).toBe(false);
    expect(countCategories(["employment", "research", "family"])).toBe(3);
    expect(countCategories(["none"])).toBe(0);
  });
  it("requires the engineering major or typed major when chosen", () => {
    expect(ok({ department: "eng_other", department_detail: null })).toBe(false);
    expect(ok({ department: "eng_other", department_detail: "Mechanical Engineering" })).toBe(true);
    expect(ok({ department: "other", department_detail: "" })).toBe(false);
  });
  it("never accepts identifying fields", () => {
    for (const k of ["name", "email", "netid", "ruid"]) expect(ok({ [k]: "x" })).toBe(false);
    expect(ok({ website: "spam.example" })).toBe(false);
  });
});
