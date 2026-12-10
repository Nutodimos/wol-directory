-- Migration: Pre-Production Security Hardening (idempotent)
-- 1. Explicit admin allowlist (`public.admin_users` + `public.is_admin()`)
-- 2. Lock all admin RLS policies & storage write policies to `public.is_admin()`
-- 3. Atomic `create_profile_with_token` RPC + revoke `register_profile_edit_token` from anon
-- 4. SQL-level length/bound guards in `update_profile_by_edit_token`

-- ---------------------------------------------------------------------------
-- 1. Explicit Admin Allowlist
-- ---------------------------------------------------------------------------
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
revoke all on public.admin_users from public, anon, authenticated;

-- Seed any already-created Youth Executive accounts currently in auth.users
-- so existing admins are not locked out when this migration runs.
-- To add future admins, run:
--   insert into public.admin_users (user_id, email)
--   select id, email from auth.users where email = 'new-exec@example.com'
--   on conflict (user_id) do nothing;
insert into public.admin_users (user_id, email)
select id, coalesce(email, '')
from auth.users
on conflict (user_id) do nothing;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = auth.uid()
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Lock Admin RLS Policies to `public.is_admin()`
-- ---------------------------------------------------------------------------
drop policy if exists "Authenticated admins have full access to profiles" on public.profiles;
create policy "Authenticated admins have full access to profiles"
  on public.profiles
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Authenticated admins have full access to recommendations" on public.recommendations;
create policy "Authenticated admins have full access to recommendations"
  on public.recommendations
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Authenticated admins have full access to service requests" on public.service_requests;
create policy "Authenticated admins have full access to service requests"
  on public.service_requests
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Authenticated admins can manage edit tokens" on public.profile_edit_tokens;
create policy "Authenticated admins can manage edit tokens"
  on public.profile_edit_tokens
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Authenticated admins can update directory assets" on storage.objects;
create policy "Authenticated admins can update directory assets"
  on storage.objects
  for update
  to authenticated
  using (bucket_id in ('avatars', 'work-photos', 'cvs') and public.is_admin())
  with check (bucket_id in ('avatars', 'work-photos', 'cvs') and public.is_admin());

drop policy if exists "Authenticated admins can delete directory assets" on storage.objects;
create policy "Authenticated admins can delete directory assets"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id in ('avatars', 'work-photos', 'cvs') and public.is_admin());

-- ---------------------------------------------------------------------------
-- 3. Atomic Profile Creation + Server-Generated Edit Token
-- ---------------------------------------------------------------------------
create or replace function public.create_profile_with_token(
  p_slug text,
  p_full_name text,
  p_phone_whatsapp text,
  p_track public.profile_track,
  p_category text,
  p_headline text,
  p_years_experience integer,
  p_service_areas text[],
  p_bio text,
  p_past_jobs jsonb,
  p_avatar_url text,
  p_work_photos text[],
  p_cv_url text,
  p_email text,
  p_portfolio_url text,
  p_skills text[],
  p_education text,
  p_availability text[],
  p_claims_church_member boolean default false
)
returns table (
  id uuid,
  slug text,
  edit_token text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid := gen_random_uuid();
  v_token text := encode(gen_random_bytes(24), 'hex');
begin
  -- Enforce server-side bounds even if called directly via PostgREST
  if length(trim(coalesce(p_full_name, ''))) < 2 or length(p_full_name) > 100 then
    raise exception 'Invalid full_name length';
  end if;
  if length(trim(coalesce(p_headline, ''))) < 3 or length(p_headline) > 120 then
    raise exception 'Invalid headline length';
  end if;
  if length(trim(coalesce(p_category, ''))) < 2 or length(p_category) > 80 then
    raise exception 'Invalid category length';
  end if;
  if length(coalesce(p_bio, '')) > 1000 then
    raise exception 'Bio exceeds maximum length';
  end if;
  if p_years_experience < 0 or p_years_experience > 60 then
    raise exception 'Invalid years_experience';
  end if;
  if coalesce(array_length(p_service_areas, 1), 0) < 1 or coalesce(array_length(p_service_areas, 1), 0) > 12 then
    raise exception 'Invalid service_areas count';
  end if;
  if coalesce(array_length(p_work_photos, 1), 0) > 3 then
    raise exception 'Too many work photos';
  end if;
  if coalesce(array_length(p_skills, 1), 0) > 15 then
    raise exception 'Too many skills';
  end if;
  if length(coalesce(p_education, '')) > 300 then
    raise exception 'Education exceeds maximum length';
  end if;

  insert into public.profiles (
    id,
    slug,
    full_name,
    phone_whatsapp,
    track,
    category,
    headline,
    years_experience,
    service_areas,
    bio,
    past_jobs,
    avatar_url,
    work_photos,
    cv_url,
    email,
    portfolio_url,
    skills,
    education,
    availability,
    is_verified,
    claims_church_member,
    status,
    recommendation_count
  ) values (
    v_id,
    p_slug,
    trim(p_full_name),
    trim(p_phone_whatsapp),
    p_track,
    trim(p_category),
    trim(p_headline),
    p_years_experience,
    p_service_areas,
    trim(coalesce(p_bio, '')),
    coalesce(p_past_jobs, '[]'::jsonb),
    p_avatar_url,
    coalesce(p_work_photos, '{}'::text[]),
    p_cv_url,
    nullif(trim(coalesce(p_email, '')), ''),
    nullif(trim(coalesce(p_portfolio_url, '')), ''),
    coalesce(p_skills, '{}'::text[]),
    nullif(trim(coalesce(p_education, '')), ''),
    coalesce(p_availability, '{}'::text[]),
    false,
    coalesce(p_claims_church_member, false),
    'pending',
    0
  );

  insert into public.profile_edit_tokens (profile_id, token)
  values (v_id, v_token);

  return query select v_id, p_slug, v_token;
end;
$$;

revoke all on function public.create_profile_with_token(text, text, text, public.profile_track, text, text, integer, text[], text, jsonb, text, text[], text, text, text, text[], text, text[], boolean) from public;
grant execute on function public.create_profile_with_token(text, text, text, public.profile_track, text, text, integer, text[], text, jsonb, text, text[], text, text, text, text[], text, text[], boolean) to anon, authenticated;

-- Revoke the legacy client-supplied token registration RPC from anon/authenticated
revoke all on function public.register_profile_edit_token(uuid, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Add SQL-level length/bound guards to `update_profile_by_edit_token`
-- ---------------------------------------------------------------------------
create or replace function public.update_profile_by_edit_token(
  p_token text,
  p_full_name text,
  p_phone_whatsapp text,
  p_category text,
  p_headline text,
  p_years_experience integer,
  p_service_areas text[],
  p_bio text,
  p_past_jobs jsonb,
  p_avatar_url text,
  p_work_photos text[],
  p_cv_url text,
  p_email text,
  p_portfolio_url text,
  p_skills text[],
  p_education text,
  p_availability text[],
  p_pause_action text default null
)
returns table (
  id uuid,
  slug text,
  status public.profile_status
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles%rowtype;
  v_next_status public.profile_status;
begin
  if length(trim(coalesce(p_token, ''))) < 24 then
    return;
  end if;

  if length(trim(coalesce(p_full_name, ''))) < 2 or length(p_full_name) > 100 then
    raise exception 'Invalid full_name length';
  end if;
  if length(trim(coalesce(p_headline, ''))) < 3 or length(p_headline) > 120 then
    raise exception 'Invalid headline length';
  end if;
  if length(trim(coalesce(p_category, ''))) < 2 or length(p_category) > 80 then
    raise exception 'Invalid category length';
  end if;
  if length(coalesce(p_bio, '')) > 1000 then
    raise exception 'Bio exceeds maximum length';
  end if;
  if p_years_experience < 0 or p_years_experience > 60 then
    raise exception 'Invalid years_experience';
  end if;
  if coalesce(array_length(p_service_areas, 1), 0) < 1 or coalesce(array_length(p_service_areas, 1), 0) > 12 then
    raise exception 'Invalid service_areas count';
  end if;
  if coalesce(array_length(p_work_photos, 1), 0) > 3 then
    raise exception 'Too many work photos';
  end if;
  if coalesce(array_length(p_skills, 1), 0) > 15 then
    raise exception 'Too many skills';
  end if;
  if length(coalesce(p_education, '')) > 300 then
    raise exception 'Education exceeds maximum length';
  end if;

  select p.* into v_profile
  from public.profiles p
  join public.profile_edit_tokens t on t.profile_id = p.id
  where t.token = p_token
  limit 1;

  if not found then
    return;
  end if;

  v_next_status := v_profile.status;
  if p_pause_action = 'pause' and v_profile.status = 'approved' then
    v_next_status := 'paused';
  elsif p_pause_action = 'unpause' and v_profile.status = 'paused' then
    v_next_status := 'approved';
  end if;

  return query
  update public.profiles
  set
    full_name = trim(p_full_name),
    phone_whatsapp = trim(p_phone_whatsapp),
    category = trim(p_category),
    headline = trim(p_headline),
    years_experience = p_years_experience,
    service_areas = p_service_areas,
    bio = trim(coalesce(p_bio, '')),
    past_jobs = coalesce(p_past_jobs, '[]'::jsonb),
    avatar_url = p_avatar_url,
    work_photos = coalesce(p_work_photos, '{}'::text[]),
    cv_url = p_cv_url,
    email = nullif(trim(coalesce(p_email, '')), ''),
    portfolio_url = nullif(trim(coalesce(p_portfolio_url, '')), ''),
    skills = coalesce(p_skills, '{}'::text[]),
    education = nullif(trim(coalesce(p_education, '')), ''),
    availability = coalesce(p_availability, '{}'::text[]),
    status = v_next_status
  where public.profiles.id = v_profile.id
  returning public.profiles.id, public.profiles.slug, public.profiles.status;
end;
$$;

revoke all on function public.update_profile_by_edit_token(text, text, text, text, text, integer, text[], text, jsonb, text, text[], text, text, text, text[], text, text[], text) from public;
grant execute on function public.update_profile_by_edit_token(text, text, text, text, text, integer, text[], text, jsonb, text, text[], text, text, text, text[], text, text[], text) to anon, authenticated;
