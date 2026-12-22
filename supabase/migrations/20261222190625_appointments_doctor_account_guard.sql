create or replace function public.book_appointment(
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

  if not exists (
    select 1 from public.doctors d
    join public.users u on u.id = d.user_id
    where d.id = p_doctor_id and d.is_active and u.is_active
  ) then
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
