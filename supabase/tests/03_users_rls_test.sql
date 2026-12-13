begin;
create extension if not exists pgtap with schema extensions;
select plan(41);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"MALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('22222222-2222-2222-2222-222222222222','b@test.local','{"full_name":"Nguoi Dung B","date_of_birth":"1991-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('33333333-3333-3333-3333-333333333333','r@test.local','{}','{"app_role":"receptionist","full_name":"Le Tan R"}'),
('44444444-4444-4444-4444-444444444444','doctor@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D"}'),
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
alter table public.users disable trigger users_guard;
update public.users set updated_at='2000-01-01' where id='11111111-1111-1111-1111-111111111111';
alter table public.users enable trigger users_guard;
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select results_eq($$update public.users set phone='0900000000' where id='11111111-1111-1111-1111-111111111111' returning phone$$, array['0900000000'],'patient updates own phone');
select ok((select updated_at = now() from public.users where id='11111111-1111-1111-1111-111111111111'),'updated_at maintained by trigger');
select throws_ok($$update public.users set id='99999999-9999-9999-9999-999999999999' where id='11111111-1111-1111-1111-111111111111'$$,'42501',null,'patient cannot change id');
select throws_ok($$update public.users set created_at='2000-01-01' where id='11111111-1111-1111-1111-111111111111'$$,'42501',null,'patient cannot change created_at');
select throws_ok($$update public.users set updated_at='2000-01-01' where id='11111111-1111-1111-1111-111111111111'$$,'42501',null,'patient cannot change updated_at');
select results_eq($$update public.users set phone='0900000001' returning 1$$, array[1],'patient update without where touches exactly one row');
select is_empty($$update public.users set full_name='X' where id='22222222-2222-2222-2222-222222222222' returning 1$$,'patient cannot update another user');
select throws_ok($$delete from public.users where id='11111111-1111-1111-1111-111111111111'$$,'42501',null,'patient cannot delete user');
select throws_ok($$insert into public.users (id,email,full_name) values ('99999999-9999-9999-9999-999999999999','x@test.local','X')$$,'42501',null,'patient cannot insert user');
select throws_ok($$update public.users set full_name=repeat('x',201) where id='11111111-1111-1111-1111-111111111111'$$,'P0001','FULL_NAME_TOO_LONG','full_name_limit: 201 refused');
select lives_ok($$update public.users set full_name=repeat('x',200) where id='11111111-1111-1111-1111-111111111111'$$,'full_name_limit: 200 accepted');
select lives_ok($$update public.users set full_name='Nguoi Dung A' where id='11111111-1111-1111-1111-111111111111'$$,'full_name_limit: name restored');
reset role;
select results_eq($$select full_name from public.users where id in ('11111111-1111-1111-1111-111111111111','22222222-2222-2222-2222-222222222222') order by email$$, array['Nguoi Dung A','Nguoi Dung B'],'user rows unchanged after denied writes');
select results_eq($$select phone||'/'||(created_at = now())::text||'/'||(updated_at = now())::text from public.users where id='11111111-1111-1111-1111-111111111111'$$, array['0900000001/true/true'],'A row keeps id and timestamps');
select is((select phone from public.users where id='22222222-2222-2222-2222-222222222222'),null,'phone of B untouched by update without where');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select results_eq($$select full_name from public.users$$, array['Bac Si D'],'doctor reads only own user row');
select is_empty($$update public.users set phone='0988888888' returning 1$$,'doctor updates no user row');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select results_eq($$select full_name from public.users$$, array['Le Tan R'],'receptionist reads only own user row');
select is_empty($$update public.users set phone='0988888888' returning 1$$,'receptionist updates no user row');
reset role;
select is((select count(*)::int from public.users where phone='0988888888'),0,'no phone written by staff');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select results_eq($$select count(*)::int from public.users$$, array[5],'admin reads all users');
select results_eq($$update public.users set role='doctor', is_active=false where id='22222222-2222-2222-2222-222222222222' returning role::text||'/'||is_active::text$$, array['doctor/false'],'admin changes role and is_active');
select is((select count(*)::int from public.users where id='11111111-1111-1111-1111-111111111111' and phone='0900000001'),1,'admin leaves A as is');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":null}';
select is(private.app_role(),null,'null claim gives null app_role');
select is_empty($$select * from public.users$$,'inactive_user_sees_nothing');
select is_empty($$update public.users set phone='0999999999' returning 1$$,'null role cannot update any row');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
select is(private.app_role(),null,'missing claim gives null app_role');
select is_empty($$select * from public.users$$,'missing role claim sees nothing');
select is_empty($$update public.users set phone='0999999999' returning 1$$,'missing role claim cannot update any row');
reset role;
select is((select phone from public.users where id='11111111-1111-1111-1111-111111111111'),'0900000001','phone unchanged after null role updates');
select is((select phone from public.users where id='22222222-2222-2222-2222-222222222222'),null,'phone of B unchanged after null role updates');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select results_eq($$with u as (update public.users set avatar_path='x' returning 1) select count(*)::int from u$$, array[5],'admin updates all users');

reset role;
insert into auth.users (id,email,raw_user_meta_data,raw_app_meta_data) values ('77777777-7777-7777-7777-777777777777','long@test.local','{}',jsonb_build_object('app_role','receptionist','full_name',repeat('y',201)));
set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select results_eq($$update public.users set is_active=false where id='77777777-7777-7777-7777-777777777777' returning is_active$$,array[false],'full_name_limit: admin locks an account whose stored name is over 200');
select throws_ok($$update public.users set full_name=repeat('z',201) where id='77777777-7777-7777-7777-777777777777'$$,'P0001','FULL_NAME_TOO_LONG','full_name_limit: admin changing to another 201-character name is refused');

reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok($$select * from public.users$$,'42501',null,'anon cannot read users');
select throws_ok($$update public.users set phone='1'$$,'42501',null,'anon cannot update users');

select * from finish();
rollback;
