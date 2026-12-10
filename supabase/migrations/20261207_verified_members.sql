-- Migration: Two-Tier Verification (Verified WOL Member vs Community Listing)
-- Idempotent and safe on existing Well of Life Supabase projects.

alter table public.profiles
  add column if not exists is_verified boolean not null default false,
  add column if not exists claims_church_member boolean not null default false;

drop index if exists public.idx_profiles_approved_rank;
create index idx_profiles_approved_rank
  on public.profiles (is_verified desc, recommendation_count desc, created_at desc)
  where status = 'approved';

-- Enforce is_verified = false on public anon inserts so only admins can verify
drop policy if exists "Anon can submit pending profiles" on public.profiles;
create policy "Anon can submit pending profiles"
  on public.profiles
  for insert
  to anon
  with check (
    status = 'pending'
    and recommendation_count = 0
    and is_verified = false
  );

-- Update pitch RPC to also return profile_is_verified (drop first because return type changes)
drop function if exists public.resolve_service_request_pitch(uuid, uuid);

create function public.resolve_service_request_pitch(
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
