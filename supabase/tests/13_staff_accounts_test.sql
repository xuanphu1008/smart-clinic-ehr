begin;
create extension if not exists pgtap with schema extensions;
select plan(22);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"MALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('33333333-3333-3333-3333-333333333333','r@test.local','{}','{"app_role":"receptionist","full_name":"Le Tan R"}'),
('44444444-4444-4444-4444-444444444444','doctor@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D"}'),
('55555555-5555-5555-5555-555555555555','e@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E"}');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select isnt(public.invite_staff('bacsi.moi@test.local','doctor','Bác sĩ Mới'),null,'invite_then_register: admin invites doctor');
reset role;
insert into auth.users (id,email,raw_user_meta_data,raw_app_meta_data) values
('66666666-6666-6666-6666-666666666666','bacsi.moi@test.local','{}','{}');
select is((select role::text from public.users where id='66666666-6666-6666-6666-666666666666'),'doctor','invite_then_register: role from invitation');
select is((select full_name from public.users where id='66666666-6666-6666-6666-666666666666'),'Bác sĩ Mới','invite_then_register: full_name from invitation');
select is((select consumed_at is not null from public.staff_invitations where email='bacsi.moi@test.local'),true,'invite_then_register: consumed_at set');
select is((select consumed_user_id from public.staff_invitations where email='bacsi.moi@test.local'),'66666666-6666-6666-6666-666666666666'::uuid,'invite_then_register: consumed_user_id set');

insert into public.staff_invitations (email, role, full_name, invited_by, expires_at) values
('het.han@test.local','doctor','Het Han',(select id from public.users where email='e@test.local'), now() - interval '1 day');
insert into auth.users (id,email,raw_user_meta_data,raw_app_meta_data) values
('77777777-7777-7777-7777-777777777777','het.han@test.local','{"full_name":"Nguoi Dang Ky","date_of_birth":"1990-01-01","gender":"MALE","consent_health_data":true,"policy_version":"2026-12"}','{}');
select is((select role::text from public.users where id='77777777-7777-7777-7777-777777777777'),'patient','invitation_expired_falls_back_to_patient: role patient');
select is((select consumed_at from public.staff_invitations where email='het.han@test.local'),null,'invitation_expired_falls_back_to_patient: consumed_at still null');

select throws_ok($$insert into auth.users (id,email,raw_user_meta_data,raw_app_meta_data) values ('88888888-8888-8888-8888-888888888888','khong.mail@test.local','{"full_name":"Khong Co Moi"}','{}')$$,'P0001','CONSENT_REQUIRED','patient_registration_unaffected: consent required');

insert into auth.users (id,email,raw_user_meta_data,raw_app_meta_data) values
('99999999-9999-9999-9999-999999999999','letan.moi@test.local','{}','{"app_role":"receptionist","full_name":"Le Tan Moi"}');
select is((select role::text from public.users where id='99999999-9999-9999-9999-999999999999'),'receptionist','app_meta_role_still_works: role receptionist');

set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select isnt(public.invite_staff('trung.lap@test.local','doctor','Trung Lap'),null,'invite_duplicate_rejected: first invite ok');
select throws_ok($$select public.invite_staff('trung.lap@test.local','admin','Trung Lap 2')$$,'P0001','INVITATION_ALREADY_SENT','invite_duplicate_rejected: second invite rejected');
select throws_ok($$select public.invite_staff('a@test.local','doctor','A Moi')$$,'P0001','EMAIL_ALREADY_REGISTERED','invite_existing_account_rejected');
select throws_ok($$select public.invite_staff('benh.nhan@test.local','patient','Benh Nhan')$$,'P0001','INVALID_ROLE','invite_invalid_role_rejected');
select set_config('test.revoke_id',(select id::text from public.staff_invitations where email='trung.lap@test.local'),true);
select lives_ok($$select public.revoke_staff_invitation(current_setting('test.revoke_id')::uuid)$$,'revoke_then_invite_again: revoke ok');
select isnt(public.invite_staff('trung.lap@test.local','admin','Trung Lap Lai'),null,'revoke_then_invite_again: invite again ok');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select throws_ok($$select public.invite_staff('khac@test.local','doctor','Khac')$$,'P0001','NOT_ADMIN','invite_non_admin_rejected: receptionist');
select is_empty($$select * from public.staff_invitations$$,'select_admin_only: receptionist');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select throws_ok($$select public.invite_staff('khac2@test.local','doctor','Khac2')$$,'P0001','NOT_ADMIN','invite_non_admin_rejected: doctor');
select is_empty($$select * from public.staff_invitations$$,'select_admin_only: doctor');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select is_empty($$select * from public.staff_invitations$$,'select_admin_only: patient');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select is((select count(*)::int from public.staff_invitations) > 0,true,'select_admin_only: admin sees rows');
reset role;

select results_eq($$select (p.proname||':'||has_function_privilege('anon',p.oid,'execute')::text||':'||has_function_privilege('service_role',p.oid,'execute')::text||':'||has_function_privilege('authenticated',p.oid,'execute')::text) collate "default" from pg_proc p where p.pronamespace='public'::regnamespace and p.proname in ('invite_staff','revoke_staff_invitation') order by p.proname$$, array['invite_staff:false:false:true','revoke_staff_invitation:false:false:true'],'execute grants: anon/service_role denied, authenticated allowed');

select * from finish();
rollback;
