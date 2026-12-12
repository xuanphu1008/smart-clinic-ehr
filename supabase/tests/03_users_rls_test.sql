begin;
create extension if not exists pgtap with schema extensions;
select plan(22);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"MALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('22222222-2222-2222-2222-222222222222','b@test.local','{"full_name":"Nguoi Dung B","date_of_birth":"1991-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('55555555-5555-5555-5555-555555555555','e@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E"}');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select results_eq($$select full_name from public.users$$, array['Nguoi Dung A'],'patient reads only own user row');
select throws_ok($$update public.users set role='admin' where id='11111111-1111-1111-1111-111111111111'$$,'P0001','FORBIDDEN_COLUMN','patient_cannot_change_role');
select throws_ok($$update public.users set is_active=false where id='11111111-1111-1111-1111-111111111111'$$,'P0001','FORBIDDEN_COLUMN','patient cannot change is_active');
select throws_ok($$update public.users set email='x@test.local' where id='11111111-1111-1111-1111-111111111111'$$,'P0001','FORBIDDEN_COLUMN','patient cannot change email');
reset role;
select results_eq($$select role::text||'/'||is_active::text||'/'||email from public.users where id='11111111-1111-1111-1111-111111111111'$$, array['patient/true/a@test.local'],'A row unchanged after denied updates');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select results_eq($$update public.users set phone='0900000000' where id='11111111-1111-1111-1111-111111111111' returning phone$$, array['0900000000'],'patient updates own phone');
select results_eq($$update public.users set updated_at='2000-01-01' where id='11111111-1111-1111-1111-111111111111' returning updated_at = now()$$, array[true],'updated_at maintained by trigger');
select is_empty($$update public.users set full_name='X' where id='22222222-2222-2222-2222-222222222222' returning 1$$,'patient cannot update another user');
select throws_ok($$delete from public.users where id='11111111-1111-1111-1111-111111111111'$$,'42501',null,'patient cannot delete user');
select throws_ok($$insert into public.users (id,email,full_name) values ('99999999-9999-9999-9999-999999999999','x@test.local','X')$$,'42501',null,'patient cannot insert user');
reset role;
select results_eq($$select full_name from public.users where id in ('11111111-1111-1111-1111-111111111111','22222222-2222-2222-2222-222222222222') order by email$$, array['Nguoi Dung A','Nguoi Dung B'],'user rows unchanged after denied writes');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select results_eq($$select count(*)::int from public.users$$, array[3],'admin reads all users');
select results_eq($$update public.users set role='doctor', is_active=false where id='22222222-2222-2222-2222-222222222222' returning role::text||'/'||is_active::text$$, array['doctor/false'],'admin changes role and is_active');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":null}';
select is(private.app_role(),null,'null claim gives null app_role');
select is_empty($$select * from public.users$$,'inactive_user_sees_nothing');
select is_empty($$update public.users set phone='0999999999' where id='11111111-1111-1111-1111-111111111111' returning 1$$,'null role cannot update own row');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
select is(private.app_role(),null,'missing claim gives null app_role');
select is_empty($$select * from public.users$$,'missing role claim sees nothing');
select is_empty($$update public.users set phone='0999999999' where id='11111111-1111-1111-1111-111111111111' returning 1$$,'missing role claim cannot update own row');
reset role;
select is((select phone from public.users where id='11111111-1111-1111-1111-111111111111'),'0900000000','phone unchanged after null role updates');

reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok($$select * from public.users$$,'42501',null,'anon cannot read users');
select throws_ok($$update public.users set phone='1'$$,'42501',null,'anon cannot update users');

select * from finish();
rollback;
