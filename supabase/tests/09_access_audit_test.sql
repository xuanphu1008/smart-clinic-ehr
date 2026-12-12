begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('55555555-5555-5555-5555-555555555555','e@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E"}');

select results_eq($$select (p.prosecdef::text||':'||has_function_privilege('public',p.oid,'execute')::text||':'||has_function_privilege('anon',p.oid,'execute')::text||':'||has_function_privilege('authenticated',p.oid,'execute')::text||':'||has_function_privilege('service_role',p.oid,'execute')::text) collate "default" from pg_proc p where p.pronamespace='private'::regnamespace and p.proname='audit_user_access'$$, array['true:false:false:false:false'],'audit_user_access is security definer and executable by no api role');

set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
update public.users set is_active=false where id='11111111-1111-1111-1111-111111111111';
reset role;
select is((select count(*)::int from public.audit_logs where action='STATUS_CHANGE'),1,'locking an account writes one STATUS_CHANGE row');
select results_eq($$select entity||'/'||entity_id||'/'||actor_user_id::text||'/'||(profile_id is null)::text from public.audit_logs where action='STATUS_CHANGE'$$, array['users/11111111-1111-1111-1111-111111111111/55555555-5555-5555-5555-555555555555/true'],'row names the user, the admin and no profile');
select is((select metadata from public.audit_logs where action='STATUS_CHANGE'),'{"role":{"from":"patient","to":"patient"},"is_active":{"from":true,"to":false}}'::jsonb,'row records old and new role and is_active');

set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
update public.users set is_active=false where id='11111111-1111-1111-1111-111111111111';
reset role;
select is((select count(*)::int from public.audit_logs where action='STATUS_CHANGE'),1,'setting is_active to its current value writes nothing');

set local request.jwt.claims = '';
update public.users set is_active=true where id='11111111-1111-1111-1111-111111111111';
select results_eq($$select actor_user_id, metadata->'is_active' from public.audit_logs where action='STATUS_CHANGE' order by id desc limit 1$$,$$values (null::uuid,'{"from":false,"to":true}'::jsonb)$$,'unlock by the superuser has no actor');
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
update public.users set phone='0900000000' where id='11111111-1111-1111-1111-111111111111';
reset role;
select is((select count(*)::int from public.audit_logs where action='STATUS_CHANGE'),2,'patient editing phone adds no STATUS_CHANGE row (only the unlock above)');

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select throws_ok($$update public.users set role='admin' where id='11111111-1111-1111-1111-111111111111'$$,'P0001','FORBIDDEN_COLUMN','patient cannot change own role');
reset role;
select is((select count(*)::int from public.audit_logs where action='STATUS_CHANGE'),2,'denied role change adds no row');

set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
update public.users set role='receptionist' where id='11111111-1111-1111-1111-111111111111';
reset role;
select is((select role::text from public.users where id='11111111-1111-1111-1111-111111111111'),'receptionist','admin changes a role');
select results_eq($$select actor_user_id, metadata from public.audit_logs where action='STATUS_CHANGE' order by id desc limit 1$$,$$values ('55555555-5555-5555-5555-555555555555'::uuid,'{"role":{"from":"patient","to":"receptionist"},"is_active":{"from":true,"to":true}}'::jsonb)$$,'role change records the admin, the old role and the new role');

select * from finish();
rollback;
