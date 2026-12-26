begin;
create extension if not exists pgtap with schema extensions;
select plan(33);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('22222222-2222-2222-2222-222222222222','b@test.local','{"full_name":"Nguoi Dung B","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('33333333-3333-3333-3333-333333333333','r@test.local','{}','{"app_role":"receptionist","full_name":"Le Tan R"}'),
('44444444-4444-4444-4444-444444444444','doctor@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D1"}'),
('99999999-9999-9999-9999-999999999999','doctor2@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D2"}'),
('55555555-5555-5555-5555-555555555555','e@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E"}'),
('55555555-5555-5555-5555-555555555556','e2@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E2"}');
insert into public.doctors (id, user_id, specialty_id, license_number, is_active) values
('77777777-7777-7777-7777-777777777777','44444444-4444-4444-4444-444444444444',(select id from public.specialties where code='NOIKHOA'),'LIC-LF-D1',true),
('88888888-8888-8888-8888-888888888888','99999999-9999-9999-9999-999999999999',(select id from public.specialties where code='NHI'),'LIC-LF-D2',true);
insert into public.icd10_codes (code, name_vi, allow_primary_diagnosis, is_active) values ('T32A','Benh chinh',true,true);
insert into public.family_profiles (id, owner_user_id, full_name, date_of_birth, gender, relationship, phone) values
('fa000000-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','Con Cua A','2015-05-05','MALE','child','0900000001');
insert into public.appointments (id, booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status, queue_number)
values ('aa000000-0000-0000-0000-000000000001','LF-1','fa000000-0000-0000-0000-000000000001','77777777-7777-7777-7777-777777777777',(now() at time zone 'Asia/Ho_Chi_Minh')::date,'08:00','08:30','CHECKED_IN',1);

create function pg_temp.as_user(p_sub text, p_role text) returns void language sql as $$
  select set_config('request.jwt.claims', jsonb_build_object('sub', p_sub, 'role', 'authenticated', 'user_role', p_role)::text, true);
$$;
create function pg_temp.files() returns text language sql as $$
  select coalesce(string_agg(split_part(name, '/', 4), ',' order by name), '') from storage.objects where bucket_id = 'medical-files'
$$;
create function pg_temp.opened() returns bigint language sql security definer as $$
  select count(*) from public.audit_logs where action = 'READ' and entity = 'lab_file'
$$;

select pg_temp.as_user('44444444-4444-4444-4444-444444444444', 'doctor');
select public.call_patient('aa000000-0000-0000-0000-000000000001');
select public.save_diagnosis('aa000000-0000-0000-0000-000000000001', p_icd10_code => 'T32A');
select set_config('test.labs', public.order_lab_tests('aa000000-0000-0000-0000-000000000001', array(select id from public.lab_test_catalog where code in ('GLU','LIPID')))::text, true);
select set_config('test.lab1', (current_setting('test.labs')::uuid[])[1]::text, true), set_config('test.lab2', (current_setting('test.labs')::uuid[])[2]::text, true);
select set_config('test.dir', 'fa000000-0000-0000-0000-000000000001/labs/' || current_setting('test.lab1'), true);
insert into storage.objects (bucket_id, name) values
('medical-files', current_setting('test.dir') || '/moi.pdf'),
('medical-files', current_setting('test.dir') || '/cu.pdf');
select set_config('test.open', format('select public.open_lab_file(%L)', current_setting('test.lab1')), true);

set local role authenticated;
select throws_ok(current_setting('test.open'), 'P0001', 'FILE_NOT_FOUND', 'doctor: no file attached yet');
reset role;
select public.record_lab_result(current_setting('test.lab1')::uuid, '[{"code":"GLU","name":"Glucose","unit":"mmol/L","value":5,"ref_low":3.9,"ref_high":6.1}]', p_attachment_path => current_setting('test.dir') || '/moi.pdf');

set local role authenticated;
select is(pg_temp.files(), '', 'doctor: storage shows nothing before opening');
select is(public.open_lab_file(current_setting('test.lab1')::uuid), current_setting('test.dir') || '/moi.pdf', 'doctor: opening returns the path');
select is(pg_temp.files(), 'moi.pdf', 'doctor: only the attached file can be read after opening');
select is(pg_temp.opened(), 1::bigint, 'doctor: opening is logged');
select throws_ok(format('select public.open_lab_file(%L)', current_setting('test.lab2')), 'P0001', 'FILE_NOT_FOUND', 'doctor: an order without a file');
select throws_ok('select public.open_lab_file(null)', 'P0001', 'FILE_NOT_FOUND', 'doctor: null order');

select pg_temp.as_user('99999999-9999-9999-9999-999999999999', 'doctor');
select throws_ok(current_setting('test.open'), 'P0001', 'FILE_NOT_FOUND', 'other doctor cannot open');
select is(pg_temp.files(), '', 'other doctor does not gain from the first opening');
select pg_temp.as_user('11111111-1111-1111-1111-111111111111', 'patient');
select throws_ok(current_setting('test.open'), 'P0001', 'FILE_NOT_FOUND', 'owner cannot open before signing');
reset role;

select pg_temp.as_user('44444444-4444-4444-4444-444444444444', 'doctor');
select public.cancel_lab_order(current_setting('test.lab2')::uuid, 'KHONG LAM');
select public.call_patient('aa000000-0000-0000-0000-000000000001') where exists (select 1 from public.appointments where id = 'aa000000-0000-0000-0000-000000000001' and status = 'TESTING');
select public.sign_encounter('aa000000-0000-0000-0000-000000000001');

set local role authenticated;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111', 'patient');
select is(pg_temp.files(), '', 'owner: storage shows nothing before opening');
select lives_ok(current_setting('test.open'), 'owner opens after signing');
select is(pg_temp.files(), 'moi.pdf', 'owner reads the file after opening');
reset role;
update public.audit_logs set occurred_at = now() - interval '61 seconds' where entity = 'lab_file' and actor_user_id = '11111111-1111-1111-1111-111111111111';
set local role authenticated;
select is(pg_temp.files(), '', 'owner: the opening lapses after a minute');
select pg_temp.as_user(sub, role) from (values ('22222222-2222-2222-2222-222222222222','patient')) v(sub, role);
select throws_ok(current_setting('test.open'), 'P0001', 'FILE_NOT_FOUND', 'other patient cannot open');
select pg_temp.as_user('33333333-3333-3333-3333-333333333333', 'receptionist');
select throws_ok(current_setting('test.open'), 'P0001', 'FILE_NOT_FOUND', 'receptionist cannot open');
select pg_temp.as_user('55555555-5555-5555-5555-555555555555', 'admin');
select throws_ok(current_setting('test.open'), 'P0001', 'FILE_NOT_FOUND', 'admin cannot open');
select is(pg_temp.opened(), 2::bigint, 'refused openings are not logged as read');
reset role;
set local role anon;
select throws_ok(current_setting('test.open'), '42501', null, 'anon cannot open');
reset role;
set local role service_role;
select throws_ok(current_setting('test.open'), '42501', null, 'service_role cannot open');
reset role;

set local role authenticated;
select pg_temp.as_user('55555555-5555-5555-5555-555555555555', 'admin');
select throws_ok($$update public.users set is_active = false where id = '55555555-5555-5555-5555-555555555555'$$, 'P0001', 'OWN_ACCOUNT', 'admin cannot lock their own account');
select throws_ok($$update public.users set role = 'patient' where id = '55555555-5555-5555-5555-555555555555'$$, 'P0001', 'OWN_ACCOUNT', 'admin cannot change their own role');
select results_eq($$update public.users set full_name = 'Quan Tri Moi' where id = '55555555-5555-5555-5555-555555555555' returning full_name$$, array['Quan Tri Moi'], 'admin still renames their own account');
select results_eq($$update public.users set is_active = false where id = '44444444-4444-4444-4444-444444444444' returning is_active$$, array[false], 'admin locks a doctor');
select results_eq($$update public.users set is_active = false where id = '55555555-5555-5555-5555-555555555556' returning is_active$$, array[false], 'admin locks another admin');
select pg_temp.as_user('55555555-5555-5555-5555-555555555556', 'admin');
select is_empty($$update public.users set is_active = true where id = '55555555-5555-5555-5555-555555555556' returning 1$$, 'locked admin cannot unlock themself');
select pg_temp.as_user('44444444-4444-4444-4444-444444444444', 'doctor');
select throws_ok(current_setting('test.open'), 'P0001', 'FILE_NOT_FOUND', 'locked doctor cannot open the file');
select is(pg_temp.files(), '', 'locked doctor loses a file opened a moment ago');
select throws_ok($$select public.get_encounter('aa000000-0000-0000-0000-000000000001')$$, 'P0001', null, 'locked doctor cannot read the visit');
select pg_temp.as_user('55555555-5555-5555-5555-555555555555', 'admin');
select results_eq($$update public.users set is_active = true where id = '44444444-4444-4444-4444-444444444444' returning is_active$$, array[true], 'admin unlocks the doctor');
select pg_temp.as_user('44444444-4444-4444-4444-444444444444', 'doctor');
select lives_ok(current_setting('test.open'), 'unlocked doctor opens the file again');
select pg_temp.as_user('33333333-3333-3333-3333-333333333333', 'receptionist');
select is_empty($$update public.users set is_active = false where id = '44444444-4444-4444-4444-444444444444' returning 1$$, 'receptionist cannot lock anyone');
reset role;
select is((select count(*) from public.audit_logs where action = 'STATUS_CHANGE' and entity = 'users' and entity_id = '44444444-4444-4444-4444-444444444444' and actor_user_id = '55555555-5555-5555-5555-555555555555'), 2::bigint, 'locking and unlocking are logged');

select * from finish();
rollback;
