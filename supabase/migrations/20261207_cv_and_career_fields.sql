-- Migration: Career & ATS CV fields on public.profiles (idempotent)

alter table public.profiles
  add column if not exists email text,
  add column if not exists portfolio_url text,
  add column if not exists skills text[] not null default '{}',
  add column if not exists education text,
  add column if not exists availability text[] not null default '{}';

create index if not exists idx_profiles_skills_gin
  on public.profiles using gin (skills);
