begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('33333333-3333-3333-3333-333333333333','r@test.local','{}','{"app_role":"receptionist","full_name":"Le Tan R"}'),
('44444444-4444-4444-4444-444444444444','doctor@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D1"}');
insert into public.doctors (id, user_id, specialty_id, license_number, is_active) values
('77777777-7777-7777-7777-777777777777','44444444-4444-4444-4444-444444444444',(select id from public.specialties where code='NOIKHOA'),'LIC-LP-D1',true);
insert into public.doctor_schedules (doctor_id, day_of_week, start_time, end_time, slot_duration_minutes, max_patients_per_slot)
select '77777777-7777-7777-7777-777777777777', d, '08:00', '10:00', 30, 5 from generate_series(0, 6) d;
insert into public.family_profiles (id, owner_user_id, full_name, date_of_birth, gender, relationship) values
('fb000000-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','Con Cua A','2015-05-05','MALE','child');
insert into public.appointments (id, booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status, queue_number) values
('ab000000-0000-0000-0000-000000000001','LP-00001','fb000000-0000-0000-0000-000000000001','77777777-7777-7777-7777-777777777777',(now() at time zone 'Asia/Ho_Chi_Minh')::date,'08:00','08:30','CHECKED_IN',1);

create function pg_temp.as_user(p_sub text, p_role text) returns void language sql as $$
  select set_config('request.jwt.claims', jsonb_build_object('sub', p_sub, 'role', 'authenticated', 'user_role', p_role)::text, true);
$$;

select pg_temp.as_user('44444444-4444-4444-4444-444444444444', 'doctor');
select public.call_patient('ab000000-0000-0000-0000-000000000001');
update public.family_profiles set deleted_at = now() where id = 'fb000000-0000-0000-0000-000000000001';

select throws_ok($$insert into public.appointments (booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time) values ('LP-X', 'fb000000-0000-0000-0000-000000000001', '77777777-7777-7777-7777-777777777777', current_date + 2, '09:00', '09:30')$$, 'P0001', 'PROFILE_REMOVED', 'no appointment');
select throws_ok($$insert into public.profile_health_info (profile_id) values ('fb000000-0000-0000-0000-000000000001') on conflict (profile_id) do nothing$$, 'P0001', 'PROFILE_REMOVED', 'no health info');
select throws_ok($$insert into public.profile_allergies (profile_id, allergen_text, source, recorded_by) values ('fb000000-0000-0000-0000-000000000001', 'x', 'SELF_REPORTED', '11111111-1111-1111-1111-111111111111')$$, 'P0001', 'PROFILE_REMOVED', 'no self reported allergy');
select throws_ok($$insert into public.profile_conditions (profile_id, condition_text, source, recorded_by) values ('fb000000-0000-0000-0000-000000000001', 'x', 'SELF_REPORTED', '11111111-1111-1111-1111-111111111111')$$, 'P0001', 'PROFILE_REMOVED', 'no self reported condition');
select throws_ok($$insert into public.profile_members (profile_id, user_id, status) values ('fb000000-0000-0000-0000-000000000001', '33333333-3333-3333-3333-333333333333', 'INVITED')$$, 'P0001', 'PROFILE_REMOVED', 'no member');
select throws_ok($$insert into public.profile_share_links (profile_id, token_hash, expires_at, created_by) values ('fb000000-0000-0000-0000-000000000001', repeat('b', 64), now() + interval '1 hour', '11111111-1111-1111-1111-111111111111')$$, 'P0001', 'PROFILE_REMOVED', 'no share link');

set local role authenticated;
select pg_temp.as_user('33333333-3333-3333-3333-333333333333', 'receptionist');
select throws_ok(format($$select public.book_appointment('fb000000-0000-0000-0000-000000000001', '77777777-7777-7777-7777-777777777777', %L::date, '09:00')$$, (now() at time zone 'Asia/Ho_Chi_Minh')::date + 1), 'P0001', 'PROFILE_REMOVED', 'the desk cannot book a removed profile');
select pg_temp.as_user('44444444-4444-4444-4444-444444444444', 'doctor');
select lives_ok($$select public.record_doctor_allergy('ab000000-0000-0000-0000-000000000001', 'Di ung')$$, 'the doctor still records an allergy during the visit');
select lives_ok($$select public.record_doctor_condition('ab000000-0000-0000-0000-000000000001', 'Benh nen')$$, 'and a condition');
reset role;
select is((select count(*)::int from public.profile_allergies where profile_id = 'fb000000-0000-0000-0000-000000000001' and source = 'DOCTOR'), 1, 'allergy saved');
select is((select count(*)::int from public.profile_conditions where profile_id = 'fb000000-0000-0000-0000-000000000001' and source = 'DOCTOR'), 1, 'condition saved');
select is((select count(*)::int from public.appointments where profile_id = 'fb000000-0000-0000-0000-000000000001'), 1, 'no new appointment');

select * from finish();
rollback;
