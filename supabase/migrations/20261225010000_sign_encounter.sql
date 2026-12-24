alter type public.notification_kind add value 'PRESCRIPTION_CHANGED';

create function private.generate_medication_logs(p_prescription_id uuid) returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count int;
begin
  insert into public.medication_logs (prescription_item_id, profile_id, scheduled_at)
  select i.id, p.profile_id, (p.start_date + d.day + t.slot) at time zone 'Asia/Ho_Chi_Minh'
  from public.prescriptions p
  join public.prescription_items i on i.prescription_id = p.id
  cross join lateral generate_series(0, i.duration_days - 1) as d(day)
  cross join lateral unnest(i.time_slots) as t(slot)
  where p.id = p_prescription_id
    and (p.start_date + d.day + t.slot) at time zone 'Asia/Ho_Chi_Minh' > now();
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

create function private.issue_prescription(p_prescription_id uuid, p_record_id uuid, p_override_reason text, p_high_signature text) returns public.warning_severity
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile_id uuid;
  v_result jsonb;
  v_max public.warning_severity;
  v_reason text := nullif(regexp_replace(p_override_reason, '^\s+|\s+$', '', 'g'), '');
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  select p.profile_id into v_profile_id from public.prescriptions p where p.id = p_prescription_id;

  if exists (
    select 1 from public.prescription_items i
    join public.drugs d on d.id = i.drug_id
    where i.prescription_id = p_prescription_id and not d.is_active
  ) then
    raise exception 'DRUG_INACTIVE' using errcode = 'P0001';
  end if;

  v_result := private.evaluate_prescription_safety(
    v_profile_id,
    array(select i.drug_id from public.prescription_items i where i.prescription_id = p_prescription_id),
    p_record_id
  );
  v_max := (v_result ->> 'max_severity')::public.warning_severity;

  if v_max is not distinct from 'HIGH' then
    if v_reason is null then
      raise exception 'OVERRIDE_REASON_REQUIRED' using errcode = 'P0001';
    end if;
    if char_length(v_reason) > 500 then
      raise exception 'TEXT_TOO_LONG' using errcode = 'P0001';
    end if;
    if p_high_signature is distinct from v_result ->> 'high_signature' then
      raise exception 'SAFETY_WARNINGS_CHANGED' using errcode = 'P0001';
    end if;
  else
    v_reason := null;
  end if;

  update public.prescriptions
  set status = 'ACTIVE',
      signed_at = now(),
      start_date = v_today,
      end_date = v_today + (select max(i.duration_days) from public.prescription_items i where i.prescription_id = p_prescription_id) - 1,
      safety_check_result = v_result,
      max_warning_severity = v_max,
      override_warning_reason = v_reason,
      updated_at = now()
  where id = p_prescription_id;

  perform private.generate_medication_logs(p_prescription_id);
  perform private.write_audit_log('SIGN', 'prescriptions', p_prescription_id::text, v_profile_id);
  return v_max;
end;
$$;

create function public.sign_encounter(p_appointment_id uuid, p_override_reason text default null, p_high_signature text default null) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_record public.medical_records := private.lock_open_encounter(p_appointment_id);
  v_allow_primary boolean;
  v_prescription_id uuid;
  v_max public.warning_severity;
begin
  perform pg_advisory_xact_lock(hashtextextended(v_record.profile_id::text, 2));

  if (select a.status from public.appointments a where a.id = p_appointment_id) is distinct from 'IN_CONSULTATION' then
    raise exception 'ENCOUNTER_NOT_IN_CONSULTATION' using errcode = 'P0001';
  end if;
  if v_record.icd10_code is null then
    raise exception 'PRIMARY_DIAGNOSIS_REQUIRED' using errcode = 'P0001';
  end if;
  select i.allow_primary_diagnosis into v_allow_primary
  from public.icd10_codes i
  where i.code = v_record.icd10_code and i.is_active;
  if not found then
    raise exception 'ICD10_CODE_NOT_FOUND' using errcode = 'P0001';
  end if;
  if not v_allow_primary then
    raise exception 'ICD10_NOT_PRIMARY' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from public.lab_orders_and_results o
    where o.medical_record_id = v_record.id and o.status = 'ORDERED'
  ) then
    raise exception 'LAB_ORDERS_PENDING' using errcode = 'P0001';
  end if;

  select p.id into v_prescription_id
  from public.prescriptions p
  where p.medical_record_id = v_record.id and p.status = 'DRAFT'
  for update;
  if v_prescription_id is not null then
    v_max := private.issue_prescription(v_prescription_id, v_record.id, p_override_reason, p_high_signature);
  end if;

  update public.medical_records set signed_at = now(), updated_at = now() where id = v_record.id;
  perform private.transition_appointment(p_appointment_id, 'COMPLETED');
  perform private.write_audit_log('SIGN', 'medical_records', v_record.id::text, v_record.profile_id);

  return jsonb_build_object('signed_at', now(), 'prescription_id', v_prescription_id, 'max_severity', v_max);
end;
$$;

create function private.lock_issued_prescription(p_prescription_id uuid, p_reason text) returns public.prescriptions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_prescription public.prescriptions;
  v_record public.medical_records;
  v_appointment_id uuid;
  v_reason text := nullif(regexp_replace(p_reason, '^\s+|\s+$', '', 'g'), '');
begin
  select * into v_prescription from public.prescriptions where id = p_prescription_id;
  if not found then
    raise exception 'PRESCRIPTION_NOT_FOUND' using errcode = 'P0001';
  end if;
  select * into v_record from public.medical_records where id = v_prescription.medical_record_id;
  if private.app_role() is distinct from 'doctor' or v_record.doctor_id is distinct from private.current_doctor_id() then
    raise exception 'NOT_TREATING_DOCTOR' using errcode = 'P0001';
  end if;

  v_appointment_id := v_record.appointment_id;
  perform 1 from public.appointments where id = v_appointment_id for update;
  select * into v_record from public.medical_records where id = v_record.id for update;
  perform pg_advisory_xact_lock(hashtextextended(v_record.profile_id::text, 2));
  select * into v_prescription from public.prescriptions where id = p_prescription_id for update;

  if v_prescription.source_type is distinct from 'E_PRESCRIPTION' or v_prescription.status is distinct from 'ACTIVE' then
    raise exception 'PRESCRIPTION_NOT_ACTIVE' using errcode = 'P0001';
  end if;
  if v_record.signed_at <= now() - interval '24 hours' then
    raise exception 'REPLACE_WINDOW_CLOSED' using errcode = 'P0001';
  end if;
  if v_reason is null then
    raise exception 'CANCEL_REASON_REQUIRED' using errcode = 'P0001';
  end if;
  if char_length(v_reason) > 500 then
    raise exception 'TEXT_TOO_LONG' using errcode = 'P0001';
  end if;
  return v_prescription;
end;
$$;

create function private.cancel_issued_prescription(p_prescription public.prescriptions, p_reason text) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.prescriptions
  set status = 'CANCELLED', cancelled_reason = regexp_replace(p_reason, '^\s+|\s+$', '', 'g'), updated_at = now()
  where id = p_prescription.id;

  update public.medication_logs l
  set status = 'CANCELLED', status_changed_at = now()
  from public.prescription_items i
  where i.prescription_id = p_prescription.id
    and l.prescription_item_id = i.id
    and l.status = 'PENDING'
    and l.scheduled_at > now();

  perform private.write_audit_log('STATUS_CHANGE', 'prescriptions', p_prescription.id::text, p_prescription.profile_id, jsonb_build_object('from', p_prescription.status, 'to', 'CANCELLED'));
end;
$$;

create function private.create_draft_prescription(p_record public.medical_records, p_replaces uuid default null) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text;
  v_id uuid;
begin
  loop
    v_code := 'RX' || upper(encode(extensions.gen_random_bytes(5), 'hex'));
    exit when not exists (select 1 from public.prescriptions p where p.prescription_code = v_code);
  end loop;
  insert into public.prescriptions (prescription_code, medical_record_id, profile_id, doctor_id, source_type, replaces_prescription_id, created_by)
  values (v_code, p_record.id, p_record.profile_id, p_record.doctor_id, 'E_PRESCRIPTION', p_replaces, auth.uid())
  returning id into v_id;
  perform private.write_audit_log('CREATE', 'prescriptions', v_id::text, p_record.profile_id);
  return v_id;
end;
$$;

create function private.insert_prescription_items(p_prescription_id uuid, p_items jsonb) returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.prescription_items (prescription_id, position, drug_id, drug_name_raw, dose_quantity, dose_unit, frequency_per_day, time_slots, meal_relation, duration_days, total_quantity, notes)
  select p_prescription_id, i.position, i.drug_id, i.drug_name_raw, i.dose_quantity, i.dose_unit, i.frequency_per_day, i.time_slots::time[], i.meal_relation, i.duration_days, i.total_quantity, i.notes
  from jsonb_to_recordset(p_items) as i(position int, drug_id uuid, drug_name_raw text, dose_quantity numeric, dose_unit text, frequency_per_day int, time_slots text[], meal_relation public.meal_relation, duration_days int, total_quantity numeric, notes text);
$$;

create or replace function public.save_prescription_draft(p_appointment_id uuid, p_items jsonb) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_record public.medical_records := private.lock_open_encounter(p_appointment_id);
  v_items jsonb := private.normalize_prescription_items(p_items);
  v_id uuid;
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
      v_id := private.create_draft_prescription(v_record);
    else
      update public.prescriptions set updated_at = now() where id = v_id;
      delete from public.prescription_items where prescription_id = v_id;
      perform private.write_audit_log('UPDATE', 'prescriptions', v_id::text, v_record.profile_id);
    end if;
    perform private.insert_prescription_items(v_id, v_items);
  end if;

  return private.evaluate_prescription_safety(
    v_record.profile_id,
    array(select (e ->> 'drug_id')::uuid from jsonb_array_elements(v_items) e),
    v_record.id
  );
end;
$$;

create function public.cancel_prescription(p_prescription_id uuid, p_reason text) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_prescription public.prescriptions := private.lock_issued_prescription(p_prescription_id, p_reason);
begin
  perform private.cancel_issued_prescription(v_prescription, p_reason);
  insert into public.notification_outbox (profile_id, kind, payload)
  values (v_prescription.profile_id, 'PRESCRIPTION_CHANGED', jsonb_build_object('prescription_id', v_prescription.id, 'status', 'CANCELLED'));
end;
$$;

create function public.replace_prescription(p_prescription_id uuid, p_items jsonb, p_reason text, p_override_reason text default null, p_high_signature text default null) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old public.prescriptions := private.lock_issued_prescription(p_prescription_id, p_reason);
  v_items jsonb := private.normalize_prescription_items(p_items);
  v_record public.medical_records;
  v_id uuid;
  v_max public.warning_severity;
begin
  if jsonb_array_length(v_items) = 0 then
    raise exception 'ITEM_INVALID' using errcode = 'P0001';
  end if;
  select * into v_record from public.medical_records where id = v_old.medical_record_id;

  perform private.cancel_issued_prescription(v_old, p_reason);
  v_id := private.create_draft_prescription(v_record, v_old.id);
  perform private.insert_prescription_items(v_id, v_items);
  v_max := private.issue_prescription(v_id, v_record.id, p_override_reason, p_high_signature);

  insert into public.notification_outbox (profile_id, kind, payload)
  values (v_old.profile_id, 'PRESCRIPTION_CHANGED', jsonb_build_object('prescription_id', v_id, 'status', 'ACTIVE'));

  return jsonb_build_object('prescription_id', v_id, 'max_severity', v_max);
end;
$$;

create function private.build_profile_health(p_profile_id uuid) returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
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
  left join public.profile_health_info h on h.profile_id = p.id;
$$;

create or replace function public.get_profile_health(p_profile_id uuid) returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not (private.can_view_profile(p_profile_id) or private.is_treating_doctor(p_profile_id)) then
    raise exception 'PROFILE_NOT_FOUND' using errcode = 'P0001';
  end if;

  perform private.write_audit_log('READ', 'profile_health', p_profile_id::text, p_profile_id);

  return private.build_profile_health(p_profile_id);
end;
$$;

create function public.get_patient_ehr(p_profile_id uuid) returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_health jsonb;
begin
  if private.app_role() is distinct from 'doctor' or not private.is_treating_doctor(p_profile_id) then
    raise exception 'PROFILE_NOT_FOUND' using errcode = 'P0001';
  end if;

  perform private.write_audit_log('READ', 'patient_ehr', p_profile_id::text, p_profile_id);

  v_health := private.build_profile_health(p_profile_id);

  return jsonb_build_object(
    'health', v_health || jsonb_build_object(
      'allergies', (
        select coalesce(jsonb_agg(e.item || jsonb_build_object(
          'ingredient_name', i.name,
          'can_delete', a.source = 'DOCTOR' and a.recorded_by is not distinct from auth.uid()
        ) order by e.ord), '[]'::jsonb)
        from jsonb_array_elements(v_health -> 'allergies') with ordinality as e(item, ord)
        join public.profile_allergies a on a.id = (e.item ->> 'id')::uuid
        left join public.active_ingredients i on i.id = a.ingredient_id
      ),
      'conditions', (
        select coalesce(jsonb_agg(e.item || jsonb_build_object(
          'can_delete', c.source = 'DOCTOR' and c.recorded_by is not distinct from auth.uid()
        ) order by e.ord), '[]'::jsonb)
        from jsonb_array_elements(v_health -> 'conditions') with ordinality as e(item, ord)
        join public.profile_conditions c on c.id = (e.item ->> 'id')::uuid
      ),
      'bmi', round((v_health ->> 'weight_kg')::numeric / (((v_health ->> 'height_cm')::numeric / 100) ^ 2), 1)
    ),
    'current_medications', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'drug_name', i.drug_name_raw,
        'dose_quantity', i.dose_quantity,
        'dose_unit', i.dose_unit,
        'dosage_per_time', i.dosage_per_time,
        'time_slots', array(select left(t.slot::text, 5) from unnest(i.time_slots) with ordinality as t(slot, ord) order by t.ord),
        'meal_relation', i.meal_relation,
        'start_date', p.start_date,
        'end_date', coalesce(p.start_date + i.duration_days - 1, p.end_date),
        'doctor_name', u.full_name,
        'source_type', p.source_type
      ) order by p.signed_at desc nulls last, p.id, i.position), '[]'::jsonb)
      from public.prescriptions p
      join public.prescription_items i on i.prescription_id = p.id
      left join public.doctors d on d.id = p.doctor_id
      left join public.users u on u.id = d.user_id
      where p.profile_id = p_profile_id
        and p.status = 'ACTIVE'
        and p.end_date >= v_today
        and coalesce(p.start_date + i.duration_days - 1, p.end_date) >= v_today
    ),
    'recent_encounters', (
      select coalesce(jsonb_agg(to_jsonb(e) - 'signed_at' order by e.appointment_date desc, e.signed_at desc, e.appointment_id), '[]'::jsonb)
      from (
        select m.appointment_id, a.appointment_date, m.signed_at, s.name as specialty_name, u.full_name as doctor_name,
          m.icd10_code, c.name_vi as icd10_name, m.diagnosis_text, m.doctor_advice
        from public.medical_records m
        join public.appointments a on a.id = m.appointment_id
        join public.doctors d on d.id = m.doctor_id
        join public.users u on u.id = d.user_id
        join public.specialties s on s.id = d.specialty_id
        left join public.icd10_codes c on c.code = m.icd10_code
        where m.profile_id = p_profile_id and m.signed_at is not null
        order by a.appointment_date desc, m.signed_at desc, m.appointment_id
        limit 5
      ) e
    ),
    'abnormal_metrics', (
      select coalesce(jsonb_agg(to_jsonb(x) order by x.performed_at desc, x.test_name, x.code), '[]'::jsonb)
      from (
        select latest.lab_test_id, latest.test_name, latest.metric ->> 'code' as code, latest.metric ->> 'name' as name,
          latest.metric -> 'value' as value, latest.metric ->> 'unit' as unit,
          latest.metric -> 'ref_low' as ref_low, latest.metric -> 'ref_high' as ref_high,
          latest.metric ->> 'flag' as flag, latest.performed_at
        from (
          select distinct on (o.lab_test_id, e.metric ->> 'code') o.lab_test_id, o.test_name, o.performed_at, e.metric
          from public.lab_orders_and_results o
          join public.medical_records m on m.id = o.medical_record_id
          cross join lateral jsonb_array_elements(o.metrics) as e(metric)
          where o.profile_id = p_profile_id and o.status = 'COMPLETED' and m.signed_at is not null
          order by o.lab_test_id, e.metric ->> 'code', o.performed_at desc, o.created_at desc
        ) latest
        where latest.metric ->> 'flag' in ('LOW','HIGH')
        order by latest.performed_at desc, latest.test_name, latest.metric ->> 'code'
        limit 10
      ) x
    )
  );
end;
$$;

revoke execute on function
  private.generate_medication_logs(uuid),
  private.issue_prescription(uuid, uuid, text, text),
  private.lock_issued_prescription(uuid, text),
  private.cancel_issued_prescription(public.prescriptions, text),
  private.create_draft_prescription(public.medical_records, uuid),
  private.insert_prescription_items(uuid, jsonb),
  private.build_profile_health(uuid)
from public, anon, authenticated, service_role;

revoke execute on function
  public.sign_encounter(uuid, text, text),
  public.cancel_prescription(uuid, text),
  public.replace_prescription(uuid, jsonb, text, text, text),
  public.get_patient_ehr(uuid)
from public, anon, service_role;
grant execute on function
  public.sign_encounter(uuid, text, text),
  public.cancel_prescription(uuid, text),
  public.replace_prescription(uuid, jsonb, text, text, text),
  public.get_patient_ehr(uuid)
to authenticated;
