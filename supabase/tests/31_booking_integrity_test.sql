begin;
create extension if not exists pgtap with schema extensions;
select plan(18);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('22222222-2222-2222-2222-222222222222','b@test.local','{"full_name":"Nguoi Dung B","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('44444444-4444-4444-4444-444444444444','d1@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D1"}'),
('55555555-5555-5555-5555-555555555555','e@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E"}');
insert into public.doctors (id, user_id, specialty_id, license_number, is_active) values
('77777777-7777-7777-7777-777777777777','44444444-4444-4444-4444-444444444444',(select id from public.specialties where code='NOIKHOA'),'LIC-BI-D1',true);
insert into public.staff_invitations (email, role, full_name, invited_by, expires_at) values
('het.han@test.local','receptionist','Het Han','55555555-5555-5555-5555-555555555555', now() - interval '1 day');

create function pg_temp.as_user(p_sub text, p_role text) returns void language sql as $$
  select set_config('request.jwt.claims', jsonb_build_object('sub', p_sub, 'role', 'authenticated', 'user_role', p_role)::text, true);
$$;
create function pg_temp.tomorrow() returns date language sql as $$ select (now() at time zone 'Asia/Ho_Chi_Minh')::date + 1 $$;
create function pg_temp.dow() returns smallint language sql as $$ select extract(dow from pg_temp.tomorrow())::smallint $$;
create function pg_temp.self(p_owner uuid) returns uuid language sql security definer as $$ select id from public.family_profiles where owner_user_id = p_owner and relationship = 'self' $$;
create function pg_temp.book(p_owner uuid, p_start time) returns text language sql as $$
  select public.book_appointment(pg_temp.self(p_owner), '77777777-7777-7777-7777-777777777777', pg_temp.tomorrow(), p_start, null)
$$;
create function pg_temp.shift(p_dow smallint, p_from time, p_to time, p_minutes int, p_max int default 1) returns uuid language sql as $$
  select public.save_doctor_schedule('77777777-7777-7777-7777-777777777777', p_dow, p_from, p_to, p_minutes::smallint, p_max::smallint, nullif(current_setting('test.shift', true), '')::uuid)
$$;

set local role authenticated;
select pg_temp.as_user('55555555-5555-5555-5555-555555555555','admin');
select set_config('test.shift', pg_temp.shift(pg_temp.dow(), '08:00', '12:00', 20)::text, true);
select pg_temp.as_user('11111111-1111-1111-1111-111111111111','patient');
select lives_ok($$select pg_temp.book('11111111-1111-1111-1111-111111111111','08:00')$$, 'slot: first booking');
select pg_temp.as_user('22222222-2222-2222-2222-222222222222','patient');
select throws_ok(format('select pg_temp.book(''22222222-2222-2222-2222-222222222222'',%L)', t), 'P0001', 'SLOT_INVALID', 'slot: refuses ' || t)
from unnest(array['08:00:01','08:00:30','08:00:59.4','08:00:00.5','08:10']) t;
select throws_ok($$select pg_temp.book('22222222-2222-2222-2222-222222222222','08:00')$$, 'P0001', 'SLOT_FULL', 'slot: still full');
select lives_ok($$select pg_temp.book('22222222-2222-2222-2222-222222222222','08:20')$$, 'slot: next slot works');

select pg_temp.as_user('55555555-5555-5555-5555-555555555555','admin');
select throws_ok($$select pg_temp.shift(((pg_temp.dow() + 1) % 7)::smallint, '08:00', '12:00', 20)$$, 'P0001', 'SCHEDULE_CHANGE_BREAKS_BOOKING', 'shift: weekday with bookings cannot move');
select throws_ok($$select pg_temp.shift(pg_temp.dow(), '08:00', '12:00', 30)$$, 'P0001', 'SCHEDULE_CHANGE_BREAKS_BOOKING', 'shift: slot length with bookings cannot change');
select throws_ok($$select pg_temp.shift(pg_temp.dow(), '07:50', '12:00', 20)$$, 'P0001', 'SCHEDULE_CHANGE_BREAKS_BOOKING', 'shift: bookings must stay on the grid');
select lives_ok($$select pg_temp.shift(pg_temp.dow(), '07:40', '13:00', 20, 2)$$, 'shift: widening on the same grid works');
select is((select count(*)::int from public.doctor_schedules where slot_duration_minutes = 20 and max_patients_per_slot = 2), 1, 'shift: only the last change was saved');

select lives_ok($$select public.invite_staff('het.han@test.local','receptionist','Het Han Moi')$$, 'invite: an expired invitation can be sent again');
select is((select count(*)::int from public.staff_invitations where email = 'het.han@test.local'), 1, 'invite: the expired one is replaced');
select throws_ok($$select public.invite_staff('het.han@test.local','receptionist','Lan Hai')$$, 'P0001', 'INVITATION_ALREADY_SENT', 'invite: a live one still blocks');

select pg_temp.as_user('44444444-4444-4444-4444-444444444444','doctor');
select results_eq($$update public.doctors set bio = 'Con lam' where id = '77777777-7777-7777-7777-777777777777' returning bio$$, array['Con lam'], 'bio: a working doctor edits it');
reset role;
update public.users set role = 'receptionist' where id = '44444444-4444-4444-4444-444444444444';
set local role authenticated;
select pg_temp.as_user('44444444-4444-4444-4444-444444444444','receptionist');
select is_empty($$update public.doctors set bio = 'Da nghi' where id = '77777777-7777-7777-7777-777777777777' returning 1$$, 'bio: a former doctor cannot');
reset role;

select * from finish();
rollback;
