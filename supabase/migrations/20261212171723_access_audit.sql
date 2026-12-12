create function private.audit_user_access() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.write_audit_log(
    'STATUS_CHANGE', 'users', new.id::text, null,
    jsonb_build_object(
      'role', jsonb_build_object('from', old.role, 'to', new.role),
      'is_active', jsonb_build_object('from', old.is_active, 'to', new.is_active)
    )
  );
  return null;
end;
$$;
revoke execute on function private.audit_user_access() from public, anon, authenticated, service_role;

create trigger users_audit_access
after update on public.users
for each row
when ((old.role, old.is_active) is distinct from (new.role, new.is_active))
execute function private.audit_user_access();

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
