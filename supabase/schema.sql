-- Entous Arcade — Complete Supabase Postgres Schema (Cross-Device Cloud Sync)
-- Run this once in your Supabase SQL Editor (https://supabase.com -> SQL Editor -> New Query -> Run).

create table if not exists public.profiles (
  id text primary key,
  username text unique not null,
  codename text unique not null,
  first_name text not null default '',
  last_name text not null default '',
  password_hash text not null default '',
  display_name text not null,
  role text not null default 'student' check (role in ('student', 'teacher')),
  teacher_class_code text unique,
  joined_class_codes jsonb not null default '[]'::jsonb,
  tryck_points integer not null default 100,
  total_correct integer not null default 0,
  total_answered integer not null default 0,
  games_won integer not null default 0,
  unlocked_cosmetics jsonb not null default '["cards-classic","bg-classic","chess-classic"]'::jsonb,
  unlocked_expansions jsonb not null default '[]'::jsonb,
  card_decks_owned integer not null default 1,
  equipped jsonb not null default '{"cards":"cards-classic","backgammon":"bg-classic","chess":"chess-classic"}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.decks (
  id text primary key,
  code text unique not null,
  title text not null,
  description text not null default '',
  subject text not null default 'Mixed',
  wrong_answer_rule text not null default 'skip_turn' check (wrong_answer_rule in ('skip_turn', 'retry', 'penalty')),
  is_practice boolean not null default true,
  created_by text not null default 'Mr. Entous',
  questions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.assignments (
  id text primary key,
  teacher_class_code text not null,
  teacher_name text not null,
  deck_id text not null,
  title text not null,
  required_completions integer not null default 3,
  created_at timestamptz not null default now()
);

create table if not exists public.submissions (
  id text primary key,
  assignment_id text not null,
  student_codename text not null,
  completions integer not null default 0,
  questions_answered integer not null default 0,
  questions_correct integer not null default 0,
  last_played_at timestamptz not null default now()
);

create table if not exists public.class_rooms (
  code text primary key,
  host_username text not null,
  host_name text not null,
  deck_id text not null,
  forced_game_id text not null,
  teacher_playing boolean not null default true,
  status text not null default 'active' check (status in ('active', 'ended')),
  winner_name text,
  win_reward_points integer not null default 75,
  participants jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- Enable Row-Level Security with classroom-friendly policies
alter table public.profiles enable row level security;
alter table public.decks enable row level security;
alter table public.assignments enable row level security;
alter table public.submissions enable row level security;
alter table public.class_rooms enable row level security;

drop policy if exists "Classroom profiles access" on public.profiles;
create policy "Classroom profiles access" on public.profiles for all using (true) with check (true);

drop policy if exists "Classroom decks access" on public.decks;
create policy "Classroom decks access" on public.decks for all using (true) with check (true);

drop policy if exists "Classroom assignments access" on public.assignments;
create policy "Classroom assignments access" on public.assignments for all using (true) with check (true);

drop policy if exists "Classroom submissions access" on public.submissions;
create policy "Classroom submissions access" on public.submissions for all using (true) with check (true);

drop policy if exists "Classroom rooms access" on public.class_rooms;
create policy "Classroom rooms access" on public.class_rooms for all using (true) with check (true);
