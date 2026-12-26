begin;
create extension if not exists pgtap with schema extensions;
select plan(37);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"MALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('22222222-2222-2222-2222-222222222222','b@test.local','{"full_name":"Nguoi Dung B","date_of_birth":"1991-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('55555555-5555-5555-5555-555555555555','e@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E"}'),
('88888888-8888-8888-8888-888888888888','f@test.local','{}','{"app_role":"admin","full_name":"Quan Tri F"}');
update auth.users set email_confirmed_at = now() where email_confirmed_at is null;
insert into public.family_profiles (owner_user_id,full_name,date_of_birth,gender,relationship) values ('11111111-1111-1111-1111-111111111111','Con A','2018-05-05','FEMALE','child');
select set_config('test.a_child',(select id::text from public.family_profiles where full_name='Con A'),true);
select set_config('test.a_consent',(select id::text from public.user_consents where user_id='11111111-1111-1111-1111-111111111111'),true);
insert into public.profile_devices (profile_id,device_name,expo_push_token,platform,registered_by) values (current_setting('test.a_child')::uuid,'May A','ExponentPushToken[a]','ANDROID','11111111-1111-1111-1111-111111111111');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select is(private.app_role(),'admin'::public.app_role,'active admin with matching claim is admin');
select is((select count(*)::int from public.users),4,'active admin reads all users');
reset role;
update public.users set is_active=false where id='55555555-5555-5555-5555-555555555555';

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select is(private.app_role(),null,'locked admin has no role');
select is_empty($$select * from public.users$$,'locked admin reads no users');
select is_empty($$select * from public.family_profiles$$,'locked admin reads no profiles');
select is_empty($$select * from public.user_consents$$,'locked admin reads no consents');
select is_empty($$select * from public.audit_logs$$,'locked admin reads no audit_logs');
select is_empty($$update public.users set phone='0999999999' returning 1$$,'locked admin updates no row without where');
select is_empty($$update public.users set is_active=true where id='55555555-5555-5555-5555-555555555555' returning 1$$,'locked admin cannot reactivate self');
select is_empty($$update public.users set role='admin' where id='11111111-1111-1111-1111-111111111111' returning 1$$,'locked admin cannot promote another user');
reset role;
select results_eq($$select email||'/'||role::text||'/'||is_active::text||'/'||coalesce(phone,'none') from public.users order by email$$, array['a@test.local/patient/true/none','b@test.local/patient/true/none','e@test.local/admin/false/none','f@test.local/admin/true/none'],'users unchanged after locked admin writes');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"88888888-8888-8888-8888-888888888888","role":"authenticated","user_role":"admin"}';
select throws_ok($$update public.users set role='patient' where id='88888888-8888-8888-8888-888888888888'$$,'P0001','OWN_ACCOUNT','admin cannot change own role');
reset role;
update public.users set role='patient' where id='88888888-8888-8888-8888-888888888888';
set local role authenticated;
select is(private.app_role(),null,'demoted admin has no role with the old claim');
select is_empty($$select * from public.users$$,'demoted admin reads no users');
select is_empty($$update public.users set role='admin' where id='88888888-8888-8888-8888-888888888888' returning 1$$,'demoted admin cannot restore own role');
select is_empty($$update public.users set role='admin' returning 1$$,'demoted admin updates no row without where');
reset role;
select results_eq($$select email||'/'||role::text||'/'||is_active::text from public.users order by email$$, array['a@test.local/patient/true','b@test.local/patient/true','e@test.local/admin/false','f@test.local/patient/true'],'users unchanged after demoted admin writes');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select is((select count(*)::int from public.family_profiles),2,'active patient reads own profiles');
select is((select count(*)::int from public.user_consents),1,'active patient reads own consent');
select is((select count(*)::int from public.profile_devices),1,'active patient reads own device');
reset role;
update public.users set is_active=false where id='11111111-1111-1111-1111-111111111111';

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select is(private.app_role(),null,'locked patient has no role');
select is_empty($$select * from public.users$$,'locked patient reads no users');
select is_empty($$select * from public.family_profiles$$,'locked patient reads no profiles');
select is_empty($$select * from public.user_consents$$,'locked patient reads no consents');
select is_empty($$select * from public.profile_devices$$,'locked patient reads no devices');
select is_empty($$update public.family_profiles set full_name='X' returning 1$$,'locked patient updates no profiles');
select is_empty($$delete from public.profile_devices returning 1$$,'locked patient deletes no devices');
select throws_ok($$insert into public.family_profiles (owner_user_id,full_name,date_of_birth,gender,relationship) values ('11111111-1111-1111-1111-111111111111','Gia','2018-05-05','FEMALE','child')$$,'42501',null,'locked patient cannot create profile');
select throws_ok($$select public.invite_profile_member(current_setting('test.a_child')::uuid,'b@test.local')$$,'P0001','NOT_PROFILE_OWNER','locked patient cannot invite');
select throws_ok($$select public.soft_delete_profile(current_setting('test.a_child')::uuid)$$,'P0001','NOT_PROFILE_OWNER','locked patient cannot soft delete');
select throws_ok($$select public.withdraw_consent(current_setting('test.a_consent')::uuid)$$,'P0001','CONSENT_NOT_FOUND','locked patient cannot withdraw consent');
reset role;
select is((select count(*)::int from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111' and deleted_at is null and full_name in ('Nguoi Dung A','Con A')),2,'profiles of locked patient unchanged');
select is((select count(*)::int from public.family_profiles where full_name='Gia'),0,'locked patient left no new profile');
select is_empty($$select * from public.profile_members$$,'locked patient left no invitation');
select ok((select withdrawn_at is null from public.user_consents where id=current_setting('test.a_consent')::uuid),'consent of locked patient still open');
select results_eq($$select device_name||'/'||is_active::text from public.profile_devices$$, array['May A/true'],'device of locked patient unchanged');

update public.users set is_active=true where id='11111111-1111-1111-1111-111111111111';
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select is((select count(*)::int from public.family_profiles),2,'unlocked patient reads own profiles again');

select * from finish();
rollback;
