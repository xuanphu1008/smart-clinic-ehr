begin;
create extension if not exists pgtap with schema extensions;
select plan(109);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('22222222-2222-2222-2222-222222222222','b@test.local','{"full_name":"Nguoi Dung B","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('66666666-6666-6666-6666-666666666666','m@test.local','{"full_name":"Nguoi Than M","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('33333333-3333-3333-3333-333333333333','r@test.local','{}','{"app_role":"receptionist","full_name":"Le Tan R"}'),
('44444444-4444-4444-4444-444444444444','doctor@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D"}'),
('55555555-5555-5555-5555-555555555555','e@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E"}');
update auth.users set email_confirmed_at = now() where email_confirmed_at is null;
insert into public.family_profiles (owner_user_id,full_name,date_of_birth,gender,relationship) values
('11111111-1111-1111-1111-111111111111','Con A','2015-05-05','MALE','child'),
('22222222-2222-2222-2222-222222222222','Con B','2016-06-06','FEMALE','child');
select set_config('test.a_self',(select id::text from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111' and relationship='self'),true);
select set_config('test.m_self',(select id::text from public.family_profiles where owner_user_id='66666666-6666-6666-6666-666666666666' and relationship='self'),true);
select set_config('test.a_child',(select id::text from public.family_profiles where full_name='Con A'),true);
select set_config('test.b_child',(select id::text from public.family_profiles where full_name='Con B'),true);

select results_eq($$select (p.proname||':'||p.prosecdef::text||':'||has_function_privilege('anon',p.oid,'execute')::text||':'||has_function_privilege('authenticated',p.oid,'execute')::text) collate "default" from pg_proc p where p.pronamespace='public'::regnamespace and p.proname in ('invite_profile_member','respond_profile_invitation','revoke_profile_member') order by p.proname$$, array['invite_profile_member:true:false:true','respond_profile_invitation:true:false:true','revoke_profile_member:true:false:true'],'member functions are security definer and executable only by authenticated');
select results_eq($$select cmd collate "default" from pg_policies where schemaname='public' and tablename='profile_members'$$, array['SELECT'],'profile_members has only a select policy');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select throws_ok($$select public.invite_profile_member(current_setting('test.a_self')::uuid,'none@test.local')$$,'P0001','MEMBER_EMAIL_NOT_FOUND','unknown email');
select throws_ok($$select public.invite_profile_member(current_setting('test.a_self')::uuid,null)$$,'P0001','MEMBER_EMAIL_NOT_FOUND','null email');
select throws_ok($$select public.invite_profile_member(current_setting('test.a_self')::uuid,'doctor@test.local')$$,'P0001','MEMBER_EMAIL_NOT_FOUND','staff email gives the same error as unknown email');
select throws_ok($$select public.invite_profile_member(current_setting('test.a_self')::uuid,'a@test.local')$$,'P0001','MEMBER_IS_OWNER','cannot invite owner');
reset role;
select is_empty($$select * from public.profile_members$$,'rejected invitations leave no row');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select isnt(public.invite_profile_member(current_setting('test.a_child')::uuid,' M@Test.Local '), null,'owner invites relative, email trimmed and case-insensitive');
select throws_ok($$select public.invite_profile_member(current_setting('test.a_child')::uuid,'m@test.local')$$,'P0001','MEMBER_ALREADY_LINKED','duplicate invite');
reset role;
select set_config('test.inv',(select id::text from public.profile_members where profile_id=current_setting('test.a_child')::uuid and user_id='66666666-6666-6666-6666-666666666666' and status='INVITED'),true);
select results_eq($$select status::text||'/'||invited_by::text||'/'||(invited_at is not null)::text||'/'||(accepted_at is not null)::text||'/'||(revoked_at is not null)::text from public.profile_members where id=current_setting('test.inv')::uuid$$, array['INVITED/11111111-1111-1111-1111-111111111111/true/false/false'],'invitation stores inviter and time');
select is((select count(*)::int from public.profile_members),1,'duplicate invite leaves one row');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select results_eq($$select user_id::text from public.profile_members$$, array['66666666-6666-6666-6666-666666666666'],'owner sees members of own profile');
select throws_ok($$select public.respond_profile_invitation(current_setting('test.inv')::uuid, true)$$,'P0001','INVITATION_NOT_FOUND','owner cannot accept for the member');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","user_role":"patient"}';
select is_empty($$select * from public.profile_members$$,'unrelated patient sees no members');
select throws_ok($$select public.invite_profile_member(current_setting('test.a_child')::uuid,'b@test.local')$$,'P0001','NOT_PROFILE_OWNER','unrelated patient cannot invite');
select throws_ok($$select public.invite_profile_member(current_setting('test.a_child')::uuid,'none@test.local')$$,'P0001','NOT_PROFILE_OWNER','non-owner learns nothing about unknown email');
select throws_ok($$select public.invite_profile_member(current_setting('test.a_child')::uuid,'doctor@test.local')$$,'P0001','NOT_PROFILE_OWNER','non-owner learns nothing about staff email');
select throws_ok($$select public.respond_profile_invitation(current_setting('test.inv')::uuid, true)$$,'P0001','INVITATION_NOT_FOUND','unrelated patient cannot respond');
select throws_ok($$select public.revoke_profile_member(current_setting('test.inv')::uuid)$$,'P0001','NOT_PROFILE_OWNER','unrelated patient cannot revoke');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated","user_role":null}';
select is_empty($$select * from public.profile_members$$,'null role member sees no members');
select throws_ok($$select public.respond_profile_invitation(current_setting('test.inv')::uuid, true)$$,'P0001','INVITATION_NOT_FOUND','null role cannot respond');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":null}';
select is_empty($$select * from public.profile_members$$,'null role owner sees no members');
select throws_ok($$select public.invite_profile_member(current_setting('test.a_child')::uuid,'b@test.local')$$,'P0001','NOT_PROFILE_OWNER','null role cannot invite');
select throws_ok($$select public.revoke_profile_member(current_setting('test.inv')::uuid)$$,'P0001','NOT_PROFILE_OWNER','null role cannot revoke');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated","user_role":"doctor"}';
select is_empty($$select * from public.profile_members$$,'member row hidden when the caller role is not patient');
select throws_ok($$select public.respond_profile_invitation(current_setting('test.inv')::uuid, true)$$,'P0001','INVITATION_NOT_FOUND','staff role cannot respond');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select is_empty($$select * from public.profile_members$$,'receptionist sees no members');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select is_empty($$select * from public.profile_members$$,'doctor sees no members');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select is_empty($$select * from public.profile_members$$,'admin sees no members');
select throws_ok($$select public.invite_profile_member(current_setting('test.a_child')::uuid,'b@test.local')$$,'P0001','NOT_PROFILE_OWNER','admin cannot invite');
select throws_ok($$select public.revoke_profile_member(current_setting('test.inv')::uuid)$$,'P0001','NOT_PROFILE_OWNER','admin cannot revoke');

reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok($$select * from public.profile_members$$,'42501',null,'anon cannot read members');
select throws_ok($$select public.invite_profile_member(current_setting('test.a_child')::uuid,'b@test.local')$$,'42501',null,'anon cannot call invite');
select throws_ok($$select public.respond_profile_invitation(current_setting('test.inv')::uuid, true)$$,'42501',null,'anon cannot call respond');
select throws_ok($$select public.revoke_profile_member(current_setting('test.inv')::uuid)$$,'42501',null,'anon cannot call revoke');
reset role;
select results_eq($$select id::text||'/'||status::text from public.profile_members$$, array[current_setting('test.inv')||'/INVITED'],'invitation unchanged after denied calls');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated","user_role":"patient"}';
select results_eq($$select id::text||'/'||status::text from public.profile_members$$, array[current_setting('test.inv')||'/INVITED'],'member sees own invitation');
select is_empty($$select * from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111'$$,'invited member cannot see profile yet');
select throws_ok($$insert into public.profile_devices (profile_id,device_name,expo_push_token,platform,registered_by) values (current_setting('test.a_child')::uuid,'X','ExponentPushToken[x]','ANDROID','66666666-6666-6666-6666-666666666666')$$,'42501',null,'invited member cannot register device yet');
select throws_ok($$insert into public.profile_members (profile_id,user_id,status) values (current_setting('test.a_self')::uuid,'66666666-6666-6666-6666-666666666666','ACTIVE')$$,'42501',null,'no direct insert into profile_members');
select throws_ok($$update public.profile_members set status='ACTIVE'$$,'42501',null,'no direct update of profile_members');
select throws_ok($$delete from public.profile_members$$,'42501',null,'no direct delete from profile_members');
reset role;
select results_eq($$select id::text||'/'||status::text from public.profile_members$$, array[current_setting('test.inv')||'/INVITED'],'invitation unchanged after denied direct writes');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated","user_role":"patient"}';
select throws_ok($$select public.respond_profile_invitation(current_setting('test.inv')::uuid, null)$$,'P0001','INVITATION_NOT_FOUND','null answer is rejected');
reset role;
select is((select status::text from public.profile_members where id=current_setting('test.inv')::uuid),'INVITED','null answer leaves the invitation open');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated","user_role":"patient"}';
select is(public.respond_profile_invitation(current_setting('test.inv')::uuid, true),'ACTIVE'::public.member_status,'member accepts');
select throws_ok($$select public.respond_profile_invitation(current_setting('test.inv')::uuid, true)$$,'P0001','INVITATION_NOT_FOUND','accepting twice fails');
select throws_ok($$select public.respond_profile_invitation(current_setting('test.inv')::uuid, false)$$,'P0001','INVITATION_NOT_FOUND','declining after accepting fails');
select results_eq($$select full_name from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111'$$, array['Con A'],'active member sees only linked profile');
select throws_ok($$select public.invite_profile_member(current_setting('test.a_child')::uuid,'b@test.local')$$,'P0001','NOT_PROFILE_OWNER','member cannot invite');
select throws_ok($$select public.revoke_profile_member(current_setting('test.inv')::uuid)$$,'P0001','NOT_PROFILE_OWNER','member cannot revoke');
select lives_ok($$insert into public.profile_devices (profile_id,device_name,expo_push_token,platform,registered_by) values (current_setting('test.a_child')::uuid,'May M con A','ExponentPushToken[m]','ANDROID','66666666-6666-6666-6666-666666666666')$$,'active member registers device');
select lives_ok($$insert into public.profile_devices (profile_id,device_name,expo_push_token,platform,registered_by) values (current_setting('test.m_self')::uuid,'May M self','ExponentPushToken[m]','ANDROID','66666666-6666-6666-6666-666666666666')$$,'member registers device on own profile');
reset role;
select results_eq($$select status::text||'/'||invited_by::text||'/'||(invited_at is not null)::text||'/'||(accepted_at is not null)::text||'/'||(revoked_at is not null)::text from public.profile_members where id=current_setting('test.inv')::uuid$$, array['ACTIVE/11111111-1111-1111-1111-111111111111/true/true/false'],'accepted row stores accepted_at');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select throws_ok($$select public.invite_profile_member(current_setting('test.a_child')::uuid,'m@test.local')$$,'P0001','MEMBER_ALREADY_LINKED','active member cannot be invited again');
select lives_ok($$insert into public.profile_devices (profile_id,device_name,expo_push_token,platform,registered_by) values (current_setting('test.a_child')::uuid,'May A','ExponentPushToken[a]','ANDROID','11111111-1111-1111-1111-111111111111')$$,'owner registers device on child profile');
select lives_ok($$select public.invite_profile_member(current_setting('test.a_child')::uuid,'b@test.local')$$,'owner invites second relative');
reset role;
select set_config('test.inv_b',(select id::text from public.profile_members where profile_id=current_setting('test.a_child')::uuid and user_id='22222222-2222-2222-2222-222222222222' and status='INVITED'),true);

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","user_role":"patient"}';
select is(public.respond_profile_invitation(current_setting('test.inv_b')::uuid, false),'DECLINED'::public.member_status,'second relative declines');
select is_empty($$select * from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111'$$,'declined relative sees no profile');
select throws_ok($$select public.respond_profile_invitation(current_setting('test.inv_b')::uuid, true)$$,'P0001','INVITATION_NOT_FOUND','declined invitation cannot be accepted');
reset role;
select results_eq($$select status::text||'/'||invited_by::text||'/'||(invited_at is not null)::text||'/'||(accepted_at is not null)::text||'/'||(revoked_at is not null)::text from public.profile_members where id=current_setting('test.inv_b')::uuid$$, array['DECLINED/11111111-1111-1111-1111-111111111111/true/false/false'],'decline leaves accepted_at empty');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select lives_ok($$select public.revoke_profile_member(current_setting('test.inv_b')::uuid)$$,'revoking a declined invitation does nothing');
select lives_ok($$select public.invite_profile_member(current_setting('test.a_child')::uuid,'b@test.local')$$,'owner invites again after decline');
reset role;
select results_eq($$select status::text||'/'||invited_by::text||'/'||(invited_at is not null)::text||'/'||(accepted_at is not null)::text||'/'||(revoked_at is not null)::text from public.profile_members where id=current_setting('test.inv_b')::uuid$$, array['DECLINED/11111111-1111-1111-1111-111111111111/true/false/false'],'declined row stays declined');
select set_config('test.inv_b2',(select id::text from public.profile_members where profile_id=current_setting('test.a_child')::uuid and user_id='22222222-2222-2222-2222-222222222222' and status='INVITED'),true);

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","user_role":"patient"}';
select is(public.respond_profile_invitation(current_setting('test.inv_b2')::uuid, true),'ACTIVE'::public.member_status,'second relative accepts new invitation');
select lives_ok($$insert into public.profile_devices (profile_id,device_name,expo_push_token,platform,registered_by) values (current_setting('test.a_child')::uuid,'May B','ExponentPushToken[b]','ANDROID','22222222-2222-2222-2222-222222222222')$$,'second relative registers device');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated","user_role":"patient"}';
select results_eq($$select id::text from public.profile_members$$, array[current_setting('test.inv')],'active member does not see other members of the same profile');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","user_role":"patient"}';
select set_config('test.returned',public.invite_profile_member(current_setting('test.b_child')::uuid,'m@test.local')::text,true);
reset role;
select set_config('test.inv_m2',(select id::text from public.profile_members where profile_id=current_setting('test.b_child')::uuid and user_id='66666666-6666-6666-6666-666666666666' and status='INVITED'),true);
select is(current_setting('test.returned'),current_setting('test.inv_m2'),'invite returns the id of the new row');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated","user_role":"patient"}';
select is(public.respond_profile_invitation(current_setting('test.inv_m2')::uuid, true),'ACTIVE'::public.member_status,'member accepts profile of another owner');
select lives_ok($$insert into public.profile_devices (profile_id,device_name,expo_push_token,platform,registered_by) values (current_setting('test.b_child')::uuid,'May M con B','ExponentPushToken[m]','ANDROID','66666666-6666-6666-6666-666666666666')$$,'member registers device on that profile');
reset role;
select results_eq($$select device_name||'/'||is_active::text from public.profile_devices order by device_name$$, array['May A/true','May B/true','May M con A/true','May M con B/true','May M self/true'],'all devices active before revoke');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select throws_ok($$select public.revoke_profile_member(current_setting('test.inv_m2')::uuid)$$,'P0001','NOT_PROFILE_OWNER','owner cannot revoke member of another owner');
select throws_ok($$select public.revoke_profile_member('99999999-9999-9999-9999-999999999999')$$,'P0001','NOT_PROFILE_OWNER','unknown member id');
select throws_ok($$select public.revoke_profile_member(null)$$,'P0001','NOT_PROFILE_OWNER','null member id');
select lives_ok($$select public.revoke_profile_member(current_setting('test.inv')::uuid)$$,'owner revokes');
reset role;
select is((select is_active from public.profile_devices where device_name='May M con A'), false,'revoked member device deactivated');
select results_eq($$select device_name||'/'||is_active::text from public.profile_devices order by device_name$$, array['May A/true','May B/true','May M con A/false','May M con B/true','May M self/true'],'revoke deactivates only devices of that member on that profile');
select results_eq($$select status::text||'/'||invited_by::text||'/'||(invited_at is not null)::text||'/'||(accepted_at is not null)::text||'/'||(revoked_at is not null)::text from public.profile_members where id=current_setting('test.inv')::uuid$$, array['REVOKED/11111111-1111-1111-1111-111111111111/true/true/true'],'revoked row stores revoked_at');
update public.profile_members set revoked_at='2000-01-01' where id=current_setting('test.inv')::uuid;

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select lives_ok($$select public.revoke_profile_member(current_setting('test.inv')::uuid)$$,'revoking twice does nothing');
reset role;
select is((select revoked_at from public.profile_members where id=current_setting('test.inv')::uuid),'2000-01-01'::timestamptz,'second revoke keeps revoked_at');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated","user_role":"patient"}';
select is_empty($$select * from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111'$$,'revoked_member_loses_access');
select throws_ok($$select public.respond_profile_invitation(current_setting('test.inv')::uuid, true)$$,'P0001','INVITATION_NOT_FOUND','revoked member cannot accept again');
select throws_ok($$insert into public.profile_members (profile_id,user_id,status) values (current_setting('test.a_child')::uuid,'66666666-6666-6666-6666-666666666666','ACTIVE')$$,'42501',null,'revoked member cannot link directly');
select throws_ok($$insert into public.profile_devices (profile_id,device_name,expo_push_token,platform,registered_by) values (current_setting('test.a_child')::uuid,'X','ExponentPushToken[x]','ANDROID','66666666-6666-6666-6666-666666666666')$$,'42501',null,'revoked member cannot register device');
select results_eq($$with d as (update public.profile_devices set is_active=true returning device_name) select device_name from d order by device_name$$, array['May M con B','May M self'],'member update without where skips the revoked profile');
reset role;
select results_eq($$select device_name||'/'||is_active::text from public.profile_devices order by device_name$$, array['May A/true','May B/true','May M con A/false','May M con B/true','May M self/true'],'revoked member cannot re-activate device');
select is((select status::text from public.profile_members where id=current_setting('test.inv')::uuid),'REVOKED','revoked row unchanged after denied calls');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select lives_ok($$select public.invite_profile_member(current_setting('test.a_child')::uuid,'m@test.local')$$,'owner invites again after revoke');
reset role;
select set_config('test.inv3',(select id::text from public.profile_members where profile_id=current_setting('test.a_child')::uuid and user_id='66666666-6666-6666-6666-666666666666' and status='INVITED'),true);
select results_eq($$select status::text from public.profile_members where profile_id=current_setting('test.a_child')::uuid and user_id='66666666-6666-6666-6666-666666666666' order by status::text$$, array['INVITED','REVOKED'],'invite after revoke creates a new row');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated","user_role":"patient"}';
select is_empty($$select * from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111'$$,'new invitation gives no access before accepting');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select lives_ok($$select public.revoke_profile_member(current_setting('test.inv3')::uuid)$$,'owner revokes pending invitation');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated","user_role":"patient"}';
select throws_ok($$select public.respond_profile_invitation(current_setting('test.inv3')::uuid, true)$$,'P0001','INVITATION_NOT_FOUND','withdrawn invitation cannot be accepted');
reset role;
select results_eq($$select status::text||'/'||invited_by::text||'/'||(invited_at is not null)::text||'/'||(accepted_at is not null)::text||'/'||(revoked_at is not null)::text from public.profile_members where id=current_setting('test.inv3')::uuid$$, array['REVOKED/11111111-1111-1111-1111-111111111111/true/false/true'],'withdrawn invitation is revoked and never accepted');

select results_eq($$select actor_user_id::text||'/'||actor_role||'/'||entity||'/'||(profile_id=current_setting('test.a_child')::uuid)::text||'/'||metadata::text from public.audit_logs where action='MEMBER_CHANGE' and entity_id=current_setting('test.inv') order by id$$, array['11111111-1111-1111-1111-111111111111/patient/profile_members/true/{"status": "INVITED"}','66666666-6666-6666-6666-666666666666/patient/profile_members/true/{"status": "ACTIVE"}','11111111-1111-1111-1111-111111111111/patient/profile_members/true/{"status": "REVOKED"}'],'invite, accept and revoke audited once each with actor and status only');
select results_eq($$select actor_user_id::text||'/'||metadata::text from public.audit_logs where action='MEMBER_CHANGE' and entity_id=current_setting('test.inv_b') order by id$$, array['11111111-1111-1111-1111-111111111111/{"status": "INVITED"}','22222222-2222-2222-2222-222222222222/{"status": "DECLINED"}'],'decline audited and no row for revoking a closed invitation');
select is((select count(*)::int from public.audit_logs where action='MEMBER_CHANGE'),11,'every change audited and denied calls write nothing');

update auth.users set email='m.moi@test.local' where id='66666666-6666-6666-6666-666666666666';

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select throws_ok($$select public.invite_profile_member(current_setting('test.a_self')::uuid,'m@test.local')$$,'P0001','MEMBER_EMAIL_NOT_FOUND','old address no longer resolves after email change');
select lives_ok($$select public.invite_profile_member(current_setting('test.a_self')::uuid,'m.moi@test.local')$$,'owner invites by the new address');
reset role;
select results_eq($$select user_id::text from public.profile_members where profile_id=current_setting('test.a_self')::uuid and status='INVITED' order by 1$$, array['66666666-6666-6666-6666-666666666666'],'new address links the account that changed email');
insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('77777777-7777-7777-7777-777777777777','m@test.local','{"full_name":"Nguoi Moi N","date_of_birth":"1990-01-01","gender":"MALE","consent_health_data":true,"policy_version":"2026-12"}','{}');
update auth.users set email_confirmed_at = now() where email_confirmed_at is null;

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select lives_ok($$select public.invite_profile_member(current_setting('test.a_self')::uuid,'m@test.local')$$,'old address can be invited once someone else registers it');
reset role;
select results_eq($$select user_id::text from public.profile_members where profile_id=current_setting('test.a_self')::uuid and status='INVITED' order by 1$$, array['66666666-6666-6666-6666-666666666666','77777777-7777-7777-7777-777777777777'],'old address links the new account');
update auth.users set email='N.Hoa@Test.Local' where id='77777777-7777-7777-7777-777777777777';

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select lives_ok($$select public.invite_profile_member(current_setting('test.a_child')::uuid,'n.hoa@test.local')$$,'stored mixed-case address is matched');
reset role;
select results_eq($$select user_id::text from public.profile_members where profile_id=current_setting('test.a_child')::uuid and status='INVITED' order by 1$$, array['77777777-7777-7777-7777-777777777777'],'mixed-case address links its account');

select set_config('test.inv_n',(select id::text from public.profile_members where profile_id=current_setting('test.a_child')::uuid and user_id='77777777-7777-7777-7777-777777777777' and status='INVITED'),true);
select set_config('test.audit_before',(select max(id)::text from public.audit_logs),true);

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select lives_ok($$select public.soft_delete_profile(current_setting('test.a_child')::uuid)$$,'owner soft deletes profile with open member rows');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"77777777-7777-7777-7777-777777777777","role":"authenticated","user_role":"patient"}';
select throws_ok($$select public.respond_profile_invitation(current_setting('test.inv_n')::uuid, true)$$,'P0001','INVITATION_NOT_FOUND','invitation to a deleted profile cannot be accepted');
reset role;
select results_eq($$select status::text||'/'||(user_id='22222222-2222-2222-2222-222222222222')::text||'/'||(accepted_at is not null)::text||'/'||(revoked_at = now())::text from public.profile_members where id in (current_setting('test.inv_n')::uuid,current_setting('test.inv_b2')::uuid) order by 1$$, array['REVOKED/false/false/true','REVOKED/true/true/true'],'soft delete revokes invited and active members');
select results_eq($$select status::text||'/'||coalesce((revoked_at at time zone 'UTC')::date::text,'none') from public.profile_members where id in (current_setting('test.inv')::uuid,current_setting('test.inv_b')::uuid) order by 1$$, array['DECLINED/none','REVOKED/'||('2000-01-01'::timestamptz at time zone 'UTC')::date::text],'soft delete leaves closed member rows as they were');
select is((select count(*)::int from public.profile_members where status in ('INVITED','ACTIVE') and profile_id<>current_setting('test.a_child')::uuid),3,'soft delete leaves members of other profiles open');
select results_eq($$select entity_id||'/'||actor_user_id::text||'/'||actor_role||'/'||entity||'/'||(profile_id=current_setting('test.a_child')::uuid)::text||'/'||metadata::text from public.audit_logs where action='MEMBER_CHANGE' and id>current_setting('test.audit_before')::bigint order by 1$$, (select array_agg(i||'/11111111-1111-1111-1111-111111111111/patient/profile_members/true/{"status": "REVOKED"}' order by i) from unnest(array[current_setting('test.inv_n'),current_setting('test.inv_b2')]) i),'soft delete audits one MEMBER_CHANGE row per revoked member');

select * from finish();
rollback;
