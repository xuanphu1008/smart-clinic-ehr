begin;
create extension if not exists pgtap with schema extensions;
select plan(38);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('22222222-2222-2222-2222-222222222222','b@test.local','{"full_name":"Nguoi Dung B","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('66666666-6666-6666-6666-666666666666','m@test.local','{"full_name":"Nguoi Than M","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('33333333-3333-3333-3333-333333333333','r@test.local','{}','{"app_role":"receptionist","full_name":"Le Tan R"}'),
('44444444-4444-4444-4444-444444444444','doctor@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D1"}'),
('99999999-9999-9999-9999-999999999999','doctor2@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D2"}'),
('55555555-5555-5555-5555-555555555555','e@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E"}');

insert into public.doctors (id, user_id, specialty_id, license_number, is_active) values
('77777777-7777-7777-7777-777777777777','44444444-4444-4444-4444-444444444444',(select id from public.specialties where code='NOIKHOA'),'LIC-D1',true),
('88888888-8888-8888-8888-888888888888','99999999-9999-9999-9999-999999999999',(select id from public.specialties where code='NHI'),'LIC-D2',true);

insert into public.profile_members (profile_id, user_id, status, invited_by, invited_at, accepted_at)
select id, '66666666-6666-6666-6666-666666666666', 'ACTIVE', owner_user_id, now(), now()
from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111' and relationship='self';

select set_config('test.a_self',(select id::text from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111' and relationship='self'),true);
select set_config('test.b_self',(select id::text from public.family_profiles where owner_user_id='22222222-2222-2222-2222-222222222222' and relationship='self'),true);

select throws_ok($$insert into public.doctor_schedules (doctor_id, day_of_week, start_time, end_time, slot_duration_minutes, max_patients_per_slot) values ('77777777-7777-7777-7777-777777777777',1,'08:00','08:50',30,1)$$,'23514',null,'schedule_duration_check: 50 minutes does not fit 30-minute slots');
select lives_ok($$insert into public.doctor_schedules (doctor_id, day_of_week, start_time, end_time, slot_duration_minutes, max_patients_per_slot) values ('77777777-7777-7777-7777-777777777777',1,'08:00','09:00',30,1)$$,'schedule_duration_check: 60 minutes fits 30-minute slots');

insert into public.doctor_schedule_exceptions (doctor_id, exception_date, reason, created_by) values
('77777777-7777-7777-7777-777777777777', current_date + 10, 'Nghi phep', '55555555-5555-5555-5555-555555555555');

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select ok((select count(*) from public.doctor_schedules)=1,'everyone_reads_schedule: patient reads schedules');
select ok((select count(*) from public.doctor_schedule_exceptions)=1,'everyone_reads_schedule: patient reads exceptions');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select ok((select count(*) from public.doctor_schedules)=1,'everyone_reads_schedule: receptionist reads schedules');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select ok((select count(*) from public.doctor_schedules)=1,'everyone_reads_schedule: doctor reads schedules');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select ok((select count(*) from public.doctor_schedules)=1,'everyone_reads_schedule: admin reads schedules');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select throws_ok($$insert into public.doctor_schedules (doctor_id, day_of_week, start_time, end_time, slot_duration_minutes, max_patients_per_slot) values ('77777777-7777-7777-7777-777777777777',2,'08:00','09:00',30,1)$$,'42501',null,'no_direct_write_schedule: patient cannot insert doctor_schedules');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select throws_ok($$insert into public.doctor_schedules (doctor_id, day_of_week, start_time, end_time, slot_duration_minutes, max_patients_per_slot) values ('77777777-7777-7777-7777-777777777777',2,'08:00','09:00',30,1)$$,'42501',null,'no_direct_write_schedule: receptionist cannot insert doctor_schedules');
select throws_ok($$insert into public.doctor_schedule_exceptions (doctor_id, exception_date, reason) values ('77777777-7777-7777-7777-777777777777', current_date + 11, 'Nghi dot xuat')$$,'42501',null,'no_direct_write_schedule: receptionist cannot insert doctor_schedule_exceptions');
reset role;

insert into public.appointments (id, booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status, queue_number) values
('a1111111-1111-1111-1111-111111111111','BK-A001',current_setting('test.a_self')::uuid,'77777777-7777-7777-7777-777777777777',current_date,'08:00','08:30','CONFIRMED',1),
('a2222222-2222-2222-2222-222222222222','BK-A002',current_setting('test.b_self')::uuid,'88888888-8888-8888-8888-888888888888',current_date,'09:00','09:30','CONFIRMED',1),
('a3333333-3333-3333-3333-333333333333','BK-A003',current_setting('test.a_self')::uuid,'77777777-7777-7777-7777-777777777777',current_date,'10:00','10:30','CHECKED_IN',2),
('a4444444-4444-4444-4444-444444444444','BK-A004',current_setting('test.a_self')::uuid,'77777777-7777-7777-7777-777777777777',current_date,'11:00','11:30','COMPLETED',3),
('a5555555-5555-5555-5555-555555555555','BK-A005',current_setting('test.a_self')::uuid,'77777777-7777-7777-7777-777777777777',current_date,'12:00','12:30','CONFIRMED',4),
('a6666666-6666-6666-6666-666666666666','BK-A006',current_setting('test.a_self')::uuid,'88888888-8888-8888-8888-888888888888',current_date,'16:00','16:30','COMPLETED',2);
update public.appointments set completed_at = now() - interval '25 hours' where id in ('a4444444-4444-4444-4444-444444444444','a6666666-6666-6666-6666-666666666666');

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select ok((select count(*) from public.appointments) = 5,'patient_sees_own_appointments: owner sees own profile appointments');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated","user_role":"patient"}';
select ok((select count(*) from public.appointments) = 5,'patient_sees_own_appointments: ACTIVE member sees profile appointments');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","user_role":"patient"}';
select is((select count(*)::int from public.appointments where profile_id=current_setting('test.a_self')::uuid),0,'patient_sees_own_appointments: unrelated patient sees none of profile A appointments');
select ok((select count(*) from public.appointments) = 1,'patient_sees_own_appointments: unrelated patient still sees her own profile appointment');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select ok((select count(*) from public.appointments_for_doctor) = 4,'doctor_sees_own_appointments: doctor D1 sees only own appointments');
select is((select count(*)::int from public.appointments_for_doctor where doctor_id='88888888-8888-8888-8888-888888888888'),0,'doctor_sees_own_appointments: doctor D1 does not see doctor D2 appointments');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"99999999-9999-9999-9999-999999999999","role":"authenticated","user_role":"doctor"}';
select ok((select count(*) from public.appointments_for_doctor) = 2,'doctor_sees_own_appointments: doctor D2 sees only own appointments');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select throws_ok($$insert into public.appointments (booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time) values ('BK-X001',current_setting('test.a_self')::uuid,'77777777-7777-7777-7777-777777777777',current_date,'13:00','13:30')$$,'42501',null,'no_direct_write_appointments: patient cannot insert directly');
select throws_ok($$update public.appointments set status='CANCELLED', cancel_reason='x', cancelled_by='11111111-1111-1111-1111-111111111111' where id='a1111111-1111-1111-1111-111111111111'$$,'42501',null,'no_direct_write_appointments: patient cannot update directly');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select throws_ok($$insert into public.appointments (booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time) values ('BK-X002',current_setting('test.a_self')::uuid,'77777777-7777-7777-7777-777777777777',current_date,'14:00','14:30')$$,'42501',null,'no_direct_write_appointments: receptionist cannot insert directly');
select throws_ok($$update public.appointments set status='CANCELLED', cancel_reason='x', cancelled_by='33333333-3333-3333-3333-333333333333' where id='a1111111-1111-1111-1111-111111111111'$$,'42501',null,'no_direct_write_appointments: receptionist cannot update directly');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select hasnt_column('public','appointments_for_reception','symptoms_note','reception_view_hides_symptoms: no symptoms_note column');
select ok((select count(*) from public.appointments_for_reception) = 6,'reception_view_hides_symptoms: receptionist sees every appointment row');
select ok((select count(*) from public.appointments_for_reception where profile_full_name = 'Nguoi Dung A') > 0,'reception_view_hides_symptoms: profile_full_name is populated');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select ok((select count(*) from public.appointments_for_reception) = 6,'reception_view_hides_symptoms: admin sees every appointment row');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select ok((select count(*) from public.appointments_for_reception) = 0,'reception_view_denies_others: patient gets no rows from reception view');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select ok((select count(*) from public.appointments_for_reception) = 0,'reception_view_denies_others: doctor gets no rows from reception view');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select is((select private.is_treating_doctor(current_setting('test.a_self')::uuid)),true,'is_treating_doctor_true_false: CHECKED_IN appointment counts as treating');
select is((select private.is_treating_doctor(current_setting('test.b_self')::uuid)),false,'is_treating_doctor_true_false: D1 is not treating B');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"99999999-9999-9999-9999-999999999999","role":"authenticated","user_role":"doctor"}';
select is((select private.is_treating_doctor(current_setting('test.a_self')::uuid)),false,'is_treating_doctor_true_false: COMPLETED appointment older than 24 hours does not count as treating');
reset role;

select is((select count(*)::int from public.notification_outbox),0,'notify_on_status_change: no notifications before any status change');
update public.appointments set status='CHECKED_IN' where id='a5555555-5555-5555-5555-555555555555';
select is((select count(*)::int from public.notification_outbox),1,'notify_on_status_change: one notification row after CONFIRMED to CHECKED_IN');
select set_config('test.notif1',(select id::text from public.notification_outbox limit 1),true);
select is((select kind from public.notification_outbox where id=current_setting('test.notif1')::uuid),'QUEUE_CALLED'::public.notification_kind,'notify_on_status_change: kind is QUEUE_CALLED');
select is((select payload - 'appointment_id' - 'booking_code' - 'status' - 'queue_number' - 'slot_start_time' from public.notification_outbox where id=current_setting('test.notif1')::uuid),'{}'::jsonb,'notify_on_status_change: QUEUE_CALLED payload has exactly the 5 allowed keys, no more');

set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
update public.appointments set status='CANCELLED', cancel_reason='Lich tam dung', cancelled_by='33333333-3333-3333-3333-333333333333' where id='a5555555-5555-5555-5555-555555555555';
select is((select count(*)::int from public.notification_outbox),2,'notify_on_status_change: a second notification row after CHECKED_IN to CANCELLED');
select is((select kind from public.notification_outbox where id<>current_setting('test.notif1')::uuid),'APPOINTMENT_CANCELLED_BY_CLINIC'::public.notification_kind,'notify_on_status_change: kind is APPOINTMENT_CANCELLED_BY_CLINIC when clinic staff cancels');
select is((select payload - 'appointment_id' - 'booking_code' - 'status' - 'queue_number' - 'slot_start_time' from public.notification_outbox where id<>current_setting('test.notif1')::uuid),'{}'::jsonb,'notify_on_status_change: APPOINTMENT_CANCELLED_BY_CLINIC payload has exactly the 5 allowed keys, no more');
set local request.jwt.claims = '';

select throws_ok($$insert into public.appointments (booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, queue_number) values ('BK-X003',current_setting('test.a_self')::uuid,'77777777-7777-7777-7777-777777777777',current_date,'15:00','15:30',1)$$,'23505',null,'queue_number_unique: duplicate doctor/date/queue_number rejected');

select * from finish();
rollback;
