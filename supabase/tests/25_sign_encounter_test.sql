begin;
create extension if not exists pgtap with schema extensions;
select plan(222);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('33333333-3333-3333-3333-333333333333','r@test.local','{}','{"app_role":"receptionist","full_name":"Le Tan R"}'),
('44444444-4444-4444-4444-444444444444','doctor@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D1"}'),
('99999999-9999-9999-9999-999999999999','doctor2@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D2"}'),
('55555555-5555-5555-5555-555555555555','e@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E"}');

insert into public.doctors (id, user_id, specialty_id, license_number, is_active) values
('77777777-7777-7777-7777-777777777777','44444444-4444-4444-4444-444444444444',(select id from public.specialties where code='NOIKHOA'),'LIC-SG-D1',true),
('88888888-8888-8888-8888-888888888888','99999999-9999-9999-9999-999999999999',(select id from public.specialties where code='NHI'),'LIC-SG-D2',true);

insert into public.icd10_codes (code, name_vi, allow_primary_diagnosis, is_active) values
('T25A','Benh chinh',true,true),('T25B','Cam lam chinh',false,true),('T25C','Ngung dung',true,true);

set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';

create function pg_temp.d(p text) returns uuid language sql as
  'select id from public.drugs where brand_name = p';
create function pg_temp.profile(k text) returns uuid language sql as
  'select current_setting(''test.p_'' || k)::uuid';
create function pg_temp.a(k text) returns uuid language sql as
  'select current_setting(''test.a_'' || k)::uuid';
create function pg_temp.enc(k text, p_profile text default null, p_days_ago int default 0) returns void language plpgsql as $f$
declare
  v_p uuid;
  v_a uuid := gen_random_uuid();
  v_n int := coalesce(nullif(current_setting('test.n', true), ''), '0')::int + 1;
begin
  perform set_config('test.n', v_n::text, true);
  if p_profile is null then
    insert into public.family_profiles (full_name, date_of_birth, gender, relationship, phone)
    values ('Vang lai ' || k, '1980-01-01', 'MALE', 'other', '0900' || v_n) returning id into v_p;
  else
    v_p := pg_temp.profile(p_profile);
  end if;
  insert into public.appointments (id, booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status, queue_number)
  values (v_a, 'SG-' || v_n, v_p, '77777777-7777-7777-7777-777777777777', (now() at time zone 'Asia/Ho_Chi_Minh')::date - p_days_ago, '08:00', '08:15', 'CHECKED_IN', 100 + v_n);
  perform public.call_patient(v_a);
  perform set_config('test.a_' || k, v_a::text, true);
  perform set_config('test.p_' || k, v_p::text, true);
end $f$;
create function pg_temp.dx(k text) returns void language sql as
  'select public.save_diagnosis(pg_temp.a(k), p_icd10_code => ''T25A'', p_diagnosis_text => ''SECRET-DX'', p_doctor_advice => ''SECRET-ADVICE'')';
create function pg_temp.items(p_days int, variadic p text[]) returns jsonb language sql as
  'select jsonb_agg(jsonb_build_object(''drug_id'', pg_temp.d(n), ''dose_quantity'', 1, ''time_slots'', array[''00:00'',''12:00'',''23:59''], ''duration_days'', p_days) order by o) from unnest(p) with ordinality x(n, o)';
create function pg_temp.rx(k text, p_days int, variadic p text[]) returns void language sql as
  'select public.save_prescription_draft(pg_temp.a(k), pg_temp.items(p_days, variadic p))';
create function pg_temp.rxid(k text, p_status text default 'ACTIVE') returns uuid language sql as
  'select p.id from public.prescriptions p join public.medical_records m on m.id = p.medical_record_id where m.appointment_id = pg_temp.a(k) and p.status::text = p_status';
create function pg_temp.passed() returns int language sql as
  'select count(*)::int from unnest(array[''00:00'',''12:00'',''23:59'']::time[]) t where (((now() at time zone ''Asia/Ho_Chi_Minh'')::date + t) at time zone ''Asia/Ho_Chi_Minh'') <= now()';
create function pg_temp.snap() returns text language sql as
  'select md5(concat(
    (select string_agg(t::text, '''' order by t.id) from public.medical_records t),
    (select string_agg(t::text, '''' order by t.id) from public.appointments t),
    (select string_agg(t::text, '''' order by t.id) from public.prescriptions t),
    (select string_agg(t::text, '''' order by t.id) from public.prescription_items t),
    (select string_agg(t::text, '''' order by t.id) from public.medication_logs t),
    (select string_agg(t::text, '''' order by t.id) from public.notification_outbox t),
    (select count(*) from public.audit_logs)))';
create function pg_temp.fails(p_sql text, p_err text, p_name text) returns setof text language plpgsql as $f$
declare v_before text := pg_temp.snap();
begin
  return next throws_ok(p_sql, 'P0001', p_err, p_name);
  return next is(pg_temp.snap(), v_before, p_name || ': nothing changed');
end $f$;

select pg_temp.enc('main');
select pg_temp.rx('main', 3, 'Coumadin', 'Aspirin');
select pg_temp.fails(format('select public.sign_encounter(%L, ''ly do'')', pg_temp.a('main')), 'PRIMARY_DIAGNOSIS_REQUIRED', 'sign: no diagnosis');
select pg_temp.dx('main');
update public.icd10_codes set is_active = false where code = 'T25A';
select pg_temp.fails(format('select public.sign_encounter(%L, ''ly do'')', pg_temp.a('main')), 'ICD10_CODE_NOT_FOUND', 'sign: code retired');
update public.icd10_codes set is_active = true, allow_primary_diagnosis = false where code = 'T25A';
select pg_temp.fails(format('select public.sign_encounter(%L, ''ly do'')', pg_temp.a('main')), 'ICD10_NOT_PRIMARY', 'sign: code not primary');
update public.icd10_codes set allow_primary_diagnosis = true where code = 'T25A';
select set_config('test.lab', (public.order_lab_tests(pg_temp.a('main'), array[(select id from public.lab_test_catalog where code='GLU')]))[1]::text, true);
select pg_temp.fails(format('select public.sign_encounter(%L, ''ly do'')', pg_temp.a('main')), 'ENCOUNTER_NOT_IN_CONSULTATION', 'sign: testing');
select public.call_patient(pg_temp.a('main'));
select pg_temp.fails(format('select public.sign_encounter(%L, ''ly do'')', pg_temp.a('main')), 'LAB_ORDERS_PENDING', 'sign: pending lab order');
select public.cancel_lab_order(current_setting('test.lab')::uuid, 'khong lam');
select pg_temp.fails(format('select public.sign_encounter(%L)', pg_temp.a('main')), 'OVERRIDE_REASON_REQUIRED', 'sign: HIGH without reason');
select pg_temp.fails(format('select public.sign_encounter(%L, ''   '')', pg_temp.a('main')), 'OVERRIDE_REASON_REQUIRED', 'sign: blank reason');
select pg_temp.fails(format('select public.sign_encounter(%L, repeat(''a'',501))', pg_temp.a('main')), 'TEXT_TOO_LONG', 'sign: long reason');
update public.drugs set is_active = false where brand_name = 'Aspirin';
select pg_temp.fails(format('select public.sign_encounter(%L, ''ly do'')', pg_temp.a('main')), 'DRUG_INACTIVE', 'sign: retired drug');
update public.drugs set is_active = true where brand_name = 'Aspirin';

create temp table calls (name text, q text);
grant select on calls to authenticated, anon, service_role;
insert into calls values ('sign_encounter', format('select public.sign_encounter(%L, ''x'')', pg_temp.a('main')));
select set_config('test.snap', pg_temp.snap(), true);
set local role authenticated;
set local request.jwt.claims = '{"sub":"99999999-9999-9999-9999-999999999999","role":"authenticated","user_role":"doctor"}';
select throws_ok(q,'P0001','NOT_TREATING_DOCTOR','other doctor: ' || name) from calls;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select throws_ok(q,'P0001','NOT_TREATING_DOCTOR','receptionist: ' || name) from calls;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select throws_ok(q,'P0001','NOT_TREATING_DOCTOR','admin: ' || name) from calls;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select throws_ok(q,'P0001','NOT_TREATING_DOCTOR','patient: ' || name) from calls;
reset role;
set local role anon;
select throws_ok(q,'42501',null,'anon: ' || name) from calls;
reset role;
set local role service_role;
select throws_ok(q,'42501',null,'service_role: ' || name) from calls;
reset role;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
update public.users set is_active = false where id = '44444444-4444-4444-4444-444444444444';
select throws_ok(q,'P0001','NOT_TREATING_DOCTOR','locked doctor: ' || name) from calls;
update public.users set is_active = true where id = '44444444-4444-4444-4444-444444444444';

select set_config('test.res', public.sign_encounter(pg_temp.a('main'), '  SECRET-OVERRIDE  ', public.check_prescription_safety(pg_temp.a('main'), array[pg_temp.d('Coumadin'), pg_temp.d('Aspirin')])->>'high_signature')::text, true);
select is(current_setting('test.res')::jsonb->>'max_severity','HIGH','sign: max severity');
select is(current_setting('test.res')::jsonb->>'prescription_id',pg_temp.rxid('main')::text,'sign: prescription id');
select is((current_setting('test.res')::jsonb->>'signed_at')::timestamptz,now(),'sign: signed_at');
select is((select status::text || (completed_at = now())::text from public.appointments where id=pg_temp.a('main')),'COMPLETEDtrue','sign: appointment completed');
select is((select signed_at from public.medical_records where appointment_id=pg_temp.a('main')),now(),'sign: record signed');
select is((select concat_ws(';', status, signed_at = now(), start_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date, end_date - start_date, max_warning_severity, override_warning_reason, safety_check_result->>'max_severity', jsonb_array_length(safety_check_result->'warnings')) from public.prescriptions where id=pg_temp.rxid('main')),
  'ACTIVE;t;t;2;HIGH;SECRET-OVERRIDE;HIGH;1','sign: prescription issued with snapshot');
select is((select count(*)::int from public.medication_logs where profile_id=pg_temp.profile('main') and status='PENDING'), 2 * (9 - pg_temp.passed()), 'logs: every future slot of 2 items x 3 days x 3 slots');
select is((select count(*)::int from public.medication_logs where scheduled_at <= now()),0,'logs: nothing in the past');
select is((select count(*)::int from public.medication_logs where (scheduled_at at time zone 'Asia/Ho_Chi_Minh')::time not in ('00:00','12:00','23:59')),0,'logs: Vietnam slot times');
select is((select max((scheduled_at at time zone 'Asia/Ho_Chi_Minh')::date) - (now() at time zone 'Asia/Ho_Chi_Minh')::date from public.medication_logs),2,'logs: last day');
select is((select count(*)::int from public.notification_outbox where profile_id=pg_temp.profile('main') and payload->>'status'='COMPLETED'),1,'sign: one completion notification');
select is((select count(*)::int from public.notification_outbox where kind='PRESCRIPTION_CHANGED'),0,'sign: no prescription notification');
select is((select string_agg(entity, ',' order by entity) from public.audit_logs where action='SIGN' and profile_id=pg_temp.profile('main')),'medical_records,prescriptions','sign: audit');

select pg_temp.fails(format('select public.sign_encounter(%L, ''x'')', pg_temp.a('main')), 'RECORD_SIGNED', 'sign twice');
select pg_temp.fails(format(q, pg_temp.a('main')), 'RECORD_SIGNED', 'after sign: ' || q)
from (values
  ('select public.save_vital_signs(%L)'),
  ('select public.save_diagnosis(%L)'),
  ('select public.record_doctor_allergy(%L, ''x'')'),
  ('select public.record_doctor_condition(%L, ''x'')'),
  ('select public.order_lab_tests(%L, array[gen_random_uuid()])'),
  ('select public.save_prescription_draft(%L, ''[]'')')
) t(q);
select pg_temp.fails(format('select public.record_lab_result(%L)', current_setting('test.lab')), 'RECORD_SIGNED', 'after sign: record_lab_result');
select pg_temp.fails(format('select public.cancel_lab_order(%L, ''x'')', current_setting('test.lab')), 'RECORD_SIGNED', 'after sign: cancel_lab_order');
select lives_ok(format('select public.get_encounter(%L)', pg_temp.a('main')), 'after sign: encounter readable');

select pg_temp.enc('norx');
select pg_temp.dx('norx');
select is(public.sign_encounter(pg_temp.a('norx'))->>'prescription_id',null,'sign: without prescription');
select is((select status::text from public.appointments where id=pg_temp.a('norx')),'COMPLETED','sign: without prescription completes');

select pg_temp.enc('low');
select pg_temp.dx('low');
select pg_temp.rx('low', 2, 'Panadol');
select public.sign_encounter(pg_temp.a('low'), 'khong can');
select is((select override_warning_reason || max_warning_severity::text from public.prescriptions where id=pg_temp.rxid('low')),null,'sign: no HIGH, no reason stored');

select pg_temp.enc('rep');
select pg_temp.dx('rep');
select pg_temp.rx('rep', 3, 'Panadol');
select pg_temp.fails(format('select public.cancel_prescription(%L, ''x'')', pg_temp.rxid('rep','DRAFT')), 'PRESCRIPTION_NOT_ACTIVE', 'cancel: draft');
select public.sign_encounter(pg_temp.a('rep'));
select set_config('test.old', pg_temp.rxid('rep')::text, true);
update public.medication_logs set status='TAKEN', taken_at=now()
where id = (select l.id from public.medication_logs l join public.prescription_items i on i.id=l.prescription_item_id where i.prescription_id=current_setting('test.old')::uuid order by l.scheduled_at desc limit 1);
insert into public.medication_logs (prescription_item_id, profile_id, scheduled_at)
select i.id, pg_temp.profile('rep'), now() - interval '1 hour' from public.prescription_items i where i.prescription_id=current_setting('test.old')::uuid;

truncate calls;
insert into calls values
('cancel_prescription', format('select public.cancel_prescription(%L, ''x'')', current_setting('test.old'))),
('replace_prescription', format('select public.replace_prescription(%L, %L, ''x'')', current_setting('test.old'), pg_temp.items(2, 'Efferalgan')));
set local role authenticated;
set local request.jwt.claims = '{"sub":"99999999-9999-9999-9999-999999999999","role":"authenticated","user_role":"doctor"}';
select throws_ok(q,'P0001','NOT_TREATING_DOCTOR','other doctor: ' || name) from calls;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select throws_ok(q,'P0001','NOT_TREATING_DOCTOR','receptionist: ' || name) from calls;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select throws_ok(q,'P0001','NOT_TREATING_DOCTOR','admin: ' || name) from calls;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select throws_ok(q,'P0001','NOT_TREATING_DOCTOR','patient: ' || name) from calls;
reset role;
set local role anon;
select throws_ok(q,'42501',null,'anon: ' || name) from calls;
reset role;
set local role service_role;
select throws_ok(q,'42501',null,'service_role: ' || name) from calls;
reset role;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
update public.users set is_active = false where id = '44444444-4444-4444-4444-444444444444';
select throws_ok(q,'P0001','NOT_TREATING_DOCTOR','locked doctor: ' || name) from calls;
update public.users set is_active = true where id = '44444444-4444-4444-4444-444444444444';

select pg_temp.fails('select public.cancel_prescription(gen_random_uuid(), ''x'')', 'PRESCRIPTION_NOT_FOUND', 'cancel: unknown');
select pg_temp.fails(format('select public.cancel_prescription(%L, %s)', current_setting('test.old'), r), e, 'cancel reason: ' || r)
from (values ('null','CANCEL_REASON_REQUIRED'), ('''  ''','CANCEL_REASON_REQUIRED'), ('repeat(''a'',501)','TEXT_TOO_LONG')) t(r, e);
select pg_temp.fails(format('select public.replace_prescription(%L, %L, ''x'', %L)', current_setting('test.old'), i, o), e, 'replace fails: ' || e)
from (values
  ('[]'::jsonb, null::text, 'ITEM_INVALID'),
  ('[{}]'::jsonb, null, 'ITEM_INVALID'),
  (pg_temp.items(2, 'Coumadin', 'Aspirin'), null, 'OVERRIDE_REASON_REQUIRED')
) t(i, o, e);
select is((select status::text from public.prescriptions where id=current_setting('test.old')::uuid),'ACTIVE','replace fails: old stays ACTIVE');

alter table public.medical_records disable trigger medical_records_guard_signed;
update public.medical_records set signed_at = now() - interval '24 hours' where appointment_id = pg_temp.a('rep');
select pg_temp.fails(q, 'REPLACE_WINDOW_CLOSED', 'window closed: ' || name) from calls;
update public.medical_records set signed_at = now() - interval '24 hours' + interval '1 second' where appointment_id = pg_temp.a('rep');
alter table public.medical_records enable trigger medical_records_guard_signed;

select set_config('test.res', public.replace_prescription(current_setting('test.old')::uuid, pg_temp.items(2, 'Efferalgan'), ' SECRET-REASON ')::text, true);
select set_config('test.new', current_setting('test.res')::jsonb->>'prescription_id', true);
select is(current_setting('test.res')::jsonb->>'max_severity',null,'replace: old one is not a duplicate');
select is((select status::text || cancelled_reason from public.prescriptions where id=current_setting('test.old')::uuid),'CANCELLEDSECRET-REASON','replace: old cancelled');
select is((select status::text || (replaces_prescription_id = current_setting('test.old')::uuid)::text || (prescription_code <> (select prescription_code from public.prescriptions where id=current_setting('test.old')::uuid))::text from public.prescriptions where id=current_setting('test.new')::uuid),'ACTIVEtruetrue','replace: new issued');
select is((select jsonb_array_length(safety_check_result->'warnings') from public.prescriptions where id=current_setting('test.new')::uuid),0,'replace: snapshot without the old one');
select is((select count(*)::int from public.medication_logs l join public.prescription_items i on i.id=l.prescription_item_id where i.prescription_id=current_setting('test.new')::uuid),6 - pg_temp.passed(),'replace: new logs');
select is((select count(*)::int from public.medication_logs l join public.prescription_items i on i.id=l.prescription_item_id where i.prescription_id=current_setting('test.old')::uuid and l.status='CANCELLED' and l.status_changed_at=now()),9 - pg_temp.passed() - 1,'replace: future pending cancelled');
select is((select string_agg(l.status::text, ',' order by l.status::text) from public.medication_logs l join public.prescription_items i on i.id=l.prescription_item_id where i.prescription_id=current_setting('test.old')::uuid and l.status<>'CANCELLED'),'PENDING,TAKEN','replace: taken and past doses kept');
select is((select count(*)::int from public.notification_outbox where kind='PRESCRIPTION_CHANGED' and profile_id=pg_temp.profile('rep')),1,'replace: exactly one notification');
select is((select payload from public.notification_outbox where kind='PRESCRIPTION_CHANGED' and profile_id=pg_temp.profile('rep')),jsonb_build_object('prescription_id', current_setting('test.new'), 'status', 'ACTIVE'),'replace: payload');
select ok((select count(distinct entity_id) from public.audit_logs where entity='prescriptions' and profile_id=pg_temp.profile('rep') and entity_id in (current_setting('test.old'), current_setting('test.new'))) = 2
  and exists (select 1 from public.audit_logs where entity_id=current_setting('test.old') and action='STATUS_CHANGE'),'replace: audit both');
select pg_temp.fails(format('select public.cancel_prescription(%L, ''x'')', current_setting('test.old')), 'PRESCRIPTION_NOT_ACTIVE', 'cancel: already cancelled');
select lives_ok(format('select public.cancel_prescription(%L, ''SECRET-REASON'')', current_setting('test.new')), 'cancel: replacement');
select is((select status::text from public.prescriptions where id=current_setting('test.new')::uuid),'CANCELLED','cancel: status');
select is((select count(*)::int from public.medication_logs l join public.prescription_items i on i.id=l.prescription_item_id where i.prescription_id=current_setting('test.new')::uuid and l.status='PENDING'),0,'cancel: no pending left');
select is((select count(*)::int from public.notification_outbox where kind='PRESCRIPTION_CHANGED' and payload = jsonb_build_object('prescription_id', current_setting('test.new'), 'status', 'CANCELLED')),1,'cancel: one notification');
select is(public.get_encounter(pg_temp.a('rep'))->'prescription','null'::jsonb,'cancel: encounter shows no prescription');

select pg_temp.enc('h1');
select public.save_diagnosis(pg_temp.a('h1'), p_icd10_code => 'T25A', p_diagnosis_text => 'Lan cu');
select set_config('test.p_e', pg_temp.profile('h1')::text, true);
select set_config('test.glu', (select id::text from public.lab_test_catalog where code='GLU'), true);
select set_config('test.urine', (select id::text from public.lab_test_catalog where code='URINE'), true);
select set_config('test.hba', (select id::text from public.lab_test_catalog where code='HBA1C'), true);
select set_config('test.o', (public.order_lab_tests(pg_temp.a('h1'), array[current_setting('test.glu')::uuid, current_setting('test.hba')::uuid]))::text, true);
select public.record_lab_result((current_setting('test.o')::uuid[])[1], '[{"code":"GLU","name":"Glucose","value":9,"ref_high":6}]', null, now() - interval '3 hours');
select public.record_lab_result((current_setting('test.o')::uuid[])[2], '[{"code":"HBA1C","name":"HbA1c","value":9,"ref_high":6}]', null, now() - interval '3 hours');
select public.call_patient(pg_temp.a('h1'));
select public.save_prescription_draft(pg_temp.a('h1'), jsonb_build_array(
  pg_temp.items(5, 'Panadol')->0,
  pg_temp.items(1, 'Losec')->0));
select public.sign_encounter(pg_temp.a('h1'));

select pg_temp.enc('h2', 'e');
select pg_temp.dx('h2');
select set_config('test.o', (public.order_lab_tests(pg_temp.a('h2'), array[current_setting('test.hba')::uuid, current_setting('test.urine')::uuid]))::text, true);
select public.record_lab_result((current_setting('test.o')::uuid[])[1], '[{"code":"HBA1C","name":"HbA1c","value":5,"ref_high":6}]', null, now() - interval '1 hour');
select public.record_lab_result((current_setting('test.o')::uuid[])[2], '[{"code":"GLU","name":"Glucose nieu","value":1,"ref_high":6}]', null, now() - interval '1 hour');
select public.call_patient(pg_temp.a('h2'));
select public.sign_encounter(pg_temp.a('h2'));

select pg_temp.enc('draft', 'e');
select public.save_diagnosis(pg_temp.a('draft'), p_icd10_code => 'T25A', p_diagnosis_text => 'DRAFT-ONLY');
select set_config('test.o', (public.order_lab_tests(pg_temp.a('draft'), array[current_setting('test.glu')::uuid]))::text, true);
select public.record_lab_result((current_setting('test.o')::uuid[])[1], '[{"code":"GLU","name":"Glucose","value":1,"ref_low":4}]');
select pg_temp.rx('draft', 5, 'Brufen');

insert into public.appointments (id, booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status)
select ('b0000000-0000-0000-0000-00000000000' || g)::uuid, 'SG-OLD' || g, pg_temp.profile('e'), '88888888-8888-8888-8888-888888888888', (now() at time zone 'Asia/Ho_Chi_Minh')::date - g, '09:00', '09:15', 'COMPLETED'
from generate_series(1, 5) g;
insert into public.medical_records (appointment_id, profile_id, doctor_id, diagnosis_text, signed_at)
select ('b0000000-0000-0000-0000-00000000000' || g)::uuid, pg_temp.profile('e'), '88888888-8888-8888-8888-888888888888', 'Ngay ' || g, now() - g * interval '1 day'
from generate_series(1, 5) g;
insert into public.profile_health_info (profile_id, height_cm, weight_kg) values (pg_temp.profile('e'), 165, 60);
select public.record_doctor_allergy(pg_temp.a('draft'), 'Tom');

select set_config('test.reads', (select count(*)::text from public.audit_logs where action='READ'), true);
select set_config('test.ehr', public.get_patient_ehr(pg_temp.profile('e'))::text, true);
select is((select count(*)::int from public.audit_logs where action='READ') - current_setting('test.reads')::int,1,'ehr: exactly one READ');
select is((select count(*)::int from public.audit_logs where action='READ' and entity='patient_ehr' and profile_id=pg_temp.profile('e')),1,'ehr: entity');
select is((select array_agg(k order by k) from jsonb_object_keys(current_setting('test.ehr')::jsonb) k),array['abnormal_metrics','current_medications','health','recent_encounters'],'ehr: keys');
select is((select array_agg(k order by k) from jsonb_object_keys(current_setting('test.ehr')::jsonb->'health') k),array['allergies','blood_type','bmi','conditions','height_cm','weight_kg'],'ehr: health keys');
select is((current_setting('test.ehr')::jsonb->'health'->>'bmi')::numeric,22.0,'ehr: bmi');
select is(current_setting('test.ehr')::jsonb->'health'->'allergies'->0->>'allergen_text','Tom','ehr: allergies');
select is((select string_agg((m->>'drug_name') || ':' || ((m->>'end_date')::date - (m->>'start_date')::date), ',' order by o) from jsonb_array_elements(current_setting('test.ehr')::jsonb->'current_medications') with ordinality x(m,o)),'Panadol 500 mg:4,Losec 20 mg:0','ehr: active medications with their own end date, draft left out');
select is((select array_agg(k order by k) from jsonb_object_keys(current_setting('test.ehr')::jsonb->'current_medications'->0) k),array['doctor_name','dosage_per_time','dose_quantity','dose_unit','drug_name','end_date','meal_relation','source_type','start_date','time_slots'],'ehr: medication keys');
select is(current_setting('test.ehr')::jsonb->'current_medications'->0->'time_slots','["00:00","12:00","23:59"]'::jsonb,'ehr: HH:MM');
select is((select string_agg(e->>'diagnosis_text', ',' order by o) from jsonb_array_elements(current_setting('test.ehr')::jsonb->'recent_encounters') with ordinality x(e,o) where o > 2),'Ngay 1,Ngay 2,Ngay 3','ehr: newest five signed');
select is(jsonb_array_length(current_setting('test.ehr')::jsonb->'recent_encounters'),5,'ehr: five');
select is((select array_agg(k order by k) from jsonb_object_keys(current_setting('test.ehr')::jsonb->'recent_encounters'->0) k),array['appointment_date','appointment_id','diagnosis_text','doctor_advice','doctor_name','icd10_code','icd10_name','specialty_name'],'ehr: encounter keys');
select is((select string_agg((m->>'test_name') || ':' || (m->>'code') || ':' || (m->>'flag'), ',') from jsonb_array_elements(current_setting('test.ehr')::jsonb->'abnormal_metrics') m),'Glucose máu lúc đói:GLU:HIGH','ehr: latest per test and code, signed only');
select ok(current_setting('test.ehr') not like '%DRAFT-ONLY%' and current_setting('test.ehr') not like '%Brufen%','ehr: no draft data');
update public.prescriptions set status='CANCELLED', cancelled_reason='x' where status='ACTIVE' and profile_id=pg_temp.profile('e');
select is(public.get_patient_ehr(pg_temp.profile('e'))->'current_medications','[]'::jsonb,'ehr: cancelled prescription gone');
select set_config('test.reads', (select count(*)::text from public.audit_logs where action='READ'), true);
select lives_ok(format('select public.get_profile_health(%L)', pg_temp.profile('e')),'health: treating doctor');
select is((select array_agg(k order by k) from jsonb_object_keys(public.get_profile_health(pg_temp.profile('e'))) k),array['allergies','blood_type','conditions','height_cm','weight_kg'],'health: shape unchanged');
select is((select count(*)::int from public.audit_logs where action='READ' and entity='profile_health') , 2, 'health: still logs its own READ');

truncate calls;
insert into calls values ('get_patient_ehr', format('select public.get_patient_ehr(%L)', pg_temp.profile('e')));
set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select throws_ok(q,'P0001','PROFILE_NOT_FOUND','receptionist: ' || name) from calls;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select throws_ok(q,'P0001','PROFILE_NOT_FOUND','admin: ' || name) from calls;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select throws_ok(q,'P0001','PROFILE_NOT_FOUND','patient: ' || name) from calls;
select throws_ok(format('select public.get_patient_ehr(%L)', (select id from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111')),'P0001','PROFILE_NOT_FOUND','patient: own profile');
set local request.jwt.claims = '{"sub":"99999999-9999-9999-9999-999999999999","role":"authenticated","user_role":"doctor"}';
select throws_ok(format('select public.get_patient_ehr(%L)', current_setting('test.p_low')),'P0001','PROFILE_NOT_FOUND','other doctor: get_patient_ehr');
reset role;
set local role anon;
select throws_ok(q,'42501',null,'anon: ' || name) from calls;
reset role;
set local role service_role;
select throws_ok(q,'42501',null,'service_role: ' || name) from calls;
reset role;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
update public.users set is_active = false where id = '44444444-4444-4444-4444-444444444444';
select throws_ok(q,'P0001','PROFILE_NOT_FOUND','locked doctor: ' || name) from calls;

select is(has_function_privilege('authenticated', f, 'execute'), false, 'grants: authenticated cannot execute ' || f)
from unnest(array['private.generate_medication_logs(uuid)','private.issue_prescription(uuid,uuid,text,text)','private.lock_issued_prescription(uuid,text)','private.cancel_issued_prescription(public.prescriptions,text)','private.create_draft_prescription(public.medical_records,uuid)','private.insert_prescription_items(uuid,jsonb)','private.build_profile_health(uuid)']) f;
select is((select count(*)::int from public.audit_logs where coalesce(metadata,'{}'::jsonb)::text ~* 'SECRET|Coumadin|Panadol|T25'),0,'audit: no clinical content');
select is((select count(*)::int from public.notification_outbox where payload::text ~* 'SECRET|Coumadin|Panadol|T25'),0,'outbox: no clinical content');

update public.users set is_active = true where id = '44444444-4444-4444-4444-444444444444';
insert into public.icd10_codes (code, name_vi) values ('K25.9','Loet da day') on conflict (code) do nothing;
create function pg_temp.safety(k text, variadic p text[]) returns jsonb language sql as
  'select public.check_prescription_safety(pg_temp.a(k), (select array_agg(pg_temp.d(n) order by o) from unnest(p) with ordinality x(n, o)))';
create function pg_temp.sig(k text, variadic p text[]) returns text language sql as
  'select pg_temp.safety(k, variadic p)->>''high_signature''';
create function pg_temp.cond(r jsonb) returns text language sql as
  'select coalesce(string_agg(concat_ws('':'', e->>''severity'', e->>''subject''), '' | ''), '''') from jsonb_array_elements(r->''warnings'') e where e->>''type'' = ''CONDITION''';
select set_config('test.k25', 'K25.9 ' || (select name_vi from public.icd10_codes where code = 'K25.9'), true);

select pg_temp.enc('dx1');
select public.save_diagnosis(pg_temp.a('dx1'), p_icd10_code => 'K25.9');
select is(pg_temp.cond(public.save_prescription_draft(pg_temp.a('dx1'), pg_temp.items(3, 'Brufen'))), 'HIGH:' || current_setting('test.k25'), 'diagnosis: primary code checked');
select is(pg_temp.safety('dx1','Brufen')->'notices', '[]'::jsonb, 'diagnosis: no text-only notice');
select pg_temp.fails(format('select public.sign_encounter(%L)', pg_temp.a('dx1')), 'OVERRIDE_REASON_REQUIRED', 'diagnosis: primary code blocks signing');
select pg_temp.fails(format('select public.sign_encounter(%L, ''ly do'')', pg_temp.a('dx1')), 'SAFETY_WARNINGS_CHANGED', 'signature: missing');
select pg_temp.fails(format('select public.sign_encounter(%L, ''ly do'', ''abc'')', pg_temp.a('dx1')), 'SAFETY_WARNINGS_CHANGED', 'signature: wrong');
select lives_ok(format('select public.sign_encounter(%L, ''ly do'', %L)', pg_temp.a('dx1'), pg_temp.sig('dx1','Brufen')), 'signature: current one signs');
select is((select safety_check_result->>'high_signature' from public.prescriptions where id = pg_temp.rxid('dx1')) ~ '^[0-9a-f]{32}$', true, 'signature: stored in snapshot');

select pg_temp.enc('dx5', 'dx1');
select pg_temp.dx('dx5');
select is(pg_temp.cond(pg_temp.safety('dx5','Brufen')), '', 'diagnosis: earlier encounter not counted');

select pg_temp.enc('dx2');
select public.save_diagnosis(pg_temp.a('dx2'), p_icd10_code => 'T25A', p_secondary_icd10_codes => array['K25.9']);
select pg_temp.rx('dx2', 3, 'Brufen');
select is(pg_temp.cond(pg_temp.safety('dx2','Brufen')), 'HIGH:' || current_setting('test.k25'), 'diagnosis: secondary code checked');
select pg_temp.fails(format('select public.sign_encounter(%L)', pg_temp.a('dx2')), 'OVERRIDE_REASON_REQUIRED', 'diagnosis: secondary code blocks signing');

select pg_temp.enc('dx3');
select public.record_doctor_condition(pg_temp.a('dx3'), 'Loet cu', 'K25.9');
select public.save_diagnosis(pg_temp.a('dx3'), p_icd10_code => 'K25.9');
select is(pg_temp.cond(pg_temp.safety('dx3','Brufen')), 'HIGH:Loet cu', 'diagnosis: code already in profile reported once');

select pg_temp.enc('dx4');
select pg_temp.dx('dx4');
select pg_temp.rx('dx4', 3, 'Brufen');
select is(pg_temp.sig('dx4','Brufen'), null, 'signature: null without HIGH');
select public.save_diagnosis(pg_temp.a('dx4'), p_icd10_code => 'K25.9');
select pg_temp.fails(format('select public.sign_encounter(%L)', pg_temp.a('dx4')), 'OVERRIDE_REASON_REQUIRED', 'diagnosis: recomputed at signing');

select pg_temp.enc('race');
insert into public.profile_allergies (profile_id, ingredient_id, allergen_text, source, recorded_by)
values (pg_temp.profile('race'), (select id from public.active_ingredients where name='acetylsalicylic acid'), 'Aspirin', 'SELF_REPORTED', '11111111-1111-1111-1111-111111111111');
select pg_temp.dx('race');
select pg_temp.rx('race', 3, 'Aspirin');
select set_config('test.sig1', pg_temp.sig('race','Aspirin'), true);
insert into public.appointments (id, booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status, queue_number)
values ('c0000000-0000-0000-0000-000000000001', 'SG-D2', pg_temp.profile('race'), '88888888-8888-8888-8888-888888888888', (now() at time zone 'Asia/Ho_Chi_Minh')::date, '09:00', '09:15', 'CHECKED_IN', 1);
set local request.jwt.claims = '{"sub":"99999999-9999-9999-9999-999999999999","role":"authenticated","user_role":"doctor"}';
select public.call_patient('c0000000-0000-0000-0000-000000000001');
select public.save_diagnosis('c0000000-0000-0000-0000-000000000001', p_icd10_code => 'T25A');
select public.save_prescription_draft('c0000000-0000-0000-0000-000000000001', pg_temp.items(3, 'Coumadin'));
select public.sign_encounter('c0000000-0000-0000-0000-000000000001');
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select pg_temp.fails(format('select public.sign_encounter(%L, ''ly do'', %L)', pg_temp.a('race'), current_setting('test.sig1')), 'SAFETY_WARNINGS_CHANGED', 'review: new HIGH after the doctor looked');
select isnt(pg_temp.sig('race','Aspirin'), current_setting('test.sig1'), 'review: signature changed');
select lives_ok(format('select public.sign_encounter(%L, ''ly do'', %L)', pg_temp.a('race'), pg_temp.sig('race','Aspirin')), 'review: new signature signs');

select pg_temp.enc('sig');
insert into public.profile_allergies (profile_id, ingredient_id, allergen_text, source, recorded_by)
values (pg_temp.profile('sig'), (select id from public.active_ingredients where name='amoxicillin'), 'amox', 'SELF_REPORTED', '11111111-1111-1111-1111-111111111111');
select set_config('test.sig1', pg_temp.sig('sig','Augmentin','Coumadin','Panadol'), true);
select ok(current_setting('test.sig1') ~ '^[0-9a-f]{32}$', 'signature: md5');
select is(pg_temp.sig('sig','Augmentin','Coumadin','Panadol'), current_setting('test.sig1'), 'signature: repeatable');
select is(pg_temp.sig('sig','Panadol','Coumadin','Augmentin'), current_setting('test.sig1'), 'signature: order of drugs irrelevant');
select isnt(pg_temp.sig('sig','Augmentin','Coumadin','Panadol','Aspirin'), current_setting('test.sig1'), 'signature: another HIGH changes it');
select is(pg_temp.sig('sig','Augmentin','Panadol','Efferalgan'), pg_temp.sig('sig','Augmentin'), 'signature: MODERATE does not change it');
select set_config('test.sig1', pg_temp.sig('sig','Augmentin'), true);
update public.drugs set brand_name = 'Augmentin moi' where brand_name = 'Augmentin';
select is(pg_temp.sig('sig','Augmentin moi'), current_setting('test.sig1'), 'signature: brand name irrelevant');
update public.drugs set brand_name = 'Augmentin' where brand_name = 'Augmentin moi';

select pg_temp.enc('rs');
select pg_temp.dx('rs');
select pg_temp.rx('rs', 3, 'Panadol');
select public.sign_encounter(pg_temp.a('rs'), null, 'ignored without HIGH');
select set_config('test.old', pg_temp.rxid('rs')::text, true);
select is(public.get_encounter(pg_temp.a('rs'))->'cancelled_prescriptions', '[]'::jsonb, 'encounter: no cancelled prescription');
select pg_temp.fails(format('select public.replace_prescription(%L, %L, ''x'', ''ly do'')', current_setting('test.old'), pg_temp.items(2, 'Coumadin', 'Aspirin')), 'SAFETY_WARNINGS_CHANGED', 'replace: missing signature');
select pg_temp.fails(format('select public.replace_prescription(%L, %L, ''x'', ''ly do'', ''abc'')', current_setting('test.old'), pg_temp.items(2, 'Coumadin', 'Aspirin')), 'SAFETY_WARNINGS_CHANGED', 'replace: wrong signature');
select is((select status::text from public.prescriptions where id = current_setting('test.old')::uuid), 'ACTIVE', 'replace: old stays ACTIVE');
alter table public.prescriptions disable trigger prescriptions_guard;
update public.prescriptions set signed_at = now() - interval '1 hour' where id = current_setting('test.old')::uuid;
alter table public.prescriptions enable trigger prescriptions_guard;
select set_config('test.new', public.replace_prescription(current_setting('test.old')::uuid, pg_temp.items(2, 'Coumadin', 'Aspirin'), 'Doi thuoc', 'ly do', pg_temp.sig('rs','Coumadin','Aspirin'))->>'prescription_id', true);
select is(public.get_encounter(pg_temp.a('rs'))->'prescription'->>'id', current_setting('test.new'), 'replace: signed with signature');
select is((select string_agg(i->>'is_active', ',') from jsonb_array_elements(public.get_encounter(pg_temp.a('rs'))->'prescription'->'items') i), 'true,true', 'encounter: drugs in use');
update public.drugs set is_active = false where brand_name = 'Aspirin';
select is((select string_agg(i->>'is_active', ',') from jsonb_array_elements(public.get_encounter(pg_temp.a('rs'))->'prescription'->'items') i), 'true,false', 'encounter: retired drug flagged');
update public.drugs set is_active = true where brand_name = 'Aspirin';
select set_config('test.enc', public.get_encounter(pg_temp.a('rs'))::text, true);
select is(jsonb_array_length(current_setting('test.enc')::jsonb->'cancelled_prescriptions'), 1, 'encounter: one cancelled');
select is((select array_agg(k order by k) from jsonb_object_keys(current_setting('test.enc')::jsonb->'cancelled_prescriptions'->0) k), array['cancelled_reason','id','items','prescription_code','signed_at'], 'encounter: cancelled keys');
select is(current_setting('test.enc')::jsonb->'cancelled_prescriptions'->0->>'cancelled_reason', 'Doi thuoc', 'encounter: cancel reason');
select is(current_setting('test.enc')::jsonb->'cancelled_prescriptions'->0->'items', '[{"drug_name":"Panadol 500 mg","dose_quantity":1,"dose_unit":"viên"}]'::jsonb, 'encounter: cancelled items');
select public.cancel_prescription(current_setting('test.new')::uuid, 'Ngung');
select is((select string_agg(e->>'id', ',' order by o) from jsonb_array_elements(public.get_encounter(pg_temp.a('rs'))->'cancelled_prescriptions') with ordinality x(e, o)), current_setting('test.new') || ',' || current_setting('test.old'), 'encounter: newest cancelled first');

select pg_temp.fails(format('select public.prescribe_after_signing(%L, ''[]'')', pg_temp.a('rs')), 'ITEM_INVALID', 'late: empty');
select pg_temp.fails(format('select public.prescribe_after_signing(%L, %L)', pg_temp.a('rs'), pg_temp.items(2, 'Coumadin', 'Aspirin')), 'OVERRIDE_REASON_REQUIRED', 'late: HIGH without reason');
select pg_temp.fails(format('select public.prescribe_after_signing(%L, %L, ''ly do'')', pg_temp.a('rs'), pg_temp.items(2, 'Coumadin', 'Aspirin')), 'SAFETY_WARNINGS_CHANGED', 'late: missing signature');
select set_config('test.late', public.prescribe_after_signing(pg_temp.a('rs'), pg_temp.items(2, 'Efferalgan'))->>'prescription_id', true);
select is((select concat_ws('/', status, replaces_prescription_id = current_setting('test.new')::uuid) from public.prescriptions where id = current_setting('test.late')::uuid), 'ACTIVE/t', 'late: follows the last cancelled one');
select is((select count(*)::int from public.medication_logs l join public.prescription_items i on i.id = l.prescription_item_id where i.prescription_id = current_setting('test.late')::uuid and l.status = 'PENDING'), 6 - pg_temp.passed(), 'late: reminders');
select is((select count(*)::int from public.notification_outbox where kind = 'PRESCRIPTION_CHANGED' and payload = jsonb_build_object('prescription_id', current_setting('test.late'), 'status', 'ACTIVE')), 1, 'late: one notification');
select ok(exists (select 1 from public.audit_logs where entity_id = current_setting('test.late') and action = 'SIGN'), 'late: signing is logged');
select pg_temp.fails(format('select public.prescribe_after_signing(%L, %L)', pg_temp.a('rs'), pg_temp.items(2, 'Efferalgan')), 'PRESCRIPTION_ALREADY_ISSUED', 'late: one issued prescription at a time');

select pg_temp.enc('fg');
select pg_temp.dx('fg');
select pg_temp.fails(format('select public.prescribe_after_signing(%L, %L)', pg_temp.a('fg'), pg_temp.items(2, 'Panadol')), 'ENCOUNTER_NOT_SIGNED', 'late: not signed yet');
select public.sign_encounter(pg_temp.a('fg'));
truncate calls;
insert into calls values ('prescribe_after_signing', format('select public.prescribe_after_signing(%L, %L)', pg_temp.a('fg'), pg_temp.items(2, 'Panadol')));
set local role authenticated;
set local request.jwt.claims = '{"sub":"99999999-9999-9999-9999-999999999999","role":"authenticated","user_role":"doctor"}';
select throws_ok(q,'P0001','NOT_TREATING_DOCTOR','other doctor: ' || name) from calls;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select throws_ok(q,'P0001','NOT_TREATING_DOCTOR','admin: ' || name) from calls;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select throws_ok(q,'P0001','NOT_TREATING_DOCTOR','receptionist: ' || name) from calls;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select throws_ok(q,'P0001','NOT_TREATING_DOCTOR','patient: ' || name) from calls;
reset role;
set local role anon;
select throws_ok(q,'42501',null,'anon: ' || name) from calls;
reset role;
set local role service_role;
select throws_ok(q,'42501',null,'service_role: ' || name) from calls;
reset role;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
alter table public.medical_records disable trigger medical_records_guard_signed;
update public.medical_records set signed_at = now() - interval '24 hours' where appointment_id = pg_temp.a('fg');
select pg_temp.fails(q, 'REPLACE_WINDOW_CLOSED', 'late: window closed') from calls;
update public.medical_records set signed_at = now() - interval '24 hours' + interval '1 second' where appointment_id = pg_temp.a('fg');
alter table public.medical_records enable trigger medical_records_guard_signed;
select lives_ok(q, 'late: forgotten prescription') from calls;
select is((select replaces_prescription_id from public.prescriptions where id = pg_temp.rxid('fg')), null, 'late: nothing to follow');

select pg_temp.enc('cd');
select public.record_doctor_allergy(pg_temp.a('cd'), p_ingredient_id => (select id from public.active_ingredients where name='amoxicillin'), p_allergen_text => 'Cua toi');
select public.record_doctor_condition(pg_temp.a('cd'), 'Benh toi ghi');
insert into public.profile_allergies (profile_id, allergen_text, source, recorded_by, created_at) values
  (pg_temp.profile('cd'), 'Bac si khac', 'DOCTOR', '99999999-9999-9999-9999-999999999999', now() + interval '1 second'),
  (pg_temp.profile('cd'), 'Tu khai', 'SELF_REPORTED', '11111111-1111-1111-1111-111111111111', now() + interval '2 seconds');
insert into public.profile_conditions (profile_id, condition_text, source, recorded_by, created_at) values
  (pg_temp.profile('cd'), 'Benh tu khai', 'SELF_REPORTED', '11111111-1111-1111-1111-111111111111', now() + interval '1 second');
select set_config('test.ehr', public.get_patient_ehr(pg_temp.profile('cd'))::text, true);
select is((select string_agg(concat_ws(':', e->>'allergen_text', coalesce(e->>'ingredient_name','-'), e->>'can_delete'), ',' order by o) from jsonb_array_elements(current_setting('test.ehr')::jsonb->'health'->'allergies') with ordinality x(e, o)), 'Cua toi:amoxicillin:true,Bac si khac:-:false,Tu khai:-:false', 'ehr: allergy ingredient_name and can_delete');
select is((select string_agg(concat_ws(':', e->>'condition_text', e->>'can_delete'), ',' order by o) from jsonb_array_elements(current_setting('test.ehr')::jsonb->'health'->'conditions') with ordinality x(e, o)), 'Benh toi ghi:true,Benh tu khai:false', 'ehr: condition can_delete');
select is((select array_agg(k order by k) from jsonb_object_keys(public.get_profile_health(pg_temp.profile('cd'))->'allergies'->0) k), array['allergen_text','id','ingredient_id','reaction','severity','source'], 'health: allergy shape unchanged');
select is((select array_agg(k order by k) from jsonb_object_keys(public.get_profile_health(pg_temp.profile('cd'))->'conditions'->0) k), array['condition_text','icd10_code','id','onset_date','source'], 'health: condition shape unchanged');
select lives_ok(format('select public.delete_doctor_health_entry(%L, %L)', kind, e->>'id'), 'ehr: can_delete entry is deletable')
from (values ('ALLERGY','allergies'), ('CONDITION','conditions')) t(kind, key), jsonb_array_elements(current_setting('test.ehr')::jsonb->'health'->key) e where (e->>'can_delete')::boolean;
select throws_ok(format('select public.delete_doctor_health_entry(%L, %L)', kind, e->>'id'), 'P0001', 'RECORD_NOT_FOUND', 'ehr: other entry is not deletable')
from (values ('ALLERGY','allergies'), ('CONDITION','conditions')) t(kind, key), jsonb_array_elements(current_setting('test.ehr')::jsonb->'health'->key) e where not (e->>'can_delete')::boolean;

select * from finish();
rollback;
