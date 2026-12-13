create table public.specialties (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  description text,
  is_active boolean not null default true
);

create table public.doctors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.users (id),
  specialty_id uuid not null references public.specialties (id),
  degree text,
  license_number text unique,
  experience_years smallint not null default 0 check (experience_years >= 0),
  room_number text,
  consultation_fee numeric(12,0) not null default 0 check (consultation_fee >= 0),
  bio text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index doctors_specialty_id_idx on public.doctors (specialty_id);

alter table public.specialties enable row level security;
alter table public.doctors enable row level security;

revoke all on public.specialties, public.doctors from anon, authenticated, service_role;
grant select, insert, update, delete on public.specialties to authenticated;
grant select, insert, update, delete on public.doctors to authenticated;

create policy specialties_select on public.specialties
  for select to authenticated using ((select private.app_role()) is not null);
create policy specialties_admin_insert on public.specialties
  for insert to authenticated with check ((select private.app_role()) = 'admin');
create policy specialties_admin_update on public.specialties
  for update to authenticated using ((select private.app_role()) = 'admin') with check ((select private.app_role()) = 'admin');
create policy specialties_admin_delete on public.specialties
  for delete to authenticated using ((select private.app_role()) = 'admin');

create policy doctors_select on public.doctors
  for select to authenticated using ((select private.app_role()) is not null);
create policy doctors_admin_insert on public.doctors
  for insert to authenticated with check ((select private.app_role()) = 'admin');
create policy doctors_update on public.doctors
  for update to authenticated
  using ((select private.app_role()) = 'admin' or user_id = (select auth.uid()))
  with check ((select private.app_role()) = 'admin' or user_id = (select auth.uid()));
create policy doctors_admin_delete on public.doctors
  for delete to authenticated using ((select private.app_role()) = 'admin');

create function private.guard_doctor_columns() returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user = 'authenticated' and private.app_role() is distinct from 'admin' then
    if (new.user_id, new.specialty_id, new.degree, new.license_number, new.experience_years, new.room_number, new.consultation_fee, new.is_active)
      is distinct from
      (old.user_id, old.specialty_id, old.degree, old.license_number, old.experience_years, old.room_number, old.consultation_fee, old.is_active) then
      raise exception 'FORBIDDEN_COLUMN' using errcode = 'P0001';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;
revoke execute on function private.guard_doctor_columns() from public;

create trigger doctors_guard
before update on public.doctors
for each row execute function private.guard_doctor_columns();

create function private.current_doctor_id() returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.doctors where user_id = auth.uid() and is_active;
$$;
revoke execute on function private.current_doctor_id() from public, anon, service_role;
grant execute on function private.current_doctor_id() to authenticated;

insert into public.specialties (code, name) values
('NOIKHOA','Nội khoa'),
('NGOAIKHOA','Ngoại khoa'),
('NHI','Nhi khoa'),
('SANPHUKHOA','Sản phụ khoa'),
('TAIMUIHONG','Tai mũi họng'),
('DALIEU','Da liễu'),
('RANGHAMMAT','Răng hàm mặt'),
('MAT','Mắt');
