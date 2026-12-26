create view public.appointments_for_doctor with (security_invoker = false) as
select id, booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, queue_number, status, completed_at
from public.appointments
where doctor_id = (select private.current_doctor_id());

revoke all on public.appointments_for_doctor from anon, authenticated, service_role;
grant select on public.appointments_for_doctor to authenticated;

drop policy appointments_select_doctor on public.appointments;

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

  v_row.symptoms_note := null;
  return v_row;
end;
$$;
