begin;
create extension if not exists pgtap with schema extensions;
select plan(47);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('22222222-2222-2222-2222-222222222222','b@test.local','{"full_name":"Nguoi Dung B","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('33333333-3333-3333-3333-333333333333','r@test.local','{}','{"app_role":"receptionist","full_name":"Le Tan R"}'),
('44444444-4444-4444-4444-444444444444','doctor@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D"}'),
('55555555-5555-5555-5555-555555555555','e@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E"}');

insert into public.doctors (id, user_id, specialty_id, license_number, is_active) values
('77777777-7777-7777-7777-777777777777','44444444-4444-4444-4444-444444444444',(select id from public.specialties where code='NOIKHOA'),'LIC-DEL-D1',true);

insert into public.family_profiles (id, owner_user_id, full_name, date_of_birth, gender, relationship, deleted_at) values
('fa000000-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','Con A','2015-01-01','MALE','child',null),
('fa000000-0000-0000-0000-000000000002','11111111-1111-1111-1111-111111111111','Con A Da Xoa','2016-01-01','MALE','child',null);

select set_config('test.a_self',(select id::text from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111' and relationship='self'),true);
select set_config('test.b_self',(select id::text from public.family_profiles where owner_user_id='22222222-2222-2222-2222-222222222222' and relationship='self'),true);
select set_config('test.today',((now() at time zone 'Asia/Ho_Chi_Minh')::date)::text,true);

insert into public.profile_members (profile_id, user_id, status, invited_by, invited_at) values
(current_setting('test.a_self')::uuid,'22222222-2222-2222-2222-222222222222','ACTIVE','11111111-1111-1111-1111-111111111111',now()),
('fa000000-0000-0000-0000-000000000001','22222222-2222-2222-2222-222222222222','INVITED','11111111-1111-1111-1111-111111111111',now()),
(current_setting('test.b_self')::uuid,'11111111-1111-1111-1111-111111111111','ACTIVE','22222222-2222-2222-2222-222222222222',now());

insert into public.profile_share_links (profile_id, token_hash, expires_at, created_by, created_at) values
(current_setting('test.a_self')::uuid,repeat('a',64),now() + interval '1 hour','11111111-1111-1111-1111-111111111111',now()),
('fa000000-0000-0000-0000-000000000001',repeat('b',64),now() - interval '1 hour','11111111-1111-1111-1111-111111111111',now() - interval '2 hours'),
(current_setting('test.b_self')::uuid,repeat('c',64),now() + interval '1 hour','22222222-2222-2222-2222-222222222222',now());

insert into public.profile_devices (profile_id, expo_push_token, platform, registered_by) values
(current_setting('test.a_self')::uuid,'a-own','ANDROID','11111111-1111-1111-1111-111111111111'),
(current_setting('test.a_self')::uuid,'b-on-a','ANDROID','22222222-2222-2222-2222-222222222222'),
(current_setting('test.b_self')::uuid,'a-on-b','ANDROID','11111111-1111-1111-1111-111111111111'),
(current_setting('test.b_self')::uuid,'b-own','ANDROID','22222222-2222-2222-2222-222222222222');

insert into public.appointments (id, booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status) values
('ab000000-0000-0000-0000-000000000001','DEL00001',current_setting('test.a_self')::uuid,'77777777-7777-7777-7777-777777777777',current_setting('test.today')::date + 1,'08:00','08:30','CONFIRMED'),
('ab000000-0000-0000-0000-000000000002','DEL00002','fa000000-0000-0000-0000-000000000001','77777777-7777-7777-7777-777777777777',current_setting('test.today')::date,'09:00','09:30','CONFIRMED'),
('ab000000-0000-0000-0000-000000000003','DEL00003','fa000000-0000-0000-0000-000000000002','77777777-7777-7777-7777-777777777777',current_setting('test.today')::date + 2,'08:00','08:30','CONFIRMED'),
('ab000000-0000-0000-0000-000000000004','DEL00004',current_setting('test.a_self')::uuid,'77777777-7777-7777-7777-777777777777',current_setting('test.today')::date - 1,'08:00','08:30','CONFIRMED'),
('ab000000-0000-0000-0000-000000000005','DEL00005',current_setting('test.a_self')::uuid,'77777777-7777-7777-7777-777777777777',current_setting('test.today')::date - 1,'09:00','09:30','COMPLETED'),
('ab000000-0000-0000-0000-000000000006','DEL00006',current_setting('test.b_self')::uuid,'77777777-7777-7777-7777-777777777777',current_setting('test.today')::date + 1,'10:00','10:30','CONFIRMED'),
('ab000000-0000-0000-0000-000000000009','DEL00009','fa000000-0000-0000-0000-000000000001','77777777-7777-7777-7777-777777777777',current_setting('test.today')::date,'11:00','11:30','CHECKED_IN');
update public.family_profiles set deleted_at = now() where id = 'fa000000-0000-0000-0000-000000000002';

set local role anon;
select throws_ok($$select public.request_account_deletion()$$,'42501',null,'anon cannot request');
select throws_ok($$select * from public.account_deletion_requests$$,'42501',null,'anon cannot read');
reset role;

set local role service_role;
select throws_ok($$select public.complete_account_deletion(gen_random_uuid())$$,'42501',null,'service_role cannot complete');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select throws_ok($$select public.request_account_deletion()$$,'P0001','NOT_ALLOWED','receptionist cannot request');
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select throws_ok($$select public.request_account_deletion()$$,'P0001','NOT_ALLOWED','doctor cannot request');
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select throws_ok($$select public.cancel_account_deletion()$$,'P0001','NOT_ALLOWED','admin cannot cancel');

set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select throws_ok($$select public.cancel_account_deletion()$$,'P0001','DELETION_REQUEST_NOT_FOUND','nothing to cancel');
select throws_ok($$insert into public.account_deletion_requests (user_id) values ('11111111-1111-1111-1111-111111111111')$$,'42501',null,'no direct insert');
select isnt(public.request_account_deletion(),null,'patient can request');
select throws_ok($$select public.request_account_deletion()$$,'P0001','DELETION_ALREADY_REQUESTED','second request rejected');
select throws_ok($$update public.account_deletion_requests set status = 'COMPLETED'$$,'42501',null,'no direct update');
select throws_ok($$delete from public.account_deletion_requests$$,'42501',null,'no direct delete');
select lives_ok($$select public.cancel_account_deletion()$$,'patient can cancel');
select results_eq(
  $$select status::text, resolved_by, resolved_at is not null from public.account_deletion_requests$$,
  $$values ('CANCELLED', '11111111-1111-1111-1111-111111111111'::uuid, true)$$,
  'cancelled row is resolved by the patient'
);
select set_config('test.request',public.request_account_deletion()::text,true);
select is((select count(*)::int from public.account_deletion_requests where status = 'PENDING'),1,'can request again after cancelling');
select throws_ok($$select public.complete_account_deletion(current_setting('test.request')::uuid)$$,'P0001','NOT_ADMIN','patient cannot complete');
select is((select count(*)::int from public.account_deletion_requests),2,'owner sees own requests');

set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","user_role":"patient"}';
select is((select count(*)::int from public.account_deletion_requests),0,'another patient sees nothing');
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select is((select count(*)::int from public.account_deletion_requests),0,'receptionist sees nothing');
select throws_ok($$select public.complete_account_deletion(current_setting('test.request')::uuid)$$,'P0001','NOT_ADMIN','receptionist cannot complete');
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select is((select count(*)::int from public.account_deletion_requests),2,'admin sees all');

select throws_ok($$select public.complete_account_deletion(current_setting('test.request')::uuid)$$,'P0001','DELETION_VISIT_IN_PROGRESS','CHECKED_IN blocks completion');
reset role;
update public.appointments set status = 'IN_CONSULTATION' where id = 'ab000000-0000-0000-0000-000000000009';
set local role authenticated;
select throws_ok($$select public.complete_account_deletion(current_setting('test.request')::uuid)$$,'P0001','DELETION_VISIT_IN_PROGRESS','IN_CONSULTATION blocks completion');
reset role;
update public.appointments set status = 'TESTING' where id = 'ab000000-0000-0000-0000-000000000009';
set local role authenticated;
select throws_ok($$select public.complete_account_deletion(current_setting('test.request')::uuid)$$,'P0001','DELETION_VISIT_IN_PROGRESS','TESTING blocks completion');
reset role;

select is((select is_active from public.users where id = '11111111-1111-1111-1111-111111111111'),true,'blocked: account still active');
select is((select status::text from public.account_deletion_requests where id = current_setting('test.request')::uuid),'PENDING','blocked: request still pending');
select is((select count(*)::int from public.appointments where booking_code in ('DEL00001','DEL00002','DEL00003') and status = 'CONFIRMED'),3,'blocked: other appointments untouched');
select is((select count(*)::int from public.profile_members where invited_by in ('11111111-1111-1111-1111-111111111111','22222222-2222-2222-2222-222222222222') and status in ('INVITED','ACTIVE')),3,'blocked: members untouched');

delete from public.appointments where id = 'ab000000-0000-0000-0000-000000000009';

set local role authenticated;
select lives_ok($$select public.complete_account_deletion(current_setting('test.request')::uuid)$$,'admin completes');
select throws_ok($$select public.complete_account_deletion(current_setting('test.request')::uuid)$$,'P0001','DELETION_REQUEST_NOT_FOUND','cannot complete twice');

set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select is(private.app_role(),null,'stale claim has no role');
select throws_ok($$select public.request_account_deletion()$$,'P0001','NOT_ALLOWED','deactivated user cannot request');
reset role;

select is((select is_active from public.users where id = '11111111-1111-1111-1111-111111111111'),false,'account deactivated');
select results_eq(
  $$select status::text, resolved_by, resolved_at is not null from public.account_deletion_requests where id = current_setting('test.request')::uuid$$,
  $$values ('COMPLETED', '55555555-5555-5555-5555-555555555555'::uuid, true)$$,
  'request completed by admin'
);
select is((select count(*)::int from public.profile_members where invited_by in ('11111111-1111-1111-1111-111111111111','22222222-2222-2222-2222-222222222222') and status = 'REVOKED' and revoked_at is not null),3,'members revoked both directions');
select results_eq(
  $$select left(token_hash,1), revoked_at is not null from public.profile_share_links where created_by in ('11111111-1111-1111-1111-111111111111','22222222-2222-2222-2222-222222222222') order by token_hash$$,
  $$values ('a', true), ('b', false), ('c', false)$$,
  'only live links of that user are revoked'
);
select results_eq(
  $$select expo_push_token, is_active from public.profile_devices order by expo_push_token$$,
  $$values ('a-on-b', false), ('a-own', false), ('b-on-a', false), ('b-own', true)$$,
  'devices disabled'
);
select results_eq(
  $$select booking_code, status::text, cancel_reason, cancelled_by from public.appointments where booking_code like 'DEL%' order by booking_code$$,
  $$values
    ('DEL00001','CANCELLED','Bệnh nhân yêu cầu xóa tài khoản','55555555-5555-5555-5555-555555555555'::uuid),
    ('DEL00002','CANCELLED','Bệnh nhân yêu cầu xóa tài khoản','55555555-5555-5555-5555-555555555555'::uuid),
    ('DEL00003','CANCELLED','Bệnh nhân yêu cầu xóa tài khoản','55555555-5555-5555-5555-555555555555'::uuid),
    ('DEL00004','CONFIRMED',null,null),
    ('DEL00005','COMPLETED',null,null),
    ('DEL00006','CONFIRMED',null,null)$$,
  'only upcoming confirmed appointments are cancelled, soft-deleted profile included'
);
select is((select is_active from public.users where id = '22222222-2222-2222-2222-222222222222'),true,'other user stays active');
select is((select count(*)::int from public.family_profiles where owner_user_id = '11111111-1111-1111-1111-111111111111'),3,'profiles kept');
select is((select count(*)::int from public.users where id = '11111111-1111-1111-1111-111111111111'),1,'user row kept');

select is((select count(*)::int from public.audit_logs where actor_user_id = '55555555-5555-5555-5555-555555555555'),9,'completion audit total');
select is((select count(*)::int from public.audit_logs where actor_user_id = '55555555-5555-5555-5555-555555555555' and action = 'MEMBER_CHANGE'),3,'audit: members');
select is((select count(*)::int from public.audit_logs where actor_user_id = '55555555-5555-5555-5555-555555555555' and action = 'SHARE_REVOKE'),1,'audit: share links');
select is(
  (select metadata from public.audit_logs where entity = 'account_deletion_requests' and entity_id = current_setting('test.request') and action = 'STATUS_CHANGE'),
  '{"from":"PENDING","to":"COMPLETED"}'::jsonb,
  'audit: request completion'
);
select is((select count(*)::int from public.audit_logs where entity = 'account_deletion_requests' and action = 'CREATE' and profile_id is null),2,'audit: two requests created');
select is((select count(*)::int from public.audit_logs where entity = 'account_deletion_requests' and action = 'STATUS_CHANGE' and metadata = '{"from":"PENDING","to":"CANCELLED"}'::jsonb),1,'audit: cancellation');

select * from finish();
rollback;
