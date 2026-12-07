# Beyond the Workload: data dictionary

Survey version **v4**. One row per submission in the Supabase table `public.survey_responses`, and one row per response in the study CSV export.

**Study dataset** = rows where `survey_version = 'v4'`, `status = 'valid'` and `is_test = false`. This is exactly what the Live Results page and the "Study dataset (CSV)" download use.

Every time-bound question refers to **the past seven days**. No names, emails, NetIDs or RUIDs are collected.

## Survey answers

| Variable (CSV column) | Question | Data type | Measurement scale | Units / allowed values | Use in analysis |
|---|---|---|---|---|---|
| `department` | Q1. What is your primary academic department or major? | text (code) | Nominal | `ise` Industrial and Systems Engineering, `eng_other` Other engineering major, `cs` Computer Science, `polisci` Political Science, `bio` Biological Sciences, `other` Other major | Grouping variable. `ise` + `eng_other` form **Engineering**. Engineering, Computer Science, Political Science and Biological Sciences are compared with Kruskal–Wallis; department indicators enter the regression. |
| `department_detail` | Q1 follow-up | text, nullable | Nominal | For `eng_other`: one of 12 listed Rutgers engineering majors. For `other`: the major the student typed (max 80 characters). Empty otherwise. | Engineering-major breakdown (ISE vs. other engineering majors). Typed "other" majors are descriptive only and never shown publicly. |
| `academic_year` | Q2. What is your current academic year? | text (code) | Ordinal (with `graduate` and `other`) | `first`, `second`, `third`, `fourth`, `fifth_plus`, `graduate`, `other` | Describes the sample. Not used in hypothesis tests. |
| `stress` | Q3. How stressed have you generally felt? | integer | Ordinal, 1–5 | 1 Not stressed at all, 2 Slightly, 3 Moderately, 4 Very, 5 Extremely stressed | **Primary outcome.** The original 1–5 rating is used in every analysis: descriptive statistics with 95% CIs, Spearman correlations, Kruskal–Wallis (primary) and ANOVA (supplementary), and the outcome of the multiple regression. |
| `class_hours` | Q4. Hours attending classes and labs | decimal (0.5 steps) | Ratio | Hours in the past 7 days, 0–60 | Predictor (academic workload in class). Spearman correlation with stress; regression term. |
| `study_hours` | Q5. Hours studying or completing coursework outside class | decimal (0.5 steps) | Ratio | Hours in the past 7 days, 0–100 | Predictor (academic workload outside class). Kept separate from `class_hours`. Spearman correlation; regression term. |
| `work_hours` | Q6. Hours working at a paid job | decimal (0.5 steps) | Ratio | Hours in the past 7 days, 0–80 (0 = no paid job) | Predictor. Spearman correlation; regression term. |
| `responsibility_categories` | Q7. Which of these did you spend time on outside your coursework? (select all) | list of text codes (CSV: separated by `;`) | Set of nominal categories | `employment`, `internship`, `student_org`, `leadership`, `research`, `volunteering`, `family`, `other`. Empty list = "None of these". | Describes how common each type of responsibility is ("What students juggle" chart). Source for `responsibilities`. |
| `responsibilities` | Calculated from Q7 | integer | Count (discrete), 0–8 | Number of **categories** selected, not the number of individual obligations. Two clubs count once. | Predictor ("responsibility categories"). Spearman correlation; regression term. |
| `task_switching` | Q8. How often did you switch between different responsibilities within the same day? | integer | Ordinal, 1–5 | 1 Never, 2 Rarely, 3 Sometimes, 4 Often, 5 Very often | Predictor. Spearman correlation; regression term (treated as approximately interval). |
| `deadline_worry` | Q9. How often did you worry about missing a deadline or forgetting a responsibility? | integer | Ordinal, 1–5 | 1 Never … 5 Very often | Predictor. Spearman correlation; regression term (treated as approximately interval). |
| `planning_minutes` | Q10. Minutes per day organizing, scheduling or planning | integer | Ratio | Minutes on a typical day, 0–300 | Predictor. Spearman correlation; regression term. |
| `sleep_hours` | Q11. Average hours of sleep per night | decimal (0.5 steps) | Ratio | Hours per night, 0–14 | Predictor. Spearman correlation; regression term. |
| `biggest_source` | Q12. Biggest source of stress | text (code) | Nominal | `academic`, `employment`, `financial`, `extracurricular`, `family_personal`, `multiple` (managing multiple responsibilities), `other`, `none` (no significant stress) | Descriptive only (share of students choosing each source). |

## Derived and administrative fields

| Variable | Data type | Values | Purpose |
|---|---|---|---|
| `classification` | text | `low` (stress 1–2), `moderate` (3), `elevated` (4–5). Older v3 rows may hold `under_stress` / `stress_free`. | **Descriptive grouping only**, shown in each student's summary and as shares with Wilson 95% CIs. Not a clinical assessment. Never used in place of the 1–5 rating. |
| `response_id` (`id` in the database) | UUID | Random | Unique anonymous ID shown to the student after submitting. Lets the team find and remove a response on request. Not linked to identity. |
| `submitted_date` (`created_at`) | date (export) / timestamp (database) | | Data-collection timeline. The export rounds to the day. |
| `survey_version` | text | `v4` for the current survey | Separates the current questionnaire from earlier versions. Only `v4` is analyzed. |
| `status` | text | `valid`, `flagged`, `excluded` | New responses are saved as `valid` automatically. A researcher can exclude a response from the admin page. Only `valid` rows are analyzed. |
| `flag_reason` | text, nullable | Empty for new responses | Kept for older records only. |
| `is_test` | boolean | `true` for research-team test runs (survey opened with `?test=1`) | Test records are always left out of the results and the study CSV. |
| `completion_seconds` (database only) | integer | Seconds from starting to submitting | Quality control (fast-completion flag). |
| `client_hash` (database only, never exported) | text | One-way salted hash of a random browser token | Not used in the analysis. Cannot be traced to a person. |
| `admin_note` (database only) | text | Optional note when a researcher excludes a response | Audit trail. |

## How the variables are analyzed

| Analysis | Variables | Method |
|---|---|---|
| Descriptive statistics | `stress` and every numeric predictor | Mean, median, SD, 95% CI for the mean (t distribution) |
| Stress groups | `classification` | Share of students in each group with Wilson 95% CIs |
| Relationships with stress | Each of the 8 predictors vs. `stress` | Spearman's ρ (effect size) with 95% CI. Holm correction across the 8 tests |
| Department comparison (H1) | `stress` by Engineering / Computer Science / Political Science / Biological Sciences; H1 is tested only when **all four** have 10+ responses, otherwise a partial comparison is reported separately | **Kruskal–Wallis (primary)**, ε² effect size, Dunn's pairwise tests with Holm correction if significant. One-way and Welch's ANOVA as supplementary, with Levene and Shapiro–Wilk checks |
| Engineering majors | `stress` for ISE vs. other engineering majors | Welch's t-test with Hedges' g; Kruskal–Wallis across majors once 3+ majors have 10+ responses |
| Combined model | `stress` on all 8 predictors + department indicators | **Proportional-odds ordinal logistic regression** (odds ratios, 95% CIs, Wald p with Holm for the 8 predictors, likelihood-ratio test, McFadden R²) with Brant's test of the proportional-odds assumption; stress levels with fewer than 10 responses are merged with a neighbor. Supplementary OLS (treats 1–5 as numeric) with VIF, Shapiro–Wilk and Breusch–Pagan. Runs once there are about 10 responses per term (at least 50) |

Reporting rules (minimums chosen for this study, not guarantees of statistical reliability): counts under 5 are hidden; group statistics need 10 per group; correlations need 20 responses overall. Spearman's ρ uses average ranks for tied answers, and Kruskal–Wallis and Dunn's test use the tie correction.
