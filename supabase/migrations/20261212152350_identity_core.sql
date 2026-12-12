create schema if not exists private;
grant usage on schema private to authenticated;

create type public.app_role as enum ('patient','receptionist','doctor','admin');
create type public.gender as enum ('MALE','FEMALE','OTHER');
create type public.relationship as enum ('self','child','parent','spouse','other');
create type public.blood_type as enum ('A_POS','A_NEG','B_POS','B_NEG','AB_POS','AB_NEG','O_POS','O_NEG','UNKNOWN');
create type public.member_status as enum ('INVITED','ACTIVE','REVOKED','DECLINED');
create type public.device_platform as enum ('ANDROID','IOS');
create type public.audit_action as enum ('READ','CREATE','UPDATE','DELETE','SIGN','STATUS_CHANGE','SHARE_CREATE','SHARE_VIEW','SHARE_REVOKE','MEMBER_CHANGE','EXPORT','AI_REQUEST');
create type public.consent_purpose as enum ('HEALTH_DATA_PROCESSING','AI_PROCESSING');

create table public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  phone text,
  full_name text not null,
  role public.app_role not null default 'patient',
  avatar_path text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint users_full_name_not_blank check (btrim(full_name) <> '')
);

create table public.family_profiles (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid references public.users (id),
  full_name text not null,
  date_of_birth date not null,
  gender public.gender not null,
  relationship public.relationship not null,
  blood_type public.blood_type not null default 'UNKNOWN',
  insurance_number text,
  phone text,
  created_by uuid default auth.uid() references public.users (id),
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint family_profiles_owner_or_phone check (owner_user_id is not null or phone is not null),
  constraint family_profiles_full_name_not_blank check (btrim(full_name) <> ''),
  constraint family_profiles_date_of_birth_min check (date_of_birth >= date '1900-01-01')
);
create index family_profiles_owner_user_id_idx on public.family_profiles (owner_user_id);
create unique index family_profiles_one_self_per_owner on public.family_profiles (owner_user_id) where relationship = 'self' and deleted_at is null;

create table public.profile_members (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.family_profiles (id),
  user_id uuid not null references public.users (id),
  status public.member_status not null,
  invited_by uuid references public.users (id),
  invited_at timestamptz,
  accepted_at timestamptz,
  revoked_at timestamptz
);
create unique index profile_members_one_open_per_user on public.profile_members (profile_id, user_id) where status in ('INVITED','ACTIVE');
create index profile_members_user_id_idx on public.profile_members (user_id);

create table public.user_consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id),
  profile_id uuid references public.family_profiles (id),
  purpose public.consent_purpose not null,
  policy_version text not null,
  consented_at timestamptz not null default now(),
  withdrawn_at timestamptz
);
create index user_consents_user_id_idx on public.user_consents (user_id);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  actor_user_id uuid,
  actor_role text,
  action public.audit_action not null,
  entity text not null,
  entity_id text,
  profile_id uuid,
  metadata jsonb not null default '{}'::jsonb
);
create index audit_logs_actor_action_time_idx on public.audit_logs (actor_user_id, action, occurred_at);

create table public.profile_devices (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.family_profiles (id),
  device_name text,
  expo_push_token text not null,
  platform public.device_platform not null,
  is_active boolean not null default true,
  registered_by uuid not null references public.users (id),
  updated_at timestamptz not null default now(),
  unique (profile_id, expo_push_token)
);
create index profile_devices_registered_by_idx on public.profile_devices (registered_by);

alter table public.users enable row level security;
alter table public.family_profiles enable row level security;
alter table public.profile_members enable row level security;
alter table public.user_consents enable row level security;
alter table public.audit_logs enable row level security;
alter table public.profile_devices enable row level security;

revoke all on public.users, public.family_profiles, public.profile_members, public.user_consents, public.audit_logs, public.profile_devices from anon, authenticated;
revoke insert, update, delete, truncate on public.audit_logs from service_role;
revoke all on sequence public.audit_logs_id_seq from anon, authenticated;

create function private.write_audit_log(
  p_action public.audit_action,
  p_entity text,
  p_entity_id text,
  p_profile_id uuid,
  p_metadata jsonb default '{}'::jsonb
) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.audit_logs (actor_user_id, actor_role, action, entity, entity_id, profile_id, metadata)
  values (
    auth.uid(),
    nullif(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'user_role', ''),
    p_action, p_entity, p_entity_id, p_profile_id, coalesce(p_metadata, '{}'::jsonb)
  );
end;
$$;
revoke execute on function private.write_audit_log(public.audit_action, text, text, uuid, jsonb) from public;

create function private.handle_new_user() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_app jsonb := coalesce(new.raw_app_meta_data, '{}'::jsonb);
  v_role public.app_role;
  v_name text;
begin
  v_role := case when v_app ->> 'app_role' in ('receptionist','doctor','admin')
    then (v_app ->> 'app_role')::public.app_role else 'patient' end;

  if v_role = 'patient' and (
    (v_meta -> 'consent_health_data') is distinct from 'true'::jsonb
    or nullif(btrim(v_meta ->> 'policy_version'), '') is null
  ) then
    raise exception 'CONSENT_REQUIRED' using errcode = 'P0001';
  end if;

  v_name := nullif(btrim(case when v_role = 'patient' then v_meta ->> 'full_name' else v_app ->> 'full_name' end), '');
  if v_name is null then
    raise exception 'FULL_NAME_REQUIRED' using errcode = 'P0001';
  end if;

  insert into public.users (id, email, phone, full_name, role)
  values (new.id, new.email, nullif(v_meta ->> 'phone', ''), v_name, v_role);

  if v_role = 'patient' then
    insert into public.family_profiles (owner_user_id, full_name, date_of_birth, gender, relationship, phone, created_by)
    values (new.id, v_name, (v_meta ->> 'date_of_birth')::date, (v_meta ->> 'gender')::public.gender, 'self', nullif(v_meta ->> 'phone', ''), new.id);

    insert into public.user_consents (user_id, purpose, policy_version)
    values (new.id, 'HEALTH_DATA_PROCESSING', v_meta ->> 'policy_version');
  end if;
  return new;
end;
$$;
revoke execute on function private.handle_new_user() from public;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function private.handle_new_user();

create function private.guard_family_profile() returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.date_of_birth > (now() at time zone 'Asia/Ho_Chi_Minh')::date then
    raise exception 'DATE_OF_BIRTH_IN_FUTURE' using errcode = 'P0001';
  end if;
  new.updated_at := now();
  return new;
end;
$$;
revoke execute on function private.guard_family_profile() from public;

create trigger family_profiles_guard
before insert or update on public.family_profiles
for each row execute function private.guard_family_profile();

create function private.audit_family_profile() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_action public.audit_action;
begin
  if tg_op = 'INSERT' then
    v_action := 'CREATE';
  elsif old.deleted_at is null and new.deleted_at is not null then
    v_action := 'DELETE';
  else
    v_action := 'UPDATE';
  end if;
  perform private.write_audit_log(v_action, 'family_profiles', new.id::text, new.id);
  return new;
end;
$$;
revoke execute on function private.audit_family_profile() from public;

create trigger family_profiles_audit
after insert or update on public.family_profiles
for each row execute function private.audit_family_profile();
