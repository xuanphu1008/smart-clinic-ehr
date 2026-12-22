create view public.doctors_directory
with (security_invoker = false) as
select
  d.id, d.user_id,
  u.full_name,
  d.specialty_id,
  s.code as specialty_code,
  s.name as specialty_name,
  d.degree, d.experience_years, d.room_number, d.consultation_fee, d.bio, d.is_active
from public.doctors d
join public.users u on u.id = d.user_id
join public.specialties s on s.id = d.specialty_id
where (select private.app_role()) is not null;
grant select on public.doctors_directory to authenticated;

create function private.guard_appointment_note() returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if char_length(new.symptoms_note) > 500 then
    raise exception 'SYMPTOMS_NOTE_TOO_LONG' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke execute on function private.guard_appointment_note() from public;

create trigger appointments_guard_note
before insert or update of symptoms_note on public.appointments
for each row execute function private.guard_appointment_note();
