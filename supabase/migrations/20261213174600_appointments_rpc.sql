create function public.get_available_slots(p_doctor_id uuid, p_from date, p_to date)
returns table (slot_date date, slot_start time, slot_end time, remaining int)
language sql
stable
security definer
set search_path = ''
as $$
  with bounds as (
    select greatest(p_from, (now() at time zone 'Asia/Ho_Chi_Minh')::date) as d_from,
           least(p_to, (now() at time zone 'Asia/Ho_Chi_Minh')::date + 30) as d_to
  ),
  days as (
    select generate_series(d_from, d_to, interval '1 day')::date as d
    from bounds
  ),
  slots as (
    select d.d as slot_date,
           gs::time as slot_start,
           (gs + make_interval(mins => s.slot_duration_minutes))::time as slot_end,
           s.max_patients_per_slot
    from days d
    join public.doctor_schedules s
      on s.doctor_id = p_doctor_id
      and s.is_active
      and s.day_of_week = extract(dow from d.d)::smallint
    cross join lateral generate_series(
      d.d + s.start_time,
      d.d + s.end_time - make_interval(mins => s.slot_duration_minutes),
      make_interval(mins => s.slot_duration_minutes)
    ) as gs
  )
  select sl.slot_date, sl.slot_start, sl.slot_end,
    (sl.max_patients_per_slot - (
      select count(*) from public.appointments a
      where a.doctor_id = p_doctor_id
        and a.appointment_date = sl.slot_date
        and a.slot_start_time = sl.slot_start
        and a.status not in ('CANCELLED','NO_SHOW')
    ))::int as remaining
  from slots sl
  where not exists (
    select 1 from public.doctor_schedule_exceptions e
    where e.doctor_id = p_doctor_id
      and e.exception_date = sl.slot_date
      and (
        (e.start_time is null and e.end_time is null)
        or (sl.slot_start < e.end_time and sl.slot_end > e.start_time)
      )
  )
  and (
    sl.slot_date > (now() at time zone 'Asia/Ho_Chi_Minh')::date
    or sl.slot_start > (now() at time zone 'Asia/Ho_Chi_Minh')::time
  )
  order by sl.slot_date, sl.slot_start;
$$;

create function public.book_appointment(
  p_profile_id uuid,
  p_doctor_id uuid,
  p_date date,
  p_slot_start time,
  p_symptoms_note text default null
) returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role public.app_role := private.app_role();
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_now time := (now() at time zone 'Asia/Ho_Chi_Minh')::time;
  v_sch record;
  v_slot_end time;
  v_count int;
  v_code text;
  v_id uuid;
  v_attempt int := 0;
begin
  if v_role = 'patient' then
    if not private.is_profile_owner(p_profile_id) then
      raise exception 'NOT_PROFILE_OWNER' using errcode = 'P0001';
    end if;
  elsif v_role <> 'receptionist' then
    raise exception 'NOT_ALLOWED' using errcode = 'P0001';
  end if;

  if p_date < v_today or (p_date = v_today and p_slot_start <= v_now) then
    raise exception 'SLOT_IN_PAST' using errcode = 'P0001';
  end if;
  if p_date > v_today + 30 then
    raise exception 'SLOT_TOO_FAR' using errcode = 'P0001';
  end if;

  select s.slot_duration_minutes, s.max_patients_per_slot, s.end_time
  into v_sch
  from public.doctor_schedules s
  where s.doctor_id = p_doctor_id
    and s.is_active
    and s.day_of_week = extract(dow from p_date)::smallint
    and p_slot_start >= s.start_time
    and p_slot_start < s.end_time
    and mod(extract(epoch from (p_slot_start - s.start_time))::int / 60, s.slot_duration_minutes) = 0;
  if not found then
    raise exception 'SLOT_INVALID' using errcode = 'P0001';
  end if;

  v_slot_end := p_slot_start + make_interval(mins => v_sch.slot_duration_minutes);
  if v_slot_end > v_sch.end_time then
    raise exception 'SLOT_INVALID' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.doctor_schedule_exceptions e
    where e.doctor_id = p_doctor_id
      and e.exception_date = p_date
      and (
        (e.start_time is null and e.end_time is null)
        or (p_slot_start < e.end_time and v_slot_end > e.start_time)
      )
  ) then
    raise exception 'SLOT_ON_LEAVE' using errcode = 'P0001';
  end if;

  if not exists (select 1 from public.doctors d where d.id = p_doctor_id and d.is_active) then
    raise exception 'DOCTOR_INACTIVE' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.appointments a
    where a.profile_id = p_profile_id
      and a.doctor_id = p_doctor_id
      and a.appointment_date = p_date
      and a.status not in ('CANCELLED','NO_SHOW')
  ) then
    raise exception 'DUPLICATE_DOCTOR_SAME_DAY' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.appointments a
    where a.profile_id = p_profile_id
      and a.appointment_date = p_date
      and a.slot_start_time = p_slot_start
      and a.status not in ('CANCELLED','NO_SHOW')
  ) then
    raise exception 'DUPLICATE_TIME_SLOT' using errcode = 'P0001';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_doctor_id::text || p_date::text || p_slot_start::text, 0));

  select count(*) into v_count
  from public.appointments a
  where a.doctor_id = p_doctor_id
    and a.appointment_date = p_date
    and a.slot_start_time = p_slot_start
    and a.status not in ('CANCELLED','NO_SHOW');
  if v_count >= v_sch.max_patients_per_slot then
    raise exception 'SLOT_FULL' using errcode = 'P0001';
  end if;

  loop
    v_code := upper(regexp_replace(encode(extensions.gen_random_bytes(6), 'base64'), '[^A-Za-z0-9]', '', 'g'));
    if char_length(v_code) >= 8 then
      v_code := substr(v_code, 1, 8);
      exit when not exists (select 1 from public.appointments where booking_code = v_code);
    end if;
    v_attempt := v_attempt + 1;
    if v_attempt >= 5 then
      raise exception 'BOOKING_CODE_GENERATION_FAILED' using errcode = 'P0001';
    end if;
  end loop;

  insert into public.appointments (booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, symptoms_note, booked_by)
  values (v_code, p_profile_id, p_doctor_id, p_date, p_slot_start, v_slot_end, p_symptoms_note, auth.uid())
  returning id into v_id;

  perform private.write_audit_log('CREATE', 'appointments', v_id::text, p_profile_id);

  return v_code;
end;
$$;

create function private.transition_appointment(p_id uuid, p_to public.appointment_status, p_reason text default null)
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
    ('TESTING','IN_CONSULTATION')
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

create function public.cancel_appointment(p_id uuid, p_reason text)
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
  else
    raise exception 'NOT_ALLOWED' using errcode = 'P0001';
  end if;

  return private.transition_appointment(p_id, 'CANCELLED', p_reason);
end;
$$;

create function public.check_in(p_booking_code text)
returns public.appointments
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role public.app_role := private.app_role();
  v_appt public.appointments;
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_queue int;
begin
  if v_role not in ('receptionist','admin') then
    raise exception 'NOT_ALLOWED' using errcode = 'P0001';
  end if;

  select * into v_appt from public.appointments where booking_code = p_booking_code for update;
  if not found then
    raise exception 'BOOKING_NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_appt.appointment_date <> v_today then
    raise exception 'CHECK_IN_WRONG_DATE' using errcode = 'P0001';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_appt.doctor_id::text || v_appt.appointment_date::text, 1));

  select coalesce(max(queue_number), 0) + 1 into v_queue
  from public.appointments
  where doctor_id = v_appt.doctor_id and appointment_date = v_appt.appointment_date;

  update public.appointments set queue_number = v_queue where id = v_appt.id;

  return private.transition_appointment(v_appt.id, 'CHECKED_IN');
end;
$$;

create function public.call_patient(p_id uuid)
returns public.appointments
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role public.app_role := private.app_role();
  v_doctor_id uuid;
begin
  if v_role = 'doctor' then
    select doctor_id into v_doctor_id from public.appointments where id = p_id;
    if not found then
      raise exception 'APPOINTMENT_NOT_FOUND' using errcode = 'P0001';
    end if;
    if v_doctor_id is distinct from private.current_doctor_id() then
      raise exception 'NOT_TREATING_DOCTOR' using errcode = 'P0001';
    end if;
  elsif v_role not in ('receptionist','admin') then
    raise exception 'NOT_ALLOWED' using errcode = 'P0001';
  end if;

  return private.transition_appointment(p_id, 'IN_CONSULTATION');
end;
$$;

create function public.send_to_testing(p_id uuid)
returns public.appointments
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_doctor_id uuid;
begin
  select doctor_id into v_doctor_id from public.appointments where id = p_id;
  if not found then
    raise exception 'APPOINTMENT_NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_doctor_id is distinct from private.current_doctor_id() then
    raise exception 'NOT_TREATING_DOCTOR' using errcode = 'P0001';
  end if;

  return private.transition_appointment(p_id, 'TESTING');
end;
$$;

create function public.complete_appointment(p_id uuid)
returns public.appointments
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_doctor_id uuid;
begin
  select doctor_id into v_doctor_id from public.appointments where id = p_id;
  if not found then
    raise exception 'APPOINTMENT_NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_doctor_id is distinct from private.current_doctor_id() then
    raise exception 'NOT_TREATING_DOCTOR' using errcode = 'P0001';
  end if;

  return private.transition_appointment(p_id, 'COMPLETED');
end;
$$;

create function public.mark_no_shows() returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  for v_id in
    select id from public.appointments
    where status = 'CONFIRMED'
      and appointment_date < (now() at time zone 'Asia/Ho_Chi_Minh')::date
  loop
    perform private.transition_appointment(v_id, 'NO_SHOW');
  end loop;
end;
$$;

create function public.save_doctor_schedule(
  p_doctor_id uuid,
  p_day_of_week smallint,
  p_start_time time,
  p_end_time time,
  p_slot_duration_minutes smallint,
  p_max_patients_per_slot smallint,
  p_id uuid default null
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_old record;
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  if private.app_role() <> 'admin' then
    raise exception 'NOT_ADMIN' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.doctor_schedules s
    where s.doctor_id = p_doctor_id
      and s.day_of_week = p_day_of_week
      and s.is_active
      and (p_id is null or s.id <> p_id)
      and p_start_time < s.end_time and p_end_time > s.start_time
  ) then
    raise exception 'SCHEDULE_OVERLAP' using errcode = 'P0001';
  end if;

  if p_id is not null then
    select s.day_of_week, s.start_time, s.end_time into v_old
    from public.doctor_schedules s
    where s.id = p_id and s.doctor_id = p_doctor_id
    for update;
    if not found then
      raise exception 'SCHEDULE_NOT_FOUND' using errcode = 'P0001';
    end if;

    if exists (
      select 1 from public.appointments a
      where a.doctor_id = p_doctor_id
        and a.status = 'CONFIRMED'
        and a.appointment_date >= v_today
        and extract(dow from a.appointment_date)::smallint = v_old.day_of_week
        and a.slot_start_time >= v_old.start_time and a.slot_start_time < v_old.end_time
      group by a.appointment_date, a.slot_start_time
      having count(*) > p_max_patients_per_slot
    ) then
      raise exception 'SCHEDULE_MAX_BELOW_BOOKED' using errcode = 'P0001';
    end if;

    if exists (
      select 1 from public.appointments a
      where a.doctor_id = p_doctor_id
        and a.status = 'CONFIRMED'
        and a.appointment_date >= v_today
        and extract(dow from a.appointment_date)::smallint = v_old.day_of_week
        and a.slot_start_time >= v_old.start_time and a.slot_start_time < v_old.end_time
        and (a.slot_start_time < p_start_time or a.slot_end_time > p_end_time)
    ) then
      raise exception 'SCHEDULE_CHANGE_BREAKS_BOOKING' using errcode = 'P0001';
    end if;
  end if;

  if p_id is null then
    insert into public.doctor_schedules (doctor_id, day_of_week, start_time, end_time, slot_duration_minutes, max_patients_per_slot)
    values (p_doctor_id, p_day_of_week, p_start_time, p_end_time, p_slot_duration_minutes, p_max_patients_per_slot)
    returning id into v_id;
    perform private.write_audit_log('CREATE', 'doctor_schedules', v_id::text, null);
  else
    update public.doctor_schedules
    set day_of_week = p_day_of_week,
        start_time = p_start_time,
        end_time = p_end_time,
        slot_duration_minutes = p_slot_duration_minutes,
        max_patients_per_slot = p_max_patients_per_slot,
        updated_at = now()
    where id = p_id
    returning id into v_id;
    perform private.write_audit_log('UPDATE', 'doctor_schedules', v_id::text, null);
  end if;

  return v_id;
end;
$$;

create function public.add_schedule_exception(
  p_doctor_id uuid,
  p_exception_date date,
  p_reason text,
  p_start_time time default null,
  p_end_time time default null,
  p_cancel_confirmed boolean default false
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_appt_id uuid;
begin
  if private.app_role() <> 'admin' then
    raise exception 'NOT_ADMIN' using errcode = 'P0001';
  end if;

  if not p_cancel_confirmed and exists (
    select 1 from public.appointments a
    where a.doctor_id = p_doctor_id
      and a.appointment_date = p_exception_date
      and a.status = 'CONFIRMED'
      and (
        (p_start_time is null and p_end_time is null)
        or (a.slot_start_time < p_end_time and a.slot_end_time > p_start_time)
      )
  ) then
    raise exception 'EXCEPTION_CONFLICTS_WITH_BOOKINGS' using errcode = 'P0001';
  end if;

  insert into public.doctor_schedule_exceptions (doctor_id, exception_date, start_time, end_time, reason, created_by)
  values (p_doctor_id, p_exception_date, p_start_time, p_end_time, p_reason, auth.uid())
  returning id into v_id;
  perform private.write_audit_log('CREATE', 'doctor_schedule_exceptions', v_id::text, null);

  if p_cancel_confirmed then
    for v_appt_id in
      select a.id from public.appointments a
      where a.doctor_id = p_doctor_id
        and a.appointment_date = p_exception_date
        and a.status = 'CONFIRMED'
        and (
          (p_start_time is null and p_end_time is null)
          or (a.slot_start_time < p_end_time and a.slot_end_time > p_start_time)
        )
      for update
    loop
      perform private.transition_appointment(v_appt_id, 'CANCELLED', 'Lịch nghỉ đột xuất của phòng khám');
    end loop;
  end if;

  return v_id;
end;
$$;

create function public.delete_schedule_exception(p_id uuid) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if private.app_role() <> 'admin' then
    raise exception 'NOT_ADMIN' using errcode = 'P0001';
  end if;

  delete from public.doctor_schedule_exceptions where id = p_id;
  if not found then
    raise exception 'EXCEPTION_NOT_FOUND' using errcode = 'P0001';
  end if;
  perform private.write_audit_log('DELETE', 'doctor_schedule_exceptions', p_id::text, null);
end;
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

revoke execute on function private.transition_appointment(uuid, public.appointment_status, text) from public, anon, authenticated, service_role;
revoke execute on function public.mark_no_shows() from public, anon, authenticated, service_role;

revoke execute on function
  public.get_available_slots(uuid, date, date),
  public.book_appointment(uuid, uuid, date, time, text),
  public.cancel_appointment(uuid, text),
  public.check_in(text),
  public.call_patient(uuid),
  public.send_to_testing(uuid),
  public.complete_appointment(uuid),
  public.save_doctor_schedule(uuid, smallint, time, time, smallint, smallint, uuid),
  public.add_schedule_exception(uuid, date, text, time, time, boolean),
  public.delete_schedule_exception(uuid)
from public, anon, service_role;
grant execute on function
  public.get_available_slots(uuid, date, date),
  public.book_appointment(uuid, uuid, date, time, text),
  public.cancel_appointment(uuid, text),
  public.check_in(text),
  public.call_patient(uuid),
  public.send_to_testing(uuid),
  public.complete_appointment(uuid),
  public.save_doctor_schedule(uuid, smallint, time, time, smallint, smallint, uuid),
  public.add_schedule_exception(uuid, date, text, time, time, boolean),
  public.delete_schedule_exception(uuid)
to authenticated;
