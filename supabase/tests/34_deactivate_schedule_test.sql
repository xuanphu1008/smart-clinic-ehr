begin;
create extension if not exists pgtap with schema extensions;
select plan(18);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('33333333-3333-3333-3333-333333333333','r@test.local','{}','{"app_role":"receptionist","full_name":"Le Tan R"}'),
('44444444-4444-4444-4444-444444444444','doctor@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D1"}'),
('99999999-9999-9999-9999-999999999999','doctor2@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D2"}'),
('55555555-5555-5555-5555-555555555555','e@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E"}');
insert into public.doctors (id, user_id, specialty_id, license_number, is_active) values
('77777777-7777-7777-7777-777777777777','44444444-4444-4444-4444-444444444444',(select id from public.specialties where code='NOIKHOA'),'LIC-OFF-D1',true),
('88888888-8888-8888-8888-888888888888','99999999-9999-9999-9999-999999999999',(select id from public.specialties where code='NHI'),'LIC-OFF-D2',true);
select set_config('test.p',(select id::text from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111' and relationship='self'),true);
select set_config('test.today',((now() at time zone 'Asia/Ho_Chi_Minh')::date)::text,true);
select set_config('test.next',((now() at time zone 'Asia/Ho_Chi_Minh')::date + 7)::text,true);
select set_config('test.dow',extract(dow from current_setting('test.today')::date)::int::text,true);
insert into public.doctor_schedules (id, doctor_id, day_of_week, start_time, end_time, slot_duration_minutes, max_patients_per_slot) values
('51000000-0000-0000-0000-000000000001','77777777-7777-7777-7777-777777777777',current_setting('test.dow')::smallint,'08:00','10:00',30,1),
('51000000-0000-0000-0000-000000000002','77777777-7777-7777-7777-777777777777',current_setting('test.dow')::smallint,'10:00','12:00',30,1);
insert into public.appointments (id, booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status)
select v.id::uuid, v.code, current_setting('test.p')::uuid, v.doctor::uuid, current_setting('test.today')::date + v.days, v.s::time, v.s::time + interval '30 minutes', v.st::public.appointment_status
from (values
  ('b0000000-0000-0000-0000-000000000001','OFF00001','77777777-7777-7777-7777-777777777777',0,'08:00','CONFIRMED'),
  ('b0000000-0000-0000-0000-000000000002','OFF00002','77777777-7777-7777-7777-777777777777',7,'09:30','CONFIRMED'),
  ('b0000000-0000-0000-0000-000000000003','OFF00003','77777777-7777-7777-7777-777777777777',-7,'08:00','CONFIRMED'),
  ('b0000000-0000-0000-0000-000000000004','OFF00004','77777777-7777-7777-7777-777777777777',7,'08:30','NO_SHOW'),
  ('b0000000-0000-0000-0000-000000000005','OFF00005','77777777-7777-7777-7777-777777777777',7,'10:00','CONFIRMED'),
  ('b0000000-0000-0000-0000-000000000006','OFF00006','77777777-7777-7777-7777-777777777777',8,'08:00','CONFIRMED'),
  ('b0000000-0000-0000-0000-000000000007','OFF00007','88888888-8888-8888-8888-888888888888',7,'08:00','CONFIRMED')
) v(id, code, doctor, days, s, st);
create temp table off (q text);
insert into off values ($$select public.deactivate_doctor_schedule('51000000-0000-0000-0000-000000000001')$$);
grant select on off to authenticated, anon;

set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select throws_ok((select q from off), 'P0001', 'NOT_ADMIN', 'receptionist is refused');
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select throws_ok((select q from off), 'P0001', 'NOT_ADMIN', 'doctor is refused');
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select throws_ok((select q from off), 'P0001', 'NOT_ADMIN', 'patient is refused');
reset role;
set local role anon;
select throws_ok((select q from off), '42501', null, 'anonymous is refused');
reset role;

set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
set local role authenticated;
select throws_ok((select q from off), 'P0001', 'SCHEDULE_HAS_BOOKINGS', 'refused: confirmed booking today and in the future');
reset role;
update public.appointments set status = 'CANCELLED', cancel_reason = 'x', cancelled_by = '55555555-5555-5555-5555-555555555555' where booking_code = 'OFF00002';
set local role authenticated;
select throws_ok((select q from off), 'P0001', 'SCHEDULE_HAS_BOOKINGS', 'refused: confirmed booking today');
reset role;
update public.appointments set status = 'NO_SHOW' where booking_code = 'OFF00001';
update public.appointments set status = 'CONFIRMED', cancel_reason = null, cancelled_by = null where booking_code = 'OFF00002';
set local role authenticated;
select throws_ok((select q from off), 'P0001', 'SCHEDULE_HAS_BOOKINGS', 'refused: confirmed booking in the future');
reset role;
update public.appointments set status = 'CANCELLED', cancel_reason = 'x', cancelled_by = '55555555-5555-5555-5555-555555555555' where booking_code = 'OFF00002';
set local role authenticated;
select lives_ok((select q from off), 'allowed: only cancelled, missed, past, or other shift, day and doctor');
select throws_ok((select q from off), 'P0001', 'SCHEDULE_NOT_FOUND', 'second call');
select throws_ok($$select public.deactivate_doctor_schedule(gen_random_uuid())$$, 'P0001', 'SCHEDULE_NOT_FOUND', 'unknown id');
select is((select count(*)::int from public.get_available_slots('77777777-7777-7777-7777-777777777777', current_setting('test.next')::date, current_setting('test.next')::date) where slot_start < '10:00'), 0, 'no slots are offered');
select ok((select count(*) from public.get_available_slots('77777777-7777-7777-7777-777777777777', current_setting('test.next')::date, current_setting('test.next')::date)) > 0, 'the other shift still offers slots');
select throws_ok(format($$select public.save_doctor_schedule('77777777-7777-7777-7777-777777777777', %s::smallint, '08:00', '10:00', 30::smallint, 2::smallint, '51000000-0000-0000-0000-000000000001')$$, current_setting('test.dow')), 'P0001', 'SCHEDULE_NOT_FOUND', 'a switched-off shift cannot be edited');

set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select throws_ok(format($$select public.book_appointment(%L, '77777777-7777-7777-7777-777777777777', %L::date, '08:00')$$, current_setting('test.p'), current_setting('test.next')), 'P0001', 'SLOT_INVALID', 'booking into it is refused');
reset role;

select is((select is_active from public.doctor_schedules where id='51000000-0000-0000-0000-000000000001'), false, 'the row is kept and inactive');
select is((select count(*)::int from public.audit_logs where action='UPDATE' and entity='doctor_schedules' and entity_id='51000000-0000-0000-0000-000000000001' and actor_user_id='55555555-5555-5555-5555-555555555555'), 1, 'audit row written');
select is((select count(*)::int from public.appointments where booking_code like 'OFF%' and status='CONFIRMED'), 4, 'other bookings untouched');

set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
set local role authenticated;
select lives_ok(format($$select public.save_doctor_schedule('77777777-7777-7777-7777-777777777777', %s::smallint, '08:00', '10:00', 30::smallint, 1::smallint)$$, current_setting('test.dow')), 'a new shift at the same time can be added');
reset role;

select * from finish();
rollback;
