begin;
create extension if not exists pgtap with schema extensions;
select plan(147);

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

select set_config('test.res', public.sign_encounter(pg_temp.a('main'), '  SECRET-OVERRIDE  ')::text, true);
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
from unnest(array['private.generate_medication_logs(uuid)','private.issue_prescription(uuid,uuid,text)','private.lock_issued_prescription(uuid,text)','private.cancel_issued_prescription(public.prescriptions,text)','private.create_draft_prescription(public.medical_records,uuid)','private.insert_prescription_items(uuid,jsonb)','private.build_profile_health(uuid)']) f;
select is((select count(*)::int from public.audit_logs where coalesce(metadata,'{}'::jsonb)::text ~* 'SECRET|Coumadin|Panadol|T25'),0,'audit: no clinical content');
select is((select count(*)::int from public.notification_outbox where payload::text ~* 'SECRET|Coumadin|Panadol|T25'),0,'outbox: no clinical content');

select * from finish();
rollback;
