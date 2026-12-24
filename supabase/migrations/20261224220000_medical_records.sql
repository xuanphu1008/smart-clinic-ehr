create table public.medical_records (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null unique references public.appointments (id),
  profile_id uuid not null references public.family_profiles (id),
  doctor_id uuid not null references public.doctors (id),
  vital_signs jsonb not null default '{}',
  subjective_symptoms text,
  objective_findings text,
  icd10_code text references public.icd10_codes (code),
  secondary_icd10_codes text[] not null default '{}',
  diagnosis_text text,
  doctor_advice text,
  re_exam_date date,
  signed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index medical_records_profile_id_idx on public.medical_records (profile_id);
create index medical_records_doctor_id_idx on public.medical_records (doctor_id);
create index medical_records_icd10_code_idx on public.medical_records (icd10_code);

alter table public.medical_records enable row level security;
revoke all on public.medical_records from anon, authenticated, service_role;

create function private.guard_signed_record() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.signed_at is not null then
    raise exception 'RECORD_SIGNED' using errcode = 'P0001';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;
revoke execute on function private.guard_signed_record() from public, anon, authenticated, service_role;

create trigger medical_records_guard_signed
before update or delete on public.medical_records
for each row execute function private.guard_signed_record();

create function private.lock_open_encounter(p_appointment_id uuid) returns public.medical_records
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_appt public.appointments;
  v_record public.medical_records;
begin
  select * into v_appt from public.appointments where id = p_appointment_id for update;
  if not found then
    raise exception 'APPOINTMENT_NOT_FOUND' using errcode = 'P0001';
  end if;
  if private.app_role() is distinct from 'doctor' or v_appt.doctor_id is distinct from private.current_doctor_id() then
    raise exception 'NOT_TREATING_DOCTOR' using errcode = 'P0001';
  end if;

  select * into v_record from public.medical_records where appointment_id = p_appointment_id for update;
  if v_record.signed_at is not null then
    raise exception 'RECORD_SIGNED' using errcode = 'P0001';
  end if;
  if v_appt.status not in ('IN_CONSULTATION','TESTING') then
    raise exception 'ENCOUNTER_NOT_OPEN' using errcode = 'P0001';
  end if;
  if v_record.id is null then
    raise exception 'ENCOUNTER_NOT_FOUND' using errcode = 'P0001';
  end if;
  return v_record;
end;
$$;
revoke execute on function private.lock_open_encounter(uuid) from public, anon, authenticated, service_role;

create or replace function public.call_patient(p_id uuid)
returns public.appointments
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role public.app_role := private.app_role();
  v_doctor_id uuid;
  v_appt public.appointments;
  v_record_id uuid;
begin
  if v_role = 'doctor' then
    select doctor_id into v_doctor_id from public.appointments where id = p_id;
    if not found then
      raise exception 'APPOINTMENT_NOT_FOUND' using errcode = 'P0001';
    end if;
    if v_doctor_id is distinct from private.current_doctor_id() then
      raise exception 'NOT_TREATING_DOCTOR' using errcode = 'P0001';
    end if;
  elsif v_role is null or v_role not in ('receptionist','admin') then
    raise exception 'NOT_ALLOWED' using errcode = 'P0001';
  end if;

  v_appt := private.transition_appointment(p_id, 'IN_CONSULTATION');

  insert into public.medical_records (appointment_id, profile_id, doctor_id)
  values (v_appt.id, v_appt.profile_id, v_appt.doctor_id)
  on conflict (appointment_id) do nothing
  returning id into v_record_id;
  if v_record_id is not null then
    perform private.write_audit_log('CREATE', 'medical_records', v_record_id::text, v_appt.profile_id);
  end if;

  return v_appt;
end;
$$;

insert into public.medical_records (appointment_id, profile_id, doctor_id)
select a.id, a.profile_id, a.doctor_id
from public.appointments a
where a.status in ('IN_CONSULTATION','TESTING')
on conflict (appointment_id) do nothing;

create function public.save_vital_signs(
  p_appointment_id uuid,
  p_pulse int default null,
  p_systolic int default null,
  p_diastolic int default null,
  p_temperature numeric default null,
  p_respiratory_rate int default null,
  p_spo2 int default null,
  p_weight_kg numeric default null,
  p_height_cm numeric default null
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_record public.medical_records := private.lock_open_encounter(p_appointment_id);
  v_temperature numeric := round(p_temperature, 1);
  v_weight numeric := round(p_weight_kg, 1);
  v_height numeric := round(p_height_cm, 1);
begin
  if p_pulse not between 20 and 250
    or p_systolic not between 50 and 300
    or p_diastolic not between 20 and 200
    or v_temperature not between 30 and 45
    or p_respiratory_rate not between 5 and 80
    or p_spo2 not between 50 and 100
    or v_weight not between 0.5 and 300
    or v_height not between 30 and 250 then
    raise exception 'VITAL_SIGN_OUT_OF_RANGE' using errcode = 'P0001';
  end if;
  if p_systolic <= p_diastolic then
    raise exception 'BLOOD_PRESSURE_INVALID' using errcode = 'P0001';
  end if;

  update public.medical_records
  set vital_signs = jsonb_strip_nulls(jsonb_build_object(
        'pulse', p_pulse,
        'systolic', p_systolic,
        'diastolic', p_diastolic,
        'temperature', v_temperature,
        'respiratory_rate', p_respiratory_rate,
        'spo2', p_spo2,
        'weight_kg', v_weight,
        'height_cm', v_height
      )),
      updated_at = now()
  where id = v_record.id;

  perform private.write_audit_log('UPDATE', 'medical_records', v_record.id::text, v_record.profile_id);
end;
$$;

create function public.save_diagnosis(
  p_appointment_id uuid,
  p_subjective_symptoms text default null,
  p_objective_findings text default null,
  p_icd10_code text default null,
  p_secondary_icd10_codes text[] default null,
  p_diagnosis_text text default null,
  p_doctor_advice text default null,
  p_re_exam_date date default null
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_record public.medical_records := private.lock_open_encounter(p_appointment_id);
  v_subjective text := nullif(regexp_replace(p_subjective_symptoms, '^\s+|\s+$', '', 'g'), '');
  v_objective text := nullif(regexp_replace(p_objective_findings, '^\s+|\s+$', '', 'g'), '');
  v_diagnosis text := nullif(regexp_replace(p_diagnosis_text, '^\s+|\s+$', '', 'g'), '');
  v_advice text := nullif(regexp_replace(p_doctor_advice, '^\s+|\s+$', '', 'g'), '');
  v_code text := nullif(regexp_replace(p_icd10_code, '^\s+|\s+$', '', 'g'), '');
  v_secondary text[];
  v_allow_primary boolean;
begin
  if greatest(char_length(v_subjective), char_length(v_objective), char_length(v_diagnosis), char_length(v_advice)) > 5000 then
    raise exception 'TEXT_TOO_LONG' using errcode = 'P0001';
  end if;

  if v_code is not null then
    select i.allow_primary_diagnosis into v_allow_primary
    from public.icd10_codes i
    where i.code = v_code and i.is_active;
    if not found then
      raise exception 'ICD10_CODE_NOT_FOUND' using errcode = 'P0001';
    end if;
    if not v_allow_primary then
      raise exception 'ICD10_NOT_PRIMARY' using errcode = 'P0001';
    end if;
  end if;

  select coalesce(array_agg(s.code order by s.ord), '{}') into v_secondary
  from (
    select nullif(regexp_replace(u.code, '^\s+|\s+$', '', 'g'), '') as code, min(u.ord) as ord
    from unnest(p_secondary_icd10_codes) with ordinality as u(code, ord)
    group by 1
  ) s;

  if exists (
    select 1 from unnest(v_secondary) as u(code)
    where not exists (select 1 from public.icd10_codes i where i.code = u.code and i.is_active)
  ) then
    raise exception 'ICD10_CODE_NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_code = any (v_secondary) then
    raise exception 'ICD10_DUPLICATE' using errcode = 'P0001';
  end if;
  if cardinality(v_secondary) > 20 then
    raise exception 'TOO_MANY_CODES' using errcode = 'P0001';
  end if;
  if p_re_exam_date < (select a.appointment_date from public.appointments a where a.id = p_appointment_id) then
    raise exception 'RE_EXAM_DATE_TOO_EARLY' using errcode = 'P0001';
  end if;

  update public.medical_records
  set subjective_symptoms = v_subjective,
      objective_findings = v_objective,
      icd10_code = v_code,
      secondary_icd10_codes = v_secondary,
      diagnosis_text = v_diagnosis,
      doctor_advice = v_advice,
      re_exam_date = p_re_exam_date,
      updated_at = now()
  where id = v_record.id;

  perform private.write_audit_log('UPDATE', 'medical_records', v_record.id::text, v_record.profile_id);
end;
$$;

create function public.record_doctor_allergy(
  p_appointment_id uuid,
  p_allergen_text text default null,
  p_ingredient_id uuid default null,
  p_reaction text default null,
  p_severity public.allergy_severity default null
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_record public.medical_records := private.lock_open_encounter(p_appointment_id);
  v_id uuid;
  v_name text;
  v_reaction text := nullif(regexp_replace(p_reaction, '^\s+|\s+$', '', 'g'), '');
  v_text text := nullif(regexp_replace(p_allergen_text, '^\s+|\s+$', '', 'g'), '');
begin
  if char_length(v_text) > 200 or char_length(v_reaction) > 500 then
    raise exception 'TEXT_TOO_LONG' using errcode = 'P0001';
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

  insert into public.profile_allergies (profile_id, ingredient_id, allergen_text, reaction, severity, source, recorded_by)
  values (v_record.profile_id, p_ingredient_id, v_text, v_reaction, p_severity, 'DOCTOR', auth.uid())
  returning id into v_id;
  perform private.write_audit_log('CREATE', 'profile_allergies', v_id::text, v_record.profile_id);
  return v_id;
end;
$$;

create function public.record_doctor_condition(
  p_appointment_id uuid,
  p_condition_text text default null,
  p_icd10_code text default null,
  p_onset_date date default null
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_record public.medical_records := private.lock_open_encounter(p_appointment_id);
  v_id uuid;
  v_name text;
  v_text text := nullif(regexp_replace(p_condition_text, '^\s+|\s+$', '', 'g'), '');
begin
  if char_length(v_text) > 200 then
    raise exception 'TEXT_TOO_LONG' using errcode = 'P0001';
  end if;
  if p_onset_date < date '1900-01-01' then
    raise exception 'ONSET_DATE_TOO_EARLY' using errcode = 'P0001';
  end if;

  if p_icd10_code is not null then
    select i.name_vi into v_name from public.icd10_codes i where i.code = p_icd10_code and i.is_active;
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

  insert into public.profile_conditions (profile_id, icd10_code, condition_text, onset_date, source, recorded_by)
  values (v_record.profile_id, p_icd10_code, v_text, p_onset_date, 'DOCTOR', auth.uid())
  returning id into v_id;
  perform private.write_audit_log('CREATE', 'profile_conditions', v_id::text, v_record.profile_id);
  return v_id;
end;
$$;

create function public.delete_doctor_health_entry(p_kind text, p_id uuid) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile_id uuid;
  v_entity text;
begin
  if p_kind = 'ALLERGY' then
    v_entity := 'profile_allergies';
    update public.profile_allergies a
    set deleted_at = now()
    where a.id = p_id and a.deleted_at is null and a.source = 'DOCTOR' and a.recorded_by = auth.uid()
      and private.app_role() = 'doctor' and private.is_treating_doctor(a.profile_id)
    returning a.profile_id into v_profile_id;
  elsif p_kind = 'CONDITION' then
    v_entity := 'profile_conditions';
    update public.profile_conditions c
    set deleted_at = now()
    where c.id = p_id and c.deleted_at is null and c.source = 'DOCTOR' and c.recorded_by = auth.uid()
      and private.app_role() = 'doctor' and private.is_treating_doctor(c.profile_id)
    returning c.profile_id into v_profile_id;
  else
    raise exception 'INVALID_KIND' using errcode = 'P0001';
  end if;

  if v_profile_id is null then
    raise exception 'RECORD_NOT_FOUND' using errcode = 'P0001';
  end if;
  perform private.write_audit_log('DELETE', v_entity, p_id::text, v_profile_id);
end;
$$;

create or replace function private.transition_appointment(p_id uuid, p_to public.appointment_status, p_reason text default null)
returns public.appointments
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old public.appointments;
  v_row public.appointments;
  v_valid boolean;
begin
  select * into v_old from public.appointments where id = p_id for update;
  if not found then
    raise exception 'APPOINTMENT_NOT_FOUND' using errcode = 'P0001';
  end if;

  v_valid := (v_old.status, p_to) in (
    ('CONFIRMED','CHECKED_IN'),
    ('CONFIRMED','CANCELLED'),
    ('CONFIRMED','NO_SHOW'),
    ('CHECKED_IN','IN_CONSULTATION'),
    ('CHECKED_IN','CANCELLED'),
    ('IN_CONSULTATION','TESTING'),
    ('IN_CONSULTATION','COMPLETED'),
    ('IN_CONSULTATION','CANCELLED'),
    ('TESTING','IN_CONSULTATION'),
    ('TESTING','CANCELLED')
  );
  if not v_valid then
    raise exception 'INVALID_TRANSITION' using errcode = 'P0001';
  end if;

  if p_to = 'CANCELLED' and nullif(btrim(p_reason), '') is null then
    raise exception 'CANCEL_REASON_REQUIRED' using errcode = 'P0001';
  end if;

  update public.appointments
  set status = p_to,
      checked_in_at = case when p_to = 'CHECKED_IN' then now() else checked_in_at end,
      called_at = case when p_to = 'IN_CONSULTATION' then now() else called_at end,
      completed_at = case when p_to = 'COMPLETED' then now() else completed_at end,
      cancelled_at = case when p_to = 'CANCELLED' then now() else cancelled_at end,
      cancel_reason = case when p_to = 'CANCELLED' then p_reason else cancel_reason end,
      cancelled_by = case when p_to = 'CANCELLED' then auth.uid() else cancelled_by end,
      updated_at = now()
  where id = p_id
  returning * into v_row;

  perform private.write_audit_log('STATUS_CHANGE', 'appointments', p_id::text, v_row.profile_id, jsonb_build_object('from', v_old.status, 'to', p_to));

  return v_row;
end;
$$;

create or replace function public.cancel_appointment(p_id uuid, p_reason text)
returns public.appointments
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role public.app_role := private.app_role();
  v_appt public.appointments;
  v_now_vn timestamp := now() at time zone 'Asia/Ho_Chi_Minh';
  v_appt_at timestamp;
begin
  select * into v_appt from public.appointments where id = p_id for update;
  if not found then
    raise exception 'APPOINTMENT_NOT_FOUND' using errcode = 'P0001';
  end if;

  if v_role = 'patient' then
    if not private.is_profile_owner(v_appt.profile_id) then
      raise exception 'NOT_PROFILE_OWNER' using errcode = 'P0001';
    end if;
    if v_appt.status <> 'CONFIRMED' then
      raise exception 'INVALID_TRANSITION' using errcode = 'P0001';
    end if;
    v_appt_at := v_appt.appointment_date + v_appt.slot_start_time;
    if v_appt_at <= v_now_vn + interval '2 hours' then
      raise exception 'CANCEL_TOO_LATE' using errcode = 'P0001';
    end if;
  elsif v_role in ('receptionist','admin') then
    if v_appt.status not in ('CONFIRMED','CHECKED_IN') then
      raise exception 'INVALID_TRANSITION' using errcode = 'P0001';
    end if;
  elsif v_role = 'doctor' then
    if v_appt.doctor_id is distinct from private.current_doctor_id() then
      raise exception 'NOT_TREATING_DOCTOR' using errcode = 'P0001';
    end if;
    if v_appt.status not in ('IN_CONSULTATION','TESTING') then
      raise exception 'INVALID_TRANSITION' using errcode = 'P0001';
    end if;
  else
    raise exception 'NOT_ALLOWED' using errcode = 'P0001';
  end if;

  return private.transition_appointment(p_id, 'CANCELLED', p_reason);
end;
$$;

create function public.get_encounter(p_appointment_id uuid) returns jsonb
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
    )
  );
end;
$$;

revoke execute on function
  public.save_vital_signs(uuid, int, int, int, numeric, int, int, numeric, numeric),
  public.save_diagnosis(uuid, text, text, text, text[], text, text, date),
  public.record_doctor_allergy(uuid, text, uuid, text, public.allergy_severity),
  public.record_doctor_condition(uuid, text, text, date),
  public.delete_doctor_health_entry(text, uuid),
  public.get_encounter(uuid)
from public, anon, service_role;
grant execute on function
  public.save_vital_signs(uuid, int, int, int, numeric, int, int, numeric, numeric),
  public.save_diagnosis(uuid, text, text, text, text[], text, text, date),
  public.record_doctor_allergy(uuid, text, uuid, text, public.allergy_severity),
  public.record_doctor_condition(uuid, text, text, date),
  public.delete_doctor_health_entry(text, uuid),
  public.get_encounter(uuid)
to authenticated;
