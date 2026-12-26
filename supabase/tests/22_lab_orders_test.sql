begin;
create extension if not exists pgtap with schema extensions;
select plan(139);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('33333333-3333-3333-3333-333333333333','r@test.local','{}','{"app_role":"receptionist","full_name":"Le Tan R"}'),
('44444444-4444-4444-4444-444444444444','doctor@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D1"}'),
('99999999-9999-9999-9999-999999999999','doctor2@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D2"}'),
('55555555-5555-5555-5555-555555555555','e@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E"}');

insert into public.doctors (id, user_id, specialty_id, license_number, is_active) values
('77777777-7777-7777-7777-777777777777','44444444-4444-4444-4444-444444444444',(select id from public.specialties where code='NOIKHOA'),'LIC-LAB-D1',true),
('88888888-8888-8888-8888-888888888888','99999999-9999-9999-9999-999999999999',(select id from public.specialties where code='NHI'),'LIC-LAB-D2',true);

select set_config('test.p',(select id::text from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111' and relationship='self'),true);

insert into public.appointments (id, booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status, queue_number)
select v.id::uuid, v.code, current_setting('test.p')::uuid, v.doctor::uuid, (now() at time zone 'Asia/Ho_Chi_Minh')::date, v.s::time, v.s::time + interval '15 minutes', 'CHECKED_IN', v.q
from (values
  ('a0000000-0000-0000-0000-000000000001','LAB-1','77777777-7777-7777-7777-777777777777','08:00',1),
  ('a0000000-0000-0000-0000-000000000002','LAB-2','77777777-7777-7777-7777-777777777777','08:15',2),
  ('a0000000-0000-0000-0000-000000000003','LAB-3','88888888-8888-8888-8888-888888888888','08:30',1)
) v(id, code, doctor, s, q);
select set_config('test.a1','a0000000-0000-0000-0000-000000000001',true);
select set_config('test.a2','a0000000-0000-0000-0000-000000000002',true);
select set_config('test.a3','a0000000-0000-0000-0000-000000000003',true);

select set_config('test.' || lower(code), id::text, true) from public.lab_test_catalog;
update public.lab_test_catalog set is_active = false where code = 'XRCHEST';

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select lives_ok(format('select public.call_patient(%L)', current_setting('test.a1')),'setup: call a1');
select lives_ok(format('select public.call_patient(%L)', current_setting('test.a2')),'setup: call a2');
set local request.jwt.claims = '{"sub":"99999999-9999-9999-9999-999999999999","role":"authenticated","user_role":"doctor"}';
select lives_ok(format('select public.call_patient(%L)', current_setting('test.a3')),'setup: call a3');

set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select throws_ok(format('select public.order_lab_tests(%L, %s)', current_setting('test.a1'), args),'P0001',err,'order: ' || args)
from (values
  ('null','LAB_TEST_REQUIRED'),
  ('''{}''','LAB_TEST_REQUIRED'),
  ('array_fill(current_setting(''test.glu'')::uuid, array[21])','TOO_MANY_TESTS'),
  ('array[gen_random_uuid()]','LAB_TEST_NOT_FOUND'),
  ('array[null]::uuid[]','LAB_TEST_NOT_FOUND'),
  ('array[current_setting(''test.xrchest'')::uuid]','LAB_TEST_NOT_FOUND'),
  ('array[current_setting(''test.glu'')::uuid, current_setting(''test.glu'')::uuid]','LAB_ORDER_DUPLICATE')
) t(args, err);
select set_config('test.ids', public.order_lab_tests(current_setting('test.a1')::uuid, array[current_setting('test.glu')::uuid, current_setting('test.lipid')::uuid])::text, true);
select set_config('test.o1', (current_setting('test.ids')::uuid[])[1]::text, true);
select set_config('test.o2', (current_setting('test.ids')::uuid[])[2]::text, true);
reset role;
select is((select status::text from public.appointments where id=current_setting('test.a1')::uuid),'TESTING','order: appointment moves to TESTING');
set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select throws_ok(format('select public.order_lab_tests(%L, array[%L::uuid])', current_setting('test.a1'), current_setting('test.glu')),'P0001','LAB_ORDER_DUPLICATE','order: already ordered in this encounter');
select set_config('test.o3', (public.order_lab_tests(current_setting('test.a1')::uuid, array[current_setting('test.cbc')::uuid]))[1]::text, true);
select set_config('test.o4', (public.order_lab_tests(current_setting('test.a2')::uuid, array[current_setting('test.glu')::uuid]))[1]::text, true);
select set_config('test.o5', (public.order_lab_tests(current_setting('test.a2')::uuid, array[current_setting('test.uric')::uuid]))[1]::text, true);
reset role;
select is((select count(*)::int from public.lab_orders_and_results where status='ORDERED' and source_type='CLINIC_SYSTEM' and ordered_by='44444444-4444-4444-4444-444444444444' and profile_id=current_setting('test.p')::uuid),5,'order: rows created');
select is((select test_name from public.lab_orders_and_results where id=current_setting('test.o1')::uuid),'Glucose máu lúc đói','order: test name copied');
select is((select count(*)::int from public.audit_logs where action='CREATE' and entity='lab_orders_and_results'),5,'audit: one CREATE per order');

create temp table calls (name text, q text);
grant select on calls to authenticated, anon, service_role;
insert into calls values
('order_lab_tests', format('select public.order_lab_tests(%L, array[%L::uuid])', current_setting('test.a1'), current_setting('test.inr'))),
('record_lab_result', format('select public.record_lab_result(%L, ''[{"code":"X","name":"X","value":1}]'')', current_setting('test.o1'))),
('cancel_lab_order', format('select public.cancel_lab_order(%L, ''x'')', current_setting('test.o1')));

set local role authenticated;
set local request.jwt.claims = '{"sub":"99999999-9999-9999-9999-999999999999","role":"authenticated","user_role":"doctor"}';
select throws_ok(q,'P0001','NOT_TREATING_DOCTOR','other doctor: ' || name) from calls;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select throws_ok(q,'P0001','NOT_TREATING_DOCTOR','receptionist: ' || name) from calls;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select throws_ok(q,'P0001','NOT_TREATING_DOCTOR','admin: ' || name) from calls;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select throws_ok(q,'P0001','NOT_TREATING_DOCTOR','owner patient: ' || name) from calls;
select throws_ok('select * from public.lab_orders_and_results','42501',null,'table: no select');
select throws_ok(format('insert into public.lab_orders_and_results (profile_id, test_name, source_type) values (%L, ''x'', ''OCR_UPLOAD'')', current_setting('test.p')),'42501',null,'table: no insert');
select throws_ok('update public.lab_orders_and_results set test_name=''x''','42501',null,'table: no update');
select throws_ok('delete from public.lab_orders_and_results','42501',null,'table: no delete');
reset role;
set local role anon;
select throws_ok(q,'42501',null,'anon: ' || name) from calls;
reset role;
set local role service_role;
select throws_ok(q,'42501',null,'service_role: ' || name) from calls;
reset role;
select is(has_table_privilege(r, 'public.lab_orders_and_results', 'select,insert,update,delete'), false, 'table: no privilege for ' || r) from unnest(array['anon','authenticated','service_role']) r;
select is((select count(*)::int from pg_policies where schemaname='public' and tablename='lab_orders_and_results'),0,'table: no policy');
select is((select relrowsecurity from pg_class where oid='public.lab_orders_and_results'::regclass),true,'table: rls on');
select is(has_function_privilege('authenticated', f, 'execute'), false, 'grants: authenticated cannot execute ' || f)
from unnest(array['private.normalize_lab_metrics(jsonb)','private.guard_signed_lab_order()']) f;

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select throws_ok(format('select public.record_lab_result(%L, %L)', current_setting('test.o1'), m),'P0001','METRIC_INVALID','metrics invalid: ' || left(m, 60))
from (values
  ('{}'), ('"x"'), ('null'), ('[1]'), ('[null]'),
  ('[{"name":"A","value":1}]'),
  ('[{"code":"A","value":1}]'),
  ('[{"code":"  ","name":"A","value":1}]'),
  ('[{"code":1,"name":"A","value":1}]'),
  ('[{"code":"A","name":"A","value":1},{"code":"A","name":"B","value":2}]'),
  ('[{"code":"A","name":"A","value":true}]'),
  ('[{"code":"A","name":"A","value":{}}]'),
  ('[{"code":"A","name":"A","value":1,"ref_low":"1"}]'),
  ('[{"code":"A","name":"A","value":1,"ref_high":"abc"}]'),
  ('[{"code":"A","name":"A","value":1,"ref_low":5,"ref_high":4}]'),
  ('[{"code":"A","name":"A","value":1,"unit":5}]'),
  ('[{"code":"A","name":"A","value":1,"ref_text":[]}]'),
  ('[{"code":"A","name":"A","value":"' || repeat('a',201) || '"}]'),
  ('[{"code":"A","name":"' || repeat('a',201) || '","value":1}]'),
  ((select jsonb_agg(jsonb_build_object('code', g::text, 'name', 'n', 'value', 1))::text from generate_series(1,51) g))
) t(m);
select throws_ok(format('select public.record_lab_result(%L)', current_setting('test.o1')),'P0001','RESULT_REQUIRED','result: nothing');
select throws_ok(format('select public.record_lab_result(%L, ''[{"code":"A","name":"A"},{"code":"B","name":"B","value":" "}]'')', current_setting('test.o1')),'P0001','RESULT_REQUIRED','result: no value at all');
select throws_ok(format('select public.record_lab_result(%L, ''[{"code":"A","name":"A","value":1}]'', p_performed_at => now() + interval ''6 minutes'')', current_setting('test.o1')),'P0001','PERFORMED_AT_IN_FUTURE','result: future');
select throws_ok('select public.record_lab_result(gen_random_uuid())','P0001','LAB_ORDER_NOT_FOUND','result: unknown order');
select lives_ok(format('select public.record_lab_result(%L, %L, p_performed_at => now() + interval ''4 minutes'')', current_setting('test.o1'),
  '[{"code":"LOWONLY_LOW","name":"n","value":0.9,"ref_low":1.0},
    {"code":"LOWONLY_EDGE","name":"n","value":1.0,"ref_low":1.0},
    {"code":"HIGHONLY_HIGH","name":"n","value":3.5,"ref_high":3.4},
    {"code":"HIGHONLY_EDGE","name":"n","value":3.4,"ref_high":3.4},
    {"code":"BOTH_LOW","name":"n","value":"3.8","ref_low":3.9,"ref_high":6.1,"flag":"NORMAL"},
    {"code":"BOTH_EDGE_LOW","name":"n","value":3.9,"ref_low":3.9,"ref_high":6.1},
    {"code":"BOTH_EDGE_HIGH","name":"n","value":6.1,"ref_low":3.9,"ref_high":6.1},
    {"code":"BOTH_HIGH","name":"n","value":" 6.2 ","ref_low":3.9,"ref_high":6.1,"extra":"drop"},
    {"code":"NOREF","name":"n","value":5,"flag":"HIGH"},
    {"code":"TEXT","name":"n","value":"SECRET-VALUE","ref_low":1,"ref_text":"am tinh","flag":"LOW"},
    {"code":"EMPTY","name":"n","value":null}]'),'result: saved');
reset role;
select is(
  (select string_agg((e->>'code') || '=' || coalesce(e->>'flag','-'), ',' order by o) from public.lab_orders_and_results l, jsonb_array_elements(l.metrics) with ordinality x(e,o) where l.id=current_setting('test.o1')::uuid),
  'LOWONLY_LOW=LOW,LOWONLY_EDGE=NORMAL,HIGHONLY_HIGH=HIGH,HIGHONLY_EDGE=NORMAL,BOTH_LOW=LOW,BOTH_EDGE_LOW=NORMAL,BOTH_EDGE_HIGH=NORMAL,BOTH_HIGH=HIGH,NOREF=-,TEXT=-',
  'flags: computed by the database, empty value dropped');
select is((select jsonb_typeof(metrics->4->'value') || jsonb_typeof(metrics->9->'value') from public.lab_orders_and_results where id=current_setting('test.o1')::uuid),'numberstring','metrics: numeric string becomes number');
select is((select array_agg(k order by k) from public.lab_orders_and_results l, jsonb_object_keys(l.metrics->7) k where l.id=current_setting('test.o1')::uuid),array['code','flag','name','ref_high','ref_low','ref_text','unit','value'],'metrics: only known keys');
select is((select status::text from public.lab_orders_and_results where id=current_setting('test.o1')::uuid),'COMPLETED','result: completed');

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select set_config('test.path', current_setting('test.p') || '/labs/' || current_setting('test.o1') || '/ket qua.pdf', true);
select lives_ok(format('insert into storage.objects (bucket_id, name) values (''medical-files'', %L)', current_setting('test.path')),'storage: treating doctor uploads');
select throws_ok(format('insert into storage.objects (bucket_id, name) values (''medical-files'', %L)', name),'42501',null,'storage: rejected path ' || name)
from (values
  ('abc'),
  ('abc/labs/def/f.pdf'),
  (current_setting('test.p') || '/labs/not-a-uuid/f.pdf'),
  (current_setting('test.p') || '/labs/' || current_setting('test.o1')),
  (current_setting('test.p') || '/labs/' || current_setting('test.o1') || '/sub/f.pdf'),
  (current_setting('test.p') || '/other/' || current_setting('test.o1') || '/f.pdf'),
  (gen_random_uuid()::text || '/labs/' || current_setting('test.o1') || '/f.pdf'),
  (current_setting('test.p') || '/labs/' || gen_random_uuid()::text || '/f.pdf'),
  (repeat('-',36) || '/labs/' || repeat('-',36) || '/f.pdf')
) t(name);
select is((select count(*)::int from storage.objects where bucket_id='medical-files'),0,'storage: a file not attached to a result cannot be read');
set local request.jwt.claims = '{"sub":"99999999-9999-9999-9999-999999999999","role":"authenticated","user_role":"doctor"}';
select throws_ok(format('insert into storage.objects (bucket_id, name) values (''medical-files'', %L)', current_setting('test.path') || '2'),'42501',null,'storage: other doctor cannot upload');
select is((select count(*)::int from storage.objects where bucket_id='medical-files'),0,'storage: other doctor cannot read');
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select throws_ok(format('insert into storage.objects (bucket_id, name) values (''medical-files'', %L)', current_setting('test.path') || '3'),'42501',null,'storage: patient cannot upload');
select is((select count(*)::int from storage.objects where bucket_id='medical-files'),0,'storage: patient cannot read');

set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select throws_ok(format('select public.record_lab_result(%L, p_attachment_path => %L)', current_setting('test.o1'), path),'P0001','ATTACHMENT_INVALID','attachment invalid: ' || path)
from (values
  (''), ('abc'),
  (current_setting('test.p') || '/labs/' || current_setting('test.o2') || '/f.pdf'),
  (current_setting('test.p') || '/labs/' || current_setting('test.o1') || '/'),
  (current_setting('test.p') || '/labs/' || current_setting('test.o1') || '/a/f.pdf')
) t(path);
select throws_ok(format('select public.record_lab_result(%L, p_attachment_path => %L)', current_setting('test.o1'), current_setting('test.path') || 'x'),'P0001','ATTACHMENT_NOT_FOUND','attachment missing');
select lives_ok(format('select public.record_lab_result(%L, p_attachment_path => %L, p_performed_at => null)', current_setting('test.o1'), current_setting('test.path')),'result: re-entry with file only');
reset role;
select is((select metrics::text || (attachment_path = current_setting('test.path'))::text || (performed_at = now())::text from public.lab_orders_and_results where id=current_setting('test.o1')::uuid),'[]truetrue','result: re-entry overwrites everything');

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select throws_ok(format('select public.cancel_lab_order(%L, ''x'')', current_setting('test.o1')),'P0001','INVALID_LAB_STATUS','cancel: completed');
select throws_ok(format('select public.cancel_lab_order(%L, ''  '')', current_setting('test.o2')),'P0001','CANCEL_REASON_REQUIRED','cancel: blank');
select throws_ok(format('select public.cancel_lab_order(%L, null)', current_setting('test.o2')),'P0001','CANCEL_REASON_REQUIRED','cancel: null');
select throws_ok(format('select public.cancel_lab_order(%L, repeat(''a'',501))', current_setting('test.o2')),'P0001','TEXT_TOO_LONG','cancel: too long');
select lives_ok(format('select public.cancel_lab_order(%L, repeat(''a'',500))', current_setting('test.o2')),'cancel: 500 accepted');
select throws_ok(format('select public.cancel_lab_order(%L, ''x'')', current_setting('test.o2')),'P0001','INVALID_LAB_STATUS','cancel: twice');
select throws_ok(format('select public.record_lab_result(%L, ''[{"code":"A","name":"A","value":1}]'')', current_setting('test.o2')),'P0001','INVALID_LAB_STATUS','result: cancelled order');
select throws_ok(format('insert into storage.objects (bucket_id, name) values (''medical-files'', %L)', current_setting('test.p') || '/labs/' || current_setting('test.o2') || '/f.pdf'),'42501',null,'storage: cancelled order');
select set_config('test.o6', (public.order_lab_tests(current_setting('test.a1')::uuid, array[current_setting('test.lipid')::uuid]))[1]::text, true);
select set_config('test.enc', public.get_encounter(current_setting('test.a1')::uuid)::text, true);

select lives_ok(format('select public.record_lab_result(%L, ''[{"code":"A","name":"A","value":1}]'')', current_setting('test.o4')),'midway: complete o4');
select lives_ok(format('select public.cancel_appointment(%L, ''Bo ve'')', current_setting('test.a2')),'midway: cancel appointment');
reset role;
select is((current_setting('test.enc')::jsonb->'lab_orders'->0->>'id'),current_setting('test.o1'),'encounter: creation order');
select is(jsonb_array_length(current_setting('test.enc')::jsonb->'lab_orders'),4,'encounter: all orders');
select is((select array_agg(k order by k) from jsonb_object_keys(current_setting('test.enc')::jsonb->'lab_orders'->0) k),array['attachment_path','cancelled_reason','id','lab_test_id','metrics','metrics_template','performed_at','specimen','status','test_code','test_name'],'encounter: keys');
select is((select status::text from public.lab_orders_and_results where id=current_setting('test.o4')::uuid),'COMPLETED','midway: completed kept');
select is((select status::text || cancelled_reason from public.lab_orders_and_results where id=current_setting('test.o5')::uuid),'CANCELLEDBo ve','midway: ordered cancelled with same reason');
select is((select count(*)::int from public.audit_logs where action='STATUS_CHANGE' and entity='lab_orders_and_results'),2,'audit: one per cancelled order');

update public.medical_records set signed_at = now() where appointment_id=current_setting('test.a1')::uuid;
update public.appointments set status='COMPLETED', completed_at=now() where id=current_setting('test.a1')::uuid;
select throws_ok(format('update public.lab_orders_and_results set test_name=''x'' where id=%L', current_setting('test.o3')),'P0001','RECORD_SIGNED','signed: update');
select throws_ok(format('update public.lab_orders_and_results set medical_record_id=null, source_type=''OCR_UPLOAD'' where id=%L', current_setting('test.o3')),'P0001','RECORD_SIGNED','signed: detach');
select throws_ok(format('delete from public.lab_orders_and_results where id=%L', current_setting('test.o3')),'P0001','RECORD_SIGNED','signed: delete');
select throws_ok(format('insert into public.lab_orders_and_results (medical_record_id, profile_id, lab_test_id, test_name, source_type) select medical_record_id, profile_id, lab_test_id, ''x'', ''CLINIC_SYSTEM'' from public.lab_orders_and_results where id=%L', current_setting('test.o3')),'P0001','RECORD_SIGNED','signed: insert');
select throws_ok(format('update public.lab_orders_and_results set medical_record_id=(select medical_record_id from public.lab_orders_and_results where id=%L) where id=%L', current_setting('test.o3'), current_setting('test.o4')),'P0001','RECORD_SIGNED','signed: attach');
select lives_ok(format('insert into public.lab_orders_and_results (profile_id, test_name, source_type) values (%L, ''x'', ''OCR_UPLOAD'')', current_setting('test.p')),'guard: row without record is allowed');
select throws_ok(format('insert into public.lab_orders_and_results (profile_id, test_name, source_type) values (%L, ''x'', ''CLINIC_SYSTEM'')', current_setting('test.p')),'23514',null,'check: clinic order needs record and test');
select throws_ok(format('update public.lab_orders_and_results set cancelled_reason=null where id=%L', current_setting('test.o5')),'23514',null,'check: cancelled needs reason');

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select throws_ok(q,'P0001','RECORD_SIGNED','signed: ' || name) from calls;
select throws_ok(format('insert into storage.objects (bucket_id, name) values (''medical-files'', %L)', current_setting('test.path') || '4'),'42501',null,'storage: no upload after signing');
select ok(public.open_lab_file(current_setting('test.o1')::uuid) is not null,'storage: doctor opens the file after signing');
select is((select count(*)::int from storage.objects where bucket_id='medical-files'),1,'storage: still readable after signing');

set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select lives_ok($$insert into public.lab_test_catalog (code, name, metrics_template, price) values ('T22','t','[{"code":"A"}]',1)$$,'catalog: admin inserts');
select lives_ok($$update public.lab_test_catalog set price=2 where code='T22'$$,'catalog: admin updates');
select throws_ok($$insert into public.lab_test_catalog (code, name, metrics_template, price) values ('T23','t','[]',1)$$,'23514',null,'catalog: empty template');
select throws_ok($$insert into public.lab_test_catalog (code, name, metrics_template, price) values ('T23','t','{}',1)$$,'23514',null,'catalog: template not an array');
select throws_ok($$insert into public.lab_test_catalog (code, name, metrics_template, price) values ('T23','t','[{}]',-1)$$,'23514',null,'catalog: negative price');
select lives_ok($$delete from public.lab_test_catalog where code='T22'$$,'catalog: admin deletes');
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select is((select count(*)::int from public.lab_test_catalog),12,'catalog: 12 tests readable');
select throws_ok($$insert into public.lab_test_catalog (code, name, metrics_template, price) values ('T24','t','[{}]',1)$$,'42501',null,'catalog: doctor cannot insert');
update public.lab_test_catalog set price = 0;
delete from public.lab_test_catalog;
reset role;
select is((select count(*)::int from public.lab_test_catalog where price > 0),12,'catalog: doctor update and delete change nothing');
select is((select string_agg(code || ':' || jsonb_array_length(metrics_template), ',' order by code) from public.lab_test_catalog),'CBC:5,ELEC:3,GLU:1,HBA1C:1,INR:1,LIPID:4,LIVER:3,RENAL:2,THYROID:2,URIC:1,URINE:6,XRCHEST:1','catalog: templates');
select is((select count(*)::int from public.lab_test_catalog c, jsonb_array_elements(c.metrics_template) m
  where not (m ?& array['code','name','unit','ref_low','ref_high'])
    or jsonb_typeof(m->'ref_low') not in ('number','null') or jsonb_typeof(m->'ref_high') not in ('number','null')
    or (m->>'ref_low')::numeric > (m->>'ref_high')::numeric),0,'catalog: template shape');
select is((select public::text || file_size_limit || array_to_string(allowed_mime_types, ',') from storage.buckets where id='medical-files'),'false10485760application/pdf,image/jpeg,image/png','storage: bucket settings');
select is((select count(*)::int from public.audit_logs where entity='lab_orders_and_results' and coalesce(metadata,'{}'::jsonb)::text ~ 'SECRET|Bo ve|aaaa'),0,'audit: no clinical content');

select * from finish();
rollback;
