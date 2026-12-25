begin;
create extension if not exists pgtap with schema extensions;
select plan(71);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('22222222-2222-2222-2222-222222222222','b@test.local','{"full_name":"Nguoi Dung B","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('66666666-6666-6666-6666-666666666666','m@test.local','{"full_name":"Nguoi Than M","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('33333333-3333-3333-3333-333333333333','r@test.local','{}','{"app_role":"receptionist","full_name":"Le Tan R"}'),
('44444444-4444-4444-4444-444444444444','doctor@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D1"}'),
('99999999-9999-9999-9999-999999999999','doctor2@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D2"}'),
('55555555-5555-5555-5555-555555555555','e@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E"}');

insert into public.doctors (id, user_id, specialty_id, license_number, is_active) values
('77777777-7777-7777-7777-777777777777','44444444-4444-4444-4444-444444444444',(select id from public.specialties where code='NOIKHOA'),'LIC-RPC-D1',true),
('88888888-8888-8888-8888-888888888888','99999999-9999-9999-9999-999999999999',(select id from public.specialties where code='NHI'),'LIC-RPC-D2',true);

insert into public.profile_members (profile_id, user_id, status, invited_by, invited_at, accepted_at)
select id, '66666666-6666-6666-6666-666666666666', 'ACTIVE', owner_user_id, now(), now()
from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111' and relationship='self';

insert into public.family_profiles (id, owner_user_id, full_name, date_of_birth, gender, relationship, phone, created_by) values
('fa111111-1111-1111-1111-111111111111', null, 'Khach Vang Lai', '1985-05-05', 'MALE', 'other', '0900000001', '33333333-3333-3333-3333-333333333333');

select set_config('test.a_self',(select id::text from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111' and relationship='self'),true);
select set_config('test.b_self',(select id::text from public.family_profiles where owner_user_id='22222222-2222-2222-2222-222222222222' and relationship='self'),true);
select set_config('test.walkin','fa111111-1111-1111-1111-111111111111',true);

select set_config('test.today',((now() at time zone 'Asia/Ho_Chi_Minh')::date)::text,true);
select set_config('test.date1',(current_setting('test.today')::date + 1)::text,true);
select set_config('test.date2',(current_setting('test.today')::date + 2)::text,true);
select set_config('test.date3',(current_setting('test.today')::date + 3)::text,true);
select set_config('test.date_far',(current_setting('test.today')::date + 31)::text,true);
select set_config('test.dow1',(extract(dow from current_setting('test.today')::date + 1))::int::text,true);
select set_config('test.dow2',(extract(dow from current_setting('test.today')::date + 2))::int::text,true);
select set_config('test.near_ts',(case when (now() at time zone 'Asia/Ho_Chi_Minh')::time > time '22:00' then (now() at time zone 'Asia/Ho_Chi_Minh') - interval '1 hour' else (now() at time zone 'Asia/Ho_Chi_Minh') + interval '1 hour' end)::text,true);

set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select set_config('test.sched_d1_1',(select public.save_doctor_schedule('77777777-7777-7777-7777-777777777777',current_setting('test.dow1')::smallint,'08:00','12:00',30::smallint,1::smallint))::text,true);
select set_config('test.sched_d1_2',(select public.save_doctor_schedule('77777777-7777-7777-7777-777777777777',current_setting('test.dow2')::smallint,'08:00','12:00',30::smallint,1::smallint))::text,true);
select set_config('test.sched_d2_1',(select public.save_doctor_schedule('88888888-8888-8888-8888-888888888888',current_setting('test.dow1')::smallint,'08:00','12:00',30::smallint,5::smallint))::text,true);
select is((select count(*)::int from public.audit_logs where action='CREATE' and entity='doctor_schedules' and entity_id in (current_setting('test.sched_d1_1'),current_setting('test.sched_d1_2'),current_setting('test.sched_d2_1'))),3,'save_doctor_schedule_insert: creating a schedule writes a CREATE audit row');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select results_eq(
  $$select count(*)::int from public.get_available_slots('77777777-7777-7777-7777-777777777777',current_setting('test.date1')::date,current_setting('test.date1')::date)$$,
  array[8],
  'available_slots_shape: eight 30-minute slots in an 08:00-12:00 shift'
);
select is(
  (select remaining from public.get_available_slots('77777777-7777-7777-7777-777777777777',current_setting('test.date1')::date,current_setting('test.date1')::date) where slot_start='08:00'),
  1,
  'available_slots_shape: remaining is 1 before any booking'
);
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select set_config('test.code_a',(select public.book_appointment(current_setting('test.a_self')::uuid,'77777777-7777-7777-7777-777777777777',current_setting('test.date1')::date,'08:00','Dau dau')),true);
reset role;
select is(char_length(current_setting('test.code_a')),8,'owner_books_successfully: booking_code is 8 characters');
select is((select status::text from public.appointments where booking_code=current_setting('test.code_a')),'CONFIRMED','owner_books_successfully: appointment row is CONFIRMED');
select set_config('test.appt_a',(select id::text from public.appointments where booking_code=current_setting('test.code_a')),true);

set local role authenticated;
set local request.jwt.claims = '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated","user_role":"patient"}';
select throws_ok(
  $$select public.book_appointment(current_setting('test.a_self')::uuid,'77777777-7777-7777-7777-777777777777',current_setting('test.date1')::date,'08:30')$$,
  'P0001','NOT_PROFILE_OWNER','member_cannot_book: linked member cannot book for the profile'
);
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select lives_ok(
  $$select public.book_appointment(current_setting('test.walkin')::uuid,'77777777-7777-7777-7777-777777777777',current_setting('test.date1')::date,'09:00')$$,
  'receptionist_books_for_anyone: receptionist books a walk-in profile'
);
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","user_role":"patient"}';
select throws_ok(
  $$select public.book_appointment(current_setting('test.b_self')::uuid,'77777777-7777-7777-7777-777777777777',current_setting('test.date1')::date,'08:00')$$,
  'P0001','SLOT_FULL','slot_full: second booking on a max=1 slot is rejected'
);
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select throws_ok(
  $$select public.book_appointment(current_setting('test.a_self')::uuid,'77777777-7777-7777-7777-777777777777',current_setting('test.date1')::date,'10:00')$$,
  'P0001','DUPLICATE_DOCTOR_SAME_DAY','duplicate_same_doctor_same_day: same doctor same day rejected'
);
select throws_ok(
  $$select public.book_appointment(current_setting('test.a_self')::uuid,'88888888-8888-8888-8888-888888888888',current_setting('test.date1')::date,'08:00')$$,
  'P0001','DUPLICATE_TIME_SLOT','duplicate_time_slot_other_doctor: same time slot with another doctor rejected'
);
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select set_config('test.exc_leave',(select public.add_schedule_exception('77777777-7777-7777-7777-777777777777',current_setting('test.date2')::date,'Nghi phep ca ngay')::text),true);
select is((select count(*)::int from public.audit_logs where action='CREATE' and entity='doctor_schedule_exceptions' and entity_id=current_setting('test.exc_leave')),1,'add_schedule_exception: creating an exception writes a CREATE audit row');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","user_role":"patient"}';
select throws_ok(
  $$select public.book_appointment(current_setting('test.b_self')::uuid,'77777777-7777-7777-7777-777777777777',current_setting('test.date2')::date,'08:00')$$,
  'P0001','SLOT_ON_LEAVE','slot_on_leave: full-day exception blocks booking'
);
select throws_ok(
  $$select public.book_appointment(current_setting('test.b_self')::uuid,'77777777-7777-7777-7777-777777777777',current_setting('test.date_far')::date,'08:00')$$,
  'P0001','SLOT_TOO_FAR','slot_too_far: more than 30 days ahead rejected'
);
reset role;

select throws_ok(
  format('select private.transition_appointment(%L,''COMPLETED'')', current_setting('test.appt_a')),
  'P0001','INVALID_TRANSITION','invalid_transition: CONFIRMED cannot jump directly to COMPLETED'
);

insert into public.appointments (booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status) values
('BK-CANOK01',current_setting('test.b_self')::uuid,'77777777-7777-7777-7777-777777777777',current_setting('test.date1')::date,'11:30','12:00','CONFIRMED');
select set_config('test.appt_cancel_ok',(select id::text from public.appointments where booking_code='BK-CANOK01'),true);

set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","user_role":"patient"}';
select lives_ok(
  format('select public.cancel_appointment(%L,''Doi lich'')', current_setting('test.appt_cancel_ok')),
  'cancel_window: owner cancels more than 2 hours ahead'
);
reset role;
select is((select status::text from public.appointments where id=current_setting('test.appt_cancel_ok')::uuid),'CANCELLED','cancel_window: appointment is CANCELLED');

insert into public.appointments (booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status) values
('BK-NEAR01',current_setting('test.a_self')::uuid,'77777777-7777-7777-7777-777777777777',(current_setting('test.near_ts')::timestamp)::date,(current_setting('test.near_ts')::timestamp)::time,(current_setting('test.near_ts')::timestamp + interval '30 minutes')::time,'CONFIRMED');
select set_config('test.appt_near',(select id::text from public.appointments where booking_code='BK-NEAR01'),true);

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select throws_ok(
  format('select public.cancel_appointment(%L,''Doi lich gap'')', current_setting('test.appt_near')),
  'P0001','CANCEL_TOO_LATE','cancel_window: owner cannot cancel within 2 hours of the slot'
);
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select lives_ok(
  format('select public.cancel_appointment(%L,''Benh nhan bao huy'')', current_setting('test.appt_near')),
  'cancel_window: receptionist can still cancel within 2 hours'
);
reset role;
select is((select status::text from public.appointments where id=current_setting('test.appt_near')::uuid),'CANCELLED','cancel_window: receptionist cancel succeeded');

insert into public.appointments (booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status) values
('BK-CI01',current_setting('test.a_self')::uuid,'77777777-7777-7777-7777-777777777777',current_setting('test.today')::date,'09:00','09:30','CONFIRMED'),
('BK-CI02',current_setting('test.b_self')::uuid,'77777777-7777-7777-7777-777777777777',current_setting('test.today')::date,'10:00','10:30','CONFIRMED'),
('BK-WRONG',current_setting('test.a_self')::uuid,'77777777-7777-7777-7777-777777777777',current_setting('test.today')::date + 5,'09:00','09:30','CONFIRMED');
select set_config('test.appt_ci01',(select id::text from public.appointments where booking_code='BK-CI01'),true);
select set_config('test.appt_ci02',(select id::text from public.appointments where booking_code='BK-CI02'),true);

set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select is((select status::text from public.check_in('BK-CI02')),'CHECKED_IN','check_in_flow: status becomes CHECKED_IN');
select throws_ok(
  $$select public.check_in('BK-CI02')$$,
  'P0001','INVALID_TRANSITION','check_in_flow: checking in twice is rejected'
);
select is((select queue_number from public.check_in('BK-CI01')),2,'check_in_flow: checked in second despite the earlier slot time, gets queue number 2');
select throws_ok(
  $$select public.check_in('BK-WRONG')$$,
  'P0001','CHECK_IN_WRONG_DATE','check_in_wrong_date: checking in an appointment from another date is rejected'
);
reset role;
select is((select queue_number from public.appointments where booking_code='BK-CI02'),1,'check_in_flow: checked in first despite the later slot time, gets queue number 1');

set local role authenticated;
set local request.jwt.claims = '{"sub":"99999999-9999-9999-9999-999999999999","role":"authenticated","user_role":"doctor"}';
select throws_ok(
  format('select public.call_patient(%L)', current_setting('test.appt_ci01')),
  'P0001','NOT_TREATING_DOCTOR','treating_doctor_flow: unrelated doctor cannot call_patient'
);
select throws_ok(
  format('select public.send_to_testing(%L)', current_setting('test.appt_ci01')),
  'P0001','NOT_TREATING_DOCTOR','treating_doctor_flow: unrelated doctor cannot send_to_testing'
);
select hasnt_function('public'::name,'complete_appointment'::name,'treating_doctor_flow: signing is the only way to complete');
reset role;
select is((select status::text from public.appointments where id=current_setting('test.appt_ci01')::uuid),'CHECKED_IN','treating_doctor_flow: unrelated doctor left the appointment untouched');

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select is((select status::text from public.call_patient(current_setting('test.appt_ci02')::uuid)),'IN_CONSULTATION','treating_doctor_flow: treating doctor calls patient in');
select throws_ok(
  format('select public.send_to_testing(%L)', current_setting('test.appt_ci02')),
  'P0001','NO_PENDING_LAB_ORDER','treating_doctor_flow: nothing ordered, nothing to send for'
);
select set_config('test.order',(public.order_lab_tests(current_setting('test.appt_ci02')::uuid, array(select id from public.lab_test_catalog where code='GLU')))[1]::text,true);
select is((select status::text from public.call_patient(current_setting('test.appt_ci02')::uuid)),'IN_CONSULTATION','treating_doctor_flow: treating doctor calls patient back from testing');
select is((select status::text from public.send_to_testing(current_setting('test.appt_ci02')::uuid)),'TESTING','treating_doctor_flow: treating doctor sends to testing');
select throws_ok(
  format('select public.send_to_testing(%L)', current_setting('test.appt_ci02')),
  'P0001','INVALID_TRANSITION','treating_doctor_flow: already testing'
);
select is((select status::text from public.call_patient(current_setting('test.appt_ci02')::uuid)),'IN_CONSULTATION','treating_doctor_flow: calls back again');
select lives_ok(format('select public.cancel_lab_order(%L,''Khong lam'')', current_setting('test.order')),'treating_doctor_flow: cancels the order');
select throws_ok(
  format('select public.send_to_testing(%L)', current_setting('test.appt_ci02')),
  'P0001','NO_PENDING_LAB_ORDER','treating_doctor_flow: a cancelled order does not count'
);
reset role;
update public.appointments set status='COMPLETED', completed_at=now() where id=current_setting('test.appt_ci02')::uuid;

insert into public.appointments (booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status) values
('BK-YEST',current_setting('test.a_self')::uuid,'77777777-7777-7777-7777-777777777777',current_setting('test.today')::date - 1,'08:00','08:30','CONFIRMED'),
('BK-TODAYCONF',current_setting('test.a_self')::uuid,'77777777-7777-7777-7777-777777777777',current_setting('test.today')::date,'13:00','13:30','CONFIRMED');
select lives_ok($$select public.mark_no_shows()$$,'mark_no_shows: runs without error');
select is((select status::text from public.appointments where booking_code='BK-YEST'),'NO_SHOW','mark_no_shows: past CONFIRMED appointment becomes NO_SHOW');
select is((select status::text from public.appointments where booking_code='BK-TODAYCONF'),'CONFIRMED','mark_no_shows: today CONFIRMED appointment is untouched');

set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select throws_ok(
  $$select public.save_doctor_schedule('77777777-7777-7777-7777-777777777777',current_setting('test.dow1')::smallint,'11:00','13:00',30::smallint,1::smallint)$$,
  'P0001','SCHEDULE_OVERLAP','schedule_overlap_rejected: overlapping shift for the same doctor and day rejected'
);
select throws_ok(
  format('select public.save_doctor_schedule(''77777777-7777-7777-7777-777777777777'',%s::smallint,''08:00'',''12:00'',30::smallint,0::smallint,%L)', current_setting('test.dow1'), current_setting('test.sched_d1_1')),
  'P0001','SCHEDULE_MAX_BELOW_BOOKED','schedule_shrink_rejected: cannot shrink below a future booked slot'
);
select throws_ok(
  format('select public.save_doctor_schedule(''77777777-7777-7777-7777-777777777777'',%s::smallint,''08:30'',''12:00'',30::smallint,1::smallint,%L)', current_setting('test.dow1'), current_setting('test.sched_d1_1')),
  'P0001','SCHEDULE_CHANGE_BREAKS_BOOKING','schedule_time_change_rejected: new shift time excludes a future booked slot'
);
select lives_ok(
  format('select public.save_doctor_schedule(''77777777-7777-7777-7777-777777777777'',%s::smallint,''09:00'',''12:00'',30::smallint,1::smallint,%L)', current_setting('test.dow2'), current_setting('test.sched_d1_2')),
  'schedule_day_of_week_scoped: narrowing a different day shift ignores another day''s future booking'
);
select is((select count(*)::int from public.audit_logs where action='UPDATE' and entity='doctor_schedules' and entity_id=current_setting('test.sched_d1_2')),1,'schedule_day_of_week_scoped: updating a schedule writes an UPDATE audit row');
reset role;

insert into public.appointments (booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status) values
('BK-EXC01',current_setting('test.a_self')::uuid,'77777777-7777-7777-7777-777777777777',current_setting('test.date3')::date,'08:00','08:30','CONFIRMED');
select set_config('test.appt_exc',(select id::text from public.appointments where booking_code='BK-EXC01'),true);
select is((select count(*)::int from public.notification_outbox where payload->>'appointment_id' = current_setting('test.appt_exc')),0,'exception_conflict_then_force: no notification for this appointment before the forced cancel');

set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select throws_ok(
  format('select public.add_schedule_exception(''77777777-7777-7777-7777-777777777777'',%L,''Nghi dot xuat'',''08:00'',''09:00'',false)', current_setting('test.date3')),
  'P0001','EXCEPTION_CONFLICTS_WITH_BOOKINGS','exception_conflict_then_force: blocked without force'
);
select lives_ok(
  format('select public.add_schedule_exception(''77777777-7777-7777-7777-777777777777'',%L,''Nghi dot xuat'',''08:00'',''09:00'',true)', current_setting('test.date3')),
  'exception_conflict_then_force: forced exception succeeds'
);
select is((select count(*)::int from public.audit_logs where action='CREATE' and entity='doctor_schedule_exceptions'),2,'exception_conflict_then_force: forced exception creation also writes a CREATE audit row');
reset role;
select is((select status::text from public.appointments where id=current_setting('test.appt_exc')::uuid),'CANCELLED','exception_conflict_then_force: conflicting appointment is CANCELLED');
select is((select count(*)::int from public.notification_outbox where payload->>'appointment_id' = current_setting('test.appt_exc') and kind='APPOINTMENT_CANCELLED_BY_CLINIC'),1,'exception_conflict_then_force: a clinic-cancel notification row was written');

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select lives_ok(
  $$select public.get_profile_health(current_setting('test.b_self')::uuid)$$,
  'treating_doctor_reads_health: treating doctor reads the profile health'
);
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"99999999-9999-9999-9999-999999999999","role":"authenticated","user_role":"doctor"}';
select throws_ok(
  $$select public.get_profile_health(current_setting('test.b_self')::uuid)$$,
  'P0001','PROFILE_NOT_FOUND','treating_doctor_reads_health: unrelated doctor is denied'
);
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select throws_ok(
  $$select public.get_profile_health(current_setting('test.b_self')::uuid)$$,
  'P0001','PROFILE_NOT_FOUND','treating_doctor_reads_health: admin is still denied'
);
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select throws_ok(
  $$select public.save_doctor_schedule('77777777-7777-7777-7777-777777777777',1::smallint,'14:00','15:00',30::smallint,1::smallint)$$,
  'P0001','NOT_ADMIN','admin_only_schedule_rpc: receptionist cannot save_doctor_schedule'
);
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select throws_ok(
  $$select public.add_schedule_exception('77777777-7777-7777-7777-777777777777',current_date + 10,'x')$$,
  'P0001','NOT_ADMIN','admin_only_schedule_rpc: doctor cannot add_schedule_exception'
);
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select throws_ok(
  format('select public.delete_schedule_exception(%L)', current_setting('test.exc_leave')),
  'P0001','NOT_ADMIN','admin_only_schedule_rpc: receptionist cannot delete_schedule_exception'
);
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select lives_ok(
  format('select public.delete_schedule_exception(%L)', current_setting('test.exc_leave')),
  'admin_only_schedule_rpc: admin deletes the exception'
);
select is((select count(*)::int from public.audit_logs where action='DELETE' and entity='doctor_schedule_exceptions' and entity_id=current_setting('test.exc_leave')),1,'admin_only_schedule_rpc: deleting an exception writes a DELETE audit row');
select throws_ok(
  format('select public.delete_schedule_exception(%L)', current_setting('test.exc_leave')),
  'P0001','EXCEPTION_NOT_FOUND','admin_only_schedule_rpc: deleting again reports not found'
);
reset role;

select is(has_function_privilege('authenticated','private.transition_appointment(uuid,public.appointment_status,text)','execute'),false,'execute_grants: transition_appointment not granted to authenticated');
select is(has_function_privilege('anon','private.transition_appointment(uuid,public.appointment_status,text)','execute') or has_function_privilege('service_role','private.transition_appointment(uuid,public.appointment_status,text)','execute'),false,'execute_grants: transition_appointment not granted to anon/service_role');
select is(has_function_privilege('authenticated','public.mark_no_shows()','execute') or has_function_privilege('anon','public.mark_no_shows()','execute'),false,'execute_grants: mark_no_shows not granted to authenticated/anon');

select results_eq(
  $$select has_function_privilege('authenticated','public.get_available_slots(uuid,date,date)','execute')::text||'/'||has_function_privilege('anon','public.get_available_slots(uuid,date,date)','execute')::text||'/'||has_function_privilege('service_role','public.get_available_slots(uuid,date,date)','execute')::text$$,
  array['true/false/false'],
  'execute_grants: get_available_slots granted only to authenticated'
);
select results_eq(
  $$select has_function_privilege('authenticated','public.book_appointment(uuid,uuid,date,time,text)','execute')::text||'/'||has_function_privilege('anon','public.book_appointment(uuid,uuid,date,time,text)','execute')::text||'/'||has_function_privilege('service_role','public.book_appointment(uuid,uuid,date,time,text)','execute')::text$$,
  array['true/false/false'],
  'execute_grants: book_appointment granted only to authenticated'
);
select results_eq(
  $$select has_function_privilege('authenticated','public.cancel_appointment(uuid,text)','execute')::text||'/'||has_function_privilege('anon','public.cancel_appointment(uuid,text)','execute')::text||'/'||has_function_privilege('service_role','public.cancel_appointment(uuid,text)','execute')::text$$,
  array['true/false/false'],
  'execute_grants: cancel_appointment granted only to authenticated'
);
select results_eq(
  $$select has_function_privilege('authenticated','public.check_in(text)','execute')::text||'/'||has_function_privilege('anon','public.check_in(text)','execute')::text||'/'||has_function_privilege('service_role','public.check_in(text)','execute')::text$$,
  array['true/false/false'],
  'execute_grants: check_in granted only to authenticated'
);
select results_eq(
  $$select has_function_privilege('authenticated','public.call_patient(uuid)','execute')::text||'/'||has_function_privilege('anon','public.call_patient(uuid)','execute')::text||'/'||has_function_privilege('service_role','public.call_patient(uuid)','execute')::text$$,
  array['true/false/false'],
  'execute_grants: call_patient granted only to authenticated'
);
select results_eq(
  $$select has_function_privilege('authenticated','public.send_to_testing(uuid)','execute')::text||'/'||has_function_privilege('anon','public.send_to_testing(uuid)','execute')::text||'/'||has_function_privilege('service_role','public.send_to_testing(uuid)','execute')::text$$,
  array['true/false/false'],
  'execute_grants: send_to_testing granted only to authenticated'
);
select results_eq(
  $$select has_function_privilege('authenticated','public.save_doctor_schedule(uuid,smallint,time,time,smallint,smallint,uuid)','execute')::text||'/'||has_function_privilege('anon','public.save_doctor_schedule(uuid,smallint,time,time,smallint,smallint,uuid)','execute')::text||'/'||has_function_privilege('service_role','public.save_doctor_schedule(uuid,smallint,time,time,smallint,smallint,uuid)','execute')::text$$,
  array['true/false/false'],
  'execute_grants: save_doctor_schedule granted only to authenticated'
);
select results_eq(
  $$select has_function_privilege('authenticated','public.add_schedule_exception(uuid,date,text,time,time,boolean)','execute')::text||'/'||has_function_privilege('anon','public.add_schedule_exception(uuid,date,text,time,time,boolean)','execute')::text||'/'||has_function_privilege('service_role','public.add_schedule_exception(uuid,date,text,time,time,boolean)','execute')::text$$,
  array['true/false/false'],
  'execute_grants: add_schedule_exception granted only to authenticated'
);
select results_eq(
  $$select has_function_privilege('authenticated','public.delete_schedule_exception(uuid)','execute')::text||'/'||has_function_privilege('anon','public.delete_schedule_exception(uuid)','execute')::text||'/'||has_function_privilege('service_role','public.delete_schedule_exception(uuid)','execute')::text$$,
  array['true/false/false'],
  'execute_grants: delete_schedule_exception granted only to authenticated'
);

select * from finish();
rollback;
