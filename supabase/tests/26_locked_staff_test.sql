begin;
create extension if not exists pgtap with schema extensions;
select plan(33);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('33333333-3333-3333-3333-333333333333','r@test.local','{}','{"app_role":"receptionist","full_name":"Le Tan R"}'),
('44444444-4444-4444-4444-444444444444','d@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D"}'),
('55555555-5555-5555-5555-555555555555','e@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E"}'),
('66666666-6666-6666-6666-666666666666','r2@test.local','{}','{"app_role":"receptionist","full_name":"Le Tan R2"}');
insert into public.doctors (id, user_id, specialty_id, license_number, is_active) values
('77777777-7777-7777-7777-777777777777','44444444-4444-4444-4444-444444444444',(select id from public.specialties where code='NOIKHOA'),'LIC-LOCK-01',true);
insert into public.doctor_schedules (doctor_id, day_of_week, start_time, end_time, slot_duration_minutes, max_patients_per_slot)
select '77777777-7777-7777-7777-777777777777', d, '08:00', '12:00', 30, 5 from generate_series(0,6) d;
insert into public.doctor_schedule_exceptions (id, doctor_id, exception_date, reason) values
('eeeeeeee-0000-0000-0000-000000000001','77777777-7777-7777-7777-777777777777',(now() at time zone 'Asia/Ho_Chi_Minh')::date + 20,'Nghi');
insert into public.family_profiles (id, owner_user_id, full_name, date_of_birth, gender, relationship, phone) values
('fa111111-1111-1111-1111-111111111111',null,'Khach Mot','1985-05-05','MALE','other','0900000001'),
('fa222222-2222-2222-2222-222222222222',null,'Khach Hai','1985-05-05','MALE','other','0900000002');
insert into public.appointments (id, booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status) values
('aa000000-0000-0000-0000-000000000001','LOCK0001','fa111111-1111-1111-1111-111111111111','77777777-7777-7777-7777-777777777777',(now() at time zone 'Asia/Ho_Chi_Minh')::date,'08:00','08:30','CONFIRMED'),
('aa000000-0000-0000-0000-000000000002','LOCK0002','fa222222-2222-2222-2222-222222222222','77777777-7777-7777-7777-777777777777',(now() at time zone 'Asia/Ho_Chi_Minh')::date,'08:30','09:00','IN_CONSULTATION');

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select is(private.current_doctor_id(), '77777777-7777-7777-7777-777777777777'::uuid, 'active doctor resolves to the doctor row');
select lives_ok($$select public.get_profile_health('fa222222-2222-2222-2222-222222222222')$$, 'active treating doctor reads health data');
reset role;

update public.users set is_active = false where id in ('33333333-3333-3333-3333-333333333333','44444444-4444-4444-4444-444444444444','55555555-5555-5555-5555-555555555555');
update public.users set role = 'patient' where id = '66666666-6666-6666-6666-666666666666';
select set_config('test.logs', (select count(*)::text from public.audit_logs), true);

set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select throws_ok($$select public.check_in('LOCK0001')$$, 'P0001', 'NOT_ALLOWED', 'locked receptionist cannot check in');
select throws_ok($$select public.book_appointment('fa111111-1111-1111-1111-111111111111','77777777-7777-7777-7777-777777777777',(now() at time zone 'Asia/Ho_Chi_Minh')::date + 1,'09:00')$$, 'P0001', 'NOT_ALLOWED', 'locked receptionist cannot book');
select throws_ok($$select public.call_patient('aa000000-0000-0000-0000-000000000001')$$, 'P0001', 'NOT_ALLOWED', 'locked receptionist cannot call a patient');
select throws_ok($$select public.cancel_appointment('aa000000-0000-0000-0000-000000000001','x')$$, 'P0001', 'NOT_ALLOWED', 'locked receptionist cannot cancel');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated","user_role":"receptionist"}';
select throws_ok($$select public.check_in('LOCK0001')$$, 'P0001', 'NOT_ALLOWED', 'demoted receptionist cannot check in with the old claim');
select throws_ok($$select public.book_appointment('fa111111-1111-1111-1111-111111111111','77777777-7777-7777-7777-777777777777',(now() at time zone 'Asia/Ho_Chi_Minh')::date + 1,'09:00')$$, 'P0001', 'NOT_ALLOWED', 'demoted receptionist cannot book with the old claim');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select throws_ok($$select public.save_doctor_schedule('77777777-7777-7777-7777-777777777777',1::smallint,'13:00','17:00',30::smallint,1::smallint)$$, 'P0001', 'NOT_ADMIN', 'locked admin cannot save a schedule');
select throws_ok($$select public.add_schedule_exception('77777777-7777-7777-7777-777777777777',(now() at time zone 'Asia/Ho_Chi_Minh')::date,'x',null,null,true)$$, 'P0001', 'NOT_ADMIN', 'locked admin cannot add leave and cancel bookings');
select throws_ok($$select public.delete_schedule_exception('eeeeeeee-0000-0000-0000-000000000001')$$, 'P0001', 'NOT_ADMIN', 'locked admin cannot delete leave');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select is(private.current_doctor_id(), null, 'locked doctor resolves to no doctor');
select throws_ok($$select public.get_profile_health('fa222222-2222-2222-2222-222222222222')$$, 'P0001', 'PROFILE_NOT_FOUND', 'locked doctor reads no health data');
select is_empty($$select id from public.family_profiles$$, 'locked doctor reads no profiles');
select is_empty($$select id from public.appointments_for_doctor$$, 'locked doctor reads no appointments');
select throws_ok($$select public.send_to_testing('aa000000-0000-0000-0000-000000000002')$$, 'P0001', 'NOT_TREATING_DOCTOR', 'locked doctor cannot send to testing');
select throws_ok($$select public.prescribe_after_signing('aa000000-0000-0000-0000-000000000002','[]')$$, 'P0001', 'NOT_TREATING_DOCTOR', 'locked doctor cannot prescribe');
select throws_ok($$select public.get_encounter('aa000000-0000-0000-0000-000000000002')$$, 'P0001', 'NOT_TREATING_DOCTOR', 'locked doctor cannot open the encounter');
select is_empty($$update public.doctors set bio = 'x' returning id$$, 'locked doctor cannot edit the bio');
reset role;

select results_eq($$select booking_code||'/'||status::text from public.appointments order by 1$$, array['LOCK0001/CONFIRMED','LOCK0002/IN_CONSULTATION'], 'appointments unchanged');
select is((select count(*)::int from public.doctor_schedules), 7, 'schedules unchanged');
select is((select count(*)::int from public.doctor_schedule_exceptions), 1, 'leave unchanged');
select is((select count(*)::text from public.audit_logs), current_setting('test.logs'), 'refused calls leave no log row');

update public.users set is_active = true where id in ('33333333-3333-3333-3333-333333333333','44444444-4444-4444-4444-444444444444');
set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select is((public.check_in('LOCK0001')).status::text, 'CHECKED_IN', 'unlocked receptionist checks in again');
select matches(public.book_appointment('fa111111-1111-1111-1111-111111111111','77777777-7777-7777-7777-777777777777',(now() at time zone 'Asia/Ho_Chi_Minh')::date + 1,'09:00'), '^[A-Z0-9]{8}$', 'booking code has eight characters');
reset role;

update public.users set is_active = true where id = '55555555-5555-5555-5555-555555555555';
insert into public.appointments (id, booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status) values
('aa000000-0000-0000-0000-000000000003','LOCK0003','fa111111-1111-1111-1111-111111111111','77777777-7777-7777-7777-777777777777',(now() at time zone 'Asia/Ho_Chi_Minh')::date - 1,'08:00','08:30','CHECKED_IN');
set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select public.call_patient('aa000000-0000-0000-0000-000000000003');
select public.order_lab_tests('aa000000-0000-0000-0000-000000000003', array(select id from public.lab_test_catalog where code='GLU'));
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select throws_ok($$select public.cancel_appointment('aa000000-0000-0000-0000-000000000002','Bac si nghi')$$, 'P0001', 'INVALID_TRANSITION', 'admin cannot cancel a visit of a working doctor');
reset role;
update public.doctors set is_active = false where id = '77777777-7777-7777-7777-777777777777';
set local role authenticated;
select throws_ok($$select public.cancel_appointment('aa000000-0000-0000-0000-000000000002','Bac si nghi')$$, 'P0001', 'INVALID_TRANSITION', 'a doctor who only stopped taking bookings is not locked');
reset role;
update public.doctors set is_active = true where id = '77777777-7777-7777-7777-777777777777';
update public.users set is_active = false where id = '44444444-4444-4444-4444-444444444444';
set local role authenticated;
select throws_ok($$select public.cancel_appointment('aa000000-0000-0000-0000-000000000002','  ')$$, 'P0001', 'CANCEL_REASON_REQUIRED', 'admin must give a reason');
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select throws_ok($$select public.cancel_appointment('aa000000-0000-0000-0000-000000000002','x')$$, 'P0001', 'INVALID_TRANSITION', 'receptionist still cannot cancel the visit');
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select is((public.cancel_appointment('aa000000-0000-0000-0000-000000000002','Bac si nghi')).status::text, 'CANCELLED', 'admin cancels a stuck visit in consultation');
select is((public.cancel_appointment('aa000000-0000-0000-0000-000000000003','Bac si nghi')).status::text, 'CANCELLED', 'admin cancels a stuck visit in testing');
reset role;
select is((select o.status::text||'/'||o.cancelled_reason from public.lab_orders_and_results o join public.medical_records m on m.id=o.medical_record_id where m.appointment_id='aa000000-0000-0000-0000-000000000003'), 'CANCELLED/Bac si nghi', 'pending orders are cancelled with the visit');
select is((select count(*)::int from public.audit_logs where action='STATUS_CHANGE' and entity='appointments' and entity_id in ('aa000000-0000-0000-0000-000000000002','aa000000-0000-0000-0000-000000000003') and actor_user_id='55555555-5555-5555-5555-555555555555'), 2, 'both cancellations are logged under the admin');

select * from finish();
rollback;
