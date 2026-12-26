begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('33333333-3333-3333-3333-333333333333','r@test.local','{}','{"app_role":"receptionist","full_name":"Le Tan R"}'),
('44444444-4444-4444-4444-444444444444','doctor@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D1"}'),
('99999999-9999-9999-9999-999999999999','doctor2@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D2"}');
insert into public.doctors (id, user_id, specialty_id, license_number, is_active) values
('77777777-7777-7777-7777-777777777777','44444444-4444-4444-4444-444444444444',(select id from public.specialties where code='NOIKHOA'),'LIC-NOTE-D1',true),
('88888888-8888-8888-8888-888888888888','99999999-9999-9999-9999-999999999999',(select id from public.specialties where code='NHI'),'LIC-NOTE-D2',true);
select set_config('test.p',(select id::text from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111' and relationship='self'),true);
insert into public.appointments (id, booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status, queue_number, symptoms_note)
select v.id::uuid, v.code, current_setting('test.p')::uuid, v.doctor::uuid, (now() at time zone 'Asia/Ho_Chi_Minh')::date, v.s::time, v.s::time + interval '15 minutes', 'CONFIRMED', null, 'Dau dau'
from (values
  ('a0000000-0000-0000-0000-000000000001','NOTE0001','77777777-7777-7777-7777-777777777777','08:00'),
  ('a0000000-0000-0000-0000-000000000002','NOTE0002','77777777-7777-7777-7777-777777777777','08:15'),
  ('a0000000-0000-0000-0000-000000000003','NOTE0003','88888888-8888-8888-8888-888888888888','08:30')
) v(id, code, doctor, s);

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select is_empty($$select id from public.appointments$$, 'doctor reads nothing from the table');
select results_eq($$select booking_code from public.appointments_for_doctor order by 1$$, array['NOTE0001','NOTE0002'], 'doctor reads only own rows through the view');
select hasnt_column('public','appointments_for_doctor','symptoms_note','view has no note column');
select throws_ok($$update public.appointments_for_doctor set status = 'COMPLETED'$$, '42501', null, 'view: doctor cannot update');
select throws_ok($$insert into public.appointments_for_doctor (booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time) values ('NOTE0009', current_setting('test.p')::uuid, '77777777-7777-7777-7777-777777777777', current_date, '13:00', '13:30')$$, '42501', null, 'view: doctor cannot insert');
select throws_ok($$delete from public.appointments_for_doctor$$, '42501', null, 'view: doctor cannot delete');

set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select is_empty($$select id from public.appointments_for_doctor$$, 'patient reads nothing from the view');
select is((select symptoms_note from public.appointments where booking_code='NOTE0001'), 'Dau dau', 'patient still reads own note');

set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select is_empty($$select id from public.appointments_for_doctor$$, 'receptionist reads nothing from the view');
select is((public.check_in('NOTE0001')).symptoms_note, null, 'check_in returns no note');
select is((public.cancel_appointment('a0000000-0000-0000-0000-000000000002','x')).symptoms_note, null, 'cancel_appointment returns no note');

set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select is((select x.status::text || coalesce(x.symptoms_note, '-') from public.call_patient('a0000000-0000-0000-0000-000000000001') x), 'IN_CONSULTATION-', 'call_patient returns no note');
select lives_ok($$select public.order_lab_tests('a0000000-0000-0000-0000-000000000001', array[(select id from public.lab_test_catalog where code='GLU')])$$, 'order a lab test');
select lives_ok($$select public.call_patient('a0000000-0000-0000-0000-000000000001')$$, 'call back');
select is((select x.status::text || coalesce(x.symptoms_note, '-') from public.send_to_testing('a0000000-0000-0000-0000-000000000001') x), 'TESTING-', 'send_to_testing returns no note');
select is(public.get_encounter('a0000000-0000-0000-0000-000000000001')->'appointment'->>'symptoms_note', 'Dau dau', 'get_encounter still returns the note');
reset role;

set local role anon;
select throws_ok($$select id from public.appointments_for_doctor$$, '42501', null, 'view: anonymous is refused');
reset role;
select ok(not has_table_privilege('service_role','public.appointments_for_doctor','select'), 'view: no service_role grant');
select is((select count(*)::int from public.appointments where symptoms_note = 'Dau dau'), 3, 'stored notes are unchanged');
select is((select count(*)::int from pg_policies where tablename='appointments' and policyname='appointments_select_doctor'), 0, 'doctor policy is gone');

select * from finish();
rollback;
