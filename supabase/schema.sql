-- Entous Arcade — Supabase Postgres Schema
-- Run this once in your Supabase SQL Editor to enable cloud Practices,
-- Student Tryck Points, Checkout Station unlocks, and Online Multiplayer.

create table if not exists public.profiles (
  id text primary key,
  username text unique not null,
  display_name text not null,
  role text not null default 'student' check (role in ('student', 'teacher')),
  tryck_points integer not null default 100,
  total_correct integer not null default 0,
  total_answered integer not null default 0,
  games_won integer not null default 0,
  unlocked_cosmetics jsonb not null default '["cards-classic","bg-classic","chess-classic"]'::jsonb,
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

-- Enable Row-Level Security with classroom-friendly policies
alter table public.profiles enable row level security;
alter table public.decks enable row level security;

create policy "Anyone can read decks"
  on public.decks for select using (true);

create policy "Anyone can insert or update decks"
  on public.decks for all using (true) with check (true);

create policy "Anyone can read profiles"
  on public.profiles for select using (true);

create policy "Anyone can upsert profiles"
  on public.profiles for all using (true) with check (true);
