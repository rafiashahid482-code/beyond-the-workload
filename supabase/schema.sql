-- Beyond the Workload — database schema (Supabase / PostgreSQL)
-- Run in the Supabase SQL editor, then run seed.sql.
-- Security model: Row Level Security is ON for every table. The browser never
-- talks to these tables directly; all reads and writes go through Next.js
-- server routes using the service-role key, which stays on the server.
-- The only anonymous read is published research sources.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Survey responses (anonymous: no names, emails, IPs or student IDs stored)
-- ---------------------------------------------------------------------------
create table if not exists public.responses (
  id                          uuid primary key default gen_random_uuid(),
  created_at                  timestamptz not null default now(),
  survey_version              text not null default 'v2',
  department                  text not null check (department in (
                                'eng_bme','eng_che','eng_cee','eng_ece','eng_ise','eng_mse','eng_mae','eng_other',
                                'cs','polisci','bio','other')),  -- major code from Q1
  stress_score                smallint not null check (stress_score between 1 and 10),
  weekly_hours_band           smallint not null check (weekly_hours_band between 1 and 6),
  unfinished_thoughts         smallint not null check (unfinished_thoughts between 1 and 5),
  deadline_difficulty         smallint not null check (deadline_difficulty between 1 and 5),
  task_switching              smallint not null check (task_switching between 1 and 5),
  overwhelmed                 smallint not null check (overwhelmed between 1 and 5),
  personal_time_planning      smallint not null check (personal_time_planning between 1 and 5),
  competing_responsibilities  smallint not null check (competing_responsibilities between 1 and 5),
  disconnect_difficulty       smallint not null check (disconnect_difficulty between 1 and 5),
  classification              text not null check (classification in ('under_stress','stress_free')),
  -- One-way salted hash of a random per-browser token. Used only to detect
  -- repeat submissions; it cannot be traced back to a person.
  client_hash                 text,
  completion_seconds          integer,
  is_synthetic                boolean not null default false,
  status                      text not null default 'valid' check (status in ('valid','flagged','excluded')),
  flag_reason                 text,
  admin_note                  text
);
create index if not exists responses_created_idx on public.responses (created_at desc);
create index if not exists responses_dept_idx on public.responses (department);
create index if not exists responses_status_idx on public.responses (status, is_synthetic);
create index if not exists responses_client_idx on public.responses (client_hash);

-- ---------------------------------------------------------------------------
-- Rate-limit ledger (hashed network key per day; purge regularly)
-- ---------------------------------------------------------------------------
create table if not exists public.submission_guard (
  key_hash   text not null,
  day        date not null default current_date,
  hits       integer not null default 1,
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

-- ---------------------------------------------------------------------------
-- Published research library
-- ---------------------------------------------------------------------------
create table if not exists public.research_sources (
  id            uuid primary key default gen_random_uuid(),
  slug          text unique not null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  authors       text not null,
  year          integer not null check (year between 1900 and 2100),
  title         text not null,
  venue         text not null,
  institution   text,
  is_rutgers    boolean not null default false,
  sample_size   text not null,
  population    text not null,
  measurement   text not null,
  key_findings  text not null,
  limitations   text not null,
  comparison    text not null,
  constructs    text[] not null default '{}',
  doi           text,
  url           text not null,
  verification  text,
  published     boolean not null default true,
  sort_order    integer not null default 100
);

-- ---------------------------------------------------------------------------
-- Admin allow-list (emails must also exist in Supabase Auth)
-- ---------------------------------------------------------------------------
create table if not exists public.admin_users (
  email      text primary key,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.responses        enable row level security;
alter table public.submission_guard enable row level security;
alter table public.research_sources enable row level security;
alter table public.admin_users      enable row level security;

drop policy if exists "public reads published sources" on public.research_sources;
create policy "public reads published sources" on public.research_sources
  for select to anon, authenticated using (published = true);
-- No other policies: anon and authenticated roles cannot read or write
-- responses, guard rows or the admin list. The service role bypasses RLS.
