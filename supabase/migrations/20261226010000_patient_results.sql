alter table public.prescriptions
  add column verify_token text not null default rtrim(translate(encode(extensions.gen_random_bytes(32), 'base64'), '+/', '-_'), '=');

create function private.build_visit_detail(p_record public.medical_records) returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_appt public.appointments;
  v_weight numeric;
  v_height numeric;
begin
  select * into v_appt from public.appointments where id = p_record.appointment_id;
  v_weight := (p_record.vital_signs ->> 'weight_kg')::numeric;
  v_height := (p_record.vital_signs ->> 'height_cm')::numeric / 100;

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
      where f.id = p_record.profile_id
    ),
    'doctor', (
      select jsonb_build_object('full_name', u.full_name, 'degree', d.degree, 'specialty_name', s.name)
      from public.doctors d
      join public.users u on u.id = d.user_id
      join public.specialties s on s.id = d.specialty_id
      where d.id = p_record.doctor_id
    ),
    'record', jsonb_build_object(
      'id', p_record.id,
      'vital_signs', p_record.vital_signs,
      'bmi', round(v_weight / (v_height * v_height), 1),
      'subjective_symptoms', p_record.subjective_symptoms,
      'objective_findings', p_record.objective_findings,
      'icd10_code', p_record.icd10_code,
      'icd10_name', (select i.name_vi from public.icd10_codes i where i.code = p_record.icd10_code),
      'secondary_icd10', (
        select coalesce(jsonb_agg(jsonb_build_object('code', i.code, 'name_vi', i.name_vi) order by u.ord), '[]'::jsonb)
        from unnest(p_record.secondary_icd10_codes) with ordinality as u(code, ord)
        join public.icd10_codes i on i.code = u.code
      ),
      'diagnosis_text', p_record.diagnosis_text,
      'doctor_advice', p_record.doctor_advice,
      're_exam_date', p_record.re_exam_date,
      'signed_at', p_record.signed_at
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
      where o.medical_record_id = p_record.id
    ),
    'prescription', (
      select jsonb_build_object(
        'id', p.id,
        'prescription_code', p.prescription_code,
        'status', p.status,
        'signed_at', p.signed_at,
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
      where p.medical_record_id = p_record.id and p.status <> 'CANCELLED'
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
      where p.medical_record_id = p_record.id and p.status = 'CANCELLED'
    )
  );
end;
$$;

create function private.build_current_medications(p_profile_id uuid) returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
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
    and p.end_date >= (now() at time zone 'Asia/Ho_Chi_Minh')::date
    and coalesce(p.start_date + i.duration_days - 1, p.end_date) >= (now() at time zone 'Asia/Ho_Chi_Minh')::date;
$$;

create function private.public_lookup_blocked(p_ip_hash text) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('public_lookup:' || p_ip_hash, 0));
  return (
    select count(*) from public.audit_logs a
    where a.actor_user_id is null
      and a.action = 'SHARE_VIEW'
      and a.occurred_at > now() - interval '15 minutes'
      and a.entity_id is null
      and a.metadata @> jsonb_build_object('result', 'DENIED', 'ip_hash', p_ip_hash)
  ) >= 10;
end;
$$;

create or replace function public.get_encounter(p_appointment_id uuid) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_appt public.appointments;
  v_record public.medical_records;
  v_detail jsonb;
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

  v_detail := private.build_visit_detail(v_record);
  return v_detail || jsonb_build_object('prescription', (
    select v_detail -> 'prescription' || jsonb_build_object(
      'override_warning_reason', p.override_warning_reason,
      'max_warning_severity', p.max_warning_severity,
      'safety_check_result', p.safety_check_result
    )
    from public.prescriptions p
    where p.id = (v_detail #>> '{prescription,id}')::uuid
  ));
end;
$$;

create or replace function public.get_patient_ehr(p_profile_id uuid) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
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
    'current_medications', private.build_current_medications(p_profile_id),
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

create or replace function public.view_shared_profile(p_token_hash text, p_ip_hash text) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ip_hash text := coalesce(regexp_replace(p_ip_hash, '^\s+|\s+$', '', 'g'), '');
  v_link record;
  v_dead record;
begin
  if private.public_lookup_blocked(v_ip_hash) then
    return jsonb_build_object('status', 'RATE_LIMITED');
  end if;

  update public.profile_share_links l
  set view_count = l.view_count + 1,
      last_viewed_at = now()
  from public.family_profiles f
  join public.users u on u.id = f.owner_user_id
  where l.token_hash = p_token_hash
    and v_ip_hash <> ''
    and l.revoked_at is null
    and l.expires_at > clock_timestamp()
    and f.id = l.profile_id
    and f.deleted_at is null
    and u.is_active
    and u.role = 'patient'
  returning l.id, l.profile_id, l.expires_at, f.full_name, extract(year from f.date_of_birth)::int as birth_year
  into v_link;
  if not found then
    select l.id, l.profile_id into v_dead
    from public.profile_share_links l
    where l.token_hash = p_token_hash and v_ip_hash <> '';
    perform private.write_audit_log('SHARE_VIEW', 'profile_share_links', v_dead.id::text, v_dead.profile_id, jsonb_build_object('result', 'DENIED', 'ip_hash', v_ip_hash));
    return jsonb_build_object('status', 'INVALID');
  end if;

  perform private.write_audit_log('SHARE_VIEW', 'profile_share_links', v_link.id::text, v_link.profile_id, jsonb_build_object('result', 'OK', 'ip_hash', v_ip_hash));

  return jsonb_build_object(
    'status', 'OK',
    'expires_at', v_link.expires_at,
    'profile', jsonb_build_object(
      'full_name', v_link.full_name,
      'birth_year', v_link.birth_year,
      'blood_type', coalesce((select h.blood_type from public.profile_health_info h where h.profile_id = v_link.profile_id), 'UNKNOWN'),
      'allergies', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'allergen_text', a.allergen_text,
          'reaction', a.reaction,
          'severity', a.severity,
          'source', a.source,
          'ingredient_name', (select i.name from public.active_ingredients i where i.id = a.ingredient_id)
        ) order by a.created_at, a.id), '[]'::jsonb)
        from public.profile_allergies a
        where a.profile_id = v_link.profile_id and a.deleted_at is null
      ),
      'conditions', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'condition_text', c.condition_text,
          'icd10_code', c.icd10_code,
          'source', c.source
        ) order by c.created_at, c.id), '[]'::jsonb)
        from public.profile_conditions c
        where c.profile_id = v_link.profile_id and c.deleted_at is null
      ),
      'medications', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'drug_name', m.item -> 'drug_name',
          'dose_quantity', m.item -> 'dose_quantity',
          'dose_unit', m.item -> 'dose_unit',
          'dosage_per_time', m.item -> 'dosage_per_time',
          'time_slots', m.item -> 'time_slots',
          'end_date', m.item -> 'end_date'
        ) order by m.ord), '[]'::jsonb)
        from jsonb_array_elements(private.build_current_medications(v_link.profile_id)) with ordinality as m(item, ord)
      )
    )
  );
end;
$$;

create or replace function private.can_read_medical_file(p_name text) returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_name is null or p_name !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/labs/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[^/]+$' then
    return false;
  end if;
  return exists (
    select 1
    from public.lab_orders_and_results o
    join public.medical_records m on m.id = o.medical_record_id
    where o.id = split_part(p_name, '/', 3)::uuid
      and o.profile_id = split_part(p_name, '/', 1)::uuid
      and (
        m.doctor_id = private.current_doctor_id()
        or (
          m.signed_at is not null
          and o.status = 'COMPLETED'
          and o.attachment_path = p_name
          and private.can_view_profile(o.profile_id)
        )
      )
  );
end;
$$;

create function public.get_visit_result(p_appointment_id uuid) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_record public.medical_records;
  v_detail jsonb;
begin
  select * into v_record
  from public.medical_records m
  where m.appointment_id = p_appointment_id
    and m.signed_at is not null
    and private.can_view_profile(m.profile_id);
  if not found then
    raise exception 'ENCOUNTER_NOT_FOUND' using errcode = 'P0001';
  end if;

  perform private.write_audit_log('READ', 'medical_records', v_record.id::text, v_record.profile_id);

  v_detail := private.build_visit_detail(v_record);
  return v_detail || jsonb_build_object('prescription', (
    select v_detail -> 'prescription' || jsonb_build_object('verify_token', p.verify_token)
    from public.prescriptions p
    where p.id = (v_detail #>> '{prescription,id}')::uuid
  ));
end;
$$;

create function public.get_medical_timeline(p_profile_id uuid) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if private.can_view_profile(p_profile_id) is not true then
    raise exception 'PROFILE_NOT_FOUND' using errcode = 'P0001';
  end if;

  perform private.write_audit_log('READ', 'medical_timeline', p_profile_id::text, p_profile_id);

  return jsonb_build_object(
    'current_medications', private.build_current_medications(p_profile_id),
    'visits', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'kind', 'VISIT',
        'appointment_id', m.appointment_id,
        'appointment_date', a.appointment_date,
        'doctor_name', u.full_name,
        'specialty_name', s.name,
        'icd10_code', m.icd10_code,
        'icd10_name', c.name_vi,
        'diagnosis_text', m.diagnosis_text,
        'lab_tests', array(
          select o.test_name
          from public.lab_orders_and_results o
          where o.medical_record_id = m.id and o.status = 'COMPLETED'
          order by o.created_at, o.id
        ),
        'prescription_code', (
          select p.prescription_code
          from public.prescriptions p
          where p.medical_record_id = m.id and p.status in ('ACTIVE','COMPLETED')
        )
      ) order by a.appointment_date desc, m.signed_at desc, m.appointment_id), '[]'::jsonb)
      from public.medical_records m
      join public.appointments a on a.id = m.appointment_id
      join public.doctors d on d.id = m.doctor_id
      join public.users u on u.id = d.user_id
      join public.specialties s on s.id = d.specialty_id
      left join public.icd10_codes c on c.code = m.icd10_code
      where m.profile_id = p_profile_id and m.signed_at is not null
    )
  );
end;
$$;

create function public.export_prescription(p_prescription_id uuid) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_prescription public.prescriptions;
  v_record public.medical_records;
  v_detail jsonb;
begin
  select * into v_prescription
  from public.prescriptions p
  where p.id = p_prescription_id
    and p.source_type = 'E_PRESCRIPTION'
    and p.status <> 'DRAFT'
    and (private.can_view_profile(p.profile_id) or p.doctor_id = private.current_doctor_id());
  if not found then
    raise exception 'PRESCRIPTION_NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_prescription.status = 'CANCELLED' then
    raise exception 'PRESCRIPTION_NOT_ACTIVE' using errcode = 'P0001';
  end if;
  select * into v_record from public.medical_records where id = v_prescription.medical_record_id;

  perform private.write_audit_log('EXPORT', 'prescriptions', v_prescription.id::text, v_prescription.profile_id);

  v_detail := private.build_visit_detail(v_record);
  return jsonb_build_object(
    'profile', (
      select jsonb_build_object('full_name', f.full_name, 'birth_year', extract(year from f.date_of_birth)::int, 'gender', f.gender)
      from public.family_profiles f
      where f.id = v_prescription.profile_id
    ),
    'doctor', v_detail -> 'doctor',
    'record', (
      select jsonb_object_agg(e.key, e.value)
      from jsonb_each(v_detail -> 'record') e
      where e.key in ('icd10_code','icd10_name','secondary_icd10','diagnosis_text','doctor_advice','re_exam_date')
    ),
    'prescription', v_detail -> 'prescription' || jsonb_build_object('verify_token', v_prescription.verify_token)
  );
end;
$$;

create function public.lookup_prescription(p_code text, p_token text, p_ip_hash text) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ip_hash text := coalesce(regexp_replace(p_ip_hash, '^\s+|\s+$', '', 'g'), '');
  v_prescription public.prescriptions;
  v_profile public.family_profiles;
  v_readable boolean;
begin
  if private.public_lookup_blocked(v_ip_hash) then
    return jsonb_build_object('status', 'RATE_LIMITED');
  end if;

  select * into v_prescription
  from public.prescriptions p
  where p.prescription_code = p_code and p.verify_token = p_token and v_ip_hash <> '';
  select * into v_profile from public.family_profiles where id = v_prescription.profile_id;
  v_readable := v_prescription.status <> 'DRAFT'
    and v_profile.deleted_at is null
    and (
      v_profile.owner_user_id is null
      or exists (select 1 from public.users u where u.id = v_profile.owner_user_id and u.is_active and u.role = 'patient')
    );

  perform private.write_audit_log('SHARE_VIEW', 'prescriptions', v_prescription.id::text, v_prescription.profile_id,
    jsonb_build_object('result', case when v_readable then 'OK' else 'DENIED' end, 'ip_hash', v_ip_hash));
  if v_readable is not true then
    return jsonb_build_object('status', 'INVALID');
  end if;

  return jsonb_build_object('status', 'OK', 'prescription', jsonb_build_object(
    'status', case
      when v_prescription.status = 'CANCELLED' then 'CANCELLED'
      when v_prescription.end_date < (now() at time zone 'Asia/Ho_Chi_Minh')::date then 'EXPIRED'
      else 'VALID'
    end,
    'issued_on', (v_prescription.signed_at at time zone 'Asia/Ho_Chi_Minh')::date,
    'doctor_name', (
      select u.full_name
      from public.doctors d
      join public.users u on u.id = d.user_id
      where d.id = v_prescription.doctor_id
    ),
    'patient_initials', (
      select string_agg(upper(left(w.word, 1)) || '.', '' order by w.ord)
      from regexp_split_to_table(btrim(v_profile.full_name), '\s+') with ordinality as w(word, ord)
    ),
    'birth_year', extract(year from v_profile.date_of_birth)::int,
    'items', (
      select jsonb_agg(jsonb_build_object(
        'drug_name', i.drug_name_raw,
        'total_quantity', i.total_quantity,
        'unit', i.dose_unit
      ) order by i.position)
      from public.prescription_items i
      where i.prescription_id = v_prescription.id
    )
  ));
end;
$$;

revoke execute on function
  private.build_visit_detail(public.medical_records),
  private.build_current_medications(uuid),
  private.public_lookup_blocked(text),
  public.get_visit_result(uuid),
  public.get_medical_timeline(uuid),
  public.export_prescription(uuid),
  public.lookup_prescription(text, text, text)
from public, anon, authenticated, service_role;
grant execute on function
  public.get_visit_result(uuid),
  public.get_medical_timeline(uuid),
  public.export_prescription(uuid)
to authenticated;
grant execute on function public.lookup_prescription(text, text, text) to service_role;
