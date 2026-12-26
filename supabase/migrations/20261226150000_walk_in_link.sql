alter table public.family_profiles
  add column linked_at timestamptz,
  add column replaced_profile_id uuid references public.family_profiles (id),
  add column original_details jsonb;

create function public.link_walk_in_profile(
  p_profile_id uuid,
  p_self_profile_id uuid,
  p_relationship public.relationship
) returns public.relationship
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_walk_in public.family_profiles;
  v_self public.family_profiles;
  v_relationship public.relationship := p_relationship;
  v_replaced uuid;
begin
  if private.app_role() is distinct from 'receptionist' then
    raise exception 'NOT_ALLOWED' using errcode = 'P0001';
  end if;

  perform 1 from public.users u
  where u.id = (select f.owner_user_id from public.family_profiles f where f.id = p_self_profile_id)
  for no key update;

  perform 1 from public.family_profiles f
  where f.id in (p_profile_id, p_self_profile_id)
  order by f.id
  for update;

  select * into v_walk_in
  from public.family_profiles f
  where f.id = p_profile_id and f.owner_user_id is null and f.deleted_at is null;
  if not found then
    raise exception 'WALK_IN_NOT_AVAILABLE' using errcode = 'P0001';
  end if;

  select f.* into v_self
  from public.family_profiles f
  join public.users u on u.id = f.owner_user_id
  join auth.users a on a.id = u.id
  where f.id = p_self_profile_id
    and f.deleted_at is null
    and f.relationship = 'self'
    and u.role = 'patient'
    and u.is_active
    and a.email_confirmed_at is not null;
  if not found then
    raise exception 'ACCOUNT_NOT_LINKABLE' using errcode = 'P0001';
  end if;

  if p_relationship is null then
    raise exception 'RELATIONSHIP_REQUIRED' using errcode = 'P0001';
  end if;

  if p_relationship = 'self' then
    if (v_walk_in.date_of_birth, v_walk_in.gender) is distinct from (v_self.date_of_birth, v_self.gender) then
      raise exception 'LINK_IDENTITY_MISMATCH' using errcode = 'P0001';
    end if;

    if v_self.linked_at is not null
      or exists (select 1 from public.appointments where profile_id = v_self.id)
      or exists (select 1 from public.medical_records where profile_id = v_self.id)
      or exists (select 1 from public.lab_orders_and_results where profile_id = v_self.id)
      or exists (select 1 from public.prescriptions where profile_id = v_self.id)
      or exists (select 1 from public.medication_logs where profile_id = v_self.id)
      or exists (select 1 from public.notification_outbox where profile_id = v_self.id)
      or exists (select 1 from public.profile_health_info where profile_id = v_self.id)
      or exists (select 1 from public.profile_allergies where profile_id = v_self.id)
      or exists (select 1 from public.profile_conditions where profile_id = v_self.id)
      or exists (select 1 from public.profile_members where profile_id = v_self.id)
      or exists (select 1 from public.profile_share_links where profile_id = v_self.id)
      or exists (select 1 from public.user_consents where profile_id = v_self.id)
    then
      v_relationship := 'other';
    else
      v_replaced := v_self.id;
      update public.family_profiles set deleted_at = now() where id = v_self.id;
      update public.profile_devices set is_active = false where profile_id = v_self.id and is_active;
    end if;
  end if;

  update public.family_profiles
  set owner_user_id = v_self.owner_user_id,
      relationship = v_relationship,
      linked_at = now(),
      replaced_profile_id = v_replaced,
      original_details = jsonb_build_object(
        'full_name', full_name,
        'date_of_birth', date_of_birth,
        'gender', gender,
        'phone', phone,
        'insurance_number', insurance_number
      ),
      insurance_number = case when v_replaced is null then insurance_number
        else coalesce(nullif(insurance_number, ''), v_self.insurance_number) end
  where id = p_profile_id;

  if v_replaced is not null then
    update public.users set full_name = v_walk_in.full_name where id = v_self.owner_user_id;
  end if;

  perform private.write_audit_log('MEMBER_CHANGE', 'family_profiles', p_profile_id::text, p_profile_id,
    jsonb_build_object('status', 'LINKED', 'linked_user_id', v_self.owner_user_id, 'relationship', v_relationship));

  return v_relationship;
end;
$$;

create function public.unlink_walk_in_profile(p_profile_id uuid) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.family_profiles;
  v_name text;
  v_row record;
begin
  if private.app_role() is distinct from 'receptionist' then
    raise exception 'NOT_ALLOWED' using errcode = 'P0001';
  end if;

  perform 1 from public.users u
  where u.id = (select f.owner_user_id from public.family_profiles f where f.id = p_profile_id)
  for no key update;

  perform 1 from public.family_profiles f
  where f.id = p_profile_id
    or f.id = (select w.replaced_profile_id from public.family_profiles w where w.id = p_profile_id)
  order by f.id
  for update;

  select * into v_profile
  from public.family_profiles f
  where f.id = p_profile_id and f.linked_at > now() - interval '24 hours';
  if not found then
    raise exception 'UNLINK_NOT_AVAILABLE' using errcode = 'P0001';
  end if;

  update public.family_profiles
  set owner_user_id = null,
      relationship = 'other',
      linked_at = null,
      replaced_profile_id = null,
      deleted_at = null,
      original_details = null,
      full_name = v_profile.original_details ->> 'full_name',
      date_of_birth = (v_profile.original_details ->> 'date_of_birth')::date,
      gender = (v_profile.original_details ->> 'gender')::public.gender,
      phone = v_profile.original_details ->> 'phone',
      insurance_number = v_profile.original_details ->> 'insurance_number'
  where id = p_profile_id;

  if v_profile.replaced_profile_id is not null then
    update public.family_profiles
    set deleted_at = null
    where id = v_profile.replaced_profile_id
    returning full_name into v_name;
    update public.users set full_name = v_name where id = v_profile.owner_user_id;
  end if;

  for v_row in
    update public.profile_members
    set status = 'REVOKED', revoked_at = now()
    where profile_id = p_profile_id and status in ('INVITED','ACTIVE')
    returning id
  loop
    perform private.write_audit_log('MEMBER_CHANGE', 'profile_members', v_row.id::text, p_profile_id, jsonb_build_object('status', 'REVOKED'));
  end loop;

  for v_row in
    update public.profile_share_links
    set revoked_at = now()
    where profile_id = p_profile_id and revoked_at is null and expires_at > now()
    returning id
  loop
    perform private.write_audit_log('SHARE_REVOKE', 'profile_share_links', v_row.id::text, p_profile_id);
  end loop;

  update public.profile_devices set is_active = false where profile_id = p_profile_id and is_active;

  perform private.write_audit_log('MEMBER_CHANGE', 'family_profiles', p_profile_id::text, p_profile_id,
    jsonb_build_object('status', 'UNLINKED', 'linked_user_id', v_profile.owner_user_id));
end;
$$;

revoke execute on function
  public.link_walk_in_profile(uuid, uuid, public.relationship),
  public.unlink_walk_in_profile(uuid)
from public, anon, service_role;
grant execute on function
  public.link_walk_in_profile(uuid, uuid, public.relationship),
  public.unlink_walk_in_profile(uuid)
to authenticated;
