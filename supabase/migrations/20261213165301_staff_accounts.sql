create table public.staff_invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  role public.app_role not null,
  full_name text not null,
  invited_by uuid references public.users (id),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  consumed_at timestamptz,
  consumed_user_id uuid references public.users (id),
  constraint staff_invitations_role_check check (role in ('receptionist','doctor','admin'))
);
create unique index staff_invitations_one_open_per_email on public.staff_invitations (lower(email)) where consumed_at is null;

alter table public.staff_invitations enable row level security;
revoke all on public.staff_invitations from anon, authenticated;
grant select on public.staff_invitations to authenticated;

create or replace function private.handle_new_user() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_app jsonb := coalesce(new.raw_app_meta_data, '{}'::jsonb);
  v_role public.app_role;
  v_name text;
  v_invitation record;
begin
  select i.id, i.role, i.full_name into v_invitation
  from public.staff_invitations i
  where lower(i.email) = lower(new.email) and i.consumed_at is null and i.expires_at > now()
  for update;

  if v_invitation.id is not null then
    v_role := v_invitation.role;
    v_name := v_invitation.full_name;
  else
    v_role := case when v_app ->> 'app_role' in ('receptionist','doctor','admin')
      then (v_app ->> 'app_role')::public.app_role else 'patient' end;
  end if;

  if v_role = 'patient' and (
    (v_meta -> 'consent_health_data') is distinct from 'true'::jsonb
    or nullif(btrim(v_meta ->> 'policy_version'), '') is null
  ) then
    raise exception 'CONSENT_REQUIRED' using errcode = 'P0001';
  end if;

  if v_name is null then
    v_name := nullif(btrim(case when v_role = 'patient' then v_meta ->> 'full_name' else v_app ->> 'full_name' end), '');
  end if;
  if v_name is null then
    raise exception 'FULL_NAME_REQUIRED' using errcode = 'P0001';
  end if;

  insert into public.users (id, email, phone, full_name, role)
  values (new.id, new.email, nullif(v_meta ->> 'phone', ''), v_name, v_role);

  if v_invitation.id is not null then
    update public.staff_invitations
    set consumed_at = now(), consumed_user_id = new.id
    where id = v_invitation.id;
  end if;

  if v_role = 'patient' then
    insert into public.family_profiles (owner_user_id, full_name, date_of_birth, gender, relationship, phone, created_by)
    values (new.id, v_name, (v_meta ->> 'date_of_birth')::date, (v_meta ->> 'gender')::public.gender, 'self', nullif(v_meta ->> 'phone', ''), new.id);

    insert into public.user_consents (user_id, purpose, policy_version)
    values (new.id, 'HEALTH_DATA_PROCESSING', v_meta ->> 'policy_version');
  end if;
  return new;
end;
$$;

create function public.invite_staff(p_email text, p_role public.app_role, p_full_name text) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_email text := lower(nullif(btrim(p_email), ''));
  v_name text := nullif(btrim(p_full_name), '');
begin
  if (select private.app_role()) is distinct from 'admin' then
    raise exception 'NOT_ADMIN' using errcode = 'P0001';
  end if;
  if p_role not in ('receptionist','doctor','admin') then
    raise exception 'INVALID_ROLE' using errcode = 'P0001';
  end if;
  if v_email is null or v_email !~ '@' then
    raise exception 'EMAIL_REQUIRED' using errcode = 'P0001';
  end if;
  if v_name is null then
    raise exception 'FULL_NAME_REQUIRED' using errcode = 'P0001';
  end if;
  if char_length(v_name) > 200 then
    raise exception 'FULL_NAME_TOO_LONG' using errcode = 'P0001';
  end if;

  if exists (select 1 from public.users u where lower(u.email) = v_email) then
    raise exception 'EMAIL_ALREADY_REGISTERED' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.staff_invitations i where lower(i.email) = v_email and i.consumed_at is null and i.expires_at > now()) then
    raise exception 'INVITATION_ALREADY_SENT' using errcode = 'P0001';
  end if;

  insert into public.staff_invitations (email, role, full_name, invited_by)
  values (v_email, p_role, v_name, auth.uid())
  returning id into v_id;
  perform private.write_audit_log('CREATE', 'staff_invitations', v_id::text, null);
  return v_id;
end;
$$;
revoke execute on function public.invite_staff(text, public.app_role, text) from public, anon, service_role;
grant execute on function public.invite_staff(text, public.app_role, text) to authenticated;

create function public.revoke_staff_invitation(p_id uuid) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select private.app_role()) is distinct from 'admin' then
    raise exception 'NOT_ADMIN' using errcode = 'P0001';
  end if;

  delete from public.staff_invitations
  where id = p_id and consumed_at is null;
  if not found then
    raise exception 'INVITATION_NOT_FOUND' using errcode = 'P0001';
  end if;
  perform private.write_audit_log('DELETE', 'staff_invitations', p_id::text, null);
end;
$$;
revoke execute on function public.revoke_staff_invitation(uuid) from public, anon, service_role;
grant execute on function public.revoke_staff_invitation(uuid) to authenticated;

create policy staff_invitations_select_admin on public.staff_invitations
for select to authenticated
using ((select private.app_role()) = 'admin');
