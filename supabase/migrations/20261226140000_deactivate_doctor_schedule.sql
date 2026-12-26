create function public.deactivate_doctor_schedule(p_id uuid) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_doctor_id uuid;
  v_sch record;
begin
  if private.app_role() is distinct from 'admin' then
    raise exception 'NOT_ADMIN' using errcode = 'P0001';
  end if;

  select s.doctor_id into v_doctor_id from public.doctor_schedules s where s.id = p_id;
  if not found then
    raise exception 'SCHEDULE_NOT_FOUND' using errcode = 'P0001';
  end if;
  perform private.lock_doctor_calendar(v_doctor_id, false);

  select s.day_of_week, s.start_time, s.end_time into v_sch
  from public.doctor_schedules s
  where s.id = p_id and s.is_active
  for update;
  if not found then
    raise exception 'SCHEDULE_NOT_FOUND' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.appointments a
    where a.doctor_id = v_doctor_id
      and a.status = 'CONFIRMED'
      and a.appointment_date >= (now() at time zone 'Asia/Ho_Chi_Minh')::date
      and extract(dow from a.appointment_date)::smallint = v_sch.day_of_week
      and a.slot_start_time >= v_sch.start_time and a.slot_start_time < v_sch.end_time
  ) then
    raise exception 'SCHEDULE_HAS_BOOKINGS' using errcode = 'P0001';
  end if;

  update public.doctor_schedules set is_active = false, updated_at = now() where id = p_id;
  perform private.write_audit_log('UPDATE', 'doctor_schedules', p_id::text, null);
end;
$$;

revoke execute on function public.deactivate_doctor_schedule(uuid) from public, anon, service_role;
grant execute on function public.deactivate_doctor_schedule(uuid) to authenticated;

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
    where s.id = p_id and s.doctor_id = p_doctor_id and s.is_active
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
