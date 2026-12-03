import { z } from "zod";
import { ACADEMIC_YEAR_VALUES, DEPARTMENT_VALUES, ENGINEERING_MAJORS, NO_RESPONSIBILITIES, RESPONSIBILITY_VALUES, SOURCE_VALUES, SURVEY_VERSION } from "./survey";

const freq = z.number().int().min(1).max(5);
const hours = (max: number) => z.number().min(0).max(max).multipleOf(0.5);

export const submissionSchema = z
  .object({
    survey_version: z.literal(SURVEY_VERSION),
    enrolled_confirmed: z.literal(true),
    department: z.enum(DEPARTMENT_VALUES),
    department_detail: z.string().trim().max(80).nullable(),
    academic_year: z.enum(ACADEMIC_YEAR_VALUES),
    stress: z.number().int().min(1).max(5),
    class_hours: hours(60),
    study_hours: hours(100),
    work_hours: hours(80),
    /** Either one or more categories, or exactly ["none"]. */
    responsibility_categories: z.array(z.union([z.enum(RESPONSIBILITY_VALUES), z.literal(NO_RESPONSIBILITIES)])).min(1).max(RESPONSIBILITY_VALUES.length),
    task_switching: freq,
    deadline_worry: freq,
    planning_minutes: z.number().int().min(0).max(300),
    sleep_hours: hours(14),
    biggest_source: z.enum(SOURCE_VALUES),
    client_token: z.string().uuid(),
    completion_seconds: z.number().int().min(0).max(60 * 60 * 6),
    website: z.string().max(0).optional().default(""),
    /** True only for research-team test runs (survey opened with ?test=1). Kept out of results and exports. */
    is_test: z.boolean().optional().default(false),
  })
  .strict()
  .superRefine((s, ctx) => {
    const cats = s.responsibility_categories;
    if (new Set(cats).size !== cats.length) ctx.addIssue({ code: "custom", path: ["responsibility_categories"], message: "Each category can be selected once." });
    if (cats.includes(NO_RESPONSIBILITIES) && cats.length > 1) ctx.addIssue({ code: "custom", path: ["responsibility_categories"], message: "“None of these” cannot be combined with other categories." });
    if (s.department === "eng_other" && !(ENGINEERING_MAJORS as readonly string[]).includes(s.department_detail ?? "")) {
      ctx.addIssue({ code: "custom", path: ["department_detail"], message: "Choose your engineering major." });
    }
    if (s.department === "other" && !(s.department_detail && s.department_detail.length >= 2)) {
      ctx.addIssue({ code: "custom", path: ["department_detail"], message: "Type your major." });
    }
  });

export type Submission = z.infer<typeof submissionSchema>;

/** Responses finished faster than this are saved but held for review. */
export const MIN_PLAUSIBLE_SECONDS = 20;

/** Number of responsibility categories selected ("None of these" counts as 0). */
export const countCategories = (cats: string[]) => cats.filter((c) => c !== NO_RESPONSIBILITIES).length;
