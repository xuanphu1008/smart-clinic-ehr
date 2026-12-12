begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"MALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('22222222-2222-2222-2222-222222222222','b@test.local','{"full_name":"Nguoi Dung B","date_of_birth":"1991-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('55555555-5555-5555-5555-555555555555','e@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E"}');

select is((public.custom_access_token_hook(jsonb_build_object('user_id','11111111-1111-1111-1111-111111111111','claims','{}'::jsonb))->'claims'->>'user_role'),'patient','hook adds patient role');
select is((public.custom_access_token_hook(jsonb_build_object('user_id','55555555-5555-5555-5555-555555555555','claims','{}'::jsonb))->'claims'->>'user_role'),'admin','hook adds admin role');
select is(public.custom_access_token_hook('{"user_id":"11111111-1111-1111-1111-111111111111","authentication_method":"password","claims":{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"admin"}}'::jsonb),'{"user_id":"11111111-1111-1111-1111-111111111111","authentication_method":"password","claims":{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}}'::jsonb,'hook overwrites user_role and keeps the rest of the event');
update public.users set is_active=false where id='11111111-1111-1111-1111-111111111111';
select ok((public.custom_access_token_hook(jsonb_build_object('user_id','11111111-1111-1111-1111-111111111111','claims','{}'::jsonb))->'claims'->'user_role') = 'null'::jsonb,'inactive user gets null role');
select is(public.custom_access_token_hook('{"user_id":"99999999-9999-9999-9999-999999999999","claims":{"aud":"authenticated"}}'::jsonb),'{"user_id":"99999999-9999-9999-9999-999999999999","claims":{"aud":"authenticated","user_role":null}}'::jsonb,'missing user gets null role and event survives');

select is((select prosecdef from pg_proc where oid='public.custom_access_token_hook(jsonb)'::regprocedure),false,'hook is not security definer');
select ok(has_function_privilege('supabase_auth_admin','public.custom_access_token_hook(jsonb)','execute') and has_schema_privilege('supabase_auth_admin','public','usage') and has_table_privilege('supabase_auth_admin','public.users','select'),'auth admin can run hook');
select ok(not has_function_privilege('authenticated','public.custom_access_token_hook(jsonb)','execute') and not has_function_privilege('anon','public.custom_access_token_hook(jsonb)','execute'),'clients cannot run hook');
select policy_roles_are('public','users','users_auth_admin_select',array['supabase_auth_admin'],'auth admin policy scoped to auth admin');
select is((select count(*)::int from pg_policies where schemaname='public' and policyname<>'users_auth_admin_select' and roles<>array['authenticated']::name[]),0,'every other policy is scoped to authenticated');

select * from finish();
rollback;
