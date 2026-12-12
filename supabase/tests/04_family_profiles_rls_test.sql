begin;
create extension if not exists pgtap with schema extensions;
select plan(71);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"MALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('22222222-2222-2222-2222-222222222222','b@test.local','{"full_name":"Nguoi Dung B","date_of_birth":"1991-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('33333333-3333-3333-3333-333333333333','r@test.local','{}','{"app_role":"receptionist","full_name":"Le Tan R"}'),
('44444444-4444-4444-4444-444444444444','doctor@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D"}'),
('55555555-5555-5555-5555-555555555555','e@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E"}');

select set_config('test.a_self',(select id::text from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111'),true);
select set_config('test.b_self',(select id::text from public.family_profiles where owner_user_id='22222222-2222-2222-2222-222222222222'),true);

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select results_eq($$insert into public.family_profiles (owner_user_id,full_name,date_of_birth,gender,relationship) values ('11111111-1111-1111-1111-111111111111','Con A','2018-05-05','FEMALE','child') returning full_name$$, array['Con A'],'owner adds child profile');
reset role;
select set_config('test.a_child',(select id::text from public.family_profiles where full_name='Con A'),true);
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select throws_ok($$insert into public.family_profiles (owner_user_id,full_name,date_of_birth,gender,relationship) values ('22222222-2222-2222-2222-222222222222','Gia','2018-05-05','FEMALE','child')$$,'42501',null,'cannot create profile for another owner');
select throws_ok($$insert into public.family_profiles (owner_user_id,full_name,date_of_birth,gender,relationship) values ('11111111-1111-1111-1111-111111111111','Gia','2018-05-05','FEMALE','self')$$,'42501',null,'cannot create second self profile');
select throws_ok($$insert into public.family_profiles (full_name,date_of_birth,gender,relationship,phone) values ('Gia','2018-05-05','FEMALE','other','0911111111')$$,'42501',null,'patient cannot create walk-in');
select throws_ok($$insert into public.family_profiles (owner_user_id,full_name,date_of_birth,gender,relationship,deleted_at) values ('11111111-1111-1111-1111-111111111111','Gia','2018-05-05','FEMALE','child',now())$$,'P0001','FORBIDDEN_COLUMN','cannot insert an already deleted profile');
select throws_ok($$update public.family_profiles set relationship='child' where owner_user_id='11111111-1111-1111-1111-111111111111' and relationship='self'$$,'P0001','SELF_PROFILE_LOCKED','cannot change self relationship');
select throws_ok($$update public.family_profiles set owner_user_id='22222222-2222-2222-2222-222222222222' where id=current_setting('test.a_self')::uuid$$,'P0001','SELF_PROFILE_LOCKED','cannot change self owner');
select throws_ok($$update public.family_profiles set relationship='self' where id=current_setting('test.a_child')::uuid$$,'P0001','SELF_PROFILE_LOCKED','cannot turn child into self');
select throws_ok($$update public.family_profiles set owner_user_id='22222222-2222-2222-2222-222222222222' where id=current_setting('test.a_child')::uuid$$,'P0001','FORBIDDEN_COLUMN','owner cannot change owner_user_id');
select throws_ok($$update public.family_profiles set owner_user_id=null, phone='0911111111' where id=current_setting('test.a_child')::uuid$$,'P0001','FORBIDDEN_COLUMN','owner cannot clear owner_user_id');
select throws_ok($$select public.soft_delete_profile((select id from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111' and relationship='self'))$$,'P0001','SELF_PROFILE_LOCKED','cannot soft delete self');
select throws_ok($$update public.family_profiles set deleted_at=now() where full_name='Con A'$$,'P0001','FORBIDDEN_COLUMN','no direct soft delete');
select throws_ok($$insert into public.family_profiles (owner_user_id,full_name,date_of_birth,gender,relationship,id) values ('11111111-1111-1111-1111-111111111111','Gia','2018-05-05','FEMALE','child','99999999-9999-9999-9999-999999999999')$$,'42501',null,'client cannot insert id');
select throws_ok($$update public.family_profiles set id='99999999-9999-9999-9999-999999999999' where id=current_setting('test.a_child')::uuid$$,'42501',null,'client cannot update id');
select throws_ok($$insert into public.family_profiles (owner_user_id,full_name,date_of_birth,gender,relationship,created_by) values ('11111111-1111-1111-1111-111111111111','Gia','2018-05-05','FEMALE','child','22222222-2222-2222-2222-222222222222')$$,'42501',null,'client cannot insert created_by');
select throws_ok($$update public.family_profiles set created_by='22222222-2222-2222-2222-222222222222' where id=current_setting('test.a_child')::uuid$$,'42501',null,'client cannot update created_by');
select throws_ok($$insert into public.family_profiles (owner_user_id,full_name,date_of_birth,gender,relationship,created_at) values ('11111111-1111-1111-1111-111111111111','Gia','2018-05-05','FEMALE','child','2000-01-01')$$,'42501',null,'client cannot insert created_at');
select throws_ok($$update public.family_profiles set created_at='2000-01-01' where id=current_setting('test.a_child')::uuid$$,'42501',null,'client cannot update created_at');
select throws_ok($$delete from public.family_profiles where id=current_setting('test.a_child')::uuid$$,'42501',null,'owner cannot hard delete');
reset role;
select results_eq($$select full_name||'/'||relationship::text||'/'||(deleted_at is null)::text from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111' order by relationship$$, array['Nguoi Dung A/self/true','Con A/child/true'],'A profiles unchanged after denied writes');
select is((select count(*)::int from public.family_profiles where full_name='Gia'),0,'denied inserts left no row');
select is((select count(*)::int from public.family_profiles where id=current_setting('test.a_child')::uuid and created_by='11111111-1111-1111-1111-111111111111' and created_at=now()),1,'child keeps id, created_by and created_at');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","user_role":"patient"}';
select is_empty($$select * from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111'$$,'other patient sees nothing of A');
select is_empty($$update public.family_profiles set full_name='X' where owner_user_id='11111111-1111-1111-1111-111111111111' returning 1$$,'other patient updates nothing');
select results_eq($$update public.family_profiles set phone='0933333333' returning 1$$, array[1],'update without where touches only own profile');
select throws_ok($$select public.soft_delete_profile(current_setting('test.a_child')::uuid)$$,'P0001','NOT_PROFILE_OWNER','other patient cannot soft delete child of A');
select throws_ok($$select public.soft_delete_profile(current_setting('test.a_self')::uuid)$$,'P0001','NOT_PROFILE_OWNER','other patient cannot soft delete self of A');
select is(private.is_profile_owner(current_setting('test.a_child')::uuid),false,'is_profile_owner false for other patient');
select is(private.can_view_profile(current_setting('test.a_child')::uuid),false,'can_view_profile false for other patient');

reset role;
insert into public.profile_members (profile_id,user_id,status) values (current_setting('test.a_child')::uuid,'22222222-2222-2222-2222-222222222222','INVITED');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","user_role":"patient"}';
select is_empty($$select * from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111'$$,'invited member sees nothing');
reset role;
update public.profile_members set status='ACTIVE' where user_id='22222222-2222-2222-2222-222222222222';
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","user_role":"patient"}';
select results_eq($$select full_name from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111'$$, array['Con A'],'active member sees linked profile only');
select is(private.is_profile_member(current_setting('test.a_child')::uuid),true,'is_profile_member true for active member');
select is(private.can_view_profile(current_setting('test.a_child')::uuid),true,'can_view_profile true for active member');
select is_empty($$update public.family_profiles set full_name='X' where id=current_setting('test.a_child')::uuid returning 1$$,'member cannot update profile');
select throws_ok($$select public.soft_delete_profile(current_setting('test.a_child')::uuid)$$,'P0001','NOT_PROFILE_OWNER','member cannot soft delete profile');
reset role;
update public.profile_members set status='REVOKED' where user_id='22222222-2222-2222-2222-222222222222';
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","user_role":"patient"}';
select is_empty($$select * from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111'$$,'revoked member sees nothing');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select results_eq($$insert into public.family_profiles (full_name,date_of_birth,gender,relationship,phone) values ('Vang Lai','1980-01-01','FEMALE','other','0911111111') returning full_name$$, array['Vang Lai'],'receptionist creates walk-in');
select results_eq($$update public.family_profiles set phone='0922222222' where full_name='Vang Lai' returning phone$$, array['0922222222'],'receptionist edits walk-in');
select is((select count(*)::int from public.family_profiles),4,'receptionist reads all profiles');
select is_empty($$update public.family_profiles set full_name='X' where owner_user_id='11111111-1111-1111-1111-111111111111' returning 1$$,'receptionist cannot edit owned profile');
select throws_ok($$insert into public.family_profiles (owner_user_id,full_name,date_of_birth,gender,relationship) values ('11111111-1111-1111-1111-111111111111','Gia','2018-05-05','FEMALE','child')$$,'42501',null,'receptionist cannot create owned profile');
select throws_ok($$insert into public.family_profiles (full_name,date_of_birth,gender,relationship,phone) values ('Gia','1980-01-01','FEMALE','self','0911111111')$$,'42501',null,'receptionist cannot create self profile');
select throws_ok($$update public.family_profiles set owner_user_id='11111111-1111-1111-1111-111111111111' where full_name='Vang Lai'$$,'42501',null,'receptionist cannot attach walk-in to an account');
select throws_ok($$update public.family_profiles set deleted_at=now() where full_name='Vang Lai'$$,'P0001','FORBIDDEN_COLUMN','receptionist cannot soft delete directly');
select throws_ok($$select public.soft_delete_profile((select id from public.family_profiles where full_name='Vang Lai'))$$,'P0001','NOT_PROFILE_OWNER','receptionist cannot call soft delete');
select throws_ok($$delete from public.family_profiles$$,'42501',null,'no hard delete');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select is_empty($$select * from public.family_profiles$$,'doctor sees no profiles');
select is_empty($$update public.family_profiles set full_name='X' returning 1$$,'doctor updates no profiles');
select throws_ok($$insert into public.family_profiles (full_name,date_of_birth,gender,relationship,phone) values ('Gia','1980-01-01','FEMALE','other','0911111111')$$,'42501',null,'doctor cannot create profile');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select is((select count(*)::int from public.family_profiles),4,'admin reads all profiles');
select is_empty($$update public.family_profiles set full_name='X' returning 1$$,'admin cannot update profiles');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":null}';
select is_empty($$select * from public.family_profiles$$,'null role sees no profiles');
select is_empty($$update public.family_profiles set full_name='X' returning 1$$,'null role updates no profiles');
select throws_ok($$insert into public.family_profiles (owner_user_id,full_name,date_of_birth,gender,relationship) values ('11111111-1111-1111-1111-111111111111','Gia','2018-05-05','FEMALE','child')$$,'42501',null,'null role cannot create profile');
select throws_ok($$select public.soft_delete_profile(current_setting('test.a_child')::uuid)$$,'P0001','NOT_PROFILE_OWNER','null role cannot soft delete own child');
select is(private.is_profile_owner(current_setting('test.a_child')::uuid),false,'is_profile_owner is false, not null, for null role');
select is(private.is_profile_member(current_setting('test.a_child')::uuid),false,'is_profile_member is false, not null, for null role');
select is(private.can_view_profile(current_setting('test.a_child')::uuid),false,'can_view_profile is false, not null, for null role');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
select is_empty($$select * from public.family_profiles$$,'missing role claim sees no profiles');

reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok($$select * from public.family_profiles$$,'42501',null,'anon cannot read profiles');
select throws_ok($$insert into public.family_profiles (full_name,date_of_birth,gender,relationship,phone) values ('Gia','1980-01-01','FEMALE','other','0911111111')$$,'42501',null,'anon cannot create profile');
select throws_ok($$select public.soft_delete_profile(current_setting('test.a_child')::uuid)$$,'42501',null,'anon cannot call soft_delete_profile');

reset role;
select results_eq($$select full_name||'/'||coalesce(owner_user_id::text,'none')||'/'||(deleted_at is null)::text from public.family_profiles order by full_name$$, array['Con A/11111111-1111-1111-1111-111111111111/true','Nguoi Dung A/11111111-1111-1111-1111-111111111111/true','Nguoi Dung B/22222222-2222-2222-2222-222222222222/true','Vang Lai/none/true'],'all profiles unchanged after denied writes');
select is((select count(*)::int from public.family_profiles where phone='0933333333'),1,'phone written only on profile of B');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select results_eq($$update public.family_profiles set insurance_number='TEST1' where full_name='Con A' returning insurance_number$$, array['TEST1'],'owner edits child');
select lives_ok($$select public.soft_delete_profile((select id from public.family_profiles where full_name='Con A'))$$,'owner soft deletes child');
select is_empty($$select * from public.family_profiles where full_name='Con A'$$,'soft deleted profile hidden from owner');
select throws_ok($$select public.soft_delete_profile(current_setting('test.a_child')::uuid)$$,'P0001','NOT_PROFILE_OWNER','deleted profile cannot be deleted again');
reset role;
select ok((select deleted_at is not null from public.family_profiles where id=current_setting('test.a_child')::uuid),'deleted_at set');
select is((select count(*)::int from public.audit_logs where entity='family_profiles' and action='DELETE'),1,'soft delete audited');
select is((select actor_user_id::text||'/'||actor_role from public.audit_logs where entity='family_profiles' and action='DELETE'),'11111111-1111-1111-1111-111111111111/patient','soft delete audited with actor');

select * from finish();
rollback;
