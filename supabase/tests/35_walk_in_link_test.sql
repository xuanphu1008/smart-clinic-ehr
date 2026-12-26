begin;
create extension if not exists pgtap with schema extensions;
select plan(70);

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, raw_app_meta_data)
select v.id::uuid, v.email, case when v.email <> 'u@test.local' then now() end,
  jsonb_build_object('full_name', v.name, 'date_of_birth', v.dob, 'gender', v.gender, 'phone', v.phone, 'consent_health_data', true, 'policy_version', '2026-12'), '{}'
from (values
  ('11111111-1111-1111-1111-111111111111','a@test.local','Chu Tai Khoan','1990-01-01','FEMALE','0911000001'),
  ('22222222-2222-2222-2222-222222222222','m@test.local','Nguoi Duoc Moi','1980-02-02','MALE','0911000002'),
  ('66666666-0000-0000-0000-000000000001','l@test.local','Bi Khoa','1990-01-01','FEMALE','0911000003'),
  ('66666666-0000-0000-0000-000000000002','u@test.local','Chua Xac Nhan','1990-01-01','FEMALE','0911000004'),
  ('66666666-0000-0000-0000-000000000003','s@test.local','Da Thanh Nhan Vien','1990-01-01','FEMALE','0911000005')
) v(id, email, name, dob, gender, phone);
update public.users set is_active = false where id = '66666666-0000-0000-0000-000000000001';
update public.users set role = 'doctor' where id = '66666666-0000-0000-0000-000000000003';
insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('33333333-3333-3333-3333-333333333333','r@test.local','{}','{"app_role":"receptionist","full_name":"Le Tan R"}'),
('44444444-4444-4444-4444-444444444444','doctor@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D1"}'),
('55555555-5555-5555-5555-555555555555','e@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E"}');
insert into public.doctors (id, user_id, specialty_id, license_number, is_active) values
('77777777-7777-7777-7777-777777777777','44444444-4444-4444-4444-444444444444',(select id from public.specialties where code='NOIKHOA'),'LIC-WI-D1',true);
insert into public.icd10_codes (code, name_vi, allow_primary_diagnosis, is_active) values ('T35A','Benh chinh',true,true);
insert into public.family_profiles (id, owner_user_id, full_name, date_of_birth, gender, relationship, phone) values
('fa000000-0000-0000-0000-000000000001',null,'Khach Vang Lai','1990-01-01','FEMALE','other','0922000001'),
('fa000000-0000-0000-0000-000000000002',null,'Khach Thu Hai','1990-01-01','FEMALE','other','0922000002'),
('fa000000-0000-0000-0000-000000000003',null,'Khach Da Xoa','1990-01-01','FEMALE','other','0922000003'),
('fa000000-0000-0000-0000-000000000004','22222222-2222-2222-2222-222222222222','Con Cua M','2015-01-01','MALE','child',null);
update public.family_profiles set deleted_at = now() where id = 'fa000000-0000-0000-0000-000000000003';
update public.family_profiles set insurance_number = 'AB1234567890' where owner_user_id = '11111111-1111-1111-1111-111111111111';
insert into public.appointments (id, booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status, queue_number) values
('aa000000-0000-0000-0000-000000000001','WI-00001','fa000000-0000-0000-0000-000000000001','77777777-7777-7777-7777-777777777777',(now() at time zone 'Asia/Ho_Chi_Minh')::date,'08:00','08:30','CHECKED_IN',1);

create function pg_temp.keys(p jsonb) returns text language sql as $$ select string_agg(k, ',' order by k collate "C") from jsonb_object_keys(p) k $$;
create function pg_temp.as_user(p_sub text, p_role text) returns void language sql as $$
  select set_config('request.jwt.claims', jsonb_build_object('sub', p_sub, 'role', 'authenticated', 'user_role', p_role)::text, true);
$$;
create function pg_temp.desk() returns void language sql as $$ select pg_temp.as_user('33333333-3333-3333-3333-333333333333', 'receptionist') $$;
create function pg_temp.owner() returns void language sql as $$ select pg_temp.as_user('11111111-1111-1111-1111-111111111111', 'patient') $$;
create function pg_temp.member() returns void language sql as $$ select pg_temp.as_user('22222222-2222-2222-2222-222222222222', 'patient') $$;
create function pg_temp.w(n int default 1) returns uuid language sql as $$ select ('fa000000-0000-0000-0000-00000000000' || n)::uuid $$;
create function pg_temp.self(p_user text default '11111111-1111-1111-1111-111111111111') returns uuid language sql security definer as $$
  select id from public.family_profiles where owner_user_id = p_user::uuid and relationship = 'self' order by created_at limit 1
$$;
create function pg_temp.link(p_profile uuid, p_self uuid, p_rel text default 'self') returns text language sql as $$
  select format('select public.link_walk_in_profile(%L, %L, %L)', p_profile, p_self, p_rel)
$$;
create function pg_temp.link_with(p_setup text) returns text language plpgsql as $$
declare
  v_result text;
begin
  begin
    execute p_setup;
    perform pg_temp.desk();
    v_result := public.link_walk_in_profile(pg_temp.w(), pg_temp.self(), 'self')::text;
    raise exception using errcode = 'P0099', message = v_result;
  exception when sqlstate 'P0099' then
    return sqlerrm;
  end;
end;
$$;
select set_config('test.self', pg_temp.self()::text, true);
create function pg_temp.old() returns uuid language sql as $$ select current_setting('test.self')::uuid $$;

select pg_temp.as_user('44444444-4444-4444-4444-444444444444', 'doctor');
select public.call_patient('aa000000-0000-0000-0000-000000000001');
select public.save_diagnosis('aa000000-0000-0000-0000-000000000001', p_icd10_code => 'T35A', p_diagnosis_text => 'CHAN-DOAN');
select public.sign_encounter('aa000000-0000-0000-0000-000000000001');
insert into public.profile_devices (profile_id, expo_push_token, platform, registered_by) values
(pg_temp.old(), 'ExponentPushToken[cu]', 'ANDROID', '11111111-1111-1111-1111-111111111111');

select is(
  (select string_agg(distinct c.conrelid::regclass::text, ',' order by c.conrelid::regclass::text) from pg_constraint c
   where c.contype = 'f' and c.confrelid = 'public.family_profiles'::regclass),
  'appointments,family_profiles,lab_orders_and_results,medical_records,medication_logs,notification_outbox,prescriptions,profile_allergies,profile_conditions,profile_devices,profile_health_info,profile_members,profile_share_links,user_consents',
  'a new table referencing profiles must be added to the blank check of link_walk_in_profile');

create temp table calls (q text, u text);
grant select on calls to authenticated, anon;
insert into calls values (pg_temp.link(pg_temp.w(), pg_temp.old()), format('select public.unlink_walk_in_profile(%L)', pg_temp.w()));
set local role authenticated;
select pg_temp.owner();
select throws_ok((select q from calls), 'P0001', 'NOT_ALLOWED', 'patient cannot link');
select throws_ok((select u from calls), 'P0001', 'NOT_ALLOWED', 'patient cannot unlink');
select pg_temp.as_user('44444444-4444-4444-4444-444444444444', 'doctor');
select throws_ok((select q from calls), 'P0001', 'NOT_ALLOWED', 'doctor cannot link');
select throws_ok((select u from calls), 'P0001', 'NOT_ALLOWED', 'doctor cannot unlink');
select pg_temp.as_user('55555555-5555-5555-5555-555555555555', 'admin');
select throws_ok((select q from calls), 'P0001', 'NOT_ALLOWED', 'admin cannot link');
select throws_ok((select u from calls), 'P0001', 'NOT_ALLOWED', 'admin cannot unlink');
reset role;
set local role anon;
select throws_ok((select q from calls), '42501', null, 'anonymous cannot link');
select throws_ok((select u from calls), '42501', null, 'anonymous cannot unlink');
reset role;

select pg_temp.desk();
select throws_ok(pg_temp.link(pg_temp.w(4), pg_temp.old()), 'P0001', 'WALK_IN_NOT_AVAILABLE', 'a profile with an owner');
select throws_ok(pg_temp.link(pg_temp.w(3), pg_temp.old()), 'P0001', 'WALK_IN_NOT_AVAILABLE', 'a deleted walk-in');
select throws_ok(pg_temp.link(gen_random_uuid(), pg_temp.old()), 'P0001', 'WALK_IN_NOT_AVAILABLE', 'an unknown walk-in');
select throws_ok(pg_temp.link(pg_temp.w(), pg_temp.self('66666666-0000-0000-0000-000000000001')), 'P0001', 'ACCOUNT_NOT_LINKABLE', 'locked account');
select throws_ok(pg_temp.link(pg_temp.w(), pg_temp.self('66666666-0000-0000-0000-000000000002')), 'P0001', 'ACCOUNT_NOT_LINKABLE', 'unconfirmed email');
select throws_ok(pg_temp.link(pg_temp.w(), pg_temp.self('66666666-0000-0000-0000-000000000003')), 'P0001', 'ACCOUNT_NOT_LINKABLE', 'staff account');
select throws_ok(pg_temp.link(pg_temp.w(), pg_temp.w(4)), 'P0001', 'ACCOUNT_NOT_LINKABLE', 'target is not a self profile');
select throws_ok(pg_temp.link(pg_temp.w(), pg_temp.w(2)), 'P0001', 'ACCOUNT_NOT_LINKABLE', 'target is a walk-in');
select throws_ok(format('select public.link_walk_in_profile(%L, %L, null)', pg_temp.w(), pg_temp.old()), 'P0001', 'RELATIONSHIP_REQUIRED', 'relationship is required');
select throws_ok(pg_temp.link(pg_temp.w(), pg_temp.self('22222222-2222-2222-2222-222222222222')), 'P0001', 'LINK_IDENTITY_MISMATCH', 'another date of birth and gender');
update public.family_profiles set date_of_birth = '1990-01-02' where id = pg_temp.old();
select throws_ok(pg_temp.link(pg_temp.w(), pg_temp.old()), 'P0001', 'LINK_IDENTITY_MISMATCH', 'another date of birth');
update public.family_profiles set date_of_birth = '1990-01-01', gender = 'MALE' where id = pg_temp.old();
select throws_ok(pg_temp.link(pg_temp.w(), pg_temp.old()), 'P0001', 'LINK_IDENTITY_MISMATCH', 'another gender');
update public.family_profiles set gender = 'FEMALE' where id = pg_temp.old();

select is(pg_temp.link_with('select 1'), 'self', 'a blank self profile is replaced');
select is(pg_temp.link_with(format($q$insert into public.appointments (booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status, cancel_reason, cancelled_by)
  values ('WI-X', %L, '77777777-7777-7777-7777-777777777777', current_date, '10:00', '10:30', 'CANCELLED', 'x', '33333333-3333-3333-3333-333333333333')$q$, pg_temp.old())), 'other', 'not blank: a cancelled appointment');
select is(pg_temp.link_with(format('insert into public.profile_health_info (profile_id) values (%L)', pg_temp.old())), 'other', 'not blank: health info');
select is(pg_temp.link_with(format($q$insert into public.profile_allergies (profile_id, allergen_text, source, recorded_by, deleted_at) values (%L, 'x', 'SELF_REPORTED', '11111111-1111-1111-1111-111111111111', now())$q$, pg_temp.old())), 'other', 'not blank: a deleted allergy');
select is(pg_temp.link_with(format($q$insert into public.profile_conditions (profile_id, condition_text, source, recorded_by) values (%L, 'x', 'SELF_REPORTED', '11111111-1111-1111-1111-111111111111')$q$, pg_temp.old())), 'other', 'not blank: a condition');
select is(pg_temp.link_with(format($q$insert into public.profile_members (profile_id, user_id, status) values (%L, '22222222-2222-2222-2222-222222222222', 'REVOKED')$q$, pg_temp.old())), 'other', 'not blank: a member');
select is(pg_temp.link_with(format($q$insert into public.profile_share_links (profile_id, token_hash, expires_at, created_by, revoked_at) values (%L, repeat('a', 64), now() + interval '1 hour', '11111111-1111-1111-1111-111111111111', now())$q$, pg_temp.old())), 'other', 'not blank: a share link');
select is(pg_temp.link_with(format($q$insert into public.user_consents (user_id, profile_id, purpose, policy_version) values ('11111111-1111-1111-1111-111111111111', %L, 'AI_PROCESSING', '2026-12')$q$, pg_temp.old())), 'other', 'not blank: a consent for the profile');
select is((select deleted_at from public.family_profiles where id = pg_temp.old()), null, 'the trials left nothing behind');

set local role authenticated;
select pg_temp.owner();
select throws_ok(format('select public.get_medical_timeline(%L)', pg_temp.w()), 'P0001', 'PROFILE_NOT_FOUND', 'before the link: no timeline');
select throws_ok($$select public.get_visit_result('aa000000-0000-0000-0000-000000000001')$$, 'P0001', 'ENCOUNTER_NOT_FOUND', 'before the link: no result');
select pg_temp.desk();
select is(public.link_walk_in_profile(pg_temp.w(), pg_temp.old(), 'self')::text, 'self', 'linked as self');
reset role;

select results_eq(
  format('select owner_user_id::text, relationship::text, linked_at = now(), phone, insurance_number from public.family_profiles where id = %L', pg_temp.w()),
  $$values ('11111111-1111-1111-1111-111111111111', 'self', true, '0922000001', 'AB1234567890')$$,
  'owner, relationship and time are set, the empty insurance number is filled');
select isnt((select deleted_at from public.family_profiles where id = pg_temp.old()), null, 'the blank self profile is soft deleted');
select is((select bool_or(is_active) from public.profile_devices where profile_id = pg_temp.old()), false, 'its devices are off');
select is((select full_name from public.users where id = '11111111-1111-1111-1111-111111111111'), 'Khach Vang Lai', 'the account takes the walk-in name');

set local role authenticated;
select pg_temp.owner();
select is(jsonb_array_length(public.get_medical_timeline(pg_temp.w()) -> 'visits'), 1, 'after the link: the signed visit is listed');
select lives_ok($$select public.get_visit_result('aa000000-0000-0000-0000-000000000001')$$, 'after the link: the result opens');
select throws_ok(format('update public.family_profiles set linked_at = now() where id = %L', pg_temp.w()), '42501', null, 'the owner cannot set linked_at');
select throws_ok(format('update public.family_profiles set replaced_profile_id = null where id = %L', pg_temp.w()), '42501', null, 'nor the replaced profile');
select throws_ok($$insert into public.family_profiles (owner_user_id, full_name, date_of_birth, gender, relationship, linked_at) values ('11111111-1111-1111-1111-111111111111', 'x', '2000-01-01', 'MALE', 'child', now())$$, '42501', null, 'nor insert it');
select pg_temp.desk();
select throws_ok(format('update public.family_profiles set linked_at = now() where id = %L', pg_temp.w(2)), '42501', null, 'the receptionist cannot set linked_at');
select is(public.link_walk_in_profile(pg_temp.w(2), pg_temp.w(), 'self')::text, 'other', 'a linked profile is never replaced by a second one');
select lives_ok(format('select public.unlink_walk_in_profile(%L)', pg_temp.w(2)), 'the second one is removed again');
select pg_temp.owner();
select throws_ok(format('update public.family_profiles set original_details = null where id = %L', pg_temp.w()), '42501', null, 'the owner cannot touch the stored original details');
update public.family_profiles set full_name = 'Ten Bi Sua', date_of_birth = '1970-07-07', gender = 'MALE', phone = '0944000000', insurance_number = 'ZZ9999999999' where id = pg_temp.w();
select is((select full_name from public.family_profiles where id = pg_temp.w()), 'Ten Bi Sua', 'the linked owner edits the profile');
select set_config('test.member', public.invite_profile_member(pg_temp.w(), 'm@test.local')::text, true);
select set_config('test.share', (select id::text from public.create_share_link(pg_temp.w(), 30)), true);
select pg_temp.member();
select public.respond_profile_invitation(current_setting('test.member')::uuid, true);
select lives_ok(format('select public.get_medical_timeline(%L)', pg_temp.w()), 'an invited member reads it while linked');
reset role;
insert into public.profile_devices (profile_id, expo_push_token, platform, registered_by) values
(pg_temp.w(), 'ExponentPushToken[moi]', 'ANDROID', '11111111-1111-1111-1111-111111111111');

set local role authenticated;
select pg_temp.desk();
select lives_ok((select u from calls), 'unlink');
reset role;
select results_eq(
  format('select owner_user_id, relationship::text, linked_at, deleted_at, replaced_profile_id, original_details from public.family_profiles where id = %L', pg_temp.w()),
  $$values (null::uuid, 'other', null::timestamptz, null::timestamptz, null::uuid, null::jsonb)$$,
  'the profile is a walk-in again');
select results_eq(
  format('select full_name, date_of_birth, gender::text, phone, insurance_number from public.family_profiles where id = %L', pg_temp.w()),
  $$values ('Khach Vang Lai', '1990-01-01'::date, 'FEMALE', '0922000001', null::text)$$,
  'with its five original values, without the copied insurance number');
select results_eq(
  format('select relationship::text, deleted_at from public.family_profiles where id = %L', pg_temp.old()),
  $$values ('self', null::timestamptz)$$, 'the old self profile is back');
select is((select full_name from public.users where id = '11111111-1111-1111-1111-111111111111'), 'Chu Tai Khoan', 'and the account name');
select is((select status::text from public.profile_members where id = current_setting('test.member')::uuid), 'REVOKED', 'member revoked');
select isnt((select revoked_at from public.profile_share_links where id = current_setting('test.share')::uuid), null, 'share link revoked');
select is((select bool_or(is_active) from public.profile_devices where profile_id = pg_temp.w()), false, 'devices off');

set local role authenticated;
select pg_temp.owner();
select throws_ok(format('select public.get_medical_timeline(%L)', pg_temp.w()), 'P0001', 'PROFILE_NOT_FOUND', 'after unlink: no timeline');
select throws_ok($$select public.get_visit_result('aa000000-0000-0000-0000-000000000001')$$, 'P0001', 'ENCOUNTER_NOT_FOUND', 'after unlink: no result');
select pg_temp.member();
select throws_ok(format('select public.get_medical_timeline(%L)', pg_temp.w()), 'P0001', 'PROFILE_NOT_FOUND', 'after unlink: the member is out');

select pg_temp.desk();
select throws_ok((select u from calls), 'P0001', 'UNLINK_NOT_AVAILABLE', 'a walk-in that is not linked');
select is(public.link_walk_in_profile(pg_temp.w(), pg_temp.old(), 'self')::text, 'self', 'a second link after unlink works');
select lives_ok((select u from calls), 'and can be undone');
reset role;

set local role authenticated;
select pg_temp.desk();
select is(public.link_walk_in_profile(pg_temp.w(2), pg_temp.old(), 'parent')::text, 'parent', 'linked as a relative');
select pg_temp.owner();
update public.family_profiles set full_name = 'Ten Bi Sua', phone = null where id = pg_temp.w(2);
select public.soft_delete_profile(pg_temp.w(2));
select pg_temp.desk();
select lives_ok(format('select public.unlink_walk_in_profile(%L)', pg_temp.w(2)), 'unlink a profile its wrong owner emptied and deleted');
reset role;
select results_eq(
  format('select owner_user_id, deleted_at, full_name, phone from public.family_profiles where id = %L', pg_temp.w(2)),
  $$values (null::uuid, null::timestamptz, 'Khach Thu Hai', '0922000002')$$, 'it is restored as it was');

set local role authenticated;
select pg_temp.desk();
select public.link_walk_in_profile(pg_temp.w(2), pg_temp.old(), 'child');
reset role;
update public.family_profiles set linked_at = now() - interval '25 hours' where id = pg_temp.w(2);
set local role authenticated;
select pg_temp.desk();
select throws_ok(format('select public.unlink_walk_in_profile(%L)', pg_temp.w(2)), 'P0001', 'UNLINK_NOT_AVAILABLE', 'after 24 hours');
reset role;

select results_eq(
  format($$select distinct pg_temp.keys(metadata), metadata ->> 'linked_user_id' from public.audit_logs where action = 'MEMBER_CHANGE' and metadata ->> 'status' in ('LINKED','UNLINKED') and profile_id = %L and entity = 'family_profiles' and actor_user_id = '33333333-3333-3333-3333-333333333333' order by 1$$, pg_temp.w()),
  $$values ('linked_user_id,relationship,status', '11111111-1111-1111-1111-111111111111'), ('linked_user_id,status', '11111111-1111-1111-1111-111111111111')$$,
  'link and unlink are logged with the account id');
select is((select count(*)::int from public.audit_logs where metadata::text ~* 'khach|chu tai|0922|0911|0944|ten bi sua'), 0, 'no name or phone in the log');
select is((select count(*)::int from public.audit_logs where action = 'SHARE_REVOKE' and entity_id = current_setting('test.share')), 1, 'share revoke logged');
select is((select count(*)::int from public.audit_logs where action = 'MEMBER_CHANGE' and entity_id = current_setting('test.member') and metadata ->> 'status' = 'REVOKED'), 1, 'member revoke logged');

select * from finish();
rollback;
