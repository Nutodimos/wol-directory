-- Migration: Admin Handover, Audit Trail, Allowlist Read & Edit Token Rotation (idempotent)

-- ---------------------------------------------------------------------------
-- 1. Nullable Audit Columns on Reviewed Entities
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists reviewed_by_email text,
  add column if not exists reviewed_at timestamptz;

alter table public.recommendations
  add column if not exists reviewed_by_email text,
  add column if not exists reviewed_at timestamptz;

alter table public.service_requests
  add column if not exists reviewed_by_email text,
  add column if not exists reviewed_at timestamptz;

-- ---------------------------------------------------------------------------
-- 2. Allow Admins to Read & Service Role to Manage `public.admin_users`
-- ---------------------------------------------------------------------------
grant select on public.admin_users to authenticated;
grant select, insert, update, delete on public.admin_users to service_role;

drop policy if exists "Admins can view admin allowlist" on public.admin_users;
create policy "Admins can view admin allowlist"
  on public.admin_users
  for select
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- 3. Admin-Only Edit Token Rotation RPC
-- ---------------------------------------------------------------------------
create or replace function public.rotate_profile_edit_token(p_profile_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_token text;
begin
  if not public.is_admin() then
    raise exception 'Unauthorized';
  end if;

  if not exists (select 1 from public.profiles where id = p_profile_id) then
    raise exception 'Profile not found';
  end if;

  v_token := encode(gen_random_bytes(24), 'hex');

  insert into public.profile_edit_tokens (profile_id, token, created_at)
  values (p_profile_id, v_token, now())
  on conflict (profile_id) do update
    set token = excluded.token,
        created_at = now();

  return v_token;
end;
$$;

revoke all on function public.rotate_profile_edit_token(uuid) from public, anon;
grant execute on function public.rotate_profile_edit_token(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Super Admin Role, RPC & Last-Super-Admin Safeguard
-- ---------------------------------------------------------------------------
alter table public.admin_users
  add column if not exists role text not null default 'admin';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'admin_users_role_check'
      and conrelid = 'public.admin_users'::regclass
  ) then
    alter table public.admin_users
      add constraint admin_users_role_check
      check (role in ('super_admin', 'admin'));
  end if;
end $$;

update public.admin_users
set role = 'super_admin'
where not exists (
  select 1 from public.admin_users where role = 'super_admin'
);

create or replace function public.is_super_admin()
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
      and role = 'super_admin'
  );
$$;

revoke all on function public.is_super_admin() from public, anon;
grant execute on function public.is_super_admin() to authenticated;

create or replace function public.prevent_last_super_admin_removal()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if TG_OP = 'DELETE' then
    if OLD.role = 'super_admin' and (
      select count(*)
      from public.admin_users
      where role = 'super_admin'
        and user_id <> OLD.user_id
    ) = 0 then
      raise exception 'Cannot remove the last super admin.';
    end if;
    return OLD;
  end if;

  if TG_OP = 'UPDATE' and OLD.role = 'super_admin' and NEW.role <> 'super_admin' then
    if (
      select count(*)
      from public.admin_users
      where role = 'super_admin'
        and user_id <> OLD.user_id
    ) = 0 then
      raise exception 'Cannot demote the last super admin.';
    end if;
  end if;

  return NEW;
end;
$$;

drop trigger if exists prevent_last_super_admin_removal on public.admin_users;
create trigger prevent_last_super_admin_removal
  before delete or update on public.admin_users
  for each row
  execute function public.prevent_last_super_admin_removal();
