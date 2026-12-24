create type public.prescription_status as enum ('DRAFT','ACTIVE','COMPLETED','CANCELLED');
create type public.prescription_source as enum ('E_PRESCRIPTION','OCR_EXTERNAL');
create type public.meal_relation as enum ('BEFORE_MEAL','AFTER_MEAL','ANY');
create type public.medication_status as enum ('PENDING','TAKEN','SKIPPED','MISSED','CANCELLED');

create table public.prescriptions (
  id uuid primary key default gen_random_uuid(),
  prescription_code text unique,
  medical_record_id uuid references public.medical_records (id),
  profile_id uuid not null references public.family_profiles (id),
  doctor_id uuid references public.doctors (id),
  source_type public.prescription_source not null,
  status public.prescription_status not null default 'DRAFT',
  signed_at timestamptz,
  start_date date,
  end_date date,
  safety_check_result jsonb,
  max_warning_severity public.warning_severity,
  override_warning_reason text,
  cancelled_reason text,
  replaces_prescription_id uuid references public.prescriptions (id),
  created_by uuid references public.users (id),
  source_files text[],
  ocr_metadata jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint prescriptions_electronic_fields check (source_type <> 'E_PRESCRIPTION' or (prescription_code is not null and medical_record_id is not null and doctor_id is not null)),
  constraint prescriptions_cancel_reason check (status <> 'CANCELLED' or cancelled_reason is not null),
  constraint prescriptions_active_fields check (status <> 'ACTIVE' or (start_date is not null and end_date is not null and (source_type <> 'E_PRESCRIPTION' or signed_at is not null))),
  constraint prescriptions_date_order check (end_date >= start_date)
);
create unique index prescriptions_one_draft on public.prescriptions (medical_record_id) where status = 'DRAFT';
create unique index prescriptions_one_issued on public.prescriptions (medical_record_id) where status in ('ACTIVE','COMPLETED');
create index prescriptions_medical_record_id_idx on public.prescriptions (medical_record_id);
create index prescriptions_profile_id_idx on public.prescriptions (profile_id);
create index prescriptions_active_idx on public.prescriptions (profile_id, end_date) where status = 'ACTIVE';
create index prescriptions_doctor_id_idx on public.prescriptions (doctor_id);
create index prescriptions_replaces_idx on public.prescriptions (replaces_prescription_id);
create index prescriptions_created_by_idx on public.prescriptions (created_by);

create table public.prescription_items (
  id uuid primary key default gen_random_uuid(),
  prescription_id uuid not null references public.prescriptions (id),
  position int not null,
  drug_id uuid references public.drugs (id),
  drug_name_raw text not null,
  dosage_per_time text,
  dose_quantity numeric check (dose_quantity > 0),
  dose_unit text,
  frequency_per_day int check (frequency_per_day > 0),
  time_slots time[],
  meal_relation public.meal_relation not null default 'ANY',
  duration_days int check (duration_days > 0),
  total_quantity numeric check (total_quantity > 0),
  notes text,
  unique (prescription_id, position),
  constraint prescription_items_frequency check (frequency_per_day = cardinality(time_slots))
);
create index prescription_items_drug_id_idx on public.prescription_items (drug_id);

create table public.medication_logs (
  id uuid primary key default gen_random_uuid(),
  prescription_item_id uuid not null references public.prescription_items (id),
  profile_id uuid not null references public.family_profiles (id),
  scheduled_at timestamptz not null,
  status public.medication_status not null default 'PENDING',
  taken_at timestamptz,
  confirmed_by uuid references public.users (id),
  status_changed_at timestamptz,
  unique (prescription_item_id, scheduled_at),
  constraint medication_logs_taken_at check (status <> 'TAKEN' or taken_at is not null)
);
create index medication_logs_profile_schedule_idx on public.medication_logs (profile_id, scheduled_at);
create index medication_logs_pending_idx on public.medication_logs (scheduled_at) where status = 'PENDING';
create index medication_logs_confirmed_by_idx on public.medication_logs (confirmed_by);

alter table public.prescriptions enable row level security;
alter table public.prescription_items enable row level security;
alter table public.medication_logs enable row level security;
revoke all on public.prescriptions, public.prescription_items, public.medication_logs from anon, authenticated, service_role;

create function private.guard_prescription() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.source_type = 'E_PRESCRIPTION' and old.status <> 'DRAFT' then
    if tg_op = 'DELETE' then
      raise exception 'PRESCRIPTION_LOCKED' using errcode = 'P0001';
    end if;
    if old.status is distinct from 'ACTIVE'
      or new.status not in ('COMPLETED','CANCELLED')
      or to_jsonb(new) - array['status','cancelled_reason','updated_at'] is distinct from to_jsonb(old) - array['status','cancelled_reason','updated_at'] then
      raise exception 'PRESCRIPTION_LOCKED' using errcode = 'P0001';
    end if;
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;
revoke execute on function private.guard_prescription() from public, anon, authenticated, service_role;

create trigger prescriptions_guard
before update or delete on public.prescriptions
for each row execute function private.guard_prescription();

create function private.guard_prescription_item() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ids uuid[];
begin
  if tg_op = 'INSERT' then
    v_ids := array[new.prescription_id];
  elsif tg_op = 'DELETE' then
    v_ids := array[old.prescription_id];
  else
    v_ids := array[old.prescription_id, new.prescription_id];
  end if;
  if exists (
    select 1 from public.prescriptions p
    where p.id = any (v_ids) and p.source_type = 'E_PRESCRIPTION' and p.status <> 'DRAFT'
  ) then
    raise exception 'PRESCRIPTION_LOCKED' using errcode = 'P0001';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;
revoke execute on function private.guard_prescription_item() from public, anon, authenticated, service_role;

create trigger prescription_items_guard
before insert or update or delete on public.prescription_items
for each row execute function private.guard_prescription_item();

create function private.evaluate_prescription_safety(p_profile_id uuid, p_drug_ids uuid[], p_record_id uuid default null) returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with old_items as (
    select i.drug_id, i.drug_name_raw
    from public.prescriptions p
    join public.prescription_items i on i.prescription_id = p.id
    where cardinality(p_drug_ids) > 0
      and p.profile_id = p_profile_id
      and p.status = 'ACTIVE'
      and p.end_date >= (now() at time zone 'Asia/Ho_Chi_Minh')::date
      and (p_record_id is null or p.medical_record_id is distinct from p_record_id)
  ),
  units as (
    select d.id as drug_id, d.brand_name || ' ' || d.strength as name, false as existing
    from public.drugs d
    where d.id = any (p_drug_ids)
    union all
    select o.drug_id, min(o.drug_name_raw), true
    from old_items o
    where o.drug_id is not null
    group by o.drug_id
  ),
  parts as (
    select u.drug_id, u.name, u.existing, a.id as ingredient_id, a.name as ingredient, a.atc_code
    from units u
    join public.drug_ingredients di on di.drug_id = u.drug_id
    join public.active_ingredients a on a.id = di.ingredient_id
  ),
  current_parts as (
    select * from parts where not existing
  ),
  pairs as (
    select a.drug_id as a_id, a.name as a_name, b.drug_id as b_id, b.name as b_name, b.existing,
      a.ingredient_id as a_ingredient, a.ingredient as a_ingredient_name,
      b.ingredient_id as b_ingredient, b.ingredient as b_ingredient_name
    from current_parts a
    join parts b on b.existing or (b.name, b.drug_id) > (a.name, a.drug_id)
  ),
  allergies as (
    select al.id, al.ingredient_id, al.allergen_text, al.created_at, a.atc_code
    from public.profile_allergies al
    left join public.active_ingredients a on a.id = al.ingredient_id
    where cardinality(p_drug_ids) > 0 and al.profile_id = p_profile_id and al.deleted_at is null
  ),
  conditions as (
    select c.id, c.icd10_code, c.condition_text, c.created_at
    from public.profile_conditions c
    where cardinality(p_drug_ids) > 0 and c.profile_id = p_profile_id and c.deleted_at is null
    union all
    select null::uuid, i.code, i.code || ' ' || i.name_vi, null::timestamptz
    from public.medical_records m
    cross join lateral unnest(array_prepend(m.icd10_code, m.secondary_icd10_codes)) as u(code)
    join public.icd10_codes i on i.code = u.code
    where cardinality(p_drug_ids) > 0 and m.id = p_record_id and m.profile_id = p_profile_id
      and not exists (
        select 1 from public.profile_conditions c
        where c.profile_id = p_profile_id and c.deleted_at is null and c.icd10_code = i.code
      )
  ),
  found_warnings as (
    select 'DUPLICATE_INGREDIENT' as type, 'MODERATE'::public.warning_severity as severity,
      array[p.a_id, p.b_id] as drug_ids, array[p.a_name, p.b_name] as drug_names,
      array_agg(p.a_ingredient_name order by p.a_ingredient_name) as ingredients,
      null::text as mechanism, null::text as management, null::text as source, p.existing, null::text as subject
    from pairs p
    where p.a_ingredient = p.b_ingredient
    group by p.a_id, p.a_name, p.b_id, p.b_name, p.existing
    union all
    select 'INTERACTION', x.severity, array[p.a_id, p.b_id], array[p.a_name, p.b_name],
      array[p.a_ingredient_name, p.b_ingredient_name], x.mechanism, x.clinical_management, x.source, p.existing, null
    from pairs p
    join public.drug_interactions x
      on x.ingredient_a_id = least(p.a_ingredient, p.b_ingredient)
      and x.ingredient_b_id = greatest(p.a_ingredient, p.b_ingredient)
    where p.a_id <> p.b_id
    union all
    select 'ALLERGY', 'HIGH', array[c.drug_id], array[c.name], array[c.ingredient], null, null, null, false, al.allergen_text
    from current_parts c
    join allergies al on al.ingredient_id = c.ingredient_id
    union all
    select 'ALLERGY_CLASS', 'MODERATE', array[c.drug_id], array[c.name], array[c.ingredient], null, null, null, false, al.allergen_text
    from current_parts c
    join allergies al on al.ingredient_id <> c.ingredient_id and left(al.atc_code, 4) = left(c.atc_code, 4)
    where not exists (
      select 1 from current_parts h where h.drug_id = c.drug_id and h.ingredient_id = al.ingredient_id
    )
    union all
    select 'CONDITION', r.severity, array[c.drug_id], array[c.name], array[c.ingredient], r.note, null, r.source, false, k.condition_text
    from current_parts c
    join public.drug_condition_rules r on r.ingredient_id = c.ingredient_id or starts_with(c.atc_code, r.atc_prefix)
    join conditions k on starts_with(k.icd10_code, r.icd10_prefix)
  ),
  warnings as (
    select distinct type, severity, drug_ids, drug_names, ingredients, mechanism, management, source, existing, subject
    from found_warnings
  ),
  missing_pairs as (
    select distinct
      least(p.a_ingredient_name, p.b_ingredient_name) as first_name,
      greatest(p.a_ingredient_name, p.b_ingredient_name) as second_name
    from pairs p
    where p.a_id <> p.b_id
      and p.a_ingredient <> p.b_ingredient
      and not exists (
        select 1 from public.drug_interactions x
        where x.ingredient_a_id = least(p.a_ingredient, p.b_ingredient)
          and x.ingredient_b_id = greatest(p.a_ingredient, p.b_ingredient)
      )
  ),
  notices as (
    select 1 as rank, al.created_at, al.allergen_text as sort_text,
      jsonb_build_object('type', 'ALLERGY_TEXT_ONLY', 'subject', al.allergen_text) as body
    from allergies al
    where al.ingredient_id is null
    union all
    select 2, k.created_at, k.condition_text, jsonb_build_object('type', 'CONDITION_TEXT_ONLY', 'subject', k.condition_text)
    from conditions k
    where k.icd10_code is null
    union all
    select 3, null, null, jsonb_build_object('type', 'NO_INTERACTION_DATA', 'ingredients', jsonb_agg(jsonb_build_array(m.first_name, m.second_name) order by m.first_name, m.second_name))
    from missing_pairs m
    having count(*) > 0
    union all
    select distinct 4, null::timestamptz, o.drug_name_raw, jsonb_build_object('type', 'EXTERNAL_DRUG_UNKNOWN', 'drug_name_raw', o.drug_name_raw)
    from old_items o
    where o.drug_id is null
    union all
    select distinct 5, null::timestamptz, u.name, jsonb_build_object('type', 'DRUG_WITHOUT_INGREDIENTS', 'drug_name', u.name)
    from units u
    where not exists (select 1 from public.drug_ingredients di where di.drug_id = u.drug_id)
  )
  select jsonb_build_object(
    'max_severity', (select max(w.severity) from warnings w),
    'warnings', (
      select coalesce(jsonb_agg(to_jsonb(w) - case when w.subject is null then 'subject' else '' end
        order by w.severity desc, w.type, w.drug_names, to_jsonb(w)::text), '[]'::jsonb)
      from warnings w
    ),
    'notices', (
      select coalesce(jsonb_agg(n.body order by n.rank, n.created_at, n.sort_text), '[]'::jsonb)
      from notices n
    ),
    'high_signature', (
      select md5(string_agg(h.item, ',' order by h.item))
      from (
        select distinct jsonb_build_array(
          w.type,
          (select jsonb_agg(d.id order by d.id) from unnest(w.drug_ids) as d(id)),
          (select jsonb_agg(g.name order by g.name) from unnest(w.ingredients) as g(name)),
          w.subject
        )::text as item
        from warnings w
        where w.severity = 'HIGH'
      ) h
    ),
    'checked_at', now()
  );
$$;
revoke execute on function private.evaluate_prescription_safety(uuid, uuid[], uuid) from public, anon, authenticated, service_role;

create function public.check_prescription_safety(p_appointment_id uuid, p_drug_ids uuid[]) returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_appt public.appointments;
  v_record public.medical_records;
  v_ids uuid[] := coalesce(p_drug_ids, '{}');
begin
  select * into v_appt from public.appointments where id = p_appointment_id;
  if not found then
    raise exception 'APPOINTMENT_NOT_FOUND' using errcode = 'P0001';
  end if;
  if private.app_role() is distinct from 'doctor' or v_appt.doctor_id is distinct from private.current_doctor_id() then
    raise exception 'NOT_TREATING_DOCTOR' using errcode = 'P0001';
  end if;

  select * into v_record from public.medical_records where appointment_id = p_appointment_id;
  if v_record.signed_at is not null then
    if v_record.signed_at <= now() - interval '24 hours' then
      raise exception 'RECORD_SIGNED' using errcode = 'P0001';
    end if;
  elsif v_appt.status not in ('IN_CONSULTATION','TESTING') then
    raise exception 'ENCOUNTER_NOT_OPEN' using errcode = 'P0001';
  elsif v_record.id is null then
    raise exception 'ENCOUNTER_NOT_FOUND' using errcode = 'P0001';
  end if;

  if cardinality(v_ids) > 20 then
    raise exception 'TOO_MANY_DRUGS' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from unnest(v_ids) as u(id)
    where not exists (select 1 from public.drugs d where d.id = u.id and d.is_active)
  ) then
    raise exception 'DRUG_NOT_FOUND' using errcode = 'P0001';
  end if;
  if (select count(distinct u.id) from unnest(v_ids) as u(id)) < cardinality(v_ids) then
    raise exception 'DRUG_DUPLICATE' using errcode = 'P0001';
  end if;

  return private.evaluate_prescription_safety(v_record.profile_id, v_ids, v_record.id);
end;
$$;

create function private.normalize_prescription_items(p_items jsonb) returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_item jsonb;
  v_position int;
  v_result jsonb := '[]';
  v_ids uuid[] := '{}';
  v_drug public.drugs;
  v_drug_id uuid;
  v_dose numeric;
  v_unit text;
  v_slots text[];
  v_meal text;
  v_days numeric;
  v_total numeric;
  v_notes text;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'ITEM_INVALID' using errcode = 'P0001';
  end if;
  if jsonb_array_length(p_items) > 20 then
    raise exception 'TOO_MANY_DRUGS' using errcode = 'P0001';
  end if;

  for v_item, v_position in select e.item, e.ord from jsonb_array_elements(p_items) with ordinality as e(item, ord) order by e.ord loop
    if jsonb_typeof(v_item) <> 'object' then
      raise exception 'ITEM_INVALID' using errcode = 'P0001';
    end if;
    if jsonb_typeof(v_item -> 'drug_id') is distinct from 'string'
      or (v_item ->> 'drug_id') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      or jsonb_typeof(v_item -> 'dose_quantity') is distinct from 'number'
      or jsonb_typeof(v_item -> 'duration_days') is distinct from 'number'
      or jsonb_typeof(v_item -> 'time_slots') is distinct from 'array'
      or coalesce(jsonb_typeof(v_item -> 'dose_unit'), 'null') not in ('string','null')
      or coalesce(jsonb_typeof(v_item -> 'meal_relation'), 'null') not in ('string','null')
      or coalesce(jsonb_typeof(v_item -> 'total_quantity'), 'null') not in ('number','null')
      or coalesce(jsonb_typeof(v_item -> 'notes'), 'null') not in ('string','null') then
      raise exception 'ITEM_INVALID' using errcode = 'P0001';
    end if;
    if jsonb_array_length(v_item -> 'time_slots') not between 1 and 6 then
      raise exception 'ITEM_INVALID' using errcode = 'P0001';
    end if;
    if exists (
      select 1 from jsonb_array_elements(v_item -> 'time_slots') s(slot)
      where jsonb_typeof(s.slot) <> 'string' or (s.slot #>> '{}') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
    ) then
      raise exception 'ITEM_INVALID' using errcode = 'P0001';
    end if;

    select array_agg(s.slot order by s.slot) into v_slots
    from jsonb_array_elements_text(v_item -> 'time_slots') s(slot);
    v_dose := (v_item ->> 'dose_quantity')::numeric;
    v_days := (v_item ->> 'duration_days')::numeric;
    v_total := (v_item ->> 'total_quantity')::numeric;
    v_unit := nullif(regexp_replace(v_item ->> 'dose_unit', '^\s+|\s+$', '', 'g'), '');
    v_meal := coalesce(v_item ->> 'meal_relation', 'ANY');
    v_notes := nullif(regexp_replace(v_item ->> 'notes', '^\s+|\s+$', '', 'g'), '');

    if v_dose <= 0 or v_dose > 1000
      or v_days <> trunc(v_days) or v_days not between 1 and 180
      or (select count(distinct s) from unnest(v_slots) s) < cardinality(v_slots)
      or v_meal not in ('BEFORE_MEAL','AFTER_MEAL','ANY')
      or char_length(v_unit) > 50
      or char_length(v_notes) > 500 then
      raise exception 'ITEM_INVALID' using errcode = 'P0001';
    end if;
    if v_total is null then
      v_total := ceil(v_dose * cardinality(v_slots) * v_days);
    end if;
    if v_total <= 0 or v_total > 100000 then
      raise exception 'ITEM_INVALID' using errcode = 'P0001';
    end if;

    v_drug_id := (v_item ->> 'drug_id')::uuid;
    if v_drug_id = any (v_ids) then
      raise exception 'DRUG_DUPLICATE' using errcode = 'P0001';
    end if;
    select * into v_drug from public.drugs d where d.id = v_drug_id and d.is_active;
    if not found then
      raise exception 'DRUG_NOT_FOUND' using errcode = 'P0001';
    end if;
    v_ids := v_ids || v_drug_id;

    v_result := v_result || jsonb_build_object(
      'position', v_position,
      'drug_id', v_drug_id,
      'drug_name_raw', v_drug.brand_name || ' ' || v_drug.strength,
      'dose_quantity', v_dose,
      'dose_unit', coalesce(v_unit, v_drug.unit),
      'frequency_per_day', cardinality(v_slots),
      'time_slots', v_slots,
      'meal_relation', v_meal,
      'duration_days', v_days::int,
      'total_quantity', v_total,
      'notes', v_notes
    );
  end loop;
  return v_result;
end;
$$;
revoke execute on function private.normalize_prescription_items(jsonb) from public, anon, authenticated, service_role;

create function public.save_prescription_draft(p_appointment_id uuid, p_items jsonb) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_record public.medical_records := private.lock_open_encounter(p_appointment_id);
  v_items jsonb := private.normalize_prescription_items(p_items);
  v_id uuid;
  v_code text;
begin
  select p.id into v_id
  from public.prescriptions p
  where p.medical_record_id = v_record.id and p.status = 'DRAFT'
  for update;

  if jsonb_array_length(v_items) = 0 then
    if v_id is not null then
      delete from public.prescription_items where prescription_id = v_id;
      delete from public.prescriptions where id = v_id;
      perform private.write_audit_log('DELETE', 'prescriptions', v_id::text, v_record.profile_id);
    end if;
  else
    if v_id is null then
      loop
        v_code := 'RX' || upper(encode(extensions.gen_random_bytes(5), 'hex'));
        exit when not exists (select 1 from public.prescriptions p where p.prescription_code = v_code);
      end loop;
      insert into public.prescriptions (prescription_code, medical_record_id, profile_id, doctor_id, source_type, created_by)
      values (v_code, v_record.id, v_record.profile_id, v_record.doctor_id, 'E_PRESCRIPTION', auth.uid())
      returning id into v_id;
      perform private.write_audit_log('CREATE', 'prescriptions', v_id::text, v_record.profile_id);
    else
      update public.prescriptions set updated_at = now() where id = v_id;
      delete from public.prescription_items where prescription_id = v_id;
      perform private.write_audit_log('UPDATE', 'prescriptions', v_id::text, v_record.profile_id);
    end if;

    insert into public.prescription_items (prescription_id, position, drug_id, drug_name_raw, dose_quantity, dose_unit, frequency_per_day, time_slots, meal_relation, duration_days, total_quantity, notes)
    select v_id, i.position, i.drug_id, i.drug_name_raw, i.dose_quantity, i.dose_unit, i.frequency_per_day, i.time_slots::time[], i.meal_relation, i.duration_days, i.total_quantity, i.notes
    from jsonb_to_recordset(v_items) as i(position int, drug_id uuid, drug_name_raw text, dose_quantity numeric, dose_unit text, frequency_per_day int, time_slots text[], meal_relation public.meal_relation, duration_days int, total_quantity numeric, notes text);
  end if;

  return private.evaluate_prescription_safety(
    v_record.profile_id,
    array(select (e ->> 'drug_id')::uuid from jsonb_array_elements(v_items) e),
    v_record.id
  );
end;
$$;

revoke execute on function
  public.check_prescription_safety(uuid, uuid[]),
  public.save_prescription_draft(uuid, jsonb)
from public, anon, service_role;
grant execute on function
  public.check_prescription_safety(uuid, uuid[]),
  public.save_prescription_draft(uuid, jsonb)
to authenticated;

create or replace function public.get_encounter(p_appointment_id uuid) returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_appt public.appointments;
  v_record public.medical_records;
  v_weight numeric;
  v_height numeric;
begin
  select * into v_appt from public.appointments where id = p_appointment_id;
  if not found then
    raise exception 'APPOINTMENT_NOT_FOUND' using errcode = 'P0001';
  end if;
  if private.app_role() is distinct from 'doctor' or v_appt.doctor_id is distinct from private.current_doctor_id() then
    raise exception 'NOT_TREATING_DOCTOR' using errcode = 'P0001';
  end if;
  select * into v_record from public.medical_records where appointment_id = p_appointment_id;
  if not found then
    raise exception 'ENCOUNTER_NOT_FOUND' using errcode = 'P0001';
  end if;

  perform private.write_audit_log('READ', 'medical_records', v_record.id::text, v_record.profile_id);

  v_weight := (v_record.vital_signs ->> 'weight_kg')::numeric;
  v_height := (v_record.vital_signs ->> 'height_cm')::numeric / 100;

  return jsonb_build_object(
    'appointment', jsonb_build_object(
      'id', v_appt.id,
      'booking_code', v_appt.booking_code,
      'status', v_appt.status,
      'appointment_date', v_appt.appointment_date,
      'slot_start_time', v_appt.slot_start_time,
      'queue_number', v_appt.queue_number,
      'symptoms_note', v_appt.symptoms_note
    ),
    'profile', (
      select jsonb_build_object('id', f.id, 'full_name', f.full_name, 'date_of_birth', f.date_of_birth, 'gender', f.gender)
      from public.family_profiles f
      where f.id = v_record.profile_id
    ),
    'record', jsonb_build_object(
      'id', v_record.id,
      'vital_signs', v_record.vital_signs,
      'bmi', round(v_weight / (v_height * v_height), 1),
      'subjective_symptoms', v_record.subjective_symptoms,
      'objective_findings', v_record.objective_findings,
      'icd10_code', v_record.icd10_code,
      'icd10_name', (select i.name_vi from public.icd10_codes i where i.code = v_record.icd10_code),
      'secondary_icd10', (
        select coalesce(jsonb_agg(jsonb_build_object('code', i.code, 'name_vi', i.name_vi) order by u.ord), '[]'::jsonb)
        from unnest(v_record.secondary_icd10_codes) with ordinality as u(code, ord)
        join public.icd10_codes i on i.code = u.code
      ),
      'diagnosis_text', v_record.diagnosis_text,
      'doctor_advice', v_record.doctor_advice,
      're_exam_date', v_record.re_exam_date,
      'signed_at', v_record.signed_at
    ),
    'lab_orders', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', o.id,
        'lab_test_id', o.lab_test_id,
        'test_code', c.code,
        'test_name', o.test_name,
        'specimen', c.specimen,
        'metrics_template', c.metrics_template,
        'status', o.status,
        'metrics', o.metrics,
        'attachment_path', o.attachment_path,
        'performed_at', o.performed_at,
        'cancelled_reason', o.cancelled_reason
      ) order by o.created_at, o.id), '[]'::jsonb)
      from public.lab_orders_and_results o
      left join public.lab_test_catalog c on c.id = o.lab_test_id
      where o.medical_record_id = v_record.id
    ),
    'prescription', (
      select jsonb_build_object(
        'id', p.id,
        'prescription_code', p.prescription_code,
        'status', p.status,
        'override_warning_reason', p.override_warning_reason,
        'max_warning_severity', p.max_warning_severity,
        'safety_check_result', p.safety_check_result,
        'start_date', p.start_date,
        'end_date', p.end_date,
        'items', (
          select coalesce(jsonb_agg(jsonb_build_object(
            'id', i.id,
            'drug_id', i.drug_id,
            'drug_name', i.drug_name_raw,
            'is_active', coalesce(d.is_active, false),
            'dosage_form', d.dosage_form,
            'route', d.route,
            'ingredients', array(
              select a.name
              from public.drug_ingredients di
              join public.active_ingredients a on a.id = di.ingredient_id
              where di.drug_id = i.drug_id
              order by a.name
            ),
            'dose_quantity', i.dose_quantity,
            'dose_unit', i.dose_unit,
            'frequency_per_day', i.frequency_per_day,
            'time_slots', array(select left(t.slot::text, 5) from unnest(i.time_slots) with ordinality as t(slot, ord) order by t.ord),
            'meal_relation', i.meal_relation,
            'duration_days', i.duration_days,
            'total_quantity', i.total_quantity,
            'notes', i.notes
          ) order by i.position), '[]'::jsonb)
          from public.prescription_items i
          left join public.drugs d on d.id = i.drug_id
          where i.prescription_id = p.id
        )
      )
      from public.prescriptions p
      where p.medical_record_id = v_record.id and p.status <> 'CANCELLED'
      order by (p.status = 'DRAFT'), p.created_at desc
      limit 1
    ),
    'cancelled_prescriptions', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id,
        'prescription_code', p.prescription_code,
        'signed_at', p.signed_at,
        'cancelled_reason', p.cancelled_reason,
        'items', (
          select coalesce(jsonb_agg(jsonb_build_object(
            'drug_name', i.drug_name_raw,
            'dose_quantity', i.dose_quantity,
            'dose_unit', i.dose_unit
          ) order by i.position), '[]'::jsonb)
          from public.prescription_items i
          where i.prescription_id = p.id
        )
      ) order by p.signed_at desc, p.created_at desc, p.id), '[]'::jsonb)
      from public.prescriptions p
      where p.medical_record_id = v_record.id and p.status = 'CANCELLED'
    )
  );
end;
$$;
