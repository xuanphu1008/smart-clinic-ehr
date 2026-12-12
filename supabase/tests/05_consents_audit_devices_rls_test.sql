begin;
create extension if not exists pgtap with schema extensions;
select plan(84);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"MALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('22222222-2222-2222-2222-222222222222','b@test.local','{"full_name":"Nguoi Dung B","date_of_birth":"1991-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('33333333-3333-3333-3333-333333333333','r@test.local','{}','{"app_role":"receptionist","full_name":"Le Tan R"}'),
('44444444-4444-4444-4444-444444444444','doctor@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D"}'),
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
set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select is_empty($$select * from public.user_consents$$,'doctor sees no consents');
select is_empty($$select * from public.audit_logs$$,'doctor sees no audit_logs');
select is_empty($$select * from public.profile_devices$$,'doctor sees no devices');
select throws_ok($$insert into public.user_consents (user_id,purpose,policy_version) values ('44444444-4444-4444-4444-444444444444','AI_PROCESSING','2026-12')$$,'42501',null,'doctor cannot add consent');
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
insert into public.profile_members (profile_id,user_id,status) values (current_setting('test.a_self')::uuid,'22222222-2222-2222-2222-222222222222','ACTIVE');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","user_role":"patient"}';
select is_empty($$select * from public.profile_devices$$,'active member does not see device of owner');
select is_empty($$update public.profile_devices set is_active=false returning 1$$,'active member updates no device of owner');
select is_empty($$delete from public.profile_devices returning 1$$,'active member deletes no device of owner');
select throws_ok($$insert into public.profile_devices (profile_id,device_name,expo_push_token,platform,registered_by) values (current_setting('test.a_self')::uuid,'X','ExponentPushToken[x]','IOS','11111111-1111-1111-1111-111111111111')$$,'42501',null,'member cannot register device in the name of owner');
select results_eq($$insert into public.profile_devices (profile_id,device_name,expo_push_token,platform,registered_by) values (current_setting('test.a_self')::uuid,'May B','ExponentPushToken[b]','IOS','22222222-2222-2222-2222-222222222222') returning device_name$$, array['May B'],'active member registers own device');
select throws_ok($$insert into public.profile_devices (profile_id,device_name,expo_push_token,platform,registered_by,id) values (current_setting('test.a_self')::uuid,'X','ExponentPushToken[x]','IOS','22222222-2222-2222-2222-222222222222','99999999-9999-9999-9999-999999999999')$$,'42501',null,'client cannot insert device id');
select throws_ok($$update public.profile_devices set id='99999999-9999-9999-9999-999999999999'$$,'42501',null,'client cannot update device id');
select throws_ok($$update public.profile_devices set updated_at='2000-01-01'$$,'42501',null,'client cannot update device updated_at');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select results_eq($$select device_name from public.profile_devices$$, array['Pixel'],'owner does not see device of member');
select throws_ok($$update public.profile_devices set registered_by='22222222-2222-2222-2222-222222222222'$$,'42501',null,'owner cannot hand device to member');
select results_eq($$update public.profile_devices set device_name='Pixel 2' returning 1$$, array[1],'owner update without where touches only own device');
reset role;
select results_eq($$select device_name||'/'||registered_by::text from public.profile_devices order by device_name$$, array['May B/22222222-2222-2222-2222-222222222222','Pixel 2/11111111-1111-1111-1111-111111111111'],'each device changed only by its registrant');

insert into public.family_profiles (owner_user_id,full_name,date_of_birth,gender,relationship) values ('11111111-1111-1111-1111-111111111111','Con A','2018-05-05','FEMALE','child');
select set_config('test.a_child',(select id::text from public.family_profiles where full_name='Con A'),true);
insert into public.profile_members (profile_id,user_id,status) values (current_setting('test.a_child')::uuid,'22222222-2222-2222-2222-222222222222','ACTIVE');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","user_role":"patient"}';
select is(private.can_view_profile(current_setting('test.a_child')::uuid),true,'member can view profile before soft delete');
select lives_ok($$insert into public.profile_devices (profile_id,device_name,expo_push_token,platform,registered_by) values (current_setting('test.a_child')::uuid,'May B con','ExponentPushToken[b]','IOS','22222222-2222-2222-2222-222222222222')$$,'member registers device on child profile');
reset role;
update public.family_profiles set deleted_at=now() where id=current_setting('test.a_child')::uuid;
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","user_role":"patient"}';
select is(private.is_profile_member(current_setting('test.a_child')::uuid),false,'is_profile_member false for soft deleted profile');
select is(private.can_view_profile(current_setting('test.a_child')::uuid),false,'can_view_profile false for member of soft deleted profile');
select throws_ok($$insert into public.profile_devices (profile_id,device_name,expo_push_token,platform,registered_by) values (current_setting('test.a_child')::uuid,'X','ExponentPushToken[x]','IOS','22222222-2222-2222-2222-222222222222')$$,'42501',null,'member cannot register device on soft deleted profile');
reset role;
update public.family_profiles set deleted_at=null where id=current_setting('test.a_child')::uuid;
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select lives_ok($$select public.soft_delete_profile(current_setting('test.a_child')::uuid)$$,'owner soft deletes child profile');
reset role;
select results_eq($$select device_name||'/'||is_active::text from public.profile_devices order by device_name$$, array['May B/true','May B con/false','Pixel 2/true'],'soft delete deactivates devices of that profile only');

insert into public.profile_devices (profile_id,device_name,expo_push_token,platform,registered_by,updated_at) values (current_setting('test.b_self')::uuid,'May B 2','ExponentPushToken[b2]','IOS','22222222-2222-2222-2222-222222222222','2000-01-01');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","user_role":"patient"}';
select results_eq($$update public.profile_devices set is_active=false where device_name='May B 2' returning updated_at = now()$$, array[true],'device updated_at maintained by trigger');
select results_eq($$with d as (delete from public.profile_devices returning 1) select count(*)::int from d$$, array[2],'member delete without where removes only own visible devices');
reset role;
select results_eq($$select device_name from public.profile_devices order by device_name$$, array['May B con','Pixel 2'],'device of owner survives member delete');
insert into public.profile_devices (profile_id,device_name,expo_push_token,platform,registered_by) values (current_setting('test.a_self')::uuid,'May B','ExponentPushToken[b]','IOS','22222222-2222-2222-2222-222222222222');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select results_eq($$update public.profile_devices set is_active=false returning is_active$$, array[false],'owner updates device');
select results_eq($$delete from public.profile_devices returning device_name$$, array['Pixel 2'],'owner deletes device');
reset role;
select results_eq($$select device_name from public.profile_devices order by device_name$$, array['May B','May B con'],'devices of member survive owner delete');

reset role;
insert into public.user_consents (user_id,purpose,policy_version) values ('22222222-2222-2222-2222-222222222222','AI_PROCESSING','2026-12');
insert into public.user_consents (user_id,purpose,policy_version,withdrawn_at) values ('11111111-1111-1111-1111-111111111111','AI_PROCESSING','2025-01','2000-01-01');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
insert into public.user_consents (user_id,profile_id,purpose,policy_version) values
('11111111-1111-1111-1111-111111111111',null,'AI_PROCESSING','2026-12'),
('11111111-1111-1111-1111-111111111111',null,'AI_PROCESSING','2026-12'),
('11111111-1111-1111-1111-111111111111',current_setting('test.a_self')::uuid,'AI_PROCESSING','2026-12'),
('11111111-1111-1111-1111-111111111111',null,'HEALTH_DATA_PROCESSING','2026-12');
reset role;
select results_eq($$select (user_id='11111111-1111-1111-1111-111111111111')::text||'/'||purpose::text||'/'||(profile_id is not null)::text||'/'||count(*)::text from public.user_consents where withdrawn_at is null group by user_id, purpose, profile_id is not null order by 1$$, array['false/AI_PROCESSING/false/1','false/HEALTH_DATA_PROCESSING/false/1','true/AI_PROCESSING/false/2','true/AI_PROCESSING/true/2','true/HEALTH_DATA_PROCESSING/false/1'],'duplicate open consents before withdrawal');
select set_config('test.a_ai',(select string_agg(id::text,',') from public.user_consents where user_id='11111111-1111-1111-1111-111111111111' and purpose='AI_PROCESSING' and profile_id is null and withdrawn_at is null),true);
select set_config('test.a_ai_self',(select min(id::text) from public.user_consents where user_id='11111111-1111-1111-1111-111111111111' and purpose='AI_PROCESSING' and profile_id is not null and withdrawn_at is null),true);
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select lives_ok($$select public.withdraw_consent(split_part(current_setting('test.a_ai'),',',1)::uuid)$$,'patient withdraws one of two duplicate consents');
select throws_ok($$select public.withdraw_consent(split_part(current_setting('test.a_ai'),',',2)::uuid)$$,'P0001','CONSENT_NOT_FOUND','the duplicate is already withdrawn');
reset role;
select results_eq($$select (user_id='11111111-1111-1111-1111-111111111111')::text||'/'||purpose::text||'/'||(profile_id is not null)::text||'/'||count(*)::text from public.user_consents where withdrawn_at is null group by user_id, purpose, profile_id is not null order by 1$$, array['false/AI_PROCESSING/false/1','false/HEALTH_DATA_PROCESSING/false/1','true/AI_PROCESSING/true/2','true/HEALTH_DATA_PROCESSING/false/1'],'withdrawal closes every duplicate and keeps other purpose, other profile and other user');
select is((select withdrawn_at from public.user_consents where policy_version='2025-01'),'2000-01-01'::timestamptz,'withdrawal keeps the time of earlier withdrawals');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select lives_ok($$select public.withdraw_consent(current_setting('test.a_ai_self')::uuid)$$,'patient withdraws duplicate consent of a profile');
reset role;
select results_eq($$select (user_id='11111111-1111-1111-1111-111111111111')::text||'/'||purpose::text||'/'||(profile_id is not null)::text||'/'||count(*)::text from public.user_consents where withdrawn_at is null group by user_id, purpose, profile_id is not null order by 1$$, array['false/AI_PROCESSING/false/1','false/HEALTH_DATA_PROCESSING/false/1','true/HEALTH_DATA_PROCESSING/false/1'],'withdrawal for a profile closes every duplicate of that profile');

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
