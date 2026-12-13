begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"MALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('33333333-3333-3333-3333-333333333333','r@test.local','{}','{"app_role":"receptionist","full_name":"Le Tan R"}'),
('44444444-4444-4444-4444-444444444444','doctor@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D"}'),
('55555555-5555-5555-5555-555555555555','e@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E"}');

select is((select count(*)::int from public.specialties),8,'specialties_seeded');

insert into public.doctors (id, user_id, specialty_id, license_number, is_active) values
('77777777-7777-7777-7777-777777777777','44444444-4444-4444-4444-444444444444',(select id from public.specialties where code='NOIKHOA'),'LIC-001',true);

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select ok((select count(*) from public.specialties) = 8 and (select count(*) from public.doctors) = 1,'everyone_reads: patient');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select ok((select count(*) from public.specialties) = 8 and (select count(*) from public.doctors) = 1,'everyone_reads: receptionist');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select ok((select count(*) from public.specialties) = 8 and (select count(*) from public.doctors) = 1,'everyone_reads: doctor');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select lives_ok($$insert into public.doctors (id, user_id, specialty_id, license_number, is_active) values ('88888888-8888-8888-8888-888888888888','55555555-5555-5555-5555-555555555555',(select id from public.specialties where code='NHI'),'LIC-ADMIN',true)$$,'admin_writes: insert');
select lives_ok($$update public.doctors set consultation_fee=100000 where id='88888888-8888-8888-8888-888888888888'$$,'admin_writes: update including consultation_fee');
select lives_ok($$delete from public.doctors where id='88888888-8888-8888-8888-888888888888'$$,'admin_writes: delete');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select throws_ok($$insert into public.doctors (user_id, specialty_id, license_number) values ('33333333-3333-3333-3333-333333333333',(select id from public.specialties where code='NHI'),'LIC-002')$$,'42501',null,'non_admin_cannot_insert');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select lives_ok($$update public.doctors set bio='Chuyen noi khoa' where id='77777777-7777-7777-7777-777777777777'$$,'doctor_self_update_bio_only: bio update ok');
select results_eq($$select bio from public.doctors where id='77777777-7777-7777-7777-777777777777'$$,array['Chuyen noi khoa'],'doctor_self_update_bio_only: bio persisted');
select throws_ok($$update public.doctors set bio='Khac', consultation_fee=999 where id='77777777-7777-7777-7777-777777777777'$$,'P0001','FORBIDDEN_COLUMN','doctor_self_update_bio_only: forbidden column rejected');
select results_eq($$select bio||'/'||consultation_fee::text from public.doctors where id='77777777-7777-7777-7777-777777777777'$$,array['Chuyen noi khoa/0'],'doctor_self_update_bio_only: no column changed after rejection');
reset role;

insert into public.doctors (id, user_id, specialty_id, license_number, is_active) values
('99999999-9999-9999-9999-999999999999','55555555-5555-5555-5555-555555555555',(select id from public.specialties where code='NHI'),'LIC-003',false);

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select is_empty($$update public.doctors set bio='Chiem doat' where id='99999999-9999-9999-9999-999999999999' returning 1$$,'doctor_cannot_update_others: no row affected');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select is((select private.current_doctor_id()),'77777777-7777-7777-7777-777777777777'::uuid,'current_doctor_id: active doctor');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select is((select private.current_doctor_id()),null,'current_doctor_id: patient gets null');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select is((select private.current_doctor_id()),null,'current_doctor_id: inactive doctor row gets null');
reset role;

select results_eq($$select (has_function_privilege('anon','private.current_doctor_id()','execute')::text||':'||has_function_privilege('authenticated','private.current_doctor_id()','execute')::text)$$,array['false:true'],'current_doctor_id execute grants');

select * from finish();
rollback;
