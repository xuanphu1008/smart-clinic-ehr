create function public.custom_access_token_hook(event jsonb) returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_set(event, '{claims,user_role}', coalesce(
    (select to_jsonb(u.role) from public.users u where u.id = (event ->> 'user_id')::uuid and u.is_active),
    'null'::jsonb
  ));
$$;
revoke execute on function public.custom_access_token_hook(jsonb) from public, anon, authenticated;
grant execute on function public.custom_access_token_hook(jsonb) to supabase_auth_admin;
grant usage on schema public to supabase_auth_admin;
grant select on public.users to supabase_auth_admin;

create function private.app_role() returns public.app_role
language sql
stable
security definer
set search_path = ''
as $$
  select u.role from public.users u
  where u.id = auth.uid() and u.is_active and u.role::text = auth.jwt() ->> 'user_role';
$$;
revoke execute on function private.app_role() from public;
grant execute on function private.app_role() to authenticated;

create function private.is_profile_owner(p uuid) returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.app_role() = 'patient', false) and exists (
    select 1 from public.family_profiles f
    where f.id = p and f.owner_user_id = auth.uid() and f.deleted_at is null
  );
$$;
revoke execute on function private.is_profile_owner(uuid) from public;
grant execute on function private.is_profile_owner(uuid) to authenticated;

create function private.is_profile_member(p uuid) returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.app_role() = 'patient', false) and exists (
    select 1 from public.profile_members m
    join public.family_profiles f on f.id = m.profile_id
    where m.profile_id = p and m.user_id = auth.uid() and m.status = 'ACTIVE' and f.deleted_at is null
  );
$$;
revoke execute on function private.is_profile_member(uuid) from public;
grant execute on function private.is_profile_member(uuid) to authenticated;

create function private.can_view_profile(p uuid) returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_profile_owner(p) or private.is_profile_member(p);
$$;
revoke execute on function private.can_view_profile(uuid) from public;
grant execute on function private.can_view_profile(uuid) to authenticated;

create function private.guard_user_columns() returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user = 'authenticated' then
    if (new.role, new.is_active, new.email) is distinct from (old.role, old.is_active, old.email)
      and private.app_role() is distinct from 'admin' then
      raise exception 'FORBIDDEN_COLUMN' using errcode = 'P0001';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;
revoke execute on function private.guard_user_columns() from public;

create trigger users_guard
before update on public.users
for each row execute function private.guard_user_columns();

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
  if new.date_of_birth > (now() at time zone 'Asia/Ho_Chi_Minh')::date then
    raise exception 'DATE_OF_BIRTH_IN_FUTURE' using errcode = 'P0001';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create function private.touch_profile_device() returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke execute on function private.touch_profile_device() from public;

create trigger profile_devices_touch
before update on public.profile_devices
for each row execute function private.touch_profile_device();

create function public.withdraw_consent(p_consent_id uuid) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.user_consents c
  set withdrawn_at = now()
  from public.user_consents chosen
  where chosen.id = p_consent_id
    and chosen.user_id = auth.uid()
    and chosen.withdrawn_at is null
    and private.app_role() = 'patient'
    and c.user_id = chosen.user_id
    and c.purpose = chosen.purpose
    and c.profile_id is not distinct from chosen.profile_id
    and c.withdrawn_at is null;
  if not found then
    raise exception 'CONSENT_NOT_FOUND' using errcode = 'P0001';
  end if;
end;
$$;
revoke execute on function public.withdraw_consent(uuid) from public, anon;
grant execute on function public.withdraw_consent(uuid) to authenticated;

create function public.soft_delete_profile(p_profile_id uuid) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member_id uuid;
begin
  if not private.is_profile_owner(p_profile_id) then
    raise exception 'NOT_PROFILE_OWNER' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.family_profiles where id = p_profile_id and relationship = 'self') then
    raise exception 'SELF_PROFILE_LOCKED' using errcode = 'P0001';
  end if;
  update public.family_profiles
  set deleted_at = now()
  where id = p_profile_id and deleted_at is null;
  update public.profile_devices
  set is_active = false
  where profile_id = p_profile_id and is_active;
  for v_member_id in
    update public.profile_members
    set status = 'REVOKED', revoked_at = now()
    where profile_id = p_profile_id and status in ('INVITED','ACTIVE')
    returning id
  loop
    perform private.write_audit_log('MEMBER_CHANGE', 'profile_members', v_member_id::text, p_profile_id, jsonb_build_object('status', 'REVOKED'));
  end loop;
end;
$$;
revoke execute on function public.soft_delete_profile(uuid) from public, anon;
grant execute on function public.soft_delete_profile(uuid) to authenticated;

grant select, update (email, phone, full_name, role, avatar_path, is_active) on public.users to authenticated;
grant select,
  insert (owner_user_id, full_name, date_of_birth, gender, relationship, blood_type, insurance_number, phone, deleted_at),
  update (owner_user_id, full_name, date_of_birth, gender, relationship, blood_type, insurance_number, phone, deleted_at)
on public.family_profiles to authenticated;
grant select, insert (user_id, profile_id, purpose, policy_version) on public.user_consents to authenticated;
grant select on public.audit_logs to authenticated;
grant select, delete,
  insert (profile_id, device_name, expo_push_token, platform, is_active, registered_by),
  update (profile_id, device_name, expo_push_token, platform, is_active, registered_by)
on public.profile_devices to authenticated;

create policy users_auth_admin_select on public.users
for select to supabase_auth_admin
using (true);

create policy users_select on public.users
for select to authenticated
using (
  (select private.app_role()) = 'admin'
  or ((select private.app_role()) is not null and id = (select auth.uid()))
);

create policy users_update on public.users
for update to authenticated
using (
  (select private.app_role()) = 'admin'
  or ((select private.app_role()) = 'patient' and id = (select auth.uid()))
)
with check (
  (select private.app_role()) = 'admin'
  or ((select private.app_role()) = 'patient' and id = (select auth.uid()))
);

create policy family_profiles_select on public.family_profiles
for select to authenticated
using (
  (select private.app_role()) in ('receptionist', 'admin')
  or (
    deleted_at is null
    and (
      ((select private.app_role()) = 'patient' and owner_user_id = (select auth.uid()))
      or private.is_profile_member(id)
    )
  )
);

create policy family_profiles_insert on public.family_profiles
for insert to authenticated
with check (
  relationship <> 'self'
  and (
    ((select private.app_role()) = 'patient' and owner_user_id = (select auth.uid()))
    or ((select private.app_role()) = 'receptionist' and owner_user_id is null)
  )
);

create policy family_profiles_update on public.family_profiles
for update to authenticated
using (
  private.is_profile_owner(id)
  or ((select private.app_role()) = 'receptionist' and owner_user_id is null)
)
with check (
  ((select private.app_role()) = 'patient' and owner_user_id = (select auth.uid()))
  or ((select private.app_role()) = 'receptionist' and owner_user_id is null)
);

create policy user_consents_select on public.user_consents
for select to authenticated
using (
  (select private.app_role()) = 'admin'
  or ((select private.app_role()) = 'patient' and user_id = (select auth.uid()))
);

create policy user_consents_insert on public.user_consents
for insert to authenticated
with check (
  (select private.app_role()) = 'patient'
  and user_id = (select auth.uid())
  and (profile_id is null or private.is_profile_owner(profile_id))
);

create policy audit_logs_select on public.audit_logs
for select to authenticated
using ((select private.app_role()) = 'admin');

create policy profile_devices_all on public.profile_devices
for all to authenticated
using (
  registered_by = (select auth.uid())
  and private.can_view_profile(profile_id)
)
with check (
  registered_by = (select auth.uid())
  and private.can_view_profile(profile_id)
);
