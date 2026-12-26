begin;
create extension if not exists pgtap with schema extensions;
select plan(107);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('22222222-2222-2222-2222-222222222222','b@test.local','{"full_name":"Nguoi Dung B","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('66666666-6666-6666-6666-666666666661','m@test.local','{"full_name":"Thanh Vien","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('66666666-6666-6666-6666-666666666662','v@test.local','{"full_name":"Bi Thu Hoi","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('66666666-6666-6666-6666-666666666663','i@test.local','{"full_name":"Chua Nhan Loi","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('33333333-3333-3333-3333-333333333333','r@test.local','{}','{"app_role":"receptionist","full_name":"Le Tan R"}'),
('44444444-4444-4444-4444-444444444444','doctor@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D1"}'),
('99999999-9999-9999-9999-999999999999','doctor2@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D2"}'),
('55555555-5555-5555-5555-555555555555','e@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E"}');
insert into public.doctors (id, user_id, specialty_id, degree, license_number, is_active) values
('77777777-7777-7777-7777-777777777777','44444444-4444-4444-4444-444444444444',(select id from public.specialties where code='NOIKHOA'),'BSCKI','LIC-PR-D1',true),
('88888888-8888-8888-8888-888888888888','99999999-9999-9999-9999-999999999999',(select id from public.specialties where code='NHI'),null,'LIC-PR-D2',true);
insert into public.icd10_codes (code, name_vi, allow_primary_diagnosis, is_active) values ('T28A','Benh chinh',true,true),('T28B','Benh kem',true,true);
insert into public.family_profiles (id, owner_user_id, full_name, date_of_birth, gender, relationship, phone) values
('fa000000-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','Con Cua A','2015-05-05','MALE','child','0900000001'),
('fa000000-0000-0000-0000-000000000002',null,'Khach Vang Lai','1980-05-05','MALE','other','0900000002');
insert into public.profile_members (profile_id, user_id, status) values
('fa000000-0000-0000-0000-000000000001','66666666-6666-6666-6666-666666666661','ACTIVE'),
('fa000000-0000-0000-0000-000000000001','66666666-6666-6666-6666-666666666662','REVOKED'),
('fa000000-0000-0000-0000-000000000001','66666666-6666-6666-6666-666666666663','INVITED');
insert into public.appointments (id, booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status, queue_number, symptoms_note)
select ('aa000000-0000-0000-0000-00000000000' || n)::uuid, 'PR-' || n, ('fa000000-0000-0000-0000-00000000000' || p)::uuid, '77777777-7777-7777-7777-777777777777',
  (now() at time zone 'Asia/Ho_Chi_Minh')::date - ago, ('08:' || n || '0')::time, ('08:' || n || '5')::time, 'CHECKED_IN', n, 'NOTE-' || n
from (values (1,1,0),(2,1,3),(3,1,0),(4,2,0)) v(n, p, ago);

create function pg_temp.as_user(p_sub text, p_role text) returns void language sql as $$
  select set_config('request.jwt.claims', jsonb_build_object('sub', p_sub, 'role', 'authenticated', 'user_role', p_role)::text, true);
$$;
create function pg_temp.a(n int) returns uuid language sql as $$ select ('aa000000-0000-0000-0000-00000000000' || n)::uuid $$;
create function pg_temp.item(p_brand text, p_days int) returns jsonb language sql as $$
  select jsonb_build_object('drug_id', (select id from public.drugs where brand_name = p_brand), 'dose_quantity', 1, 'time_slots', array['08:00','20:00'], 'duration_days', p_days, 'notes', 'DAN-' || p_brand)
$$;
create function pg_temp.rx(n int, p_status text default 'ACTIVE') returns uuid language sql security definer as $$
  select p.id from public.prescriptions p join public.medical_records m on m.id = p.medical_record_id where m.appointment_id = pg_temp.a(n) and p.status::text = p_status
$$;
create function pg_temp.sig(n int, variadic p text[]) returns text language sql as $$
  select public.check_prescription_safety(pg_temp.a(n), array(select id from public.drugs where brand_name = any(p))) ->> 'high_signature'
$$;
create function pg_temp.keys(p jsonb) returns text language sql as $$ select string_agg(k, ',' order by k collate "C") from jsonb_object_keys(p) k $$;

select pg_temp.as_user('44444444-4444-4444-4444-444444444444', 'doctor');
select public.call_patient(pg_temp.a(n)) from generate_series(1,4) n;
select public.save_vital_signs(pg_temp.a(1), p_pulse => 80, p_weight_kg => 25, p_height_cm => 125);
select public.save_diagnosis(pg_temp.a(n), p_icd10_code => 'T28A', p_secondary_icd10_codes => array['T28B'], p_subjective_symptoms => 'CO-NANG', p_objective_findings => 'THUC-THE', p_diagnosis_text => 'CHAN-DOAN-' || n, p_doctor_advice => 'LOI-DAN') from generate_series(1,4) n;
select set_config('test.labs', public.order_lab_tests(pg_temp.a(1), array(select id from public.lab_test_catalog where code in ('GLU','LIPID')))::text, true);
select set_config('test.lab1', (current_setting('test.labs')::uuid[])[1]::text, true), set_config('test.lab2', (current_setting('test.labs')::uuid[])[2]::text, true);
insert into storage.objects (bucket_id, name) values
('medical-files','fa000000-0000-0000-0000-000000000001/labs/' || current_setting('test.lab1') || '/moi.pdf'),
('medical-files','fa000000-0000-0000-0000-000000000001/labs/' || current_setting('test.lab1') || '/bi-thay.pdf');
select public.record_lab_result(current_setting('test.lab1')::uuid, '[{"code":"GLU","name":"Glucose","unit":"mmol/L","value":9,"ref_low":3.9,"ref_high":6.1}]', p_attachment_path => 'fa000000-0000-0000-0000-000000000001/labs/' || current_setting('test.lab1') || '/moi.pdf');
select public.cancel_lab_order(current_setting('test.lab2')::uuid, 'KHONG-LAM');
select public.call_patient(pg_temp.a(1));
select public.save_prescription_draft(pg_temp.a(1), jsonb_build_array(pg_temp.item('Coumadin', 5), pg_temp.item('Aspirin', 5)));
select public.save_prescription_draft(pg_temp.a(3), jsonb_build_array(pg_temp.item('Norvasc', 5)));
select public.save_prescription_draft(pg_temp.a(4), jsonb_build_array(pg_temp.item('Norvasc', 5)));

create temp table calls (name text, q text, err text);
grant select on calls to authenticated, anon, service_role;
insert into calls values
('get_visit_result', format('select public.get_visit_result(%L)', pg_temp.a(1)), 'ENCOUNTER_NOT_FOUND'),
('get_medical_timeline', 'select public.get_medical_timeline(''fa000000-0000-0000-0000-000000000001'')', 'PROFILE_NOT_FOUND');

set local role authenticated;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111', 'patient');
select throws_ok(format('select public.get_visit_result(%L)', pg_temp.a(1)), 'P0001', 'ENCOUNTER_NOT_FOUND', 'unsigned: owner cannot open the visit');
select throws_ok(format('select public.export_prescription(%L)', pg_temp.rx(1, 'DRAFT')), 'P0001', 'PRESCRIPTION_NOT_FOUND', 'unsigned: owner cannot export the draft');
select is(public.get_medical_timeline('fa000000-0000-0000-0000-000000000001'), '{"visits":[],"current_medications":[]}'::jsonb, 'unsigned: timeline is empty');
select is((select count(*)::int from storage.objects where bucket_id = 'medical-files'), 0, 'unsigned: owner reads no file');
select pg_temp.as_user('44444444-4444-4444-4444-444444444444', 'doctor');
select throws_ok(format('select public.export_prescription(%L)', pg_temp.rx(1, 'DRAFT')), 'P0001', 'PRESCRIPTION_NOT_FOUND', 'unsigned: doctor cannot export the draft');
reset role;

select public.sign_encounter(pg_temp.a(1), 'LY-DO-VAN-KE', pg_temp.sig(1, 'Coumadin', 'Aspirin'));
select public.sign_encounter(pg_temp.a(2));
select public.sign_encounter(pg_temp.a(4));
insert into calls values ('export_prescription', format('select public.export_prescription(%L)', pg_temp.rx(1)), 'PRESCRIPTION_NOT_FOUND');

create temp table outsiders (who text, sub text, role text);
grant select on outsiders to authenticated;
insert into outsiders values
('revoked member','66666666-6666-6666-6666-666666666662','patient'),
('invited, not accepted','66666666-6666-6666-6666-666666666663','patient'),
('other patient','22222222-2222-2222-2222-222222222222','patient'),
('receptionist','33333333-3333-3333-3333-333333333333','receptionist'),
('admin','55555555-5555-5555-5555-555555555555','admin'),
('other doctor','99999999-9999-9999-9999-999999999999','doctor'),
('patient claiming doctor','22222222-2222-2222-2222-222222222222','doctor');
select set_config('test.audit', (select count(*) from public.audit_logs)::text, true);
set local role authenticated;
create function pg_temp.refused(p_who text, p_sub text, p_role text) returns setof text language plpgsql as $f$
declare c record;
begin
  perform pg_temp.as_user(p_sub, p_role);
  for c in select * from calls loop
    return next throws_ok(c.q, 'P0001', c.err, 'refused: ' || p_who || ': ' || c.name);
  end loop;
  return next is((select count(*)::int from storage.objects where bucket_id = 'medical-files'), 0, 'refused: ' || p_who || ': lab file');
end $f$;
select pg_temp.refused(who, sub, role) from outsiders;
select pg_temp.as_user('44444444-4444-4444-4444-444444444444', 'doctor');
select throws_ok(q, 'P0001', err, 'refused: treating doctor uses get_encounter instead: ' || name) from calls where name <> 'export_prescription';
reset role;
set local role anon;
select throws_ok(q, '42501', null, 'refused: anon: ' || name) from calls;
reset role;
set local role service_role;
select throws_ok(q, '42501', null, 'refused: service_role: ' || name) from calls;
reset role;
select is((select count(*) from public.audit_logs)::text, current_setting('test.audit'), 'refused: nothing is logged as read');

create temp table results (who text, visit jsonb, timeline jsonb, export jsonb);
grant select, insert on results to authenticated;
set local role authenticated;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111', 'patient');
insert into results select 'owner', public.get_visit_result(pg_temp.a(1)), public.get_medical_timeline('fa000000-0000-0000-0000-000000000001'), public.export_prescription(pg_temp.rx(1));
select ok(public.open_lab_file(current_setting('test.lab1')::uuid) is not null, 'allowed: owner opens the lab file');
select is((select string_agg(split_part(name, '/', 4), ',') from storage.objects where bucket_id = 'medical-files'), 'moi.pdf', 'allowed: owner reads only the file attached to the result');
select throws_ok(format('insert into storage.objects (bucket_id, name) values (''medical-files'', %L)', 'fa000000-0000-0000-0000-000000000001/labs/' || current_setting('test.lab1') || '/x.pdf'), '42501', null, 'allowed: owner still cannot upload');
select pg_temp.as_user('66666666-6666-6666-6666-666666666661', 'patient');
insert into results select 'member', public.get_visit_result(pg_temp.a(1)), public.get_medical_timeline('fa000000-0000-0000-0000-000000000001'), public.export_prescription(pg_temp.rx(1));
select ok(public.open_lab_file(current_setting('test.lab1')::uuid) is not null, 'allowed: member opens the lab file');
select is((select count(*)::int from storage.objects where bucket_id = 'medical-files'), 1, 'allowed: member reads the lab file');
select pg_temp.as_user('44444444-4444-4444-4444-444444444444', 'doctor');
insert into results (who, export) select 'doctor', public.export_prescription(pg_temp.rx(1));
select is(public.export_prescription(pg_temp.rx(4)) -> 'profile' ->> 'full_name', 'Khach Vang Lai', 'allowed: doctor exports for a walk-in patient');
reset role;

select is((select visit from results where who='member'), (select visit from results where who='owner'), 'member sees the same visit as the owner');
select is((select timeline from results where who='member'), (select timeline from results where who='owner'), 'member sees the same timeline as the owner');
select is((select export from results where who='doctor'), (select export from results where who='owner'), 'doctor exports the same document as the owner');
select results_eq(
  $$select actor_role || ':' || action || ':' || entity || ':' || count(*) from (select * from public.audit_logs order by id offset current_setting('test.audit')::int) l group by actor_role, action, entity order by 1$$,
  array['doctor:EXPORT:prescriptions:2','patient:EXPORT:prescriptions:2','patient:READ:lab_file:2','patient:READ:medical_records:2','patient:READ:medical_timeline:2'], 'audit: one row per call');
select is((select count(*)::int from public.audit_logs where metadata::text like '%' || (select verify_token from public.prescriptions where id = pg_temp.rx(1)) || '%'), 0, 'audit: QR code is never logged');

select set_config('test.visit', (select visit from results where who='owner')::text, true);
select is(pg_temp.keys(current_setting('test.visit')::jsonb), 'appointment,cancelled_prescriptions,doctor,lab_orders,prescription,profile,record', 'visit: keys');
select is(pg_temp.keys(current_setting('test.visit')::jsonb->'prescription'), 'end_date,id,items,prescription_code,signed_at,start_date,status,verify_token', 'visit: prescription keys, no safety result and no override reason');
select unalike((select visit::text || timeline::text || export::text from results where who='owner'), '%LY-DO-VAN-KE%', 'patient never sees the override reason');
select unalike((select visit::text || timeline::text || export::text from results where who='owner'), '%high_signature%', 'patient never sees the safety result');
select is(current_setting('test.visit')::jsonb->'doctor', jsonb_build_object('full_name','Bac Si D1','degree','BSCKI','specialty_name',(select name from public.specialties where code='NOIKHOA')), 'visit: doctor');
select is((select concat_ws('|', r->>'subjective_symptoms', r->>'objective_findings', r->>'icd10_code', r->>'icd10_name', r->'secondary_icd10'->0->>'code', r->>'diagnosis_text', r->>'doctor_advice', r->>'bmi') from (select current_setting('test.visit')::jsonb->'record' r) x), 'CO-NANG|THUC-THE|T28A|Benh chinh|T28B|CHAN-DOAN-1|LOI-DAN|16.0', 'visit: clinical content');
select is((select string_agg(concat_ws(':', o->>'status', o->>'cancelled_reason', o->'metrics'->0->>'flag'), ',' order by o->>'status') from jsonb_array_elements(current_setting('test.visit')::jsonb->'lab_orders') o), 'CANCELLED:KHONG-LAM,COMPLETED:HIGH', 'visit: lab results and cancellation');
select matches(current_setting('test.visit')::jsonb->'prescription'->>'verify_token', '^[A-Za-z0-9_-]{43}$', 'visit: QR code format');
select is((select count(distinct verify_token)::int from public.prescriptions), (select count(*)::int from public.prescriptions), 'each prescription has its own QR code');

select set_config('test.time', (select timeline from results where who='owner')::text, true);
select is(pg_temp.keys(current_setting('test.time')::jsonb), 'current_medications,visits', 'timeline: keys');
select is((select string_agg(v->>'diagnosis_text', ',' order by o) from jsonb_array_elements(current_setting('test.time')::jsonb->'visits') with ordinality x(v, o)), 'CHAN-DOAN-1,CHAN-DOAN-2', 'timeline: signed visits only, newest first');
select is(pg_temp.keys(current_setting('test.time')::jsonb->'visits'->0), 'appointment_date,appointment_id,diagnosis_text,doctor_name,icd10_code,icd10_name,kind,lab_tests,prescription_code,specialty_name', 'timeline: visit keys');
select is((select concat_ws('|', v->>'kind', jsonb_array_length(v->'lab_tests'), v->>'prescription_code' = (select prescription_code from public.prescriptions where id = pg_temp.rx(1))) from (select current_setting('test.time')::jsonb->'visits'->0 v) x), 'VISIT|1|t', 'timeline: completed tests and prescription code');
select is(current_setting('test.time')::jsonb->'visits'->1->'prescription_code', 'null'::jsonb, 'timeline: visit without a prescription');
select is((select string_agg(m->>'drug_name', ',' order by m->>'drug_name') from jsonb_array_elements(current_setting('test.time')::jsonb->'current_medications') m), (select string_agg(drug_name_raw, ',' order by drug_name_raw) from public.prescription_items where prescription_id = pg_temp.rx(1)), 'timeline: current medications');

select set_config('test.export', (select export from results where who='owner')::text, true);
select is(pg_temp.keys(current_setting('test.export')::jsonb), 'doctor,prescription,profile,record', 'export: keys');
select is(current_setting('test.export')::jsonb->'profile', '{"full_name":"Con Cua A","birth_year":2015,"gender":"MALE"}'::jsonb, 'export: patient without internal ids or full birth date');
select is(pg_temp.keys(current_setting('test.export')::jsonb->'record'), 'diagnosis_text,doctor_advice,icd10_code,icd10_name,re_exam_date,secondary_icd10', 'export: no vital signs, symptoms or findings');
select is(current_setting('test.export')::jsonb->'prescription', current_setting('test.visit')::jsonb->'prescription', 'export: same prescription as the visit');

set local role authenticated;
select pg_temp.as_user('44444444-4444-4444-4444-444444444444', 'doctor');
select is(public.get_encounter(pg_temp.a(1))->'prescription'->>'override_warning_reason', 'LY-DO-VAN-KE', 'doctor still sees the override reason');
select is(public.get_encounter(pg_temp.a(1))->'prescription'->'verify_token', null, 'doctor page does not carry the QR code');
select set_config('test.old', pg_temp.rx(1)::text, true);
select public.replace_prescription(pg_temp.rx(1), jsonb_build_array(pg_temp.item('Norvasc', 7)), 'DOI-THUOC');
select throws_ok(format('select public.export_prescription(%L)', current_setting('test.old')), 'P0001', 'PRESCRIPTION_NOT_ACTIVE', 'cancelled: doctor cannot export');
select pg_temp.as_user('11111111-1111-1111-1111-111111111111', 'patient');
select throws_ok(format('select public.export_prescription(%L)', current_setting('test.old')), 'P0001', 'PRESCRIPTION_NOT_ACTIVE', 'cancelled: owner cannot export');
select set_config('test.visit2', public.get_visit_result(pg_temp.a(1))::text, true);
select is(current_setting('test.visit2')::jsonb->'cancelled_prescriptions'->0->>'cancelled_reason', 'DOI-THUOC', 'cancelled: owner sees the reason');
select is(pg_temp.keys(current_setting('test.visit2')::jsonb->'cancelled_prescriptions'->0), 'cancelled_reason,id,items,prescription_code,signed_at', 'cancelled: no QR code');
select isnt(current_setting('test.visit2')::jsonb->'prescription'->>'verify_token', current_setting('test.visit')::jsonb->'prescription'->>'verify_token', 'replaced: new QR code');
select lives_ok(format('select public.export_prescription(%L)', pg_temp.rx(1)), 'replaced: owner exports the new one');
select throws_ok(format('select %I from public.prescriptions', c), '42501', null, 'table stays closed: ' || c) from unnest(array['id','verify_token']) c;
select throws_ok('select public.get_visit_result(null)', 'P0001', 'ENCOUNTER_NOT_FOUND', 'null visit');
select throws_ok('select public.get_medical_timeline(null)', 'P0001', 'PROFILE_NOT_FOUND', 'null profile');
select throws_ok('select public.export_prescription(null)', 'P0001', 'PRESCRIPTION_NOT_FOUND', 'null prescription');
reset role;
select throws_ok(format('update public.prescriptions set verify_token = ''x'' where id = %L', pg_temp.rx(1)), 'P0001', 'PRESCRIPTION_LOCKED', 'QR code cannot be changed after signing');

update calls set q = format('select public.export_prescription(%L)', pg_temp.rx(1)) where name = 'export_prescription';
update public.users set is_active = false where id = '44444444-4444-4444-4444-444444444444';
set local role authenticated;
select pg_temp.refused('locked doctor', '44444444-4444-4444-4444-444444444444', 'doctor');
reset role;
update public.users set is_active = false where id = '66666666-6666-6666-6666-666666666661';
set local role authenticated;
select pg_temp.refused('locked member', '66666666-6666-6666-6666-666666666661', 'patient');
reset role;
update public.users set is_active = true where id = '66666666-6666-6666-6666-666666666661';
update public.users set is_active = false where id = '11111111-1111-1111-1111-111111111111';
set local role authenticated;
select pg_temp.refused('locked owner', '11111111-1111-1111-1111-111111111111', 'patient');
select pg_temp.refused('member of a locked owner', '66666666-6666-6666-6666-666666666661', 'patient');
reset role;
update public.users set is_active = true where id = '11111111-1111-1111-1111-111111111111';
update public.family_profiles set deleted_at = now() where id = 'fa000000-0000-0000-0000-000000000001';
set local role authenticated;
select pg_temp.refused('owner of a deleted profile', '11111111-1111-1111-1111-111111111111', 'patient');
reset role;

select results_eq($$select (p.proname || ':' || p.prosecdef || ':' || array_to_string(p.proconfig, ',') || ':' || has_function_privilege('anon', p.oid, 'execute') || ':' || has_function_privilege('authenticated', p.oid, 'execute') || ':' || has_function_privilege('service_role', p.oid, 'execute')) collate "default"
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname in ('public','private') and p.proname in ('get_visit_result','get_medical_timeline','export_prescription','build_visit_detail','build_current_medications') order by p.proname::text collate "C"$$,
  array['build_current_medications:true:search_path="":false:false:false','build_visit_detail:true:search_path="":false:false:false','export_prescription:true:search_path="":false:true:false','get_medical_timeline:true:search_path="":false:true:false','get_visit_result:true:search_path="":false:true:false'],
  'functions: definer, fixed search_path, only signed-in users call the public ones');

select * from finish();
rollback;
