# Beyond the Workload

An anonymous survey of Rutgers University–New Brunswick students on academic workload, outside responsibilities, task switching, sleep and perceived stress, with live statistical analysis of the responses.

**Research team:** Syeda Rafia Shahid, Joshua Kim, Sami Karvan, Nitza Quezada
**Affiliation:** Rutgers University–New Brunswick

## Overview

| Route | Purpose |
|---|---|
| `/` | Project introduction and link to the survey |
| `/survey` | Consent confirmation, the 12-question survey, then the participant's own summary compared with everyone so far |
| `/methodology` | Section 1: objective, research questions, hypotheses, variables, target departments, data collection, reporting rules |
| `/results` | Section 2: descriptive statistics, frequency tables, histograms, box plots |
| `/analysis` | Section 3: hypothesis tests (H1–H6), correlations, ordinal logistic regression |
| `/findings` | Section 4: findings, hypothesis verdicts, conclusion and limitations, generated from the live statistics |
| `/summary` | Printable research summary with references |
| `/admin` | Research-team area (sign-in required): review responses, CSV and JSON exports, database status |

Sections 2–4 and the summary unlock in a browser after it has submitted the survey, so earlier results cannot influence answers. Research-team members open them from `/admin`.

## Technology

- **Next.js 14** (App Router, React 18, TypeScript), deployed on **Vercel**
- **Supabase** (PostgreSQL + Auth) for storage and researcher sign-in
- **Tailwind CSS** for styling, **Recharts** for charts, **Zod** for input validation
- **Vitest** for tests; all statistics are implemented in TypeScript (`web/src/lib/stats.ts`, `web/src/lib/ordinal.ts`, `web/src/lib/results.ts`)

## Project structure

```
.
├── README.md
├── DATA_DICTIONARY.md          Every variable, its scale and how it is analyzed
├── supabase/
│   └── schema.sql              Tables, rate-limit function, Row Level Security
├── .github/workflows/ci.yml    Type check, tests and build on every push
└── web/                        The Next.js application (Vercel root directory)
    ├── .env.example            Required environment variables
    ├── package.json, package-lock.json
    ├── next.config.mjs, tailwind.config.ts, tsconfig.json, vitest.config.ts
    ├── src/
    │   ├── app/                Pages and API routes
    │   │   ├── api/submit      Validates and stores a survey response
    │   │   ├── api/results     Public, aggregated statistics (no individual responses)
    │   │   └── api/admin/*     Researcher-only: responses, export, database health
    │   ├── components/         Survey, results sections, admin, layout
    │   ├── lib/
    │   │   ├── survey.ts       Questionnaire definition (v4)
    │   │   ├── validation.ts   Server-side validation of submissions
    │   │   ├── scoring.ts      Descriptive stress groups (low / moderate / elevated)
    │   │   ├── stats.ts        Statistical functions
    │   │   ├── ordinal.ts      Proportional-odds ordinal logistic regression and Brant test
    │   │   └── results.ts      Builds every table, test and hypothesis verdict
    │   └── middleware.ts       Researcher session refresh on /admin routes
    └── tests/                  Unit tests and reference data generated with SciPy / statsmodels
```

## Questionnaire (version v4)

12 questions, about three minutes. Every time-bound question refers to the past seven days. See `DATA_DICTIONARY.md` for full definitions.

1. Primary department or major
2. Academic year
3. Perceived stress, 1–5 (outcome)
4. Hours attending classes and labs
5. Hours studying outside class
6. Hours at a paid job
7. Types of outside responsibilities (select all); the number of categories is calculated
8. Task switching within the same day
9. Worry about missing a deadline
10. Minutes per day spent planning
11. Average sleep per night
12. Biggest source of stress

No names, email addresses, NetIDs, RUIDs or IP addresses are stored.

## Statistical methods

All tests are two-sided at α = 0.05 and recalculate from the database on every request.

- **Descriptive statistics:** n, mean, SD, min, quartiles (linear interpolation, Hyndman–Fan type 7), median, max, IQR, t-based 95% CI for the mean; Wilson 95% CIs for proportions; frequency tables, histograms and Tukey box plots.
- **H1 (stress across majors):** Kruskal–Wallis with tie correction (ε² effect size) and Dunn's pairwise tests with Holm adjustment; one-way and Welch's ANOVA as supplementary tests with Levene and Shapiro–Wilk checks. H1 is tested only when all four target departments meet the reporting rule; otherwise a partial comparison is reported separately.
- **H2–H6 (workload, paid work, responsibilities, task switching, sleep):** Spearman's ρ with average ranks for ties, 95% CI (Fisher z with the Bonett–Wright standard error), Holm adjustment across eight factors.
- **All factors together:** proportional-odds ordinal logistic regression (odds ratios, Wald tests, likelihood-ratio test, McFadden R²) with Brant's test of the proportional-odds assumption; ordinary least squares as a supplementary model.
- **Reporting rules** (minimums chosen for this study, not guarantees of reliability): counts under 5 are hidden; group statistics need 10 responses per group; correlations need 20; regression needs about 10 responses per model term (at least 50).

`web/tests/` checks every method against SciPy, statsmodels and scikit-posthocs, including data with many tied ordinal responses. The Python scripts in `web/tests/fixtures/` regenerate the reference values.

## Data protection

- Row Level Security is enabled on every table with no policies, so the public Supabase keys cannot read or write any table. Only the Next.js server, using the service-role key, stores responses and returns aggregated results.
- Individual responses and CSV exports are available only to signed-in researchers on the `admin_users` allow-list.
- Submissions are rate-limited per network using a salted one-way hash; the raw IP address is never stored.

## Running locally

Requirements: Node.js 20 and a Supabase project (see below).

```bash
cd web
cp .env.example .env.local    # fill in the values described below
npm install
npm run dev                   # http://localhost:3000
```

Other commands:

```bash
npm test             # statistics, validation and results tests
npm run typecheck    # TypeScript checks
npm run build        # production build
```

### Environment variables (`web/.env.local` locally, Project Settings → Environment Variables on Vercel)

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Public address of the site (page metadata) |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon (public) key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service-role key. Server only: never prefix with `NEXT_PUBLIC_` and never commit it |
| `RESPONSE_HASH_SALT` | Random secret for one-way hashes, e.g. `openssl rand -hex 32` |
| `SUBMISSION_DAILY_LIMIT` | Maximum submissions per network per day (default 200) |

## Deployment

### 1. Supabase
1. Create a project at supabase.com.
2. In the SQL editor, run `supabase/schema.sql`.
3. Under Authentication → Users, add an account for each researcher, then turn off public sign-ups under Authentication → Sign In / Providers.
4. Add each researcher to the allow-list (lowercase email):
   ```sql
   insert into public.admin_users (email) values ('researcher@example.edu');
   ```
5. From Project Settings → API, copy the project URL, the anon key and the service-role key.

### 2. Vercel
1. Push the repository to GitHub.
2. In Vercel, choose Add New → Project, import the repository and set **Root Directory** to `web`.
3. Add the environment variables listed above.
4. Deploy. Later pushes to the `main` branch deploy automatically.

### 3. Verify the deployment
1. Sign in at `/admin`; the Database connection panel should show the Supabase host and "Connected".
2. Open `/survey?test=1` and submit. The response is stored as a test record and never included in the results or the study CSV.
3. On `/admin`, press **Check again**: the test-record count increases. Filter by "Test records" to view the form.
4. Download **Study dataset (CSV)** (test records excluded) and **Every record (CSV)** (test records included with `is_test = true`).

## Data exports

- **Study dataset (CSV):** valid, non-test responses to the current survey. This is the dataset every statistic on the site uses.
- **Every record (CSV):** all stored records with their status.
- **Backup (JSON):** full backup of stored records.

Variable definitions are in `DATA_DICTIONARY.md`.

## Third-party software

Dependencies are installed from npm (`web/package.json`); each package's license is distributed with the package in `node_modules`. Fonts (Newsreader, Public Sans) are served by Google Fonts under the SIL Open Font License.
