-- Migration: Open Requests Board + Pitch RPC (idempotent)
-- Safe to run on an existing Well of Life Supabase project.

alter table public.service_requests
  add column if not exists is_public boolean not null default true;

create index if not exists idx_service_requests_public_open
  on public.service_requests (created_at desc)
  where status = 'open' and is_public = true;

-- Public view exposes open, public requests from the last 14 days WITHOUT requester_whatsapp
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

grant select on public.public_service_requests to anon, authenticated;

-- Secure pitch resolver: validates an approved business profile and an active public open request
-- without ever exposing requester_whatsapp in public page queries or for private/closed requests.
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
  profile_headline text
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
    p.headline as profile_headline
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
