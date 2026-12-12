create type public.record_source as enum ('SELF_REPORTED','DOCTOR');
create type public.allergy_severity as enum ('MILD','MODERATE','SEVERE');

create table public.profile_health_info (
  profile_id uuid primary key references public.family_profiles (id),
  blood_type public.blood_type not null default 'UNKNOWN',
  height_cm numeric(4,1),
  weight_kg numeric(4,1),
  updated_by uuid references public.users (id),
  updated_at timestamptz not null default now(),
  constraint profile_health_info_height_range check (height_cm between 30 and 250),
  constraint profile_health_info_weight_range check (weight_kg between 0.5 and 300)
);

create table public.profile_allergies (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.family_profiles (id),
  ingredient_id uuid references public.active_ingredients (id),
  allergen_text text not null,
  reaction text,
  severity public.allergy_severity,
  source public.record_source not null,
  recorded_by uuid not null references public.users (id),
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint profile_allergies_allergen_text_not_blank check (allergen_text ~ '\S')
);
create index profile_allergies_profile_id_idx on public.profile_allergies (profile_id) where deleted_at is null;

create table public.profile_conditions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.family_profiles (id),
  icd10_code text references public.icd10_codes (code),
  condition_text text not null,
  onset_date date,
  source public.record_source not null,
  recorded_by uuid not null references public.users (id),
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint profile_conditions_condition_text_not_blank check (condition_text ~ '\S')
);
create index profile_conditions_profile_id_idx on public.profile_conditions (profile_id) where deleted_at is null;

alter table public.profile_health_info enable row level security;
alter table public.profile_allergies enable row level security;
alter table public.profile_conditions enable row level security;

revoke all on public.profile_health_info, public.profile_allergies, public.profile_conditions from anon, authenticated, service_role;

insert into public.profile_health_info (profile_id, blood_type)
select id, blood_type from public.family_profiles where blood_type <> 'UNKNOWN';

alter table public.family_profiles drop column blood_type;

create function public.get_profile_health(p_profile_id uuid) returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not private.can_view_profile(p_profile_id) then
    raise exception 'PROFILE_NOT_FOUND' using errcode = 'P0001';
  end if;

  perform private.write_audit_log('READ', 'profile_health', p_profile_id::text, p_profile_id);

  return (
    select jsonb_build_object(
      'blood_type', coalesce(h.blood_type, 'UNKNOWN'),
      'height_cm', h.height_cm,
      'weight_kg', h.weight_kg,
      'allergies', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'id', a.id,
          'allergen_text', a.allergen_text,
          'ingredient_id', a.ingredient_id,
          'reaction', a.reaction,
          'severity', a.severity,
          'source', a.source
        ) order by a.created_at, a.id), '[]'::jsonb)
        from public.profile_allergies a
        where a.profile_id = p_profile_id and a.deleted_at is null
      ),
      'conditions', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'id', c.id,
          'condition_text', c.condition_text,
          'icd10_code', c.icd10_code,
          'onset_date', c.onset_date,
          'source', c.source
        ) order by c.created_at, c.id), '[]'::jsonb)
        from public.profile_conditions c
        where c.profile_id = p_profile_id and c.deleted_at is null
      )
    )
    from (select p_profile_id as id) p
    left join public.profile_health_info h on h.profile_id = p.id
  );
end;
$$;

create function public.save_profile_health_info(
  p_profile_id uuid,
  p_blood_type public.blood_type,
  p_height_cm numeric default null,
  p_weight_kg numeric default null
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_action public.audit_action := 'CREATE';
begin
  if not private.is_profile_owner(p_profile_id) then
    raise exception 'NOT_PROFILE_OWNER' using errcode = 'P0001';
  end if;
  if p_blood_type is null then
    raise exception 'BLOOD_TYPE_REQUIRED' using errcode = 'P0001';
  end if;
  if round(p_height_cm, 1) not between 30 and 250 or round(p_weight_kg, 1) not between 0.5 and 300 then
    raise exception 'MEASURE_OUT_OF_RANGE' using errcode = 'P0001';
  end if;

  insert into public.profile_health_info (profile_id, blood_type, height_cm, weight_kg, updated_by)
  values (p_profile_id, p_blood_type, p_height_cm, p_weight_kg, auth.uid())
  on conflict (profile_id) do nothing;
  if not found then
    v_action := 'UPDATE';
    update public.profile_health_info
    set blood_type = p_blood_type,
        height_cm = p_height_cm,
        weight_kg = p_weight_kg,
        updated_by = auth.uid(),
        updated_at = now()
    where profile_id = p_profile_id;
  end if;

  perform private.write_audit_log(v_action, 'profile_health_info', p_profile_id::text, p_profile_id);
end;
$$;

create function public.save_profile_allergy(
  p_profile_id uuid,
  p_allergen_text text default null,
  p_ingredient_id uuid default null,
  p_reaction text default null,
  p_severity public.allergy_severity default null,
  p_id uuid default null
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_source public.record_source;
  v_name text;
  v_text text := nullif(regexp_replace(p_allergen_text, '^\s+|\s+$', '', 'g'), '');
begin
  if not private.is_profile_owner(p_profile_id) then
    raise exception 'NOT_PROFILE_OWNER' using errcode = 'P0001';
  end if;

  if p_id is not null then
    select a.source into v_source
    from public.profile_allergies a
    where a.id = p_id and a.profile_id = p_profile_id and a.deleted_at is null
    for update;
    if not found then
      raise exception 'RECORD_NOT_FOUND' using errcode = 'P0001';
    end if;
    if v_source = 'DOCTOR' then
      raise exception 'RECORD_LOCKED' using errcode = 'P0001';
    end if;
  end if;

  if p_ingredient_id is not null then
    select i.name into v_name from public.active_ingredients i where i.id = p_ingredient_id;
    if not found then
      raise exception 'INGREDIENT_NOT_FOUND' using errcode = 'P0001';
    end if;
  end if;

  v_text := coalesce(v_text, v_name);
  if v_text is null then
    raise exception 'ALLERGEN_REQUIRED' using errcode = 'P0001';
  end if;

  if p_id is null then
    insert into public.profile_allergies (profile_id, ingredient_id, allergen_text, reaction, severity, source, recorded_by)
    values (p_profile_id, p_ingredient_id, v_text, p_reaction, p_severity, 'SELF_REPORTED', auth.uid())
    returning id into v_id;
    perform private.write_audit_log('CREATE', 'profile_allergies', v_id::text, p_profile_id);
  else
    update public.profile_allergies
    set ingredient_id = p_ingredient_id,
        allergen_text = v_text,
        reaction = p_reaction,
        severity = p_severity
    where id = p_id
    returning id into v_id;
    perform private.write_audit_log('UPDATE', 'profile_allergies', v_id::text, p_profile_id);
  end if;
  return v_id;
end;
$$;

create function public.delete_profile_allergy(p_id uuid) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile_id uuid;
  v_source public.record_source;
begin
  select a.profile_id, a.source into v_profile_id, v_source
  from public.profile_allergies a
  where a.id = p_id and a.deleted_at is null and private.is_profile_owner(a.profile_id)
  for update;
  if not found then
    raise exception 'RECORD_NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_source = 'DOCTOR' then
    raise exception 'RECORD_LOCKED' using errcode = 'P0001';
  end if;

  update public.profile_allergies set deleted_at = now() where id = p_id;
  perform private.write_audit_log('DELETE', 'profile_allergies', p_id::text, v_profile_id);
end;
$$;

create function public.save_profile_condition(
  p_profile_id uuid,
  p_condition_text text default null,
  p_icd10_code text default null,
  p_onset_date date default null,
  p_id uuid default null
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_source public.record_source;
  v_old_code text;
  v_name text;
  v_text text := nullif(regexp_replace(p_condition_text, '^\s+|\s+$', '', 'g'), '');
begin
  if not private.is_profile_owner(p_profile_id) then
    raise exception 'NOT_PROFILE_OWNER' using errcode = 'P0001';
  end if;

  if p_id is not null then
    select c.source, c.icd10_code into v_source, v_old_code
    from public.profile_conditions c
    where c.id = p_id and c.profile_id = p_profile_id and c.deleted_at is null
    for update;
    if not found then
      raise exception 'RECORD_NOT_FOUND' using errcode = 'P0001';
    end if;
    if v_source = 'DOCTOR' then
      raise exception 'RECORD_LOCKED' using errcode = 'P0001';
    end if;
  end if;

  if p_icd10_code is not null then
    select i.name_vi into v_name
    from public.icd10_codes i
    where i.code = p_icd10_code and (i.is_active or i.code = v_old_code);
    if not found then
      raise exception 'ICD10_CODE_NOT_FOUND' using errcode = 'P0001';
    end if;
  end if;

  v_text := coalesce(v_text, v_name);
  if v_text is null then
    raise exception 'CONDITION_REQUIRED' using errcode = 'P0001';
  end if;
  if p_onset_date > (now() at time zone 'Asia/Ho_Chi_Minh')::date then
    raise exception 'ONSET_DATE_IN_FUTURE' using errcode = 'P0001';
  end if;

  if p_id is null then
    insert into public.profile_conditions (profile_id, icd10_code, condition_text, onset_date, source, recorded_by)
    values (p_profile_id, p_icd10_code, v_text, p_onset_date, 'SELF_REPORTED', auth.uid())
    returning id into v_id;
    perform private.write_audit_log('CREATE', 'profile_conditions', v_id::text, p_profile_id);
  else
    update public.profile_conditions
    set icd10_code = p_icd10_code,
        condition_text = v_text,
        onset_date = p_onset_date
    where id = p_id
    returning id into v_id;
    perform private.write_audit_log('UPDATE', 'profile_conditions', v_id::text, p_profile_id);
  end if;
  return v_id;
end;
$$;

create function public.delete_profile_condition(p_id uuid) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile_id uuid;
  v_source public.record_source;
begin
  select c.profile_id, c.source into v_profile_id, v_source
  from public.profile_conditions c
  where c.id = p_id and c.deleted_at is null and private.is_profile_owner(c.profile_id)
  for update;
  if not found then
    raise exception 'RECORD_NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_source = 'DOCTOR' then
    raise exception 'RECORD_LOCKED' using errcode = 'P0001';
  end if;

  update public.profile_conditions set deleted_at = now() where id = p_id;
  perform private.write_audit_log('DELETE', 'profile_conditions', p_id::text, v_profile_id);
end;
$$;

revoke execute on function
  public.get_profile_health(uuid),
  public.save_profile_health_info(uuid, public.blood_type, numeric, numeric),
  public.save_profile_allergy(uuid, text, uuid, text, public.allergy_severity, uuid),
  public.delete_profile_allergy(uuid),
  public.save_profile_condition(uuid, text, text, date, uuid),
  public.delete_profile_condition(uuid)
from public, anon, service_role;
grant execute on function
  public.get_profile_health(uuid),
  public.save_profile_health_info(uuid, public.blood_type, numeric, numeric),
  public.save_profile_allergy(uuid, text, uuid, text, public.allergy_severity, uuid),
  public.delete_profile_allergy(uuid),
  public.save_profile_condition(uuid, text, text, date, uuid),
  public.delete_profile_condition(uuid)
to authenticated;
