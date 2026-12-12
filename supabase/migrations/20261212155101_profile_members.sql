create function public.invite_profile_member(p_profile_id uuid, p_email text) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_role public.app_role;
  v_member_id uuid;
begin
  if not private.is_profile_owner(p_profile_id) then
    raise exception 'NOT_PROFILE_OWNER' using errcode = 'P0001';
  end if;

  select u.id, u.role into v_user_id, v_role
  from auth.users a
  join public.users u on u.id = a.id
  where lower(a.email) = lower(btrim(p_email));
  if not found then
    raise exception 'MEMBER_EMAIL_NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_role <> 'patient' then
    raise exception 'MEMBER_NOT_PATIENT' using errcode = 'P0001';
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
revoke execute on function public.invite_profile_member(uuid, text) from public, anon;
grant execute on function public.invite_profile_member(uuid, text) to authenticated;

create function public.respond_profile_invitation(p_member_id uuid, p_accept boolean) returns public.member_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile_id uuid;
  v_status public.member_status;
begin
  update public.profile_members
  set status = case when p_accept then 'ACTIVE' else 'DECLINED' end::public.member_status,
      accepted_at = case when p_accept then now() end
  where id = p_member_id
    and user_id = auth.uid()
    and status = 'INVITED'
    and p_accept is not null
    and private.app_role() = 'patient'
  returning profile_id, status into v_profile_id, v_status;
  if not found then
    raise exception 'INVITATION_NOT_FOUND' using errcode = 'P0001';
  end if;

  perform private.write_audit_log('MEMBER_CHANGE', 'profile_members', p_member_id::text, v_profile_id, jsonb_build_object('status', v_status));
  return v_status;
end;
$$;
revoke execute on function public.respond_profile_invitation(uuid, boolean) from public, anon;
grant execute on function public.respond_profile_invitation(uuid, boolean) to authenticated;

create function public.revoke_profile_member(p_member_id uuid) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile_id uuid;
  v_user_id uuid;
begin
  select m.profile_id, m.user_id into v_profile_id, v_user_id
  from public.profile_members m
  where m.id = p_member_id;
  if not private.is_profile_owner(v_profile_id) then
    raise exception 'NOT_PROFILE_OWNER' using errcode = 'P0001';
  end if;

  update public.profile_members
  set status = 'REVOKED', revoked_at = now()
  where id = p_member_id and status in ('INVITED','ACTIVE');
  if not found then
    return;
  end if;

  update public.profile_devices
  set is_active = false
  where profile_id = v_profile_id and registered_by = v_user_id and is_active;

  perform private.write_audit_log('MEMBER_CHANGE', 'profile_members', p_member_id::text, v_profile_id, jsonb_build_object('status', 'REVOKED'));
end;
$$;
revoke execute on function public.revoke_profile_member(uuid) from public, anon;
grant execute on function public.revoke_profile_member(uuid) to authenticated;

grant select on public.profile_members to authenticated;

create policy profile_members_select on public.profile_members
for select to authenticated
using (
  (select private.app_role()) = 'patient'
  and (user_id = (select auth.uid()) or private.is_profile_owner(profile_id))
);
