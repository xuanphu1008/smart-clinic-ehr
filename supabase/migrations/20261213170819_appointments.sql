create type public.appointment_status as enum ('PENDING','CONFIRMED','CHECKED_IN','IN_CONSULTATION','TESTING','COMPLETED','CANCELLED','NO_SHOW');
create type public.notification_kind as enum ('APPOINTMENT_STATUS','APPOINTMENT_CANCELLED_BY_CLINIC','QUEUE_CALLED');

create table public.doctor_schedules (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid not null references public.doctors (id),
  day_of_week smallint not null check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null check (end_time > start_time),
  slot_duration_minutes smallint not null check (slot_duration_minutes in (15,20,30)),
  max_patients_per_slot smallint not null check (max_patients_per_slot >= 1),
  is_active boolean not null default true,
  updated_at timestamptz not null default now(),
  constraint doctor_schedules_duration_fits check (extract(epoch from (end_time - start_time))::int / 60 % slot_duration_minutes = 0)
);
create index doctor_schedules_doctor_id_idx on public.doctor_schedules (doctor_id);

create table public.doctor_schedule_exceptions (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid not null references public.doctors (id),
  exception_date date not null,
  start_time time,
  end_time time,
  reason text not null,
  created_by uuid references public.users (id),
  created_at timestamptz not null default now(),
  constraint doctor_schedule_exceptions_range check ((start_time is null and end_time is null) or (start_time is not null and end_time is not null and end_time > start_time))
);
create index doctor_schedule_exceptions_doctor_id_idx on public.doctor_schedule_exceptions (doctor_id);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  booking_code text unique not null,
  profile_id uuid not null references public.family_profiles (id),
  doctor_id uuid not null references public.doctors (id),
  appointment_date date not null,
  slot_start_time time not null,
  slot_end_time time not null check (slot_end_time > slot_start_time),
  symptoms_note text,
  queue_number int,
  status public.appointment_status not null default 'CONFIRMED',
  booked_by uuid references public.users (id),
  checked_in_at timestamptz,
  called_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  cancel_reason text,
  cancelled_by uuid references public.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint appointments_cancel_fields check (status <> 'CANCELLED' or (cancel_reason is not null and cancelled_by is not null))
);
create index appointments_doctor_date_slot_idx on public.appointments (doctor_id, appointment_date, slot_start_time) where status not in ('CANCELLED','NO_SHOW');
create index appointments_profile_date_idx on public.appointments (profile_id, appointment_date);
create unique index appointments_queue_number_unique on public.appointments (doctor_id, appointment_date, queue_number) where queue_number is not null;

create table public.notification_outbox (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.family_profiles (id),
  kind public.notification_kind not null,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  attempts int not null default 0,
  last_error text
);
create index notification_outbox_profile_id_idx on public.notification_outbox (profile_id);

alter table public.doctor_schedules enable row level security;
alter table public.doctor_schedule_exceptions enable row level security;
alter table public.appointments enable row level security;
alter table public.notification_outbox enable row level security;

revoke all on public.doctor_schedules, public.doctor_schedule_exceptions, public.appointments, public.notification_outbox from anon, authenticated, service_role;
grant select on public.doctor_schedules, public.doctor_schedule_exceptions to authenticated;
grant select on public.appointments to authenticated;
grant select on public.notification_outbox to authenticated;

create policy doctor_schedules_select on public.doctor_schedules
  for select to authenticated using ((select private.app_role()) is not null);
create policy doctor_schedule_exceptions_select on public.doctor_schedule_exceptions
  for select to authenticated using ((select private.app_role()) is not null);

create policy appointments_select_patient on public.appointments
  for select to authenticated using (private.can_view_profile(profile_id));
create policy appointments_select_doctor on public.appointments
  for select to authenticated using (doctor_id = (select private.current_doctor_id()));

create policy notification_outbox_select_admin on public.notification_outbox
  for select to authenticated using ((select private.app_role()) = 'admin');

create function private.is_treating_doctor(p uuid) returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.appointments a
    where a.profile_id = p
      and a.doctor_id = (select private.current_doctor_id())
      and (
        a.status in ('CONFIRMED','CHECKED_IN','IN_CONSULTATION','TESTING')
        or (a.status = 'COMPLETED' and a.completed_at > now() - interval '24 hours')
      )
  );
$$;
revoke execute on function private.is_treating_doctor(uuid) from public;
grant execute on function private.is_treating_doctor(uuid) to authenticated;

create view public.appointments_for_reception
with (security_invoker = false) as
select
  a.id, a.booking_code, a.profile_id, a.doctor_id, a.appointment_date, a.slot_start_time, a.slot_end_time,
  a.queue_number, a.status, a.booked_by, a.checked_in_at, a.called_at, a.completed_at, a.cancelled_at,
  a.cancel_reason, a.cancelled_by, a.created_at, a.updated_at,
  fp.full_name as profile_full_name,
  u.full_name as doctor_full_name
from public.appointments a
join public.family_profiles fp on fp.id = a.profile_id
join public.doctors d on d.id = a.doctor_id
join public.users u on u.id = d.user_id
where (select private.app_role()) in ('receptionist', 'admin');
grant select on public.appointments_for_reception to authenticated;

create function private.notify_appointment_status() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_kind public.notification_kind;
begin
  if new.status = 'CANCELLED' and (select private.app_role()) in ('receptionist','admin') then
    v_kind := 'APPOINTMENT_CANCELLED_BY_CLINIC';
  elsif new.status in ('CHECKED_IN','IN_CONSULTATION') then
    v_kind := 'QUEUE_CALLED';
  else
    v_kind := 'APPOINTMENT_STATUS';
  end if;

  insert into public.notification_outbox (profile_id, kind, payload)
  values (
    new.profile_id,
    v_kind,
    jsonb_build_object(
      'appointment_id', new.id,
      'booking_code', new.booking_code,
      'status', new.status,
      'queue_number', new.queue_number,
      'slot_start_time', new.slot_start_time
    )
  );
  return new;
end;
$$;
revoke execute on function private.notify_appointment_status() from public;

create trigger appointments_notify
after update of status on public.appointments
for each row
when (old.status is distinct from new.status)
execute function private.notify_appointment_status();
