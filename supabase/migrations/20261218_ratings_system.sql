-- Convert recommendations ("vouches") to a 1-5 star ratings system
-- Preserves existing approved recommendations with a default 5-star rating

-- 1. Add star rating column (1-5) to recommendations
alter table public.recommendations
  add column if not exists rating smallint not null default 5;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'recommendations_rating_check'
      and conrelid = 'public.recommendations'::regclass
  ) then
    alter table public.recommendations
      add constraint recommendations_rating_check
      check (rating >= 1 and rating <= 5);
  end if;
end $$;

-- 2. Add cached average_rating column (0.00 - 5.00) to profiles
alter table public.profiles
  add column if not exists average_rating numeric(3,2) not null default 0;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_average_rating_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_average_rating_check
      check (average_rating >= 0 and average_rating <= 5);
  end if;
end $$;

-- 3. Expose rating on public_recommendations view (append at end for safe replace)
create or replace view public.public_recommendations
with (security_invoker = false)
as
select
  id,
  profile_id,
  created_at,
  recommender_name,
  note,
  rating
from public.recommendations
where status = 'approved';

grant select on public.public_recommendations to anon, authenticated;

-- 4. Keep both recommendation_count and average_rating in sync automatically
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
      set
        recommendation_count = stats.cnt,
        average_rating = stats.avg_rating
      from (
        select
          count(*)::integer as cnt,
          coalesce(round(avg(rating)::numeric, 2), 0)::numeric(3,2) as avg_rating
        from public.recommendations
        where profile_id = target_profile_id
          and status = 'approved'
      ) as stats
      where id = target_profile_id;
  end if;

  if (tg_op = 'DELETE' or (tg_op = 'UPDATE' and old.profile_id is distinct from new.profile_id)) then
    target_profile_id := old.profile_id;
    update public.profiles
      set
        recommendation_count = stats.cnt,
        average_rating = stats.avg_rating
      from (
        select
          count(*)::integer as cnt,
          coalesce(round(avg(rating)::numeric, 2), 0)::numeric(3,2) as avg_rating
        from public.recommendations
        where profile_id = target_profile_id
          and status = 'approved'
      ) as stats
      where id = target_profile_id;
  end if;

  return coalesce(new, old);
end;
$$;

-- 5. Backfill average_rating & recommendation_count for all existing profiles
update public.profiles p
set
  recommendation_count = coalesce(s.cnt, 0),
  average_rating = coalesce(s.avg_rating, 0)
from (
  select
    profile_id,
    count(*)::integer as cnt,
    round(avg(rating)::numeric, 2)::numeric(3,2) as avg_rating
  from public.recommendations
  where status = 'approved'
  group by profile_id
) s
where p.id = s.profile_id;

update public.profiles p
set
  recommendation_count = 0,
  average_rating = 0
where not exists (
  select 1
  from public.recommendations r
  where r.profile_id = p.id
    and r.status = 'approved'
);

-- 6. Update ranking index to favor verified + highest average rating + review volume
drop index if exists public.idx_profiles_approved_rank;
create index idx_profiles_approved_rank
  on public.profiles (is_verified desc, average_rating desc, recommendation_count desc, created_at desc)
  where status = 'approved';
