begin;
create extension if not exists pgtap with schema extensions;
select plan(158);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('33333333-3333-3333-3333-333333333333','r@test.local','{}','{"app_role":"receptionist","full_name":"Le Tan R"}'),
('44444444-4444-4444-4444-444444444444','doctor@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D1"}'),
('99999999-9999-9999-9999-999999999999','doctor2@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D2"}'),
('55555555-5555-5555-5555-555555555555','e@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E"}');

insert into public.doctors (id, user_id, specialty_id, license_number, is_active) values
('77777777-7777-7777-7777-777777777777','44444444-4444-4444-4444-444444444444',(select id from public.specialties where code='NOIKHOA'),'LIC-RX-D1',true),
('88888888-8888-8888-8888-888888888888','99999999-9999-9999-9999-999999999999',(select id from public.specialties where code='NHI'),'LIC-RX-D2',true);

insert into public.icd10_codes (code, name_vi) values ('K2','t'),('K25','t'),('K25.4','t') on conflict (code) do nothing;

select set_config('test.p',(select id::text from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111' and relationship='self'),true);
select set_config('test.today',((now() at time zone 'Asia/Ho_Chi_Minh')::date)::text,true);

insert into public.appointments (id, booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status, queue_number)
select v.id::uuid, v.code, current_setting('test.p')::uuid, '77777777-7777-7777-7777-777777777777', current_setting('test.today')::date, v.s::time, v.s::time + interval '15 minutes', v.st::public.appointment_status, v.q
from (values
  ('a0000000-0000-0000-0000-000000000001','RX-1','08:00','CHECKED_IN',1),
  ('a0000000-0000-0000-0000-000000000002','RX-2','08:15','CHECKED_IN',2),
  ('a0000000-0000-0000-0000-000000000003','RX-3','08:30','CONFIRMED',null),
  ('a0000000-0000-0000-0000-000000000004','RX-4','08:45','CHECKED_IN',3)
) v(id, code, s, st, q);
select set_config('test.a1','a0000000-0000-0000-0000-000000000001',true);
select set_config('test.a2','a0000000-0000-0000-0000-000000000002',true);
select set_config('test.a3','a0000000-0000-0000-0000-000000000003',true);
select set_config('test.a4','a0000000-0000-0000-0000-000000000004',true);

set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select public.call_patient(current_setting('test.a1')::uuid);
select public.call_patient(current_setting('test.a2')::uuid);
select public.call_patient(current_setting('test.a4')::uuid);

create function pg_temp.d(p text) returns uuid language sql as
  'select id from public.drugs where brand_name = p';
create function pg_temp.chk(variadic p text[]) returns jsonb language sql as
  'select public.check_prescription_safety(current_setting(''test.a1'')::uuid, (select array_agg(pg_temp.d(n)) from unnest(p) n))';
create function pg_temp.w(r jsonb) returns text language sql as
  'select coalesce(string_agg(concat_ws('':'', e->>''type'', e->>''severity'', (select string_agg(n, ''+'') from jsonb_array_elements_text(e->''drug_names'') n), case when (e->>''existing'')::boolean then ''old'' end), '' | '' order by o), '''') from jsonb_array_elements(r->''warnings'') with ordinality x(e, o)';
create function pg_temp.n(r jsonb) returns text language sql as
  'select coalesce(string_agg(concat_ws('':'', e->>''type'', e->>''subject'', e->>''drug_name_raw'', e->>''ingredients''), '' | '' order by o), '''') from jsonb_array_elements(r->''notices'') with ordinality x(e, o)';
create function pg_temp.old(p_drug text, p_end int, p_status text default 'ACTIVE') returns void language plpgsql as $f$
declare v_id uuid;
begin
  insert into public.prescriptions (profile_id, source_type, status, start_date, end_date, cancelled_reason)
  values (current_setting('test.p')::uuid, 'OCR_EXTERNAL', p_status::public.prescription_status,
    current_setting('test.today')::date - 30, current_setting('test.today')::date + p_end,
    case when p_status = 'CANCELLED' then 'x' end)
  returning id into v_id;
  insert into public.prescription_items (prescription_id, position, drug_id, drug_name_raw)
  values (v_id, 1, pg_temp.d(p_drug), coalesce((select brand_name || ' ' || strength from public.drugs where id = pg_temp.d(p_drug)), p_drug));
end $f$;

select is(pg_temp.w(pg_temp.chk('Panadol','Efferalgan')),'DUPLICATE_INGREDIENT:MODERATE:Efferalgan 500 mg+Panadol 500 mg','dup: two brands, one ingredient');
select is(pg_temp.n(pg_temp.chk('Panadol','Efferalgan')),'','dup: no missing-data notice for the same ingredient');
select is(pg_temp.w(pg_temp.chk('Coumadin','Aspirin')),'INTERACTION:HIGH:Aspirin 81 mg+Coumadin 5 mg','interaction HIGH');
select is(pg_temp.chk('Coumadin','Aspirin')->>'max_severity','HIGH','max severity HIGH');
select is((select array_agg(k order by k) from jsonb_object_keys(pg_temp.chk('Coumadin','Aspirin')->'warnings'->0) k),
  array['drug_ids','drug_names','existing','ingredients','management','mechanism','severity','source','type'],'warning keys');
select ok(pg_temp.chk('Coumadin','Aspirin')->'warnings'->0->>'source' like 'DDInter%','interaction: source');
select is(pg_temp.chk('Coumadin','Aspirin')->'warnings'->0->'ingredients','["acetylsalicylic acid","warfarin"]'::jsonb,'interaction: ingredients follow drugs');
select is(pg_temp.w(pg_temp.chk('Amaryl','Glucophage')),'INTERACTION:MODERATE:Amaryl 2 mg+Glucophage 500 mg','interaction MODERATE');
select is(pg_temp.w(pg_temp.chk('Clarityne','Klacid')),'INTERACTION:LOW:Clarityne 10 mg+Klacid 500 mg','interaction LOW');
select is(pg_temp.chk('Panadol','Brufen')->>'max_severity',null,'no data: max null');
select is(pg_temp.n(pg_temp.chk('Panadol','Brufen')),'NO_INTERACTION_DATA:[["ibuprofen", "paracetamol"]]','no data: notice');
select is(pg_temp.w(pg_temp.chk('Ultracet')) || pg_temp.n(pg_temp.chk('Ultracet')),'','combination drug alone: Ultracet');
select is(pg_temp.w(pg_temp.chk('Bactrim')) || pg_temp.n(pg_temp.chk('Bactrim')),'','combination drug alone: Bactrim');
select is(pg_temp.w(pg_temp.chk('Bactrim','Coumadin')),'INTERACTION:HIGH:Bactrim 400 mg/80 mg+Coumadin 5 mg | INTERACTION:MODERATE:Bactrim 400 mg/80 mg+Coumadin 5 mg','two ingredient pairs, ordered by severity');
select is(public.check_prescription_safety(current_setting('test.a1')::uuid, null)->'warnings','[]'::jsonb,'empty: null');
select is(public.check_prescription_safety(current_setting('test.a1')::uuid, '{}')->>'max_severity',null,'empty: array');

insert into public.profile_allergies (profile_id, ingredient_id, allergen_text, source, recorded_by)
values (current_setting('test.p')::uuid, (select id from public.active_ingredients where name='amoxicillin'), 'Di ung amox', 'SELF_REPORTED', '11111111-1111-1111-1111-111111111111');
select is(pg_temp.w(pg_temp.chk('Augmentin')),'ALLERGY:HIGH:Augmentin 500 mg/125 mg','allergy: ingredient');
select is(pg_temp.chk('Augmentin')->'warnings'->0->>'subject','Di ung amox','allergy: subject');
insert into public.profile_allergies (profile_id, ingredient_id, allergen_text, source, recorded_by)
values (current_setting('test.p')::uuid, (select id from public.active_ingredients where name='amoxicillin'), 'Di ung amox', 'DOCTOR', '44444444-4444-4444-4444-444444444444');
select is(pg_temp.w(pg_temp.chk('Augmentin')),'ALLERGY:HIGH:Augmentin 500 mg/125 mg','allergy: identical entries reported once');
update public.profile_allergies set deleted_at = now();
select is(pg_temp.w(pg_temp.chk('Augmentin')),'','allergy: deleted ignored');
insert into public.profile_allergies (profile_id, ingredient_id, allergen_text, source, recorded_by)
values (current_setting('test.p')::uuid, (select id from public.active_ingredients where name='ampicillin'), 'ampicillin', 'SELF_REPORTED', '11111111-1111-1111-1111-111111111111');
select is(pg_temp.w(pg_temp.chk('Amoxicillin')),'ALLERGY_CLASS:MODERATE:Amoxicillin 500 mg','allergy: same ATC group');
select is(pg_temp.w(pg_temp.chk('Panadol')),'','allergy: other group silent');
update public.profile_allergies set deleted_at = now();
insert into public.profile_allergies (profile_id, allergen_text, source, recorded_by)
values (current_setting('test.p')::uuid, 'Tom', 'SELF_REPORTED', '11111111-1111-1111-1111-111111111111');
insert into public.profile_conditions (profile_id, condition_text, source, recorded_by)
values (current_setting('test.p')::uuid, 'Dau da day', 'SELF_REPORTED', '11111111-1111-1111-1111-111111111111');
select is(pg_temp.n(pg_temp.chk('Panadol')),'ALLERGY_TEXT_ONLY:Tom | CONDITION_TEXT_ONLY:Dau da day','text only: notices');
select is(pg_temp.chk('Panadol')->>'max_severity',null,'text only: no severity');
update public.profile_allergies set deleted_at = now();
update public.profile_conditions set deleted_at = now();
select is(pg_temp.n(pg_temp.chk('Panadol')),'','text only: deleted ignored');

insert into public.profile_conditions (profile_id, icd10_code, condition_text, source, recorded_by)
values (current_setting('test.p')::uuid, 'K25', 'Loet', 'SELF_REPORTED', '11111111-1111-1111-1111-111111111111');
select is(pg_temp.w(pg_temp.chk('Brufen')),'CONDITION:HIGH:Brufen 400 mg','condition: ATC rule');
select is(pg_temp.chk('Brufen')->'warnings'->0->>'subject','Loet','condition: subject');
select is(pg_temp.w(pg_temp.chk('Aspirin')),'CONDITION:HIGH:Aspirin 81 mg','condition: ingredient rule');
update public.profile_conditions set deleted_at = now();
select is(pg_temp.w(pg_temp.chk('Brufen')),'','condition: deleted ignored');
insert into public.profile_conditions (profile_id, icd10_code, condition_text, source, recorded_by)
values (current_setting('test.p')::uuid, 'K25.4', 'Loet', 'SELF_REPORTED', '11111111-1111-1111-1111-111111111111');
select is(pg_temp.w(pg_temp.chk('Brufen')),'CONDITION:HIGH:Brufen 400 mg','condition: subcode matches');
update public.profile_conditions set deleted_at = now();
insert into public.profile_conditions (profile_id, icd10_code, condition_text, source, recorded_by)
values (current_setting('test.p')::uuid, 'K2', 'Loet', 'SELF_REPORTED', '11111111-1111-1111-1111-111111111111');
select is(pg_temp.w(pg_temp.chk('Brufen')),'','condition: shorter code does not match');
update public.profile_conditions set deleted_at = now();

select pg_temp.old('Coumadin', 0);
select is(pg_temp.w(pg_temp.chk('Aspirin')),'INTERACTION:HIGH:Aspirin 81 mg+Coumadin 5 mg:old','old: ends today counts');
update public.prescriptions set status='CANCELLED', cancelled_reason='x';
select pg_temp.old('Coumadin', -1);
select pg_temp.old('Coumadin', 5, 'CANCELLED');
select pg_temp.old('Coumadin', 5, 'COMPLETED');
select is(pg_temp.w(pg_temp.chk('Aspirin')),'','old: expired, cancelled, completed ignored');
select pg_temp.old('Coumadin', 5);
select pg_temp.old('Aspirin', 5);
select is(pg_temp.w(pg_temp.chk('Clarityne')),'','old: two old drugs interacting stay silent');
select pg_temp.old('Ultracet', 5);
select pg_temp.old('Ultracet', 6);
select is(pg_temp.w(pg_temp.chk('Ultracet')),'DUPLICATE_INGREDIENT:MODERATE:Ultracet 37,5 mg/325 mg+Ultracet 37,5 mg/325 mg:old | INTERACTION:MODERATE:Ultracet 37,5 mg/325 mg+Coumadin 5 mg:old | INTERACTION:MODERATE:Ultracet 37,5 mg/325 mg+Coumadin 5 mg:old','old: same drug once, own ingredients never interact');
select is((select jsonb_array_length(e->'ingredients') from jsonb_array_elements(pg_temp.chk('Ultracet')->'warnings') e where e->>'type'='DUPLICATE_INGREDIENT'),2,'old: same drug, one warning listing both ingredients');
select pg_temp.old('Thuoc la ngoai', 5);
select ok(pg_temp.n(pg_temp.chk('Clarityne')) like '%EXTERNAL_DRUG_UNKNOWN:Thuoc la ngoai%','old: unknown external drug notice');
update public.prescriptions set status='CANCELLED', cancelled_reason='x' where status='ACTIVE';

create temp table calls (name text, q text);
grant select on calls to authenticated, anon, service_role;
insert into calls values
('check_prescription_safety', format('select public.check_prescription_safety(%L, array[%L::uuid])', current_setting('test.a1'), pg_temp.d('Panadol'))),
('save_prescription_draft', format('select public.save_prescription_draft(%L, ''[]'')', current_setting('test.a1')));

set local role authenticated;
set local request.jwt.claims = '{"sub":"99999999-9999-9999-9999-999999999999","role":"authenticated","user_role":"doctor"}';
select throws_ok(q,'P0001','NOT_TREATING_DOCTOR','other doctor: ' || name) from calls;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select throws_ok(q,'P0001','NOT_TREATING_DOCTOR','receptionist: ' || name) from calls;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select throws_ok(q,'P0001','NOT_TREATING_DOCTOR','admin: ' || name) from calls;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select throws_ok(q,'P0001','NOT_TREATING_DOCTOR','owner patient: ' || name) from calls;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"patient"}';
select throws_ok(q,'P0001','NOT_TREATING_DOCTOR','stale claim: ' || name) from calls;
select throws_ok(format('select * from public.%I', t),'42501',null,'no select: ' || t) from unnest(array['prescriptions','prescription_items','medication_logs']) t;
select throws_ok(format('delete from public.%I', t),'42501',null,'no delete: ' || t) from unnest(array['prescriptions','prescription_items','medication_logs']) t;
reset role;
set local role anon;
select throws_ok(q,'42501',null,'anon: ' || name) from calls;
reset role;
set local role service_role;
select throws_ok(q,'42501',null,'service_role: ' || name) from calls;
reset role;
select is(has_table_privilege(r, 'public.' || t, 'select,insert,update,delete'), false, 'no privilege: ' || r || ' ' || t)
from unnest(array['anon','authenticated','service_role']) r, unnest(array['prescriptions','prescription_items','medication_logs']) t;
select is((select count(*)::int from pg_policies where schemaname='public' and tablename in ('prescriptions','prescription_items','medication_logs')),0,'no policy');
select is((select count(*)::int from pg_class where oid in ('public.prescriptions'::regclass,'public.prescription_items'::regclass,'public.medication_logs'::regclass) and relrowsecurity),3,'rls on');
select is(has_function_privilege('authenticated', f, 'execute'), false, 'grants: authenticated cannot execute ' || f)
from unnest(array['private.evaluate_prescription_safety(uuid,uuid[],uuid)','private.normalize_prescription_items(jsonb)','private.guard_prescription()','private.guard_prescription_item()']) f;

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select throws_ok(format('select public.check_prescription_safety(%L, %s)', current_setting('test.a1'), args),'P0001',err,'check: ' || err)
from (values
  ('array_fill(gen_random_uuid(), array[21])','TOO_MANY_DRUGS'),
  (format('array[%L,%L]::uuid[]', pg_temp.d('Panadol'), pg_temp.d('Panadol')),'DRUG_DUPLICATE'),
  ('array[gen_random_uuid()]','DRUG_NOT_FOUND'),
  ('array[null]::uuid[]','DRUG_NOT_FOUND')
) t(args, err);
select throws_ok(format('select public.check_prescription_safety(%L, null)', current_setting('test.a3')),'P0001','ENCOUNTER_NOT_OPEN','check: not open');
select throws_ok('select public.check_prescription_safety(gen_random_uuid(), null)','P0001','APPOINTMENT_NOT_FOUND','check: unknown appointment');

select set_config('test.item', jsonb_build_object('drug_id', pg_temp.d('Panadol'), 'dose_quantity', 1, 'time_slots', array['08:00'], 'duration_days', 5)::text, true);
select throws_ok(format('select public.save_prescription_draft(%L, %L)', current_setting('test.a1'), bad),'P0001','ITEM_INVALID','items invalid: ' || left(bad, 80))
from (values ('{}'), ('null'), ('"x"'), ('[1]'), ('[null]'), ('[{}]')) t(bad);
select throws_ok(format('select public.save_prescription_draft(%L, null)', current_setting('test.a1')),'P0001','ITEM_INVALID','items invalid: sql null');
select throws_ok(format('select public.save_prescription_draft(%L, jsonb_build_array(%L::jsonb || %L::jsonb))', current_setting('test.a1'), current_setting('test.item'), patch),'P0001','ITEM_INVALID','item invalid: ' || left(patch, 80))
from (values
  ('{"drug_id":"abc"}'), ('{"drug_id":1}'), ('{"drug_id":null}'),
  ('{"dose_quantity":0}'), ('{"dose_quantity":-1}'), ('{"dose_quantity":1001}'), ('{"dose_quantity":"1"}'), ('{"dose_quantity":null}'),
  ('{"dose_unit":1}'), ('{"dose_unit":"' || repeat('a',51) || '"}'),
  ('{"time_slots":[]}'), ('{"time_slots":"08:00"}'), ('{"time_slots":null}'), ('{"time_slots":[800]}'), ('{"time_slots":[null]}'),
  ('{"time_slots":["24:00"]}'), ('{"time_slots":["8:00"]}'), ('{"time_slots":["08:60"]}'), ('{"time_slots":["08:00","08:00"]}'),
  ('{"time_slots":["01:00","02:00","03:00","04:00","05:00","06:00","07:00"]}'),
  ('{"meal_relation":"X"}'), ('{"meal_relation":1}'),
  ('{"duration_days":0}'), ('{"duration_days":181}'), ('{"duration_days":1.5}'), ('{"duration_days":"5"}'), ('{"duration_days":null}'),
  ('{"total_quantity":0}'), ('{"total_quantity":100001}'), ('{"total_quantity":"5"}'),
  ('{"dose_quantity":1000,"duration_days":180}'),
  ('{"notes":1}'), ('{"notes":"' || repeat('a',501) || '"}')
) t(patch);
select throws_ok(format('select public.save_prescription_draft(%L, jsonb_build_array(%L::jsonb, %L::jsonb))', current_setting('test.a1'), current_setting('test.item'), current_setting('test.item')),'P0001','DRUG_DUPLICATE','items: repeated drug');
select throws_ok(format('select public.save_prescription_draft(%L, (select jsonb_agg(%L::jsonb) from generate_series(1,21)))', current_setting('test.a1'), current_setting('test.item')),'P0001','TOO_MANY_DRUGS','items: 21');
select throws_ok(format('select public.save_prescription_draft(%L, jsonb_build_array(%L::jsonb || jsonb_build_object(''drug_id'', gen_random_uuid())))', current_setting('test.a1'), current_setting('test.item')),'P0001','DRUG_NOT_FOUND','items: unknown drug');
reset role;
update public.drugs set is_active = false where brand_name = 'Zoloft';
set local role authenticated;
select throws_ok(format('select public.save_prescription_draft(%L, jsonb_build_array(%L::jsonb || jsonb_build_object(''drug_id'', pg_temp.d(''Zoloft''))))', current_setting('test.a1'), current_setting('test.item')),'P0001','DRUG_NOT_FOUND','items: inactive drug');
select throws_ok(format('select public.check_prescription_safety(%L, array[pg_temp.d(''Zoloft'')])', current_setting('test.a1')),'P0001','DRUG_NOT_FOUND','check: inactive drug');

select set_config('test.res', public.save_prescription_draft(current_setting('test.a1')::uuid, jsonb_build_array(
  jsonb_build_object('drug_id', pg_temp.d('Coumadin'), 'dose_quantity', 0.5, 'time_slots', array['20:00','08:00','13:00'], 'duration_days', 3, 'notes', '  SECRET-NOTE  ', 'extra', 1),
  jsonb_build_object('drug_id', pg_temp.d('Aspirin'), 'dose_quantity', 1, 'dose_unit', ' goi ', 'time_slots', array['08:00'], 'meal_relation', 'AFTER_MEAL', 'duration_days', 180, 'total_quantity', 7.5)
))::text, true);
select is(current_setting('test.res')::jsonb->>'max_severity','HIGH','draft: HIGH still saved');
reset role;
select is((select count(*)::int from public.prescriptions where source_type='E_PRESCRIPTION' and status='DRAFT' and doctor_id='77777777-7777-7777-7777-777777777777' and created_by='44444444-4444-4444-4444-444444444444' and safety_check_result is null and max_warning_severity is null and prescription_code ~ '^RX[0-9A-F]{10}$'),1,'draft: header');
select set_config('test.rx',(select id::text from public.prescriptions where status='DRAFT'),true);
select is((select string_agg(concat_ws(';', position, drug_name_raw, dosage_per_time, dose_quantity, dose_unit, frequency_per_day, time_slots::text, meal_relation, duration_days, total_quantity, notes), ' | ' order by position) from public.prescription_items where prescription_id=current_setting('test.rx')::uuid),
  '1;Coumadin 5 mg;0.5;viên;3;{08:00:00,13:00:00,20:00:00};ANY;3;5;SECRET-NOTE | 2;Aspirin 81 mg;1;goi;1;{08:00:00};AFTER_MEAL;180;7.5','draft: normalized items, total rounded up');

set local role authenticated;
select set_config('test.enc', public.get_encounter(current_setting('test.a1')::uuid)::text, true);
select lives_ok(format('select public.save_prescription_draft(%L, jsonb_build_array(%L::jsonb))', current_setting('test.a1'), current_setting('test.item')),'draft: save again');
reset role;
select is((select array_agg(k order by k) from jsonb_object_keys(current_setting('test.enc')::jsonb->'prescription') k),
  array['end_date','id','items','max_warning_severity','override_warning_reason','prescription_code','safety_check_result','signed_at','start_date','status'],'encounter: prescription keys');
select is((select array_agg(k order by k) from jsonb_object_keys(current_setting('test.enc')::jsonb->'prescription'->'items'->0) k),
  array['dosage_form','dose_quantity','dose_unit','drug_id','drug_name','duration_days','frequency_per_day','id','ingredients','is_active','meal_relation','notes','route','time_slots','total_quantity'],'encounter: item keys');
select is(current_setting('test.enc')::jsonb->'prescription'->'items'->0->'time_slots','["08:00","13:00","20:00"]'::jsonb,'encounter: HH:MM');
select is(current_setting('test.enc')::jsonb->'prescription'->'items'->0->'ingredients','["warfarin"]'::jsonb,'encounter: ingredients');
select is(current_setting('test.enc')::jsonb->'prescription'->'items'->1->>'drug_name','Aspirin 81 mg','encounter: order kept');
select is((select count(*)::text || string_agg(drug_name_raw, ',') from public.prescription_items where prescription_id=current_setting('test.rx')::uuid),'1Panadol 500 mg','draft: items replaced, same header');

set local role authenticated;
select lives_ok(format('select public.save_prescription_draft(%L, ''[]'')', current_setting('test.a1')),'draft: empty deletes');
select is(public.get_encounter(current_setting('test.a1')::uuid)->'prescription','null'::jsonb,'encounter: no prescription');
select lives_ok(format('select public.save_prescription_draft(%L, ''[]'')', current_setting('test.a1')),'draft: empty without draft');
select lives_ok(format('select public.save_prescription_draft(%L, jsonb_build_array(%L::jsonb || ''{"drug_id":"%s"}''::jsonb))', current_setting('test.a1'), current_setting('test.item'), upper(pg_temp.d('Coumadin')::text)),'draft: recreate, uppercase uuid');
reset role;
select is((select count(*)::int from public.prescriptions where source_type='E_PRESCRIPTION'),1,'draft: one draft');
select is((select string_agg(action::text, ',' order by action::text) from public.audit_logs where entity='prescriptions'),'CREATE,CREATE,DELETE,UPDATE','audit: create, update, delete');
select is((select count(*)::int from public.audit_logs where entity='prescriptions' and coalesce(metadata,'{}'::jsonb) <> '{}'::jsonb),0,'audit: no metadata');

select set_config('test.rx',(select id::text from public.prescriptions where status='DRAFT'),true);
update public.prescriptions set status='ACTIVE', signed_at=now(), start_date=current_setting('test.today')::date, end_date=current_setting('test.today')::date + 4 where id=current_setting('test.rx')::uuid;
update public.medical_records set signed_at=now() where appointment_id=current_setting('test.a1')::uuid;
update public.appointments set status='COMPLETED', completed_at=now() where id=current_setting('test.a1')::uuid;
select throws_ok(format('update public.prescription_items set notes=''x'' where prescription_id=%L', current_setting('test.rx')),'P0001','PRESCRIPTION_LOCKED','locked: item update');
select throws_ok(format('delete from public.prescription_items where prescription_id=%L', current_setting('test.rx')),'P0001','PRESCRIPTION_LOCKED','locked: item delete');
select throws_ok(format('insert into public.prescription_items (prescription_id, position, drug_name_raw) values (%L, 2, ''x'')', current_setting('test.rx')),'P0001','PRESCRIPTION_LOCKED','locked: item insert');
select throws_ok(format('delete from public.prescriptions where id=%L', current_setting('test.rx')),'P0001','PRESCRIPTION_LOCKED','locked: delete');
select throws_ok(format('update public.prescriptions set %s where id=%L', s, current_setting('test.rx')),'P0001','PRESCRIPTION_LOCKED','locked: ' || s)
from (values ('end_date=end_date+1'), ('status=''DRAFT'''), ('status=''COMPLETED'', override_warning_reason=''x'''), ('updated_at=now() + interval ''1 second''')) t(s);
select is(pg_temp.w(public.check_prescription_safety(current_setting('test.a1')::uuid, array[pg_temp.d('Aspirin')])),'','exclude: own record left out, signed under 24h allowed');
select is(pg_temp.w(public.check_prescription_safety(current_setting('test.a2')::uuid, array[pg_temp.d('Aspirin')])),'INTERACTION:HIGH:Aspirin 81 mg+Coumadin 5 mg:old','exclude: other encounter sees it');
select throws_ok(format('select public.save_prescription_draft(%L, ''[]'')', current_setting('test.a1')),'P0001','RECORD_SIGNED','signed: save rejected');
select is(public.get_encounter(current_setting('test.a1')::uuid)->'prescription'->>'status','ACTIVE','encounter: active prescription');
select lives_ok(format('update public.prescriptions set status=''CANCELLED'', cancelled_reason=''x'', updated_at=now() where id=%L', current_setting('test.rx')),'locked: ACTIVE may be cancelled');
select throws_ok(format('update public.prescriptions set cancelled_reason=''y'' where id=%L', current_setting('test.rx')),'P0001','PRESCRIPTION_LOCKED','locked: cancelled is final');
update public.medical_records set signed_at=now() - interval '25 hours' where appointment_id=current_setting('test.a4')::uuid;
select throws_ok(format('select public.check_prescription_safety(%L, null)', current_setting('test.a4')),'P0001','RECORD_SIGNED','check: signed over 24h');

insert into public.drugs (brand_name, dosage_form, strength, unit, route)
select 'Perf ' || g, 'v', '1', 'v', 'u' from generate_series(1, 60) g;
insert into public.drug_ingredients (drug_id, ingredient_id, strength_amount)
select d.id, i.id, '1'
from (select id, row_number() over (order by brand_name) as n from public.drugs where brand_name like 'Perf %') d
cross join (select id, row_number() over (order by name) as n, count(*) over () as total from public.active_ingredients) i
where i.n in (1 + d.n % i.total, 1 + (d.n * 7 + 3) % i.total)
on conflict do nothing;
select pg_temp.old('Perf ' || g, 5) from generate_series(21, 60) g;
select set_config('test.t0', clock_timestamp()::text, true);
select set_config('test.perf', public.check_prescription_safety(current_setting('test.a2')::uuid, (select array_agg(pg_temp.d('Perf ' || g)) from generate_series(1, 20) g))::text, true);
select cmp_ok(extract(epoch from clock_timestamp() - current_setting('test.t0')::timestamptz) * 1000, '<', 800::numeric, 'performance: 20 new and 40 old drugs under 800 ms');
select ok(jsonb_array_length(current_setting('test.perf')::jsonb->'warnings') > 0, 'performance: warnings produced');

reset role;
insert into public.drugs (id, brand_name, dosage_form, strength, unit, route) values ('d0000000-0000-0000-0000-0000000000aa','Thieu Hoat Chat','viên nén','1 mg','viên','uống');
select is((select n from jsonb_array_elements(private.evaluate_prescription_safety('00000000-0000-0000-0000-000000000000',array['d0000000-0000-0000-0000-0000000000aa']::uuid[])->'notices') n), '{"type":"DRUG_WITHOUT_INGREDIENTS","drug_name":"Thieu Hoat Chat 1 mg"}'::jsonb, 'a drug without ingredients is reported, not treated as safe');

select * from finish();
rollback;
