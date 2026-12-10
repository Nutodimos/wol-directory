-- RCCG Well of Life Youth Church Service Directory
-- Supabase Postgres Schema, RLS Policies, Triggers & Storage Policies

create extension if not exists pgcrypto;

-- 1. Enums
do $$ begin
  create type public.profile_track as enum ('corporate', 'trade');
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.profile_status as enum ('pending', 'approved', 'rejected', 'paused');
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.recommendation_status as enum ('pending', 'approved', 'rejected');
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.service_request_status as enum ('open', 'matched', 'closed');
exception
  when duplicate_object then null;
end $$;

-- 2. Tables
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  created_at timestamptz not null default now(),
  full_name text not null,
  phone_whatsapp text not null,
  track public.profile_track not null,
  category text not null,
  headline text not null,
  years_experience integer not null default 0 check (years_experience >= 0),
  service_areas text[] not null default '{}',
  bio text not null default '',
  past_jobs jsonb not null default '[]'::jsonb,
  avatar_url text,
  work_photos text[] not null default '{}' check (coalesce(array_length(work_photos, 1), 0) <= 3),
  cv_url text,
  email text,
  portfolio_url text,
  skills text[] not null default '{}',
  education text,
  availability text[] not null default '{}',
  is_verified boolean not null default false,
  claims_church_member boolean not null default false,
  status public.profile_status not null default 'pending',
  recommendation_count integer not null default 0 check (recommendation_count >= 0)
);

create table if not exists public.recommendations (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  recommender_name text not null,
  recommender_phone text not null,
  note text,
  status public.recommendation_status not null default 'pending'
);

create table if not exists public.service_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  requester_name text not null,
  requester_whatsapp text not null,
  need_description text not null,
  location text not null,
  budget_or_urgency text,
  is_public boolean not null default true,
  status public.service_request_status not null default 'open'
);

-- 3. Indexes
create index if not exists idx_profiles_approved_rank
  on public.profiles (is_verified desc, recommendation_count desc, created_at desc)
  where status = 'approved';

create index if not exists idx_profiles_category_approved
  on public.profiles (category)
  where status = 'approved';

create index if not exists idx_profiles_service_areas_gin
  on public.profiles using gin (service_areas);

create index if not exists idx_profiles_skills_gin
  on public.profiles using gin (skills);

create index if not exists idx_recommendations_profile_status
  on public.recommendations (profile_id, status, created_at desc);

create index if not exists idx_service_requests_status_created
  on public.service_requests (status, created_at desc);

create index if not exists idx_service_requests_public_open
  on public.service_requests (created_at desc)
  where status = 'open' and is_public = true;

-- 4. Recommendation Count Sync Trigger
create or replace function public.sync_profile_recommendation_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_profile_id uuid;
begin
  if (tg_op = 'INSERT' or tg_op = 'UPDATE') then
    target_profile_id := new.profile_id;
    update public.profiles
      set recommendation_count = (
        select count(*)::integer
        from public.recommendations
        where profile_id = target_profile_id
          and status = 'approved'
      )
      where id = target_profile_id;
  end if;

  if (tg_op = 'DELETE' or (tg_op = 'UPDATE' and old.profile_id is distinct from new.profile_id)) then
    target_profile_id := old.profile_id;
    update public.profiles
      set recommendation_count = (
        select count(*)::integer
        from public.recommendations
        where profile_id = target_profile_id
          and status = 'approved'
      )
      where id = target_profile_id;
  end if;

  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_sync_profile_recommendation_count on public.recommendations;
create trigger trg_sync_profile_recommendation_count
  after insert or update or delete on public.recommendations
  for each row
  execute function public.sync_profile_recommendation_count();

-- 5. Privacy-Hardened Public View & Row Level Security
alter table public.profiles enable row level security;
alter table public.recommendations enable row level security;
alter table public.service_requests enable row level security;

-- Public view omits recommender_phone so anon can never read it
create or replace view public.public_recommendations
with (security_invoker = false)
as
select
  id,
  profile_id,
  created_at,
  recommender_name,
  note
from public.recommendations
where status = 'approved';

-- Public view exposes open, public requests from the last 14 days without requester_whatsapp
create or replace view public.public_service_requests
with (security_invoker = false)
as
select
  id,
  created_at,
  requester_name,
  need_description,
  location,
  budget_or_urgency
from public.service_requests
where status = 'open'
  and is_public = true
  and created_at >= now() - interval '14 days';

create or replace function public.resolve_service_request_pitch(
  p_request_id uuid,
  p_profile_id uuid
)
returns table (
  requester_name text,
  requester_whatsapp text,
  need_description text,
  location text,
  profile_full_name text,
  profile_slug text,
  profile_headline text,
  profile_is_verified boolean
)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  select
    sr.requester_name,
    sr.requester_whatsapp,
    sr.need_description,
    sr.location,
    p.full_name as profile_full_name,
    p.slug as profile_slug,
    p.headline as profile_headline,
    p.is_verified as profile_is_verified
  from public.service_requests sr
  join public.profiles p on p.id = p_profile_id
  where sr.id = p_request_id
    and sr.status = 'open'
    and sr.is_public = true
    and sr.created_at >= now() - interval '14 days'
    and p.status = 'approved'
  limit 1;
end;
$$;

revoke all on function public.resolve_service_request_pitch(uuid, uuid) from public;
grant execute on function public.resolve_service_request_pitch(uuid, uuid) to anon, authenticated;

revoke all on public.profiles from anon;
revoke all on public.recommendations from anon;
revoke all on public.service_requests from anon;

grant select, insert on public.profiles to anon;
grant insert on public.recommendations to anon;
grant insert on public.service_requests to anon;
grant select on public.public_recommendations to anon, authenticated;
grant select on public.public_service_requests to anon, authenticated;
grant all on public.profiles, public.recommendations, public.service_requests to authenticated;

-- Profiles RLS
drop policy if exists "Anon can view approved profiles" on public.profiles;
create policy "Anon can view approved profiles"
  on public.profiles
  for select
  to anon
  using (status = 'approved');

drop policy if exists "Anon can submit pending profiles" on public.profiles;
create policy "Anon can submit pending profiles"
  on public.profiles
  for insert
  to anon
  with check (status = 'pending' and recommendation_count = 0 and is_verified = false);

drop policy if exists "Authenticated admins have full access to profiles" on public.profiles;
create policy "Authenticated admins have full access to profiles"
  on public.profiles
  for all
  to authenticated
  using (true)
  with check (true);

-- Recommendations RLS
drop policy if exists "Anon can submit pending recommendations" on public.recommendations;
create policy "Anon can submit pending recommendations"
  on public.recommendations
  for insert
  to anon
  with check (status = 'pending');

drop policy if exists "Authenticated admins have full access to recommendations" on public.recommendations;
create policy "Authenticated admins have full access to recommendations"
  on public.recommendations
  for all
  to authenticated
  using (true)
  with check (true);

-- Service Requests RLS
drop policy if exists "Anon can submit open service requests" on public.service_requests;
create policy "Anon can submit open service requests"
  on public.service_requests
  for insert
  to anon
  with check (status = 'open');

drop policy if exists "Authenticated admins have full access to service requests" on public.service_requests;
create policy "Authenticated admins have full access to service requests"
  on public.service_requests
  for all
  to authenticated
  using (true)
  with check (true);

-- 6. Storage Buckets & Policies
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 524288, array['image/jpeg', 'image/png', 'image/webp']),
  ('work-photos', 'work-photos', true, 524288, array['image/jpeg', 'image/png', 'image/webp']),
  ('cvs', 'cvs', true, 5242880, array['application/pdf'])
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public read access for directory assets" on storage.objects;
create policy "Public read access for directory assets"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id in ('avatars', 'work-photos', 'cvs'));

drop policy if exists "Anon can upload directory assets" on storage.objects;
create policy "Anon can upload directory assets"
  on storage.objects
  for insert
  to anon, authenticated
  with check (bucket_id in ('avatars', 'work-photos', 'cvs'));

drop policy if exists "Authenticated admins can update directory assets" on storage.objects;
create policy "Authenticated admins can update directory assets"
  on storage.objects
  for update
  to authenticated
  using (bucket_id in ('avatars', 'work-photos', 'cvs'))
  with check (bucket_id in ('avatars', 'work-photos', 'cvs'));

drop policy if exists "Authenticated admins can delete directory assets" on storage.objects;
create policy "Authenticated admins can delete directory assets"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id in ('avatars', 'work-photos', 'cvs'));
