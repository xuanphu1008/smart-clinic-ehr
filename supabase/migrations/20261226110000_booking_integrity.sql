create function private.lock_doctor_calendar(p_doctor_id uuid, p_shared boolean) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_shared then
    perform pg_advisory_xact_lock_shared(hashtextextended(p_doctor_id::text, 3));
  else
    perform pg_advisory_xact_lock(hashtextextended(p_doctor_id::text, 3));
  end if;
end;
$$;
revoke execute on function private.lock_doctor_calendar(uuid, boolean) from public, anon, authenticated, service_role;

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
  elsif v_role is distinct from 'receptionist' then
    raise exception 'NOT_ALLOWED' using errcode = 'P0001';
  end if;

  if p_date < v_today or (p_date = v_today and p_slot_start <= v_now) then
    raise exception 'SLOT_IN_PAST' using errcode = 'P0001';
  end if;
  if p_date > v_today + 30 then
    raise exception 'SLOT_TOO_FAR' using errcode = 'P0001';
  end if;

  perform private.lock_doctor_calendar(p_doctor_id, true);

  select s.slot_duration_minutes, s.max_patients_per_slot, s.end_time
  into v_sch
  from public.doctor_schedules s
  where s.doctor_id = p_doctor_id
    and s.is_active
    and s.day_of_week = extract(dow from p_date)::smallint
    and p_slot_start >= s.start_time
    and p_slot_start < s.end_time
    and mod(extract(epoch from (p_slot_start - s.start_time)), s.slot_duration_minutes * 60) = 0;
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

  perform pg_advisory_xact_lock(hashtextextended(p_profile_id::text, 4));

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
    v_code := upper(regexp_replace(encode(extensions.gen_random_bytes(12), 'base64'), '[^A-Za-z0-9]', '', 'g'));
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

create or replace function public.save_doctor_schedule(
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
  if private.app_role() is distinct from 'admin' then
    raise exception 'NOT_ADMIN' using errcode = 'P0001';
  end if;
  perform private.lock_doctor_calendar(p_doctor_id, false);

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
    select s.day_of_week, s.start_time, s.end_time, s.slot_duration_minutes into v_old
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
        and (
          a.slot_start_time < p_start_time
          or a.slot_end_time > p_end_time
          or v_old.day_of_week <> p_day_of_week
          or v_old.slot_duration_minutes <> p_slot_duration_minutes
          or mod(extract(epoch from (a.slot_start_time - p_start_time)), p_slot_duration_minutes * 60) <> 0
        )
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

create or replace function public.add_schedule_exception(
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
  if private.app_role() is distinct from 'admin' then
    raise exception 'NOT_ADMIN' using errcode = 'P0001';
  end if;
  perform private.lock_doctor_calendar(p_doctor_id, false);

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

create or replace function public.invite_staff(p_email text, p_role public.app_role, p_full_name text) returns uuid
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

  delete from public.staff_invitations i
  where lower(i.email) = v_email and i.consumed_at is null and i.expires_at <= now();

  insert into public.staff_invitations (email, role, full_name, invited_by)
  values (v_email, p_role, v_name, auth.uid())
  returning id into v_id;
  perform private.write_audit_log('CREATE', 'staff_invitations', v_id::text, null);
  return v_id;
end;
$$;

alter policy doctors_update on public.doctors
  using ((select private.app_role()) = 'admin' or id = (select private.current_doctor_id()))
  with check ((select private.app_role()) = 'admin' or id = (select private.current_doctor_id()));
