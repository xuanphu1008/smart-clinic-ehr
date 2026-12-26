begin;
create extension if not exists pgtap with schema extensions;
select plan(197);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('33333333-3333-3333-3333-333333333333','r@test.local','{}','{"app_role":"receptionist","full_name":"Le Tan R"}'),
('44444444-4444-4444-4444-444444444444','doctor@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D1"}'),
('99999999-9999-9999-9999-999999999999','doctor2@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D2"}'),
('55555555-5555-5555-5555-555555555555','e@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E"}');

insert into public.doctors (id, user_id, specialty_id, license_number, is_active) values
('77777777-7777-7777-7777-777777777777','44444444-4444-4444-4444-444444444444',(select id from public.specialties where code='NOIKHOA'),'LIC-MR-D1',true),
('88888888-8888-8888-8888-888888888888','99999999-9999-9999-9999-999999999999',(select id from public.specialties where code='NHI'),'LIC-MR-D2',true);

insert into public.icd10_codes (code, name_vi, allow_primary_diagnosis, is_active) values
('T21A','Benh chinh A',true,true),
('T21B','Benh kem B',true,true),
('T21C','Ma cam lam benh chinh',false,true),
('T21D','Ma ngung dung',true,false);
insert into public.icd10_codes (code, name_vi)
select 'T21X' || g, 'Ma phu ' || g from generate_series(1, 21) g;

select set_config('test.p',(select id::text from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111' and relationship='self'),true);
select set_config('test.today',((now() at time zone 'Asia/Ho_Chi_Minh')::date)::text,true);

insert into public.appointments (id, booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status, queue_number, symptoms_note)
select v.id::uuid, v.code, current_setting('test.p')::uuid, v.doctor::uuid, current_setting('test.today')::date, v.s::time, v.s::time + interval '15 minutes', v.st::public.appointment_status, v.q, 'Dau dau'
from (values
  ('a0000000-0000-0000-0000-000000000001','MR-1','77777777-7777-7777-7777-777777777777','08:00','CHECKED_IN',1),
  ('a0000000-0000-0000-0000-000000000002','MR-2','77777777-7777-7777-7777-777777777777','08:15','CHECKED_IN',2),
  ('a0000000-0000-0000-0000-000000000003','MR-3','77777777-7777-7777-7777-777777777777','08:30','CHECKED_IN',3),
  ('a0000000-0000-0000-0000-000000000004','MR-4','77777777-7777-7777-7777-777777777777','08:45','CHECKED_IN',4),
  ('a0000000-0000-0000-0000-000000000005','MR-5','77777777-7777-7777-7777-777777777777','09:00','CONFIRMED',null),
  ('a0000000-0000-0000-0000-000000000006','MR-6','88888888-8888-8888-8888-888888888888','09:15','CONFIRMED',null),
  ('a0000000-0000-0000-0000-000000000007','MR-7','77777777-7777-7777-7777-777777777777','09:30','IN_CONSULTATION',5)
) v(id, code, doctor, s, st, q);

select set_config('test.a1','a0000000-0000-0000-0000-000000000001',true);
select set_config('test.a2','a0000000-0000-0000-0000-000000000002',true);
select set_config('test.a3','a0000000-0000-0000-0000-000000000003',true);
select set_config('test.a4','a0000000-0000-0000-0000-000000000004',true);
select set_config('test.a5','a0000000-0000-0000-0000-000000000005',true);
select set_config('test.a7','a0000000-0000-0000-0000-000000000007',true);

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"patient"}';
select throws_ok(format('select public.call_patient(%L)', current_setting('test.a1')),'P0001','NOT_ALLOWED','call_patient: stale role claim is rejected');
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select lives_ok(format('select public.call_patient(%L)', current_setting('test.a1')),'call_patient: doctor calls');
select lives_ok(format('select public.order_lab_tests(%L, array(select id from public.lab_test_catalog where code=''GLU''))', current_setting('test.a1')),'call_patient: to testing');
select lives_ok(format('select public.call_patient(%L)', current_setting('test.a1')),'call_patient: call back from testing');
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select lives_ok(format('select public.call_patient(%L)', current_setting('test.a2')),'call_patient: receptionist calls');
reset role;
select is((select count(*)::int from public.medical_records where appointment_id=current_setting('test.a1')::uuid),1,'draft: exactly one record after calling back');
select is((select count(*)::int from public.medical_records where appointment_id=current_setting('test.a2')::uuid and doctor_id='77777777-7777-7777-7777-777777777777' and profile_id=current_setting('test.p')::uuid and signed_at is null),1,'draft: receptionist call creates a draft');
select is((select count(*)::int from public.audit_logs where action='CREATE' and entity='medical_records'),2,'audit: one CREATE per draft');

create temp table calls (name text, q text, err text);
grant select on calls to authenticated, anon, service_role;
insert into calls values
('save_vital_signs', format('select public.save_vital_signs(%L, p_pulse => 80)', current_setting('test.a1')), 'NOT_TREATING_DOCTOR'),
('save_diagnosis', format('select public.save_diagnosis(%L, p_diagnosis_text => ''x'')', current_setting('test.a1')), 'NOT_TREATING_DOCTOR'),
('record_doctor_allergy', format('select public.record_doctor_allergy(%L, ''Tom'')', current_setting('test.a1')), 'NOT_TREATING_DOCTOR'),
('record_doctor_condition', format('select public.record_doctor_condition(%L, ''Hen'')', current_setting('test.a1')), 'NOT_TREATING_DOCTOR'),
('delete_doctor_health_entry', 'select public.delete_doctor_health_entry(''ALLERGY'', gen_random_uuid())', 'RECORD_NOT_FOUND'),
('get_encounter', format('select public.get_encounter(%L)', current_setting('test.a1')), 'NOT_TREATING_DOCTOR');

set local role authenticated;
set local request.jwt.claims = '{"sub":"99999999-9999-9999-9999-999999999999","role":"authenticated","user_role":"doctor"}';
select throws_ok(q,'P0001',err,'other doctor: ' || name) from calls;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select throws_ok(q,'P0001',err,'receptionist: ' || name) from calls;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select throws_ok(q,'P0001',err,'admin: ' || name) from calls;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select throws_ok(q,'P0001',err,'owner patient: ' || name) from calls;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"patient"}';
select throws_ok(q,'P0001',err,'doctor with stale claim: ' || name) from calls;

select throws_ok('select * from public.medical_records','42501',null,'table: no select');
select throws_ok(format('insert into public.medical_records (appointment_id, profile_id, doctor_id) values (%L, %L, ''77777777-7777-7777-7777-777777777777'')', current_setting('test.a3'), current_setting('test.p')),'42501',null,'table: no insert');
select throws_ok('update public.medical_records set diagnosis_text=''x''','42501',null,'table: no update');
select throws_ok('delete from public.medical_records','42501',null,'table: no delete');
reset role;
select is(has_table_privilege(r, 'public.medical_records', 'select,insert,update,delete'), false, 'table: no privilege for ' || r) from unnest(array['anon','authenticated','service_role']) r;
select is((select count(*)::int from pg_policies where schemaname='public' and tablename='medical_records'),0,'table: no policy');
select is((select relrowsecurity from pg_class where oid='public.medical_records'::regclass),true,'table: rls on');

select is(has_function_privilege(r, f, 'execute'), false, 'grants: ' || r || ' cannot execute ' || f)
from unnest(array['anon','service_role']) r, unnest(array[
  'public.save_vital_signs(uuid,int,int,int,numeric,int,int,numeric,numeric)',
  'public.save_diagnosis(uuid,text,text,text,text[],text,text,date)',
  'public.record_doctor_allergy(uuid,text,uuid,text,public.allergy_severity)',
  'public.record_doctor_condition(uuid,text,text,date)',
  'public.delete_doctor_health_entry(text,uuid)',
  'public.get_encounter(uuid)',
  'public.call_patient(uuid)',
  'public.cancel_appointment(uuid,text)',
  'private.lock_open_encounter(uuid)',
  'private.guard_signed_record()']) f;
select is(has_function_privilege('authenticated', f, 'execute'), false, 'grants: authenticated cannot execute ' || f)
from unnest(array['private.lock_open_encounter(uuid)','private.guard_signed_record()','private.transition_appointment(uuid,public.appointment_status,text)']) f;

set local role anon;
select throws_ok(q,'42501',null,'anon: ' || name) from calls;
reset role;
set local role service_role;
select throws_ok(q,'42501',null,'service_role: ' || name) from calls;
reset role;

create temp table bounds (param text, lo_ok numeric, hi_ok numeric, lo_bad numeric, hi_bad numeric);
insert into bounds values
('p_pulse',20,250,19,251),
('p_systolic',50,300,49,301),
('p_diastolic',20,200,19,201),
('p_temperature',29.95,45.04,29.94,45.05),
('p_respiratory_rate',5,80,4,81),
('p_spo2',50,100,49,101),
('p_weight_kg',0.45,300.04,0.44,300.05),
('p_height_cm',29.95,250.04,29.94,250.05);
grant select on bounds to authenticated;

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select lives_ok(format('select public.save_vital_signs(%L, %s => %s)', current_setting('test.a1'), param, v), 'vitals ok: ' || param || ' = ' || v)
from bounds, unnest(array[lo_ok, hi_ok]) v;
select throws_ok(format('select public.save_vital_signs(%L, %s => %s)', current_setting('test.a1'), param, v), 'P0001', 'VITAL_SIGN_OUT_OF_RANGE', 'vitals out: ' || param || ' = ' || v)
from bounds, unnest(array[lo_bad, hi_bad]) v;
select throws_ok(format('select public.save_vital_signs(%L, %s => ''NaN'')', current_setting('test.a1'), param), 'P0001', 'VITAL_SIGN_OUT_OF_RANGE', 'vitals NaN: ' || param)
from bounds where param in ('p_temperature','p_weight_kg','p_height_cm');
select throws_ok(format('select public.save_vital_signs(%L, p_systolic => 80, p_diastolic => 80)', current_setting('test.a1')),'P0001','BLOOD_PRESSURE_INVALID','bp: equal rejected');
select lives_ok(format('select public.save_vital_signs(%L, p_systolic => 81, p_diastolic => 80)', current_setting('test.a1')),'bp: one above accepted');
select lives_ok(format('select public.save_vital_signs(%L, p_pulse => 70, p_temperature => 36.66, p_weight_kg => 60, p_height_cm => 165)', current_setting('test.a1')),'vitals: full overwrite');
reset role;
select is((select vital_signs from public.medical_records where appointment_id=current_setting('test.a1')::uuid),'{"pulse":70,"temperature":36.7,"weight_kg":60.0,"height_cm":165.0}'::jsonb,'vitals: overwritten, rounded, nulls stripped');

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select throws_ok(format('select public.save_diagnosis(%L, %s => repeat(''a'', 5001))', current_setting('test.a1'), p),'P0001','TEXT_TOO_LONG','diagnosis too long: ' || p)
from unnest(array['p_subjective_symptoms','p_objective_findings','p_diagnosis_text','p_doctor_advice']) p;
select lives_ok(format('select public.save_diagnosis(%L, p_diagnosis_text => repeat(''a'', 5000))', current_setting('test.a1')),'diagnosis: 5000 accepted, no primary code needed');
select throws_ok(format('select public.save_diagnosis(%L, %s)', current_setting('test.a1'), args),'P0001',err,'diagnosis: ' || args)
from (values
  ('p_icd10_code => ''NOPE''','ICD10_CODE_NOT_FOUND'),
  ('p_icd10_code => ''T21D''','ICD10_CODE_NOT_FOUND'),
  ('p_icd10_code => ''T21C''','ICD10_NOT_PRIMARY'),
  ('p_secondary_icd10_codes => array[''NOPE'']','ICD10_CODE_NOT_FOUND'),
  ('p_secondary_icd10_codes => array[''T21D'']','ICD10_CODE_NOT_FOUND'),
  ('p_secondary_icd10_codes => array[''T21B'',null]','ICD10_CODE_NOT_FOUND'),
  ('p_secondary_icd10_codes => array[''  '']','ICD10_CODE_NOT_FOUND'),
  ('p_icd10_code => ''T21A'', p_secondary_icd10_codes => array[''T21A'']','ICD10_DUPLICATE'),
  ('p_secondary_icd10_codes => (select array_agg(''T21X'' || g) from generate_series(1,21) g)','TOO_MANY_CODES'),
  ('p_re_exam_date => current_setting(''test.today'')::date - 1','RE_EXAM_DATE_TOO_EARLY')
) t(args, err);
select lives_ok(format('select public.save_diagnosis(%L, p_secondary_icd10_codes => (select array_agg(''T21X'' || g) from generate_series(1,20) g))', current_setting('test.a1')),'diagnosis: 20 secondary codes accepted');
select lives_ok(format('select public.save_diagnosis(%L, ''  SECRET-S  '', ''   '', ''T21A'', array[''T21C'',''T21B'',''T21C''], ''SECRET-D'', ''SECRET-A'', current_setting(''test.today'')::date)', current_setting('test.a1')),'diagnosis: full save');
select set_config('test.enc', public.get_encounter(current_setting('test.a1')::uuid)::text, true);
reset role;
select is(current_setting('test.enc')::jsonb->'record'->>'subjective_symptoms','SECRET-S','encounter: trimmed text');
select is(current_setting('test.enc')::jsonb->'record'->'objective_findings','null'::jsonb,'encounter: blank becomes null');
select is(current_setting('test.enc')::jsonb->'record'->>'icd10_name','Benh chinh A','encounter: primary name');
select is(current_setting('test.enc')::jsonb->'record'->'secondary_icd10','[{"code":"T21C","name_vi":"Ma cam lam benh chinh"},{"code":"T21B","name_vi":"Benh kem B"}]'::jsonb,'encounter: secondary deduplicated in order');
select is((current_setting('test.enc')::jsonb->'record'->>'bmi')::numeric,22.0,'encounter: bmi');
select is(current_setting('test.enc')::jsonb->'appointment'->>'booking_code','MR-1','encounter: appointment');
select is(current_setting('test.enc')::jsonb->'profile'->>'full_name','Nguoi Dung A','encounter: profile');
select is((select count(*)::int from public.audit_logs where action='READ' and entity='medical_records' and profile_id=current_setting('test.p')::uuid),1,'audit: one READ per get_encounter');

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select lives_ok(format('select public.save_diagnosis(%L, p_doctor_advice => ''Nghi ngoi'')', current_setting('test.a1')),'diagnosis: overwrite');
reset role;
select is((select row(subjective_symptoms, icd10_code, secondary_icd10_codes, diagnosis_text, doctor_advice, re_exam_date)::text from public.medical_records where appointment_id=current_setting('test.a1')::uuid),'(,,{},,"Nghi ngoi",)','diagnosis: whole set overwritten');

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select throws_ok(format('select public.save_vital_signs(%L)', current_setting('test.a5')),'P0001','ENCOUNTER_NOT_OPEN','lock: CONFIRMED is not open');
select throws_ok(format('select public.save_vital_signs(%L)', current_setting('test.a7')),'P0001','ENCOUNTER_NOT_FOUND','lock: no record');
select throws_ok(format('select public.get_encounter(%L)', current_setting('test.a7')),'P0001','ENCOUNTER_NOT_FOUND','get_encounter: no record');
select throws_ok('select public.save_vital_signs(gen_random_uuid())','P0001','APPOINTMENT_NOT_FOUND','lock: unknown appointment');

select throws_ok(format('select public.record_doctor_allergy(%L, %s)', current_setting('test.a1'), args),'P0001',err,'allergy: ' || err)
from (values
  ('repeat(''a'',201)','TEXT_TOO_LONG'),
  ('''x'', p_reaction => repeat(''a'',501)','TEXT_TOO_LONG'),
  ('p_ingredient_id => gen_random_uuid()','INGREDIENT_NOT_FOUND'),
  ('''   ''','ALLERGEN_REQUIRED')
) t(args, err);
select throws_ok(format('select public.record_doctor_condition(%L, %s)', current_setting('test.a1'), args),'P0001',err,'condition: ' || err)
from (values
  ('repeat(''a'',201)','TEXT_TOO_LONG'),
  ('''x'', p_onset_date => date ''1899-12-31''','ONSET_DATE_TOO_EARLY'),
  ('''x'', p_icd10_code => ''T21D''','ICD10_CODE_NOT_FOUND'),
  ('''   ''','CONDITION_REQUIRED'),
  ('''x'', p_onset_date => current_setting(''test.today'')::date + 1','ONSET_DATE_IN_FUTURE')
) t(args, err);
select set_config('test.al', public.record_doctor_allergy(current_setting('test.a1')::uuid, 'SECRET-ALLERGY')::text, true);
select set_config('test.al2', public.record_doctor_allergy(current_setting('test.a1')::uuid, p_ingredient_id => (select id from public.active_ingredients where name='amoxicillin'))::text, true);
select set_config('test.co', public.record_doctor_condition(current_setting('test.a1')::uuid, p_icd10_code => 'T21B')::text, true);
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select set_config('test.self', public.save_profile_allergy(current_setting('test.p')::uuid, 'Tu khai')::text, true);
reset role;
select is((select source::text || recorded_by::text || allergen_text from public.profile_allergies where id=current_setting('test.al2')::uuid),'DOCTOR44444444-4444-4444-4444-444444444444amoxicillin','allergy: source DOCTOR, ingredient name');
select is((select source::text || condition_text from public.profile_conditions where id=current_setting('test.co')::uuid),'DOCTORBenh kem B','condition: source DOCTOR, code name');

set local role authenticated;
set local request.jwt.claims = '{"sub":"99999999-9999-9999-9999-999999999999","role":"authenticated","user_role":"doctor"}';
select throws_ok(format('select public.delete_doctor_health_entry(''ALLERGY'', %L)', current_setting('test.al')),'P0001','RECORD_NOT_FOUND','delete: another treating doctor');
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select throws_ok(format('select public.delete_doctor_health_entry(''OTHER'', %L)', current_setting('test.al')),'P0001','INVALID_KIND','delete: bad kind');
select throws_ok('select public.delete_doctor_health_entry(null, gen_random_uuid())','P0001','INVALID_KIND','delete: null kind');
select throws_ok(format('select public.delete_doctor_health_entry(''ALLERGY'', %L)', current_setting('test.self')),'P0001','RECORD_NOT_FOUND','delete: self reported');
select lives_ok(format('select public.delete_doctor_health_entry(''ALLERGY'', %L)', current_setting('test.al')),'delete: own allergy');
select throws_ok(format('select public.delete_doctor_health_entry(''ALLERGY'', %L)', current_setting('test.al')),'P0001','RECORD_NOT_FOUND','delete: already deleted');
select lives_ok(format('select public.delete_doctor_health_entry(''CONDITION'', %L)', current_setting('test.co')),'delete: own condition');
reset role;
select is((select count(*)::int from public.profile_allergies where id=current_setting('test.al')::uuid and deleted_at is not null),1,'delete: soft delete');
select is((select count(*)::int from public.audit_logs where action='DELETE' and entity in ('profile_allergies','profile_conditions') and profile_id=current_setting('test.p')::uuid),2,'audit: one DELETE per removal');

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select lives_ok(format('select public.call_patient(%L)', current_setting('test.a3')),'cancel: call a3');
select lives_ok(format('select public.call_patient(%L)', current_setting('test.a4')),'cancel: call a4');
select lives_ok(format('select public.order_lab_tests(%L, array(select id from public.lab_test_catalog where code=''GLU''))', current_setting('test.a4')),'cancel: a4 testing');
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select throws_ok(format('select public.cancel_appointment(%L,''x'')', current_setting('test.a3')),'P0001','INVALID_TRANSITION','cancel: patient cannot cancel in consultation');
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select throws_ok(format('select public.cancel_appointment(%L,''x'')', current_setting('test.a3')),'P0001','INVALID_TRANSITION','cancel: receptionist cannot cancel in consultation');
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select throws_ok(format('select public.cancel_appointment(%L,''x'')', current_setting('test.a4')),'P0001','INVALID_TRANSITION','cancel: admin cannot cancel while testing');
set local request.jwt.claims = '{"sub":"99999999-9999-9999-9999-999999999999","role":"authenticated","user_role":"doctor"}';
select throws_ok(format('select public.cancel_appointment(%L,''x'')', current_setting('test.a3')),'P0001','NOT_TREATING_DOCTOR','cancel: other doctor');
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select throws_ok(format('select public.cancel_appointment(%L,''x'')', current_setting('test.a5')),'P0001','INVALID_TRANSITION','cancel: doctor cannot cancel CONFIRMED');
select throws_ok(format('select public.cancel_appointment(%L,''   '')', current_setting('test.a3')),'P0001','CANCEL_REASON_REQUIRED','cancel: blank reason');
select throws_ok(format('select public.cancel_appointment(%L,null)', current_setting('test.a3')),'P0001','CANCEL_REASON_REQUIRED','cancel: null reason');
select is((select status::text from public.cancel_appointment(current_setting('test.a3')::uuid,'Bo ve')),'CANCELLED','cancel: from IN_CONSULTATION');
select is((select status::text from public.cancel_appointment(current_setting('test.a4')::uuid,'Bo ve')),'CANCELLED','cancel: from TESTING');
select throws_ok(format('select public.save_vital_signs(%L)', current_setting('test.a3')),'P0001','ENCOUNTER_NOT_OPEN','lock: cancelled is not open');
select lives_ok(format('select public.get_encounter(%L)', current_setting('test.a3')),'get_encounter: cancelled record still readable');
reset role;

update public.medical_records set signed_at = now() where appointment_id=current_setting('test.a1')::uuid;
update public.appointments set status='COMPLETED', completed_at=now() where id=current_setting('test.a1')::uuid;
select throws_ok(format('update public.medical_records set diagnosis_text=''x'' where appointment_id=%L', current_setting('test.a1')),'P0001','RECORD_SIGNED','signed: direct update blocked');
select throws_ok(format('delete from public.medical_records where appointment_id=%L', current_setting('test.a1')),'P0001','RECORD_SIGNED','signed: direct delete blocked');
set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select throws_ok(q,'P0001','RECORD_SIGNED','signed: ' || name) from calls where name not in ('delete_doctor_health_entry','get_encounter','record_doctor_allergy');
select lives_ok(format('select public.get_encounter(%L)', current_setting('test.a1')),'signed: still readable');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select set_config('test.al3', public.record_doctor_allergy(current_setting('test.a2')::uuid, 'Cua')::text, true);
reset role;
update public.appointments set status='COMPLETED', completed_at=now() - interval '25 hours' where doctor_id='77777777-7777-7777-7777-777777777777';
set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select throws_ok(format('select public.delete_doctor_health_entry(''ALLERGY'', %L)', current_setting('test.al3')),'P0001','RECORD_NOT_FOUND','delete: no longer treating');
reset role;

select is((select count(*)::int from public.audit_logs where action='CREATE' and entity='medical_records'),4,'audit: drafts');
select is((select count(*)::int from public.audit_logs where action='CREATE' and entity='profile_allergies' and actor_user_id='44444444-4444-4444-4444-444444444444'),3,'audit: doctor allergy CREATE');
select is((select count(*)::int from public.audit_logs where action='UPDATE' and entity='medical_records'),
  16 + 6,'audit: one UPDATE per successful save');
select is((select count(*)::int from public.audit_logs where entity in ('medical_records','profile_allergies','profile_conditions') and coalesce(metadata,'{}'::jsonb) <> '{}'::jsonb),0,'audit: no metadata on clinical writes');

select * from finish();
rollback;
