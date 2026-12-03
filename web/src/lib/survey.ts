/**
 * The questionnaire. Every participant receives these exact items in this order.
 * Changing wording or answer choices requires bumping SURVEY_VERSION.
 */
export const SURVEY_VERSION = "v4";

export const DEPARTMENTS = [
  { value: "ise", label: "Industrial and Systems Engineering" },
  { value: "eng_other", label: "Other engineering major" },
  { value: "cs", label: "Computer Science" },
  { value: "polisci", label: "Political Science" },
  { value: "bio", label: "Biological Sciences" },
  { value: "other", label: "Other major" },
] as const;
export type Department = (typeof DEPARTMENTS)[number]["value"];
export const DEPARTMENT_VALUES = DEPARTMENTS.map((d) => d.value) as [Department, ...Department[]];
export const departmentLabel = (v: string) => DEPARTMENTS.find((d) => d.value === v)?.label ?? v;

/** Options shown when a student picks "Other engineering major". */
export const ENGINEERING_MAJORS = [
  "Aerospace Engineering",
  "Applied Sciences in Engineering",
  "Biomedical Engineering",
  "Chemical and Biochemical Engineering",
  "Civil Engineering",
  "Computer Engineering",
  "Electrical Engineering",
  "Environmental Engineering",
  "Materials Science and Engineering",
  "Mechanical Engineering",
  "Packaging Engineering",
  "Another engineering major",
] as const;

/** Groups used for department comparisons. ISE and other engineering majors form Engineering. */
export const GROUPS = [
  { value: "engineering", label: "Engineering", color: "#6F95C8" },
  { value: "cs", label: "Computer Science", color: "#D9877C" },
  { value: "polisci", label: "Political Science", color: "#8FB083" },
  { value: "bio", label: "Biological Sciences", color: "#D2AE68" },
  { value: "other", label: "Other majors", color: "#9A8F85" },
] as const;
export type Group = (typeof GROUPS)[number]["value"];
export const groupOf = (d: string): Group => (d === "ise" || d === "eng_other" ? "engineering" : (d as Group));
export const groupLabel = (g: string) => GROUPS.find((x) => x.value === g)?.label ?? g;
/** The four departments the study is designed to compare. */
export const TARGET_GROUPS: Group[] = ["engineering", "cs", "polisci", "bio"];

export const FREQUENCY = ["Never", "Rarely", "Sometimes", "Often", "Very often"];
export const STRESS_LABELS = ["Not stressed at all", "Slightly stressed", "Moderately stressed", "Very stressed", "Extremely stressed"];

export const SOURCES = [
  { value: "academic", label: "Academic workload" },
  { value: "employment", label: "Employment" },
  { value: "financial", label: "Financial responsibilities" },
  { value: "extracurricular", label: "Extracurricular commitments" },
  { value: "family_personal", label: "Family or personal responsibilities" },
  { value: "multiple", label: "Managing multiple responsibilities" },
  { value: "other", label: "Other" },
  { value: "none", label: "No significant stress" },
] as const;
export type Source = (typeof SOURCES)[number]["value"];
export const SOURCE_VALUES = SOURCES.map((s) => s.value) as [Source, ...Source[]];

export const ACADEMIC_YEARS = [
  { value: "first", label: "First-year" },
  { value: "second", label: "Second-year" },
  { value: "third", label: "Third-year" },
  { value: "fourth", label: "Fourth-year" },
  { value: "fifth_plus", label: "Fifth-year or beyond" },
  { value: "graduate", label: "Graduate student" },
  { value: "other", label: "Other" },
] as const;
export type AcademicYear = (typeof ACADEMIC_YEARS)[number]["value"];
export const ACADEMIC_YEAR_VALUES = ACADEMIC_YEARS.map((y) => y.value) as [AcademicYear, ...AcademicYear[]];
export const yearLabel = (v: string) => ACADEMIC_YEARS.find((y) => y.value === v)?.label ?? v;

/** Categories of outside responsibilities (Q7). The count of categories selected is calculated automatically. */
export const RESPONSIBILITY_CATEGORIES = [
  { value: "employment", label: "Paid employment" },
  { value: "internship", label: "Internship or co-op" },
  { value: "student_org", label: "Student organizations or clubs" },
  { value: "leadership", label: "Leadership positions" },
  { value: "research", label: "Research" },
  { value: "volunteering", label: "Volunteering" },
  { value: "family", label: "Family or caregiving responsibilities" },
  { value: "other", label: "Other commitments" },
] as const;
export type ResponsibilityCategory = (typeof RESPONSIBILITY_CATEGORIES)[number]["value"];
export const RESPONSIBILITY_VALUES = RESPONSIBILITY_CATEGORIES.map((r) => r.value) as [ResponsibilityCategory, ...ResponsibilityCategory[]];
export const responsibilityLabel = (v: string) => RESPONSIBILITY_CATEGORIES.find((r) => r.value === v)?.label ?? v;
/** Value submitted when a student selects "None of these". */
export const NO_RESPONSIBILITIES = "none";

export type NumberSpec = { min: number; max: number; step: number; unit: string; integer?: boolean };

export type NumericKey = "class_hours" | "study_hours" | "work_hours" | "planning_minutes" | "sleep_hours";

export type Question =
  | { n: number; key: "department"; kind: "department"; prompt: string }
  | { n: number; key: "academic_year"; kind: "year"; prompt: string }
  | { n: number; key: "stress"; kind: "scale5"; prompt: string; help?: string }
  | { n: number; key: NumericKey; kind: "number"; prompt: string; help?: string; spec: NumberSpec }
  | { n: number; key: "responsibility_categories"; kind: "multi"; prompt: string; help: string }
  | { n: number; key: "task_switching" | "deadline_worry"; kind: "frequency"; prompt: string; help?: string }
  | { n: number; key: "biggest_source"; kind: "source"; prompt: string };

/** Every time-bound question refers to the same period: the past seven days. */
export const QUESTIONS: Question[] = [
  { n: 1, key: "department", kind: "department", prompt: "What is your primary academic department or major?" },
  { n: 2, key: "academic_year", kind: "year", prompt: "What is your current academic year?" },
  { n: 3, key: "stress", kind: "scale5", prompt: "During the past seven days, how stressed have you generally felt?" },
  { n: 4, key: "class_hours", kind: "number", prompt: "During the past seven days, about how many hours did you spend attending classes and labs?", help: "Only time in scheduled classes, recitations and labs. Studying outside of class is the next question.", spec: { min: 0, max: 60, step: 0.5, unit: "hours in the past 7 days" } },
  { n: 5, key: "study_hours", kind: "number", prompt: "During the past seven days, about how many hours did you spend studying or completing coursework outside of class?", help: "Homework, studying, projects and reading. Do not count time in classes or labs.", spec: { min: 0, max: 100, step: 0.5, unit: "hours in the past 7 days" } },
  { n: 6, key: "work_hours", kind: "number", prompt: "During the past seven days, about how many hours did you spend working at a paid job?", help: "Enter 0 if you did not work a paid job.", spec: { min: 0, max: 80, step: 0.5, unit: "hours in the past 7 days" } },
  { n: 7, key: "responsibility_categories", kind: "multi", prompt: "During the past seven days, which of these did you spend time on outside of your coursework?", help: "Select all that apply. We count the types of responsibilities, not every individual task. For example, two clubs count once as “student organizations.”" },
  { n: 8, key: "task_switching", kind: "frequency", prompt: "During the past seven days, how often did you switch between different responsibilities within the same day?", help: "For example, going from a problem set to a work shift, then to a club meeting, then to a family errand, all in one day." },
  { n: 9, key: "deadline_worry", kind: "frequency", prompt: "During the past seven days, how often did you worry about missing a deadline or forgetting a responsibility?" },
  { n: 10, key: "planning_minutes", kind: "number", prompt: "During the past seven days, about how many minutes per day did you usually spend organizing, scheduling or planning your responsibilities?", help: "A typical day’s total. Enter 0 if none.", spec: { min: 0, max: 300, step: 1, unit: "minutes per day", integer: true } },
  { n: 11, key: "sleep_hours", kind: "number", prompt: "During the past seven days, about how many hours of sleep did you get per night on average?", spec: { min: 0, max: 14, step: 0.5, unit: "hours per night" } },
  { n: 12, key: "biggest_source", kind: "source", prompt: "During the past seven days, what was your biggest source of stress?" },
];

export type SurveyAnswers = {
  department: Department;
  department_detail: string | null;
  academic_year: AcademicYear;
  stress: number;
  class_hours: number;
  study_hours: number;
  work_hours: number;
  responsibility_categories: ResponsibilityCategory[];
  /** Number of responsibility categories selected (0–8). Calculated, not asked. */
  responsibilities: number;
  task_switching: number;
  deadline_worry: number;
  planning_minutes: number;
  sleep_hours: number;
  biggest_source: Source;
};

export type ResponseRow = SurveyAnswers & { id?: string; created_at?: string };

/** Predictors used in the regression and the relationship charts. */
export const PREDICTORS = [
  { key: "class_hours", label: "Class and lab hours (past 7 days)", short: "Class hours" },
  { key: "study_hours", label: "Study hours outside class (past 7 days)", short: "Study hours" },
  { key: "work_hours", label: "Paid work hours (past 7 days)", short: "Work hours" },
  { key: "responsibilities", label: "Responsibility categories (0–8)", short: "Responsibility categories" },
  { key: "task_switching", label: "Task switching (1 = never, 5 = very often)", short: "Task switching" },
  { key: "deadline_worry", label: "Deadline worry (1 = never, 5 = very often)", short: "Deadline worry" },
  { key: "planning_minutes", label: "Planning time (minutes per day)", short: "Planning time" },
  { key: "sleep_hours", label: "Sleep (hours per night)", short: "Sleep" },
] as const;
export type PredictorKey = (typeof PREDICTORS)[number]["key"];
