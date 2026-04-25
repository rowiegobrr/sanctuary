-- ================================================================
-- SANCTUARY — Full Schema (run this whole block at once)
-- Safe to re-run: all policies are drop-then-recreate
-- ================================================================

-- Drop all existing policies first (prevents "already exists" errors)
drop policy if exists "profiles_own"  on profiles;
drop policy if exists "tasks_own"     on tasks;
drop policy if exists "sessions_own"  on study_sessions;
drop policy if exists "reminders_own" on reminders;

-- 1. PROFILES
create table if not exists profiles (
  id              uuid primary key references auth.users on delete cascade,
  name            text,
  display_name    text,
  avatar_emoji    text default '🌿',
  study_goal      int  default 120,
  onboarded       bool default false,
  school_start    text default '07:30',
  school_end      text default '14:30',
  -- NEW: per-day training schedule { Mon: [{start, end}], Fri: [{start, end}] }
  training_schedule jsonb default '{}'::jsonb,
  free_from       text default '15:00',
  -- NEW: game/match dates to hard-block
  game_dates      jsonb default '[]'::jsonb,
  -- Legacy fields (kept for backwards compat)
  gym_days        jsonb default '[]'::jsonb,
  gym_start       text,
  gym_end         text,
  created_at      timestamptz default now()
);
alter table profiles enable row level security;
create policy "profiles_own" on profiles for all using (auth.uid() = id) with check (auth.uid() = id);

-- 2. TASKS
create table if not exists tasks (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid references auth.users on delete cascade not null,
  title        text not null,
  subject      text,
  subject_color text,
  category     text default 'test',
  priority     text default 'medium',
  complexity   int  default 3,
  target_date  date,
  completed    bool default false,
  created_at   timestamptz default now()
);
alter table tasks enable row level security;
create policy "tasks_own" on tasks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists tasks_user_idx on tasks (user_id);

-- 3. STUDY SESSIONS
create table if not exists study_sessions (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid references auth.users on delete cascade not null,
  task_id           uuid references tasks on delete cascade,
  task_title        text,
  subject           text,
  subject_color     text,
  session_date      date not null,
  duration_minutes  int  not null default 45,
  session_type      text default 'Review',
  description       text,
  days_before_exam  int,
  days_from_now     int,
  completed         bool default false,
  completed_at      timestamptz,
  priority          text default 'medium',
  notes             text,
  created_at        timestamptz default now()
);
alter table study_sessions enable row level security;
create policy "sessions_own" on study_sessions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists sessions_user_idx  on study_sessions (user_id);
create index if not exists sessions_date_idx  on study_sessions (session_date);
create index if not exists sessions_task_idx  on study_sessions (task_id);

-- 4. REMINDERS
create table if not exists reminders (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid references auth.users on delete cascade not null,
  title        text not null,
  type         text default 'general',
  due_date     timestamptz,
  completed    bool default false,
  completed_at timestamptz,
  created_at   timestamptz default now()
);
alter table reminders enable row level security;
create policy "reminders_own" on reminders for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists reminders_user_idx on reminders (user_id);

-- 5. GRADES DATA
create table if not exists grades_data (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users on delete cascade not null unique,
  subjects    jsonb default '[]'::jsonb,
  marks       jsonb default '[]'::jsonb,
  updated_at  timestamptz default now(),
  created_at  timestamptz default now()
);
alter table grades_data enable row level security;
drop policy if exists "grades_own" on grades_data;
create policy "grades_own" on grades_data for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists grades_user_idx on grades_data (user_id);

-- ================================================================
-- Done! Run this once in Supabase SQL Editor.
-- ================================================================
