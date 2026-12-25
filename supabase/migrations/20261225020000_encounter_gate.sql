drop function public.complete_appointment(uuid);

create or replace function public.send_to_testing(p_id uuid)
returns public.appointments
language plpgsql security definer set search_path = '' as $$
declare
  v_appt public.appointments;
begin
  select * into v_appt from public.appointments where id = p_id for update;
  if not found then
    raise exception 'APPOINTMENT_NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_appt.doctor_id is distinct from private.current_doctor_id() then
    raise exception 'NOT_TREATING_DOCTOR' using errcode = 'P0001';
  end if;
  if v_appt.status = 'IN_CONSULTATION' and not exists (
    select 1
    from public.lab_orders_and_results o
    join public.medical_records m on m.id = o.medical_record_id
    where m.appointment_id = p_id and o.status = 'ORDERED'
  ) then
    raise exception 'NO_PENDING_LAB_ORDER' using errcode = 'P0001';
  end if;

  return private.transition_appointment(p_id, 'TESTING');
end;
$$;

create or replace function public.cancel_appointment(p_id uuid, p_reason text)
returns public.appointments
language plpgsql security definer set search_path = '' as $$
declare
  v_role public.app_role := private.app_role();
  v_appt public.appointments;
  v_now_vn timestamp := now() at time zone 'Asia/Ho_Chi_Minh';
  v_appt_at timestamp;
  v_order_id uuid;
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
    if v_appt.status not in ('CONFIRMED','CHECKED_IN') and not (
      v_role = 'admin'
      and v_appt.status in ('IN_CONSULTATION','TESTING')
      and exists (
        select 1
        from public.doctors d
        join public.users u on u.id = d.user_id
        where d.id = v_appt.doctor_id and not u.is_active
      )
    ) then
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

  v_appt := private.transition_appointment(p_id, 'CANCELLED', p_reason);

  for v_order_id in
    update public.lab_orders_and_results o
    set status = 'CANCELLED', cancelled_reason = p_reason, updated_at = now()
    from public.medical_records m
    where m.appointment_id = p_id and o.medical_record_id = m.id and o.status = 'ORDERED'
    returning o.id
  loop
    perform private.write_audit_log('STATUS_CHANGE', 'lab_orders_and_results', v_order_id::text, v_appt.profile_id, jsonb_build_object('from', 'ORDERED', 'to', 'CANCELLED'));
  end loop;

  return v_appt;
end;
$$;

create function public.prescribe_after_signing(
  p_appointment_id uuid,
  p_items jsonb,
  p_override_reason text default null,
  p_high_signature text default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_appt public.appointments;
  v_record public.medical_records;
  v_items jsonb;
  v_previous_id uuid;
  v_id uuid;
  v_max public.warning_severity;
begin
  select * into v_appt from public.appointments where id = p_appointment_id for update;
  if not found then
    raise exception 'APPOINTMENT_NOT_FOUND' using errcode = 'P0001';
  end if;
  if private.app_role() is distinct from 'doctor' or v_appt.doctor_id is distinct from private.current_doctor_id() then
    raise exception 'NOT_TREATING_DOCTOR' using errcode = 'P0001';
  end if;

  select * into v_record from public.medical_records where appointment_id = p_appointment_id for update;
  if v_record.signed_at is null then
    raise exception 'ENCOUNTER_NOT_SIGNED' using errcode = 'P0001';
  end if;
  if v_record.signed_at <= now() - interval '24 hours' then
    raise exception 'REPLACE_WINDOW_CLOSED' using errcode = 'P0001';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_record.profile_id::text, 2));
  if exists (
    select 1 from public.prescriptions p
    where p.medical_record_id = v_record.id and p.status <> 'CANCELLED'
  ) then
    raise exception 'PRESCRIPTION_ALREADY_ISSUED' using errcode = 'P0001';
  end if;

  v_items := private.normalize_prescription_items(p_items);
  if jsonb_array_length(v_items) = 0 then
    raise exception 'ITEM_INVALID' using errcode = 'P0001';
  end if;

  select p.id into v_previous_id
  from public.prescriptions p
  where p.medical_record_id = v_record.id
    and not exists (select 1 from public.prescriptions n where n.replaces_prescription_id = p.id);

  v_id := private.create_draft_prescription(v_record, v_previous_id);
  perform private.insert_prescription_items(v_id, v_items);
  v_max := private.issue_prescription(v_id, v_record.id, p_override_reason, p_high_signature);

  insert into public.notification_outbox (profile_id, kind, payload)
  values (v_record.profile_id, 'PRESCRIPTION_CHANGED', jsonb_build_object('prescription_id', v_id, 'status', 'ACTIVE'));

  return jsonb_build_object('prescription_id', v_id, 'max_severity', v_max);
end;
$$;

revoke execute on function public.prescribe_after_signing(uuid, jsonb, text, text) from public, anon, service_role;
grant execute on function public.prescribe_after_signing(uuid, jsonb, text, text) to authenticated;
