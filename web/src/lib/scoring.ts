/**
 * Descriptive grouping of the Question 3 stress rating (1–5). The original
 * rating is what every statistical analysis uses; this grouping is only for
 * the personal summary and the share of students in each group.
 */
export type Classification = "low" | "moderate" | "elevated";

export function classify(stress: number): Classification {
  if (stress >= 4) return "elevated";
  if (stress === 3) return "moderate";
  return "low";
}

export const CLASSIFICATION_LABEL: Record<Classification, string> = {
  low: "Low perceived stress",
  moderate: "Moderate perceived stress",
  elevated: "Elevated perceived stress",
};
export const CLASSIFICATIONS: Classification[] = ["low", "moderate", "elevated"];

export const RULE_TEXT =
  "This grouping is based only on your stress rating: 1–2 is low, 3 is moderate and 4–5 is elevated perceived stress. It describes how you rated your own week. It is not a clinical assessment or a diagnosis.";
