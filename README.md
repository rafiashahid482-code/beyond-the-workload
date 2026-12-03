# Beyond the Workload

A short anonymous survey for Rutgers students on the invisible workload of managing multiple responsibilities, with live results. Final project for an engineering statistics course at Rutgers University–New Brunswick.

Research team: Syeda Rafia Shahid, Joshua Kim, Sami Karvan, Nitza Quezada.

## What the site does

| Page | What it is |
|---|---|
| `/` Home | One paragraph about the project and a button to start the survey |
| `/survey` Take Survey | Enrollment confirmation, 12 questions, then the student's stress group, how their week compares, and an anonymous response ID |
| `/results` Results | Charts and statistics from every valid response. Hidden until the student has submitted |
| `/admin` | Research team only: review responses, download CSV and backups |

Everything is one Next.js app on Vercel with a Supabase (PostgreSQL) database. All statistics run inside the app, so there is no separate server to deploy.

## The questionnaire (version v4)

12 questions, about 3 minutes. Every time-bound question refers to the past seven days. Full details are in `DATA_DICTIONARY.md`.

1. Primary department or major
2. Academic year
3. Stress, 1–5 (primary outcome)
4. Hours attending classes and labs
5. Hours studying outside class
6. Hours at a paid job
7. Types of outside responsibilities (select all). The number of categories is calculated automatically.
8. Task switching within the same day (with an example)
9. Worry about missing a deadline
10. Minutes per day spent planning
11. Average sleep per night
12. Biggest source of stress

**Stress groups (descriptive only):** 1–2 low, 3 moderate, 4–5 elevated perceived stress. Every analysis uses the original 1–5 rating, and the groups are not a clinical assessment.

**Results stay hidden until a student submits**, so earlier findings can't influence answers. The home page only shows how many people have taken it. Research-team members can open results from `/admin`.

## Statistics

- Descriptive statistics with t-based 95% CIs, plus stress-group shares with Wilson CIs
- Spearman correlations with stress for 8 factors, with 95% CIs and Holm-adjusted p-values (8 tests run at once)
- Department comparison: **Kruskal–Wallis is the primary test** (ε²), followed by Dunn's pairwise tests with Holm correction when significant. One-way and Welch's ANOVA are supplementary, with Levene and Shapiro–Wilk checks saying whether ANOVA is reasonable.
- Engineering majors: ISE vs. other engineering (Welch's t, Hedges' g)
- Multiple regression with standardized β, VIF, residual checks and Holm-adjusted p-values
- A visible limitations section: convenience sampling, self-report, unequal group sizes, correlation vs. causation

`web/tests/stats.test.ts` checks every method against SciPy, statsmodels and scikit-posthocs.

## Data protection

- Row Level Security is on for every table with no public policies. The public can't read or write the database directly. Only the server writes responses and returns group results.
- Repeat submissions from the same browser, and surveys finished in under 20 seconds, are saved as "flagged" and left out of the results until a researcher marks them valid.
- The CSV export requires a researcher sign-in. Individual responses are never shown publicly.

## Setup

### 1. Supabase
1. Create a project at supabase.com.
2. SQL Editor: run `supabase/schema.sql`, then `supabase/survey-v4.sql`. `survey-v4.sql` is safe to run on an existing database: it adds the new columns and never deletes rows.
3. Authentication → Users → Add user for each researcher. Turn off public sign-ups under Authentication → Providers.
4. Allow-list them (lowercase emails):
   ```sql
   insert into public.admin_users (email) values ('you@scarletmail.rutgers.edu');
   ```
5. Project Settings → API: copy the URL, anon key and service-role key.

### 2. Vercel
1. Push this folder to GitHub.
2. Vercel → Add New Project → import the repo → set **Root Directory** to `web`.
3. Add every variable from `web/.env.example` with real values.
4. Deploy.

### 3. Verify the real database before sharing the link
Do this on the deployed site, with your own Supabase project:

1. Sign in at `/admin`. The **Database connection** panel should show your Supabase host (`xxxx.supabase.co`) and "Connected".
2. On your phone, open `/survey?test=1` and submit. `?test=1` marks it as a test record: saved, but kept out of the study.
3. On a laptop, open `/survey?test=1` in a different browser and submit again.
4. Back on `/admin`, press **Check again**: Test records should go up by 2 and Different browsers by 2. Choose "Test records" in the filter to see both forms.
5. Submit once more from the same phone. It should appear as flagged with `repeat_browser`.
6. Download **Every record (CSV)**: your test rows appear with `is_test = true`. Download **Study dataset (CSV)**: they are not there.
7. In Supabase → Table Editor → `survey_responses`, confirm the same rows are stored there.

Test records never appear in the results or the study CSV, so you don't need to delete them. Any response can also be marked as a test record from its card on `/admin`.

### Custom domain
Vercel → Project → Settings → Domains. Add the domain, create the DNS records it shows at your registrar, then update `NEXT_PUBLIC_SITE_URL` and redeploy.

## Run locally

```bash
cd web
cp .env.example .env.local   # fill in your Supabase values
npm install
npm run dev                  # http://localhost:3000
npm test                     # statistics, validation and results tests
```

## Before collecting data

Check whether your course or Rutgers requires IRB review for surveying students, especially if results will be presented outside the class.
