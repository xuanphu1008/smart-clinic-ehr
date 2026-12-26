begin;
create extension if not exists pgtap with schema extensions;
select plan(70);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('22222222-2222-2222-2222-222222222222','z@test.local','{"full_name":"Nguoi Dung Z","date_of_birth":"1990-01-01","gender":"MALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('66666666-6666-6666-6666-666666666661','m@test.local','{"full_name":"Thanh Vien M","date_of_birth":"1960-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('66666666-6666-6666-6666-666666666662','n@test.local','{"full_name":"Da Thu Hoi N","date_of_birth":"1960-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('33333333-3333-3333-3333-333333333333','r@test.local','{}','{"app_role":"receptionist","full_name":"Le Tan R"}'),
('44444444-4444-4444-4444-444444444444','d1@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D1"}'),
('99999999-9999-9999-9999-999999999999','d2@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D2"}'),
('55555555-5555-5555-5555-555555555555','e@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E"}');
insert into public.doctors (id, user_id, specialty_id, license_number, is_active) values
('77777777-7777-7777-7777-777777777777','44444444-4444-4444-4444-444444444444',(select id from public.specialties where code='NOIKHOA'),'LIC-MR-D1',true),
('88888888-8888-8888-8888-888888888888','99999999-9999-9999-9999-999999999999',(select id from public.specialties where code='NHI'),'LIC-MR-D2',true);
insert into public.family_profiles (id, owner_user_id, full_name, date_of_birth, gender, relationship) values
('fa000000-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','Me Cua A','1960-05-05','FEMALE','parent'),
('fa000000-0000-0000-0000-000000000002','11111111-1111-1111-1111-111111111111','Con Cua A','2015-05-05','MALE','child');
insert into public.profile_members (profile_id, user_id, status) values
('fa000000-0000-0000-0000-000000000001','66666666-6666-6666-6666-666666666661','ACTIVE'),
('fa000000-0000-0000-0000-000000000001','66666666-6666-6666-6666-666666666662','REVOKED');
insert into public.appointments (booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status)
values ('MR-1','fa000000-0000-0000-0000-000000000001','77777777-7777-7777-7777-777777777777',(now() at time zone 'Asia/Ho_Chi_Minh')::date,'08:00','08:15','CONFIRMED');

create function pg_temp.today() returns date language sql as $$ select (now() at time zone 'Asia/Ho_Chi_Minh')::date $$;
create function pg_temp.as_user(p_sub text, p_role text) returns void language sql as $$
  select set_config('request.jwt.claims', jsonb_build_object('sub', p_sub, 'role', 'authenticated', 'user_role', p_role)::text, true);
$$;
create function pg_temp.mom() returns uuid language sql as $$ select 'fa000000-0000-0000-0000-000000000001'::uuid $$;
create function pg_temp.kid() returns uuid language sql as $$ select 'fa000000-0000-0000-0000-000000000002'::uuid $$;
create function pg_temp.dose(n int) returns uuid language sql as $$ select ('d0000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid $$;

select is(private.item_end_date('2026-03-10', 3, '{08:00,20:00}', '2026-03-10 07:59+07'), '2026-03-12'::date, 'end date: nothing passed');
select is(private.item_end_date('2026-03-10', 3, '{08:00,20:00}', '2026-03-10 08:00+07'), '2026-03-13'::date, 'end date: one slot passed');
select is(private.item_end_date('2026-03-10', 1, '{08:00}', '2026-03-10 15:00+07'), '2026-03-11'::date, 'end date: one-day course signed in the afternoon');
select is(private.item_end_date('2026-03-10', 3, null, now()), '2026-03-12'::date, 'end date: no slots');

insert into public.prescriptions (id, profile_id, source_type, status, start_date, end_date) values
('c0000000-0000-0000-0000-000000000001', pg_temp.mom(), 'OCR_EXTERNAL', 'ACTIVE', pg_temp.today(), pg_temp.today() + 4),
('c0000000-0000-0000-0000-000000000002', pg_temp.kid(), 'OCR_EXTERNAL', 'ACTIVE', pg_temp.today(), pg_temp.today() + 4),
('c0000000-0000-0000-0000-000000000003', pg_temp.kid(), 'OCR_EXTERNAL', 'ACTIVE', pg_temp.today(), pg_temp.today() + 4);
insert into public.prescription_items (id, prescription_id, position, drug_name_raw, dose_quantity, dose_unit, frequency_per_day, time_slots, duration_days, notes) values
('b0000000-0000-0000-0000-000000000001','c0000000-0000-0000-0000-000000000001',1,'SECRET-DRUG',1,'viên',2,'{08:00,20:00}',5,'Ghi chu'),
('b0000000-0000-0000-0000-000000000002','c0000000-0000-0000-0000-000000000002',1,'Thuoc con',2,'ml',2,'{08:00,20:00}',5,null),
('b0000000-0000-0000-0000-000000000003','c0000000-0000-0000-0000-000000000003',1,'Thuoc sinh lieu',1,'viên',2,'{00:00,23:59}',3,null);

select is(private.generate_medication_logs('c0000000-0000-0000-0000-000000000003'), 6, 'generate: days x slots even when a slot has passed');
select is((select count(*)::int from public.medication_logs where prescription_item_id='b0000000-0000-0000-0000-000000000003' and scheduled_at <= now()), 0, 'generate: nothing in the past');
select is((select string_agg(to_char(scheduled_at at time zone 'Asia/Ho_Chi_Minh','HH24:MI') || '+' || ((scheduled_at at time zone 'Asia/Ho_Chi_Minh')::date - pg_temp.today()), ',' order by scheduled_at) from public.medication_logs where prescription_item_id='b0000000-0000-0000-0000-000000000003'),
  '23:59+0,00:00+1,23:59+1,00:00+2,23:59+2,00:00+3', 'generate: the passed slot moves to the end');
delete from public.medication_logs;

insert into public.medication_logs (id, prescription_item_id, profile_id, scheduled_at, status) values
(pg_temp.dose(1),'b0000000-0000-0000-0000-000000000001',pg_temp.mom(),now() - interval '30 minutes','PENDING'),
(pg_temp.dose(2),'b0000000-0000-0000-0000-000000000001',pg_temp.mom(),now() - interval '60 minutes','PENDING'),
(pg_temp.dose(3),'b0000000-0000-0000-0000-000000000001',pg_temp.mom(),now() - interval '59 minutes','PENDING'),
(pg_temp.dose(4),'b0000000-0000-0000-0000-000000000001',pg_temp.mom(),now() + interval '3 days','PENDING'),
(pg_temp.dose(5),'b0000000-0000-0000-0000-000000000001',pg_temp.mom(),now() - interval '12 hours','MISSED'),
(pg_temp.dose(6),'b0000000-0000-0000-0000-000000000001',pg_temp.mom(),now() - interval '12 hours 1 minute','MISSED'),
(pg_temp.dose(7),'b0000000-0000-0000-0000-000000000001',pg_temp.mom(),now() + interval '4 days','CANCELLED'),
(pg_temp.dose(8),'b0000000-0000-0000-0000-000000000002',pg_temp.kid(),now() - interval '2 hours','PENDING'),
(pg_temp.dose(9),'b0000000-0000-0000-0000-000000000002',pg_temp.kid(),now() + interval '3 days','PENDING'),
(pg_temp.dose(10),'b0000000-0000-0000-0000-000000000003',pg_temp.kid(),now() + interval '3 days','PENDING');

create temp table calls (name text, q text);
insert into calls values
('day', format('select public.get_medication_day(%L, %L)', pg_temp.mom(), pg_temp.today())),
('confirm', format('select * from public.confirm_medication(array[%L]::uuid[], ''TAKEN'')', pg_temp.dose(1))),
('adherence', format('select * from public.get_adherence(%L, %L, %L, ''week'')', pg_temp.mom(), pg_temp.today() - 6, pg_temp.today()));
grant select on calls to authenticated, anon, service_role;

set local role authenticated;
select pg_temp.as_user('22222222-2222-2222-2222-222222222222','patient');
select throws_ok(q,'P0001',case name when 'confirm' then 'DOSE_NOT_FOUND' else 'PROFILE_NOT_FOUND' end,'stranger: ' || name) from calls;
select is_empty(format('select * from public.get_reminder_schedule(array[%L]::uuid[])', pg_temp.mom()), 'stranger: empty schedule');
select pg_temp.as_user('66666666-6666-6666-6666-666666666662','patient');
select throws_ok(q,'P0001',case name when 'confirm' then 'DOSE_NOT_FOUND' else 'PROFILE_NOT_FOUND' end,'revoked member: ' || name) from calls;
select is_empty(format('select * from public.get_reminder_schedule(array[%L]::uuid[])', pg_temp.mom()), 'revoked member: empty schedule');
select pg_temp.as_user('33333333-3333-3333-3333-333333333333','receptionist');
select throws_ok(q,'P0001',case name when 'confirm' then 'DOSE_NOT_FOUND' else 'PROFILE_NOT_FOUND' end,'receptionist: ' || name) from calls;
select is_empty(format('select * from public.get_reminder_schedule(array[%L]::uuid[])', pg_temp.mom()), 'receptionist: empty schedule');
select pg_temp.as_user('55555555-5555-5555-5555-555555555555','admin');
select throws_ok(q,'P0001',case name when 'confirm' then 'DOSE_NOT_FOUND' else 'PROFILE_NOT_FOUND' end,'admin: ' || name) from calls;
select pg_temp.as_user('99999999-9999-9999-9999-999999999999','doctor');
select throws_ok(q,'P0001',case name when 'confirm' then 'DOSE_NOT_FOUND' else 'PROFILE_NOT_FOUND' end,'other doctor: ' || name) from calls;
select pg_temp.as_user('44444444-4444-4444-4444-444444444444','doctor');
select throws_ok(q,'P0001',case name when 'confirm' then 'DOSE_NOT_FOUND' else 'PROFILE_NOT_FOUND' end,'treating doctor: ' || name) from calls where name <> 'adherence';
select lives_ok(q,'treating doctor: ' || name) from calls where name = 'adherence';
reset role;
select is((select count(*)::int from public.audit_logs where entity like 'medication_%'), 1, 'refused calls leave no read rows');
select is((select count(*)::int from public.medication_logs where status in ('TAKEN','SKIPPED')), 0, 'refused calls change nothing');
set local role anon;
select throws_ok(q,'42501',null,'anon: ' || name) from calls;
reset role;
set local role service_role;
select throws_ok(q,'42501',null,'service_role: ' || name) from calls;
reset role;

set local role authenticated;
select pg_temp.as_user('66666666-6666-6666-6666-666666666661','patient');
select results_eq(format('select profile_id, dose_ids from public.get_reminder_schedule(array[%L,%L]::uuid[])', pg_temp.mom(), pg_temp.kid()),
  format('values (%1$L::uuid, array[%2$L]::uuid[]), (%1$L, array[%3$L]::uuid[]), (%1$L, array[%4$L]::uuid[])', pg_temp.mom(), pg_temp.dose(3), pg_temp.dose(1), pg_temp.dose(4)), 'member: only the linked profile, pending doses from the last hour on');
select pg_temp.as_user('11111111-1111-1111-1111-111111111111','patient');
select results_eq(format('select dose_ids from public.get_reminder_schedule(array[%L]::uuid[])', pg_temp.kid()),
  format('values (array[%L,%L]::uuid[])', pg_temp.dose(9), pg_temp.dose(10)), 'owner: doses at the same time are grouped');
select is_empty('select * from public.get_reminder_schedule(null)', 'owner: nothing asked, nothing returned');
select set_config('test.day', public.get_medication_day(pg_temp.kid(), pg_temp.today() + 3)::text, true);
select is(current_setting('test.day')::jsonb->>'has_member', 'false', 'day: no linked member');
select is((select string_agg(d->>'drug_name' || '/' || (d->>'can_take') || '/' || (d->>'can_skip'), ',' order by o) from jsonb_array_elements(current_setting('test.day')::jsonb->'doses') with ordinality x(d,o)), 'Thuoc con/false/false,Thuoc sinh lieu/false/false', 'day: doses of a later day cannot be confirmed yet');
select is(public.get_medication_day(pg_temp.mom(), pg_temp.today() + 4)->'doses', '[]'::jsonb, 'day: cancelled doses are left out');
select is(public.get_medication_day(pg_temp.mom(), pg_temp.today())->>'has_member', 'true', 'day: linked member');

select results_eq(format('select id, status::text from public.confirm_medication(array[%L]::uuid[], ''TAKEN'')', pg_temp.dose(1)), format('values (%L::uuid, ''TAKEN'')', pg_temp.dose(1)), 'confirm: taken');
reset role;
select set_config('test.first', (select l::text from public.medication_logs l where id = pg_temp.dose(1)), true);
select is((select concat_ws('/', taken_at = now(), confirmed_by, status_changed_at = now()) from public.medication_logs where id = pg_temp.dose(1)), 't/11111111-1111-1111-1111-111111111111/t', 'confirm: who and when');
set local role authenticated;
select pg_temp.as_user('66666666-6666-6666-6666-666666666661','patient');
select results_eq(format('select status::text from public.confirm_medication(array[%L]::uuid[], ''SKIPPED'')', pg_temp.dose(1)), array['TAKEN'], 'confirm: a second answer returns the first one');
reset role;
select is((select l::text from public.medication_logs l where id = pg_temp.dose(1)), current_setting('test.first'), 'confirm: a second answer changes nothing');
select is((select count(*)::int from public.audit_logs where entity='medication_logs' and action='STATUS_CHANGE'), 1, 'confirm: only a real change is logged');
select is((select metadata from public.audit_logs where entity='medication_logs' and action='STATUS_CHANGE'), '{"doses":1}'::jsonb, 'confirm: the log does not say taken or skipped');
set local role authenticated;
select results_eq(format('select status::text from public.confirm_medication(array[%L,%L,%L,%L,%L]::uuid[], ''TAKEN'')', pg_temp.dose(3), pg_temp.dose(4), pg_temp.dose(5), pg_temp.dose(6), pg_temp.dose(7)),
  array['MISSED','TAKEN','TAKEN','PENDING','CANCELLED'], 'confirm: late within 12 hours only, not a later day, not a cancelled one');
select throws_ok(format('select * from public.confirm_medication(array[%L,%L]::uuid[], ''TAKEN'')', pg_temp.dose(2), pg_temp.dose(8)), 'P0001', 'DOSE_NOT_FOUND', 'confirm: one foreign dose refuses all');
select throws_ok(format('select * from public.confirm_medication(array[%L]::uuid[], ''MISSED'')', pg_temp.dose(2)), 'P0001', 'DOSE_INVALID', 'confirm: status not allowed');
select throws_ok('select * from public.confirm_medication(''{}'', ''TAKEN'')', 'P0001', 'DOSE_INVALID', 'confirm: empty');
reset role;

select is(private.mark_missed_doses(), 2, 'missed: exactly the doses 60 minutes old');
select is((select string_agg(status::text, ',' order by id) from public.medication_logs where id in (pg_temp.dose(2), pg_temp.dose(8), pg_temp.dose(9))), 'MISSED,MISSED,PENDING', 'missed: statuses');
select is((select count(*)::int || '/' || min(payload->>'profile_id') from public.notification_outbox where kind='MEDICATION_MISSED'), '1/' || pg_temp.mom(), 'missed: only the profile with a linked member is reported');
select is(private.mark_missed_doses(), 0, 'missed: a second run finds nothing');
select is((select count(*)::int from public.notification_outbox where kind='MEDICATION_MISSED'), 1, 'missed: reported once');
select ok(not exists (select 1 from public.notification_outbox where payload::text like '%SECRET%'), 'missed: no drug name');
set local role authenticated;
select pg_temp.as_user('55555555-5555-5555-5555-555555555555','admin');
select is_empty('select 1 from public.notification_outbox where kind=''MEDICATION_MISSED''', 'missed: admin cannot read which doses were missed');
select pg_temp.as_user('44444444-4444-4444-4444-444444444444','doctor');
select throws_ok(format('select * from public.get_adherence(%L, %L, %L, ''week'')', pg_temp.mom(), pg_temp.today() - 30, pg_temp.today()), 'P0001', 'RANGE_INVALID', 'adherence: treating doctor sees 30 days only');
select pg_temp.as_user('66666666-6666-6666-6666-666666666661','patient');
select results_eq(format('select status::text from public.confirm_medication(array[%L]::uuid[], ''SKIPPED'')', pg_temp.dose(2)), array['MISSED'], 'confirm: a missed dose cannot become skipped');
reset role;

delete from public.medication_logs;
insert into public.medication_logs (prescription_item_id, profile_id, scheduled_at, status, taken_at)
select 'b0000000-0000-0000-0000-000000000001', pg_temp.mom(), v.at::timestamptz, v.status::public.medication_status, case when v.status = 'TAKEN' then now() end
from (values ('2026-03-01 23:59+07','TAKEN'), ('2026-03-02 00:00+07','TAKEN'), ('2026-03-03 08:00+07','SKIPPED'), ('2026-03-04 08:00+07','MISSED'), ('2026-03-05 08:00+07','CANCELLED'), ('2026-03-06 08:00+07','PENDING'), ('2026-03-31 23:59+07','TAKEN'), ('2026-04-01 00:00+07','MISSED')) v(at, status);
set local role authenticated;
select results_eq(format('select * from public.get_adherence(%L, ''2026-03-01'', ''2026-03-31'', ''week'')', pg_temp.mom()),
  $$values ('2026-02-23'::date,1,0,0), ('2026-03-02',1,1,1), ('2026-03-30',1,0,0)$$, 'adherence: weeks start on Monday, Vietnam time');
select results_eq(format('select * from public.get_adherence(%L, ''2026-03-01'', ''2026-04-30'', ''month'')', pg_temp.mom()),
  $$values ('2026-03-01'::date,3,1,1), ('2026-04-01',0,0,1)$$, 'adherence: months, cancelled and pending left out');
select throws_ok(format('select * from public.get_adherence(%L, ''2026-03-02'', ''2026-03-01'', ''week'')', pg_temp.mom()), 'P0001', 'RANGE_INVALID', 'adherence: reversed range');
select throws_ok(format('select * from public.get_adherence(%L, ''2026-03-01'', ''2026-03-02'', ''day'')', pg_temp.mom()), 'P0001', 'RANGE_INVALID', 'adherence: unknown bucket');
reset role;

update public.users set is_active = false where id = '11111111-1111-1111-1111-111111111111';
set local role authenticated;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111','patient');
select throws_ok(q,'P0001',case name when 'confirm' then 'DOSE_NOT_FOUND' else 'PROFILE_NOT_FOUND' end,'locked owner: ' || name) from calls where name <> 'confirm';
reset role;

select results_eq('select jobname, schedule from cron.job order by jobname', $$values ('mark-missed-doses','*/15 * * * *'), ('mark-no-shows','5 17 * * *')$$, 'cron: both jobs scheduled');
select is((select count(*)::int from information_schema.role_table_grants where table_name='medication_logs' and grantee in ('anon','authenticated','service_role')), 0, 'no direct grants on medication_logs');

select * from finish();
rollback;
