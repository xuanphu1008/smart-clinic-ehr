begin;
create extension if not exists pgtap with schema extensions;
select plan(50);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"MALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('22222222-2222-2222-2222-222222222222','b@test.local','{"full_name":"Nguoi Dung B","date_of_birth":"1991-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('33333333-3333-3333-3333-333333333333','r@test.local','{}','{"app_role":"receptionist","full_name":"Le Tan R"}'),
('55555555-5555-5555-5555-555555555555','e@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E"}');

select set_config('test.a_self',(select id::text from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111'),true);
select set_config('test.b_self',(select id::text from public.family_profiles where owner_user_id='22222222-2222-2222-2222-222222222222'),true);
select set_config('test.a_consent',(select id::text from public.user_consents where user_id='11111111-1111-1111-1111-111111111111'),true);
select set_config('test.b_consent',(select id::text from public.user_consents where user_id='22222222-2222-2222-2222-222222222222'),true);

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","user_role":"patient"}';
select throws_ok($$select public.withdraw_consent(current_setting('test.a_consent')::uuid)$$,'P0001','CONSENT_NOT_FOUND','other patient cannot withdraw consent of A');
select throws_ok($$insert into public.user_consents (user_id,purpose,policy_version) values ('11111111-1111-1111-1111-111111111111','AI_PROCESSING','2026-12')$$,'42501',null,'cannot consent for another user');
select throws_ok($$insert into public.user_consents (user_id,profile_id,purpose,policy_version) values ('22222222-2222-2222-2222-222222222222',current_setting('test.a_self')::uuid,'AI_PROCESSING','2026-12')$$,'42501',null,'cannot consent for profile of another owner');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":null}';
select is_empty($$select * from public.user_consents$$,'null role sees no consents');
select throws_ok($$select public.withdraw_consent(current_setting('test.a_consent')::uuid)$$,'P0001','CONSENT_NOT_FOUND','null role cannot withdraw');
select throws_ok($$insert into public.user_consents (user_id,purpose,policy_version) values ('11111111-1111-1111-1111-111111111111','AI_PROCESSING','2026-12')$$,'42501',null,'null role cannot consent');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
select is_empty($$select * from public.user_consents$$,'missing role claim sees no consents');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select results_eq($$select purpose::text from public.user_consents$$, array['HEALTH_DATA_PROCESSING'],'patient reads own consent');
select throws_ok($$insert into public.user_consents (user_id,purpose,policy_version,withdrawn_at) values ('11111111-1111-1111-1111-111111111111','AI_PROCESSING','2026-12',now())$$,'42501',null,'client cannot set withdrawn_at');
select throws_ok($$insert into public.user_consents (user_id,purpose,policy_version,consented_at) values ('11111111-1111-1111-1111-111111111111','AI_PROCESSING','2026-12','2020-01-01')$$,'42501',null,'client cannot set consented_at');
select results_eq($$select column_name::text collate "default" from information_schema.role_column_grants where grantee='authenticated' and table_schema='public' and table_name='user_consents' and privilege_type='INSERT' order by 1$$, array['policy_version','profile_id','purpose','user_id'],'consent insert limited to four columns');
select throws_ok($$update public.user_consents set withdrawn_at=now()$$,'42501',null,'no direct consent update');
select throws_ok($$delete from public.user_consents$$,'42501',null,'no consent delete');
reset role;
select results_eq($$select count(*)::int from public.user_consents where withdrawn_at is null and purpose='HEALTH_DATA_PROCESSING' and user_id in ('11111111-1111-1111-1111-111111111111','22222222-2222-2222-2222-222222222222')$$, array[2],'consents unchanged after denied writes');
select is((select count(*)::int from public.user_consents),2,'denied inserts left no consent');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select results_eq($$insert into public.user_consents (user_id,profile_id,purpose,policy_version) values ('11111111-1111-1111-1111-111111111111',current_setting('test.a_self')::uuid,'AI_PROCESSING','2026-12') returning purpose::text$$, array['AI_PROCESSING'],'owner consents for own profile');
select lives_ok($$select public.withdraw_consent(current_setting('test.a_consent')::uuid)$$,'patient withdraws own consent');
select isnt((select withdrawn_at from public.user_consents where id=current_setting('test.a_consent')::uuid), null,'withdrawn_at set');
select is((select count(*)::int from public.user_consents where withdrawn_at is null),1,'only the chosen consent is withdrawn');
select throws_ok($$select public.withdraw_consent(current_setting('test.a_consent')::uuid)$$,'P0001','CONSENT_NOT_FOUND','withdrawn consent cannot be withdrawn again');
select is_empty($$select * from public.audit_logs$$,'patient cannot read audit_logs');
select throws_ok($$insert into public.audit_logs (action,entity) values ('READ','x')$$,'42501',null,'patient cannot write audit_logs');
select results_eq($$insert into public.profile_devices (profile_id,device_name,expo_push_token,platform,registered_by) select id,'Pixel','ExponentPushToken[a]','ANDROID','11111111-1111-1111-1111-111111111111' from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111' and relationship='self' returning device_name$$, array['Pixel'],'owner registers device');
select throws_ok($$insert into public.profile_devices (profile_id,device_name,expo_push_token,platform,registered_by) values (current_setting('test.a_self')::uuid,'X','ExponentPushToken[x]','IOS','22222222-2222-2222-2222-222222222222')$$,'42501',null,'cannot register device in the name of another user');
select throws_ok($$update public.profile_devices set profile_id=current_setting('test.b_self')::uuid$$,'42501',null,'cannot move device to profile of another owner');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","user_role":"patient"}';
select throws_ok($$insert into public.profile_devices (profile_id,device_name,expo_push_token,platform,registered_by) values (current_setting('test.a_self')::uuid,'X','ExponentPushToken[b]','IOS','22222222-2222-2222-2222-222222222222')$$,'42501',null,'cannot register device on others profile');
select is_empty($$select * from public.profile_devices$$,'other patient sees no devices');
select is_empty($$update public.profile_devices set is_active=false returning 1$$,'other patient updates no devices');
select is_empty($$delete from public.profile_devices returning 1$$,'other patient deletes no devices');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":null}';
select is_empty($$select * from public.profile_devices$$,'null role sees no devices');
select is_empty($$delete from public.profile_devices returning 1$$,'null role deletes no devices');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select is_empty($$select * from public.user_consents$$,'receptionist sees no consents');
select is_empty($$select * from public.audit_logs$$,'receptionist sees no audit_logs');
select is_empty($$select * from public.profile_devices$$,'receptionist sees no devices');
reset role;
select results_eq($$select device_name||'/'||is_active::text||'/'||(profile_id=current_setting('test.a_self')::uuid)::text from public.profile_devices$$, array['Pixel/true/true'],'device of A unchanged and no other device exists');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select ok((select count(*) from public.audit_logs) > 0,'admin reads audit_logs');
select throws_ok($$delete from public.audit_logs$$,'42501',null,'admin cannot delete audit_logs');
select throws_ok($$update public.audit_logs set entity='x'$$,'42501',null,'admin cannot update audit_logs');
select is_empty($$select * from public.profile_devices$$,'admin sees no devices');
select is((select count(*)::int from public.user_consents),3,'admin reads all consents');
select throws_ok($$select public.withdraw_consent(current_setting('test.b_consent')::uuid)$$,'P0001','CONSENT_NOT_FOUND','admin cannot withdraw consent of B');
reset role;
select ok((select withdrawn_at is null from public.user_consents where id=current_setting('test.b_consent')::uuid),'consent of B unchanged');
select is((select count(*)::int from public.audit_logs where entity='x'),0,'audit_logs unchanged');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select results_eq($$update public.profile_devices set is_active=false returning is_active$$, array[false],'owner updates device');
select results_eq($$delete from public.profile_devices returning device_name$$, array['Pixel'],'owner deletes device');

reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok($$select * from public.user_consents$$,'42501',null,'anon cannot read consents');
select throws_ok($$select * from public.audit_logs$$,'42501',null,'anon cannot read audit_logs');
select throws_ok($$select * from public.profile_devices$$,'42501',null,'anon cannot read devices');
select throws_ok($$select * from public.profile_members$$,'42501',null,'anon cannot read members');
select throws_ok($$select public.withdraw_consent(current_setting('test.b_consent')::uuid)$$,'42501',null,'anon cannot call withdraw_consent');

select * from finish();
rollback;
