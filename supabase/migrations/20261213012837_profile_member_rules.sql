create or replace function private.is_profile_member(p uuid) returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.app_role() = 'patient', false) and exists (
    select 1 from public.profile_members m
    join public.family_profiles f on f.id = m.profile_id
    join public.users o on o.id = f.owner_user_id
    where m.profile_id = p and m.user_id = auth.uid() and m.status = 'ACTIVE' and f.deleted_at is null
      and o.is_active and o.role = 'patient'
  );
$$;

create or replace function public.invite_profile_member(p_profile_id uuid, p_email text) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_member_id uuid;
begin
  if not private.is_profile_owner(p_profile_id) then
    raise exception 'NOT_PROFILE_OWNER' using errcode = 'P0001';
  end if;

  select u.id into v_user_id
  from auth.users a
  join public.users u on u.id = a.id
  where lower(a.email) = lower(btrim(p_email))
    and a.email_confirmed_at is not null
    and u.role = 'patient';
  if not found then
    raise exception 'MEMBER_EMAIL_NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_user_id = auth.uid() then
    raise exception 'MEMBER_IS_OWNER' using errcode = 'P0001';
  end if;

  insert into public.profile_members (profile_id, user_id, status, invited_by, invited_at)
  values (p_profile_id, v_user_id, 'INVITED', auth.uid(), now())
  on conflict (profile_id, user_id) where status in ('INVITED','ACTIVE') do nothing
  returning id into v_member_id;
  if v_member_id is null then
    raise exception 'MEMBER_ALREADY_LINKED' using errcode = 'P0001';
  end if;

  perform private.write_audit_log('MEMBER_CHANGE', 'profile_members', v_member_id::text, p_profile_id, jsonb_build_object('status', 'INVITED'));
  return v_member_id;
end;
$$;

create function public.list_profile_members(p_profile_id uuid)
returns table (id uuid, email text, full_name text, status public.member_status, invited_at timestamptz, accepted_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_profile_owner(p_profile_id) then
    raise exception 'NOT_PROFILE_OWNER' using errcode = 'P0001';
  end if;
  return query
  select m.id, a.email::text, case when m.status = 'ACTIVE' then u.full_name end, m.status, m.invited_at, m.accepted_at
  from public.profile_members m
  join public.users u on u.id = m.user_id
  join auth.users a on a.id = m.user_id
  where m.profile_id = p_profile_id and m.status in ('INVITED', 'ACTIVE')
  order by m.invited_at, m.id;
end;
$$;
revoke execute on function public.list_profile_members(uuid) from public, anon, authenticated, service_role;
grant execute on function public.list_profile_members(uuid) to authenticated;

create function public.list_my_invitations()
returns table (id uuid, profile_full_name text, owner_full_name text, invited_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select m.id, f.full_name, o.full_name, m.invited_at
  from public.profile_members m
  join public.family_profiles f on f.id = m.profile_id
  join public.users o on o.id = f.owner_user_id
  where private.app_role() = 'patient'
    and m.user_id = auth.uid() and m.status = 'INVITED'
    and f.deleted_at is null and o.is_active and o.role = 'patient'
  order by m.invited_at, m.id;
$$;
revoke execute on function public.list_my_invitations() from public, anon, authenticated, service_role;
grant execute on function public.list_my_invitations() to authenticated;

create or replace function private.guard_family_profile() returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user = 'authenticated' then
    if tg_op = 'INSERT' then
      if new.deleted_at is not null then
        raise exception 'FORBIDDEN_COLUMN' using errcode = 'P0001';
      end if;
    else
      if (old.relationship = 'self') <> (new.relationship = 'self')
        or (old.relationship = 'self' and new.owner_user_id is distinct from old.owner_user_id) then
        raise exception 'SELF_PROFILE_LOCKED' using errcode = 'P0001';
      end if;
      if new.deleted_at is distinct from old.deleted_at then
        raise exception 'FORBIDDEN_COLUMN' using errcode = 'P0001';
      end if;
      if old.owner_user_id is not null
        and new.owner_user_id is distinct from old.owner_user_id
        and private.app_role() is distinct from 'admin' then
        raise exception 'FORBIDDEN_COLUMN' using errcode = 'P0001';
      end if;
    end if;
  end if;
  if char_length(new.full_name) > 200 then
    raise exception 'FULL_NAME_TOO_LONG' using errcode = 'P0001';
  end if;
  if new.date_of_birth > (now() at time zone 'Asia/Ho_Chi_Minh')::date then
    raise exception 'DATE_OF_BIRTH_IN_FUTURE' using errcode = 'P0001';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create function private.sync_self_profile_name() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.users set full_name = new.full_name where id = new.owner_user_id;
  return new;
end;
$$;
revoke execute on function private.sync_self_profile_name() from public, anon, authenticated, service_role;

create trigger family_profiles_sync_self_name
after update of full_name on public.family_profiles
for each row
when (new.relationship = 'self' and new.full_name is distinct from old.full_name)
execute function private.sync_self_profile_name();
