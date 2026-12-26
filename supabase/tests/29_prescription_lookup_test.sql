begin;
create extension if not exists pgtap with schema extensions;
select plan(29);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Trần Thị  Ánh","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('44444444-4444-4444-4444-444444444444','doctor@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D1"}');
insert into public.doctors (id, user_id, specialty_id, license_number, is_active) values
('77777777-7777-7777-7777-777777777777','44444444-4444-4444-4444-444444444444',(select id from public.specialties where code='NOIKHOA'),'LIC-PL-D1',true);
insert into public.icd10_codes (code, name_vi, allow_primary_diagnosis, is_active) values ('T29A','BENH-MAT',true,true);
insert into public.family_profiles (id, owner_user_id, full_name, date_of_birth, gender, relationship, phone) values
('fa000000-0000-0000-0000-000000000002',null,'đỗ văn Lai','1980-05-05','MALE','other','0900000002');
select set_config('test.p1', (select id::text from public.family_profiles where owner_user_id = '11111111-1111-1111-1111-111111111111'), true);
insert into public.appointments (id, booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status, queue_number)
select ('aa000000-0000-0000-0000-00000000000' || n)::uuid, 'PL-' || n, p, '77777777-7777-7777-7777-777777777777', (now() at time zone 'Asia/Ho_Chi_Minh')::date, ('08:' || n || '0')::time, ('08:' || n || '5')::time, 'CHECKED_IN', n
from (values (1, current_setting('test.p1')::uuid),(2,'fa000000-0000-0000-0000-000000000002'::uuid),(3, current_setting('test.p1')::uuid)) v(n, p);

set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
create function pg_temp.a(n int) returns uuid language sql as $$ select ('aa000000-0000-0000-0000-00000000000' || n)::uuid $$;
select public.call_patient(pg_temp.a(n)) from generate_series(1,3) n;
select public.save_diagnosis(pg_temp.a(n), p_icd10_code => 'T29A', p_diagnosis_text => 'CHAN-DOAN', p_doctor_advice => 'LOI-DAN') from generate_series(1,3) n;
select public.save_prescription_draft(pg_temp.a(n), jsonb_build_array(jsonb_build_object('drug_id', (select id from public.drugs where brand_name='Norvasc'), 'dose_quantity', 1, 'time_slots', array['08:00'], 'duration_days', 5, 'notes', 'GHI-CHU'))) from generate_series(1,3) n;
select public.sign_encounter(pg_temp.a(n)) from generate_series(1,2) n;
select set_config('test.id' || right(a.booking_code, 1), p.id::text, true), set_config('test.c' || right(a.booking_code, 1), p.prescription_code, true), set_config('test.t' || right(a.booking_code, 1), p.verify_token, true)
from public.prescriptions p join public.medical_records m on m.id = p.medical_record_id join public.appointments a on a.id = m.appointment_id;
select set_config('test.drug', (select drug_name_raw from public.prescription_items where prescription_id = current_setting('test.id1')::uuid), true);
create function pg_temp.look(n int, ip text) returns jsonb language sql as $$ select public.lookup_prescription(current_setting('test.c' || n), current_setting('test.t' || n), ip) $$;

set local role authenticated;
select throws_ok($$select pg_temp.look(1,'x')$$, '42501', null, 'refused: signed-in user cannot call it directly');
reset role;
set local role anon;
select throws_ok($$select pg_temp.look(1,'x')$$, '42501', null, 'refused: anonymous cannot call it directly');
reset role;

set local role service_role;
set local request.jwt.claims = '{"role":"service_role"}';
select is(pg_temp.look(1,'h1'), jsonb_build_object('status','OK','prescription',jsonb_build_object(
  'status','VALID','issued_on',(now() at time zone 'Asia/Ho_Chi_Minh')::date,'doctor_name','Bac Si D1','patient_initials','T.T.Á.','birth_year',1990,
  'items',jsonb_build_array(jsonb_build_object('drug_name',current_setting('test.drug'),'total_quantity',5,'unit','viên')))), 'valid: exactly the agreed fields');
select is(pg_temp.look(2,'h1')->'prescription'->>'patient_initials', 'Đ.V.L.', 'valid: walk-in patient without an account');
select is(pg_temp.look(3,'h1'), '{"status":"INVALID"}'::jsonb, 'draft: not found');
select is(public.lookup_prescription(current_setting('test.c1'), current_setting('test.t2'), 'h2'), '{"status":"INVALID"}'::jsonb, 'code of one prescription with the token of another');
select is(public.lookup_prescription(current_setting('test.c1'), null, 'h2'), '{"status":"INVALID"}'::jsonb, 'null token');
select is(public.lookup_prescription(null, current_setting('test.t1'), 'h2'), '{"status":"INVALID"}'::jsonb, 'null code');
select is(public.lookup_prescription('RX0000000000', repeat('a',43), 'h2'), '{"status":"INVALID"}'::jsonb, 'unknown code');
select is(pg_temp.look(1,ip), '{"status":"INVALID"}'::jsonb, 'blank ip hash is refused') from unnest(array[null,'',' ']) ip;
reset role;
select results_eq($$select actor_user_id, entity, entity_id, profile_id, metadata from public.audit_logs where action='SHARE_VIEW' and metadata->>'ip_hash'='h1' order by id limit 1$$,
  $$select null::uuid, 'prescriptions'::text, current_setting('test.id1'), current_setting('test.p1')::uuid, '{"result":"OK","ip_hash":"h1"}'::jsonb$$, 'audit: a lookup is logged on the profile');
select is((select count(*)::int from public.audit_logs where action='SHARE_VIEW' and metadata->>'ip_hash'='h2' and entity='prescriptions' and entity_id is null and metadata->>'result'='DENIED'), 4, 'audit: wrong codes are logged as wrong tries');
select is((select count(*)::int from public.audit_logs where metadata::text like '%' || current_setting('test.t1') || '%'), 0, 'audit: the QR code is not logged');

set local role service_role;
select is((select count(*)::int from generate_series(1,6) where public.view_shared_profile(repeat('0',64),'h2')='{"status":"INVALID"}'), 6, 'limit: 6 wrong share links after 4 wrong prescriptions');
select is(pg_temp.look(1,'h2'), '{"status":"RATE_LIMITED"}'::jsonb, 'limit: shared with share links, right code refused too');
select is(public.view_shared_profile(repeat('0',64),'h2'), '{"status":"RATE_LIMITED"}'::jsonb, 'limit: share links refused as well');
select is(pg_temp.look(1,'h3')->>'status', 'OK', 'limit: other address still works');
reset role;
update public.audit_logs set occurred_at = now() - interval '16 minutes' where metadata->>'ip_hash'='h2';
set local role service_role;
select is(pg_temp.look(1,'h2')->>'status', 'OK', 'limit: works again after 15 minutes');
reset role;

alter table public.prescriptions disable trigger user;
update public.prescriptions set start_date = start_date - 10, end_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date - 1 where id = current_setting('test.id2')::uuid;
set local role service_role;
select is(pg_temp.look(2,'h3')->'prescription'->>'status', 'EXPIRED', 'expired: the day after the last day');
reset role;
update public.prescriptions set end_date = end_date + 1 where id = current_setting('test.id2')::uuid;
set local role service_role;
select is(pg_temp.look(2,'h3')->'prescription'->>'status', 'VALID', 'expired: still valid on the last day');
reset role;
alter table public.prescriptions enable trigger user;

set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select public.cancel_prescription(current_setting('test.id1')::uuid, 'LY-DO-HUY');
set local role service_role;
set local request.jwt.claims = '{"role":"service_role"}';
select set_config('test.cancelled', pg_temp.look(1,'h3')::text, true);
select is(current_setting('test.cancelled')::jsonb->'prescription'->>'status', 'CANCELLED', 'cancelled: same QR code now says cancelled');
select unalike(current_setting('test.cancelled'), '%LY-DO-HUY%', 'cancelled: the reason is not public');
reset role;

update public.users set is_active = false where id = '11111111-1111-1111-1111-111111111111';
set local role service_role;
select is((select count(*)::int from generate_series(1,12) where pg_temp.look(1,'h4') = '{"status":"INVALID"}'), 12, 'locked owner: not found, and not counted as wrong tries');
reset role;
select is((select count(*)::int from public.audit_logs where metadata->>'ip_hash'='h4' and entity_id = current_setting('test.id1') and metadata->>'result'='DENIED'), 12, 'locked owner: every try names the prescription');
update public.users set is_active = true where id = '11111111-1111-1111-1111-111111111111';
update public.family_profiles set deleted_at = now() where id = 'fa000000-0000-0000-0000-000000000002';
set local role service_role;
select is(pg_temp.look(1,'h4')->>'status', 'OK', 'unlocked owner: found again');
select is(pg_temp.look(2,'h4'), '{"status":"INVALID"}'::jsonb, 'deleted profile: not found');
reset role;

select results_eq($$select (p.proname || ':' || p.prosecdef || ':' || array_to_string(p.proconfig, ',') || ':' || has_function_privilege('anon', p.oid, 'execute') || ':' || has_function_privilege('authenticated', p.oid, 'execute') || ':' || has_function_privilege('service_role', p.oid, 'execute')) collate "default"
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname in ('public','private') and p.proname in ('lookup_prescription','public_lookup_blocked') order by p.proname::text collate "C"$$,
  array['lookup_prescription:true:search_path="":false:false:true','public_lookup_blocked:true:search_path="":false:false:false'], 'functions: only the service role');

select * from finish();
rollback;
