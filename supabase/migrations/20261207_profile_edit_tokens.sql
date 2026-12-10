-- Migration: Private Magic Edit Links for Zero-Login Self-Editing
-- Tokens live in a separate private table so anon can NEVER read them from public.profiles.

create table if not exists public.profile_edit_tokens (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  token text not null unique,
  created_at timestamptz not null default now()
);

alter table public.profile_edit_tokens enable row level security;

revoke all on public.profile_edit_tokens from anon;
grant select, insert, update, delete on public.profile_edit_tokens to authenticated;

drop policy if exists "Authenticated admins can manage edit tokens" on public.profile_edit_tokens;
create policy "Authenticated admins can manage edit tokens"
  on public.profile_edit_tokens
  for all
  to authenticated
  using (true)
  with check (true);

-- Backfill edit tokens for any existing profiles that don't have one yet
insert into public.profile_edit_tokens (profile_id, token)
select p.id, encode(gen_random_bytes(16), 'hex')
from public.profiles p
left join public.profile_edit_tokens t on t.profile_id = p.id
where t.profile_id is null;

-- Register a token once for a newly created profile (callable by anon/authenticated)
create or replace function public.register_profile_edit_token(
  p_profile_id uuid,
  p_token text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if length(trim(coalesce(p_token, ''))) < 24 then
    return false;
  end if;

  if not exists (select 1 from public.profiles where id = p_profile_id) then
    return false;
  end if;

  insert into public.profile_edit_tokens (profile_id, token)
  values (p_profile_id, p_token)
  on conflict (profile_id) do nothing;

  return true;
end;
$$;

revoke all on function public.register_profile_edit_token(uuid, text) from public;
grant execute on function public.register_profile_edit_token(uuid, text) to anon, authenticated;

-- Fetch a profile by its private edit token
create or replace function public.get_profile_by_edit_token(p_token text)
returns setof public.profiles
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  select p.*
  from public.profiles p
  join public.profile_edit_tokens t on t.profile_id = p.id
  where t.token = p_token
  limit 1;
end;
$$;

revoke all on function public.get_profile_by_edit_token(text) from public;
grant execute on function public.get_profile_by_edit_token(text) to anon, authenticated;

-- Update safe profile fields via private edit token (cannot self-approve or self-verify)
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
    full_name = p_full_name,
    phone_whatsapp = p_phone_whatsapp,
    category = p_category,
    headline = p_headline,
    years_experience = p_years_experience,
    service_areas = p_service_areas,
    bio = p_bio,
    past_jobs = p_past_jobs,
    avatar_url = p_avatar_url,
    work_photos = p_work_photos,
    cv_url = p_cv_url,
    email = p_email,
    portfolio_url = p_portfolio_url,
    skills = p_skills,
    education = p_education,
    availability = p_availability,
    status = v_next_status
  where public.profiles.id = v_profile.id
  returning public.profiles.id, public.profiles.slug, public.profiles.status;
end;
$$;

revoke all on function public.update_profile_by_edit_token(text, text, text, text, text, integer, text[], text, jsonb, text, text[], text, text, text, text[], text, text[], text) from public;
grant execute on function public.update_profile_by_edit_token(text, text, text, text, text, integer, text[], text, jsonb, text, text[], text, text, text, text[], text, text[], text) to anon, authenticated;
