-- Beyond the Workload: database schema (Supabase / PostgreSQL)
--
-- Run once in the Supabase SQL editor. The script is idempotent: running it
-- again never drops tables or deletes rows.
--
-- Security model: Row Level Security is enabled on every table and no
-- policies are defined, so the anon and authenticated roles cannot read or
-- write any table directly. All reads and writes go through the Next.js
-- server routes, which use the service-role key (kept on the server only).

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Survey responses (anonymous: no names, emails, NetIDs, RUIDs or IP addresses)
-- ---------------------------------------------------------------------------
create table if not exists public.survey_responses (
  id                        uuid primary key default gen_random_uuid(),
  created_at                timestamptz not null default now(),
  survey_version            text not null default 'v4',
  department                text not null check (department in ('ise','eng_other','cs','polisci','bio','other')),
  department_detail         text check (char_length(department_detail) <= 80),
  stress                    smallint not null check (stress between 1 and 5),
  study_hours               numeric(5,1) not null check (study_hours between 0 and 120),
  work_hours                numeric(5,1) not null check (work_hours between 0 and 100),
  responsibilities          smallint not null check (responsibilities between 0 and 20),
  task_switching            smallint not null check (task_switching between 1 and 5),
  deadline_worry            smallint not null check (deadline_worry between 1 and 5),
  planning_minutes          smallint not null check (planning_minutes between 0 and 300),
  sleep_hours               numeric(4,1) not null check (sleep_hours between 0 and 14),
  biggest_source            text not null check (biggest_source in ('academic','employment','financial','extracurricular','family_personal','multiple','other','none')),
  -- Descriptive stress group derived from `stress` (low 1–2, moderate 3, elevated 4–5).
  classification            text not null check (classification in ('low','moderate','elevated','under_stress','stress_free')),
  -- One-way salted hash of a random per-browser token; cannot be traced to a person.
  client_hash               text,
  completion_seconds        integer,
  status                    text not null default 'valid' check (status in ('valid','flagged','excluded')),
  flag_reason               text,
  admin_note                text,
  academic_year             text check (academic_year in ('first','second','third','fourth','fifth_plus','graduate','other')),
  class_hours               numeric(4,1) check (class_hours between 0 and 60),
  responsibility_categories text[],
  -- Research-team test submissions (survey opened with ?test=1); never analyzed.
  is_test                   boolean not null default false,
  constraint survey_responses_v4_complete check (
    survey_version <> 'v4' or (academic_year is not null and class_hours is not null and responsibility_categories is not null)
  )
);

create index if not exists survey_responses_created_idx on public.survey_responses (created_at);
create index if not exists survey_responses_status_idx  on public.survey_responses (status, is_test);
create index if not exists survey_responses_client_idx  on public.survey_responses (client_hash);

-- ---------------------------------------------------------------------------
-- Rate limiting: submissions per hashed network key per day
-- ---------------------------------------------------------------------------
create table if not exists public.submission_guard (
  key_hash text not null,
  day      date not null default current_date,
  hits     integer not null default 1,
  primary key (key_hash, day)
);

create or replace function public.guard_submission(p_key text, p_limit integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare v_hits integer;
begin
  insert into submission_guard (key_hash, day, hits)
  values (p_key, current_date, 1)
  on conflict (key_hash, day) do update set hits = submission_guard.hits + 1
  returning hits into v_hits;
  delete from submission_guard where day < current_date - 2;
  return v_hits <= p_limit;
end;
$$;
revoke all on function public.guard_submission(text, integer) from public, anon, authenticated;
grant execute on function public.guard_submission(text, integer) to service_role;

-- ---------------------------------------------------------------------------
-- Research-team allow-list (each email must also exist in Supabase Auth)
-- ---------------------------------------------------------------------------
create table if not exists public.admin_users (
  email      text primary key,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Row Level Security: enabled everywhere, no policies (server access only)
-- ---------------------------------------------------------------------------
alter table public.survey_responses enable row level security;
alter table public.submission_guard enable row level security;
alter table public.admin_users      enable row level security;
