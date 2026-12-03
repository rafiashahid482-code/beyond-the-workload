-- Beyond the Workload — questionnaire v4.
-- Safe to run whether or not survey-v3.sql was run before:
--   * creates public.survey_responses if it does not exist
--   * adds the v4 columns if the table already exists
--   * never drops data; earlier rows keep their original answers
-- Run in the Supabase SQL editor after schema.sql.

create extension if not exists pgcrypto;

create table if not exists public.survey_responses (
  id                 uuid primary key default gen_random_uuid(),
  created_at         timestamptz not null default now(),
  survey_version     text not null default 'v4',
  department         text not null check (department in ('ise','eng_other','cs','polisci','bio','other')),
  department_detail  text check (char_length(department_detail) <= 80),
  stress             smallint not null check (stress between 1 and 5),
  study_hours        numeric(5,1) not null check (study_hours between 0 and 120),
  work_hours         numeric(5,1) not null check (work_hours between 0 and 100),
  responsibilities   smallint not null check (responsibilities between 0 and 20),
  task_switching     smallint not null check (task_switching between 1 and 5),
  deadline_worry     smallint not null check (deadline_worry between 1 and 5),
  planning_minutes   smallint not null check (planning_minutes between 0 and 300),
  sleep_hours        numeric(4,1) not null check (sleep_hours between 0 and 14),
  biggest_source     text not null check (biggest_source in ('academic','employment','financial','extracurricular','family_personal','multiple','other','none')),
  classification     text not null,
  client_hash        text,
  completion_seconds integer,
  status             text not null default 'valid' check (status in ('valid','flagged','excluded')),
  flag_reason        text,
  admin_note         text
);

-- v4 additions (nullable so any v3 rows are preserved as they were)
alter table public.survey_responses add column if not exists academic_year text
  check (academic_year in ('first','second','third','fourth','fifth_plus','graduate','other'));
alter table public.survey_responses add column if not exists class_hours numeric(4,1)
  check (class_hours between 0 and 60);
alter table public.survey_responses add column if not exists responsibility_categories text[];
alter table public.survey_responses add column if not exists is_test boolean not null default false;
alter table public.survey_responses alter column survey_version set default 'v4';

-- Classification: v4 uses low / moderate / elevated; v3 values stay valid for old rows.
alter table public.survey_responses drop constraint if exists survey_responses_classification_check;
alter table public.survey_responses add constraint survey_responses_classification_check
  check (classification in ('low','moderate','elevated','under_stress','stress_free'));

-- v4 rows must have every v4 answer.
alter table public.survey_responses drop constraint if exists survey_responses_v4_complete;
alter table public.survey_responses add constraint survey_responses_v4_complete
  check (survey_version <> 'v4' or (academic_year is not null and class_hours is not null and responsibility_categories is not null));

create index if not exists survey_responses_created_idx on public.survey_responses (created_at);
create index if not exists survey_responses_status_idx on public.survey_responses (status, is_test);
create index if not exists survey_responses_client_idx on public.survey_responses (client_hash);

-- No public access: Row Level Security on, no policies. Only the website's server reads and writes.
alter table public.survey_responses enable row level security;
