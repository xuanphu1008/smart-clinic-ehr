begin;
create extension if not exists pgtap with schema extensions;
select plan(109);
delete from public.icd10_codes;

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"FEMALE","phone":"0900000001","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('22222222-2222-2222-2222-222222222222','b@test.local','{"full_name":"Nguoi Dung B","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('66666666-6666-6666-6666-666666666666','m@test.local','{"full_name":"Nguoi Than M","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('33333333-3333-3333-3333-333333333333','r@test.local','{}','{"app_role":"receptionist","full_name":"Le Tan R"}'),
('44444444-4444-4444-4444-444444444444','doctor@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D"}'),
('55555555-5555-5555-5555-555555555555','e@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E"}');
insert into public.family_profiles (owner_user_id,full_name,date_of_birth,gender,relationship,insurance_number,phone) values
('11111111-1111-1111-1111-111111111111','Con A','2015-05-05','MALE','child','BH123','0900000002');
insert into public.icd10_codes (code,name_vi) values ('J45','Hen phế quản') on conflict (code) do nothing;
insert into public.active_ingredients (id,name) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','Ibuprofen thử');
select set_config('test.a_self',(select id::text from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111' and relationship='self'),true);
select set_config('test.a_child',(select id::text from public.family_profiles where full_name='Con A'),true);
insert into public.profile_members (profile_id,user_id,status) values (current_setting('test.a_child')::uuid,'66666666-6666-6666-6666-666666666666','ACTIVE');
insert into public.profile_health_info (profile_id,blood_type,height_cm,weight_kg) values (current_setting('test.a_child')::uuid,'O_POS',120,25);
insert into public.profile_allergies (profile_id,ingredient_id,allergen_text,reaction,severity,source,recorded_by,created_at,deleted_at) values
(current_setting('test.a_child')::uuid,'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','ibuprofen','Nổi mẩn','SEVERE','DOCTOR','44444444-4444-4444-4444-444444444444','2020-01-02',null),
(current_setting('test.a_child')::uuid,null,'Phấn hoa',null,null,'SELF_REPORTED','11111111-1111-1111-1111-111111111111','2020-01-01',null),
(current_setting('test.a_child')::uuid,null,'Đã xóa',null,null,'SELF_REPORTED','11111111-1111-1111-1111-111111111111','2020-01-03',now());
insert into public.profile_conditions (profile_id,condition_text,icd10_code,onset_date,source,recorded_by,created_at,deleted_at) values
(current_setting('test.a_child')::uuid,'Hen','J45','2019-01-01','DOCTOR','44444444-4444-4444-4444-444444444444','2020-01-02',null),
(current_setting('test.a_child')::uuid,'Cận thị',null,null,'SELF_REPORTED','11111111-1111-1111-1111-111111111111','2020-01-01',null),
(current_setting('test.a_child')::uuid,'Đã xóa',null,null,'SELF_REPORTED','11111111-1111-1111-1111-111111111111','2020-01-03',now());

select is((select rowsecurity from pg_tables where schemaname='public' and tablename='profile_share_links'),true,'rls enabled');
select results_eq($$select cmd collate "default" from pg_policies where schemaname='public' and tablename='profile_share_links'$$,array['SELECT'],'only a select policy');
select is_empty($$select x.grantee::regrole, x.privilege_type from pg_class c cross join lateral aclexplode(c.relacl) x where c.oid=to_regclass('public.profile_share_links') and x.grantee<>c.relowner$$,'nobody but the owner role holds whole-table privileges');
select results_eq($$select (g.grantee||':'||g.privilege_type||':'||string_agg(g.column_name::text,',' order by g.column_name::text collate "C")) collate "default" from information_schema.column_privileges g where g.table_schema='public' and g.table_name='profile_share_links' and g.grantee in ('anon','authenticated','service_role') group by g.grantee,g.privilege_type$$,array['authenticated:SELECT:created_at,created_by,expires_at,id,last_viewed_at,profile_id,revoked_at,view_count'],'owner_lists_without_hash: column grants exclude token_hash');
select results_eq($$select (p.proname||':'||p.prosecdef::text||':'||p.provolatile::text||':'||coalesce(array_to_string(p.proconfig,','),'')||':'||has_function_privilege('anon',p.oid,'execute')::text||':'||has_function_privilege('authenticated',p.oid,'execute')::text||':'||has_function_privilege('service_role',p.oid,'execute')::text) collate "default" from pg_proc p where p.pronamespace='public'::regnamespace and p.proname in ('create_share_link','revoke_share_link','view_shared_profile') order by p.proname$$,array['create_share_link:true:v:search_path="":false:true:false','revoke_share_link:true:v:search_path="":false:true:false','view_shared_profile:true:v:search_path="":false:false:true'],'client_cannot_view: definer, volatile, search_path and execute grants');

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select set_config('test.l1',(select to_jsonb(c)::text from public.create_share_link(current_setting('test.a_child')::uuid,30) c),true);
select set_config('test.l2',(select to_jsonb(c)::text from public.create_share_link(current_setting('test.a_child')::uuid,1440) c),true);
select set_config('test.l3',(select to_jsonb(c)::text from public.create_share_link(current_setting('test.a_self')::uuid,30) c),true);
select matches(current_setting('test.l1')::jsonb->>'token','^[A-Za-z0-9_-]{43}$','create_returns_token_once: token format');
select isnt(current_setting('test.l1')::jsonb->>'token',current_setting('test.l2')::jsonb->>'token','create_returns_token_once: two calls give two tokens');
select throws_ok(format('select * from public.create_share_link(current_setting(''test.a_child'')::uuid,%s)',d),'P0001','SHARE_DURATION_INVALID','only_two_durations: '||d) from unnest(array['29','31','1441','0','-30','null']) d;
select throws_ok($$select * from public.create_share_link(null,30)$$,'P0001','NOT_PROFILE_OWNER','null profile id');
select throws_ok($$select public.revoke_share_link(null)$$,'P0001','SHARE_LINK_NOT_FOUND','null link id');
select throws_ok($$select public.revoke_share_link('99999999-9999-9999-9999-999999999999')$$,'P0001','SHARE_LINK_NOT_FOUND','unknown link id');
select is((select count(*)::int from (select id,profile_id,expires_at,created_by,created_at,revoked_at,view_count,last_viewed_at from public.profile_share_links) x),3,'owner_lists_without_hash: owner reads own rows');
select throws_ok($$select token_hash from public.profile_share_links$$,'42501',null,'owner_lists_without_hash: token_hash is not readable');
select throws_ok($$insert into public.profile_share_links (profile_id,token_hash,expires_at,created_by) values (current_setting('test.a_child')::uuid,repeat('a',64),now()+interval '1 hour','11111111-1111-1111-1111-111111111111')$$,'42501',null,'writes only through functions: insert');
select throws_ok($$update public.profile_share_links set revoked_at=null$$,'42501',null,'writes only through functions: update');
select throws_ok($$delete from public.profile_share_links$$,'42501',null,'writes only through functions: delete');
reset role;

select results_eq($$select token_hash from public.profile_share_links where id=(current_setting('test.l1')::jsonb->>'id')::uuid$$,$$select encode(sha256(convert_to(current_setting('test.l1')::jsonb->>'token','UTF8')),'hex')$$,'create_returns_token_once: table keeps the sha-256');
select results_eq($$select extract(epoch from expires_at-created_at)::int||'/'||created_by::text||'/'||view_count||'/'||(revoked_at is null)::text||'/'||(expires_at=(current_setting('test.l1')::jsonb->>'expires_at')::timestamptz)::text from public.profile_share_links where id=(current_setting('test.l1')::jsonb->>'id')::uuid$$,array['1800/11111111-1111-1111-1111-111111111111/0/true/true'],'only_two_durations: 30 minutes');
select is((select extract(epoch from expires_at-created_at)::int from public.profile_share_links where id=(current_setting('test.l2')::jsonb->>'id')::uuid),86400,'only_two_durations: 24 hours');
select throws_ok($$insert into public.profile_share_links (profile_id,token_hash,expires_at,created_by) values (current_setting('test.a_child')::uuid,repeat('a',64),now()+interval '24 hours 1 second','11111111-1111-1111-1111-111111111111')$$,'23514',null,'table rejects more than 24 hours');
select throws_ok($$insert into public.profile_share_links (profile_id,token_hash,expires_at,created_by) values (current_setting('test.a_child')::uuid,current_setting('test.l1')::jsonb->>'token',now()+interval '1 hour','11111111-1111-1111-1111-111111111111')$$,'23514',null,'table rejects a plain token as token_hash');
select results_eq($$select actor_user_id::text||'/'||actor_role||'/'||entity||'/'||entity_id||'/'||profile_id::text||'/'||metadata::text from public.audit_logs where action='SHARE_CREATE' order by id limit 1$$,$$select '11111111-1111-1111-1111-111111111111/patient/profile_share_links/'||(current_setting('test.l1')::jsonb->>'id')||'/'||current_setting('test.a_child')||'/{}'$$,'SHARE_CREATE audited');
select is((select count(*)::int from public.audit_logs where action='SHARE_CREATE'),3,'refused creations add no audit row');
select is_empty($$select 1 from public.audit_logs l where position(current_setting('test.l1')::jsonb->>'token' in to_jsonb(l)::text)>0 union all select 1 from public.profile_share_links s where position(current_setting('test.l1')::jsonb->>'token' in to_jsonb(s)::text)>0$$,'create_returns_token_once: plain token is stored nowhere');

create temp table others (n int, claims text, who text) on commit drop;
insert into others values
(1,'{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated","user_role":"patient"}','member'),
(2,'{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","user_role":"patient"}','unrelated patient'),
(3,'{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}','receptionist'),
(4,'{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}','doctor'),
(5,'{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}','admin'),
(6,'{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":null}','owner with null role');
grant select on others to authenticated;
set local role authenticated;
select throws_ok(format('select set_config(''request.jwt.claims'',%L,true); select * from public.create_share_link(current_setting(''test.a_child'')::uuid,30)',claims),'P0001','NOT_PROFILE_OWNER','only_owner: create refused for '||who) from others order by n;
select throws_ok(format('select set_config(''request.jwt.claims'',%L,true); select * from public.create_share_link(current_setting(''test.a_child'')::uuid,29)',claims),'P0001','NOT_PROFILE_OWNER','only_owner: owner check comes before duration for '||who) from others order by n;
select throws_ok(format('select set_config(''request.jwt.claims'',%L,true); select public.revoke_share_link((current_setting(''test.l1'')::jsonb->>''id'')::uuid)',claims),'P0001','SHARE_LINK_NOT_FOUND','only_owner: revoke refused for '||who) from others order by n;
set local request.jwt.claims = '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated","user_role":"patient"}';
select is((select count(*)::int from public.profile_share_links),0,'owner_lists_without_hash: member sees 0 rows');
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","user_role":"patient"}';
select is((select count(*)::int from public.profile_share_links),0,'owner_lists_without_hash: unrelated patient sees 0 rows');
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select is((select count(*)::int from public.profile_share_links),0,'owner_lists_without_hash: admin sees 0 rows');
select throws_ok($$select public.view_shared_profile(repeat('a',64),'h1')$$,'42501',null,'client_cannot_view: authenticated');
reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok($$select public.view_shared_profile(repeat('a',64),'h1')$$,'42501',null,'client_cannot_view: anon');
select throws_ok($$select id from public.profile_share_links$$,'42501',null,'anon cannot read links');
reset role;
select is((select count(*)::int from public.audit_logs where action in ('SHARE_VIEW','SHARE_REVOKE')),0,'refused calls add no audit row');

select set_config('test.t'||n,encode(sha256(convert_to(current_setting('test.l'||n)::jsonb->>'token','UTF8')),'hex'),true) from generate_series(1,3) n;
select is((select count(*)::int from pg_locks where locktype='advisory' and pid=pg_backend_pid()),0,'no advisory lock before the first view');
set local role service_role;
set local request.jwt.claims = '{"role":"service_role"}';
select is(public.view_shared_profile(current_setting('test.t1'),'h1'),
jsonb_build_object('status','OK','expires_at',(current_setting('test.l1')::jsonb->>'expires_at')::timestamptz,'profile',jsonb_build_object('full_name','Con A','birth_year',2015,'blood_type','O_POS',
'allergies',jsonb_build_array(jsonb_build_object('allergen_text','Phấn hoa','reaction',null,'severity',null,'source','SELF_REPORTED','ingredient_name',null),jsonb_build_object('allergen_text','ibuprofen','reaction','Nổi mẩn','severity','SEVERE','source','DOCTOR','ingredient_name','Ibuprofen thử')),
'conditions',jsonb_build_array(jsonb_build_object('condition_text','Cận thị','icd10_code',null,'source','SELF_REPORTED'),jsonb_build_object('condition_text','Hen','icd10_code','J45','source','DOCTOR')),'medications','[]'::jsonb)),'view_exact_shape: full profile, deleted rows left out');
reset role;
select is((select count(*)::int from pg_locks where locktype='advisory' and pid=pg_backend_pid()),1,'view holds one advisory lock until the transaction ends');
select results_eq($$select view_count||'/'||(last_viewed_at is not null)::text from public.profile_share_links where id=(current_setting('test.l1')::jsonb->>'id')::uuid$$,array['1/true'],'view_counts_and_audits: count and time');
select is((select view_count from public.profile_share_links where id=(current_setting('test.l2')::jsonb->>'id')::uuid),0,'view_counts_and_audits: other link untouched');
select results_eq($$select actor_user_id, actor_role, entity, entity_id, profile_id, metadata from public.audit_logs where action='SHARE_VIEW'$$,$$select null::uuid, null::text, 'profile_share_links'::text, current_setting('test.l1')::jsonb->>'id', current_setting('test.a_child')::uuid, '{"result":"OK","ip_hash":"h1"}'::jsonb$$,'view_counts_and_audits: exactly one audit row');

set local role service_role;
select is(public.view_shared_profile(current_setting('test.t3'),'h1')->'profile','{"full_name":"Nguoi Dung A","birth_year":1990,"blood_type":"UNKNOWN","allergies":[],"conditions":[],"medications":[]}'::jsonb,'view_exact_shape: profile without health data');
reset role;
with rx as (
  insert into public.prescriptions (profile_id,source_type,status,start_date,end_date)
  select current_setting('test.a_child')::uuid,'OCR_EXTERNAL',v.status::public.prescription_status,(now() at time zone 'Asia/Ho_Chi_Minh')::date-9,(now() at time zone 'Asia/Ho_Chi_Minh')::date+v.d
  from (values ('ACTIVE',2),('ACTIVE',-1),('DRAFT',3)) v(status,d) returning id,end_date,status
)
insert into public.prescription_items (prescription_id,position,drug_name_raw,dose_quantity,dose_unit,frequency_per_day,time_slots,notes)
select id,1,status::text||(end_date-(now() at time zone 'Asia/Ho_Chi_Minh')::date),1,'viên',2,array['08:00','20:00']::time[],'GHI-CHU-RIENG' from rx;
set local role service_role;
select is(public.view_shared_profile(current_setting('test.t2'),'h1')->'profile'->'medications',jsonb_build_array(jsonb_build_object('drug_name','ACTIVE2','dose_quantity',1,'dose_unit','viên','dosage_per_time',null,'time_slots',array['08:00','20:00'],'end_date',(now() at time zone 'Asia/Ho_Chi_Minh')::date+2)),'medications: only the ones in use, without notes or doctor');
reset role;
select is((select view_count from public.profile_share_links where id=(current_setting('test.l2')::jsonb->>'id')::uuid),1,'medications: the view is counted once');

update public.profile_share_links set expires_at=clock_timestamp() where id=(current_setting('test.l3')::jsonb->>'id')::uuid;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select lives_ok($$select public.revoke_share_link((current_setting('test.l1')::jsonb->>'id')::uuid)$$,'owner revokes');
reset role;
select set_config('test.revoked_at',(select revoked_at::text from public.profile_share_links where id=(current_setting('test.l1')::jsonb->>'id')::uuid),true);
select isnt(current_setting('test.revoked_at'),'','revoked_at stored');
set local role authenticated;
select lives_ok($$select public.revoke_share_link((current_setting('test.l1')::jsonb->>'id')::uuid)$$,'revoke_twice: second call does not fail');
reset role;
select results_eq($$select actor_user_id::text||'/'||entity||'/'||entity_id||'/'||profile_id::text||'/'||metadata::text from public.audit_logs where action='SHARE_REVOKE'$$,$$select '11111111-1111-1111-1111-111111111111/profile_share_links/'||(current_setting('test.l1')::jsonb->>'id')||'/'||current_setting('test.a_child')||'/{}'$$,'revoke_twice: one audit row');

set local role service_role;
set local request.jwt.claims = '{"role":"service_role"}';
select is(public.view_shared_profile(current_setting('test.t3'),'h5'),'{"status":"INVALID"}'::jsonb,'expired_or_revoked_or_unknown: expired after the transaction started');
select is(public.view_shared_profile(current_setting('test.t1'),'h5'),'{"status":"INVALID"}'::jsonb,'expired_or_revoked_or_unknown: revoked');
select is(public.view_shared_profile(repeat('0',64),'h5'),'{"status":"INVALID"}'::jsonb,'expired_or_revoked_or_unknown: unknown');
select is(public.view_shared_profile(current_setting('test.l2')::jsonb->>'token','h5'),'{"status":"INVALID"}'::jsonb,'plain token in place of its hash');
select is(public.view_shared_profile(null,'h5'),'{"status":"INVALID"}'::jsonb,'blank_input: null token hash');
select is(public.view_shared_profile('','h5'),'{"status":"INVALID"}'::jsonb,'blank_input: empty token hash');
select is(public.view_shared_profile(E' \t','h5'),'{"status":"INVALID"}'::jsonb,'blank_input: whitespace token hash');
reset role;
select results_eq($$select metadata, count(*)::int from public.audit_logs where action='SHARE_VIEW' and metadata->>'ip_hash'='h5' group by metadata$$,$$values ('{"result":"DENIED","ip_hash":"h5"}'::jsonb,7)$$,'expired_or_revoked_or_unknown: every denied try is audited');
select is((select view_count from public.profile_share_links where id=(current_setting('test.l1')::jsonb->>'id')::uuid),1,'denied view does not count');
select results_eq($$select coalesce(entity_id,'-')||'/'||coalesce(profile_id::text,'-') from public.audit_logs where action='SHARE_VIEW' and metadata->>'ip_hash'='h5' order by id$$,$$values ((current_setting('test.l3')::jsonb->>'id')||'/'||current_setting('test.a_self')),((current_setting('test.l1')::jsonb->>'id')||'/'||current_setting('test.a_child')),('-/-'),('-/-'),('-/-'),('-/-'),('-/-')$$,'dead_link_is_named: expired and revoked rows name their link and profile, unknown and malformed stay unnamed');

set local role service_role;
select is(public.view_shared_profile(current_setting('test.t2'),null),'{"status":"INVALID"}'::jsonb,'blank_input: valid token with null ip hash is refused');
select is(public.view_shared_profile(current_setting('test.t2'),''),'{"status":"INVALID"}'::jsonb,'blank_input: valid token with empty ip hash is refused');
select is((select count(*)::int from generate_series(1,8) where public.view_shared_profile(current_setting('test.t2'),E' \t\n')='{"status":"INVALID"}'),8,'blank_input: valid token with whitespace ip hash is refused');
select is(public.view_shared_profile(current_setting('test.t2'),null),'{"status":"RATE_LIMITED"}'::jsonb,'blank_input: all blank ip hashes share one limit');
reset role;
select results_eq($$select metadata, count(*)::int from public.audit_logs where action='SHARE_VIEW' and btrim(metadata->>'ip_hash') is not distinct from '' group by metadata$$,$$values ('{"result":"DENIED","ip_hash":""}'::jsonb,10)$$,'blank_input: audited under an empty ip hash');
select is_empty($$select 1 from public.audit_logs where action='SHARE_VIEW' and btrim(metadata->>'ip_hash')='' and entity_id is not null$$,'blank_input: blank ip hash rows never name a link');

set local role service_role;
select is((select count(*)::int from generate_series(1,9) where public.view_shared_profile(repeat('0',64),'h2')='{"status":"INVALID"}'),9,'rate_limit: 9 wrong tries from h2');
select is(public.view_shared_profile(current_setting('test.t2'),'h2')->>'status','OK','rate_limit: h2 still allowed after 9 wrong tries');
select is(public.view_shared_profile(repeat('0',64),'h2'),'{"status":"INVALID"}'::jsonb,'rate_limit: 10th wrong try from h2');
reset role;
select set_config('test.logs',(select count(*)::text from public.audit_logs),true);
set local role service_role;
select is(public.view_shared_profile(current_setting('test.t2'),'h2'),'{"status":"RATE_LIMITED"}'::jsonb,'rate_limit: 11th try refused even with a valid token');
select is(public.view_shared_profile(repeat('0',64),E' h2\n'),'{"status":"RATE_LIMITED"}'::jsonb,'rate_limit: padding the ip hash does not escape');
reset role;
select is((select count(*)::text from public.audit_logs),current_setting('test.logs'),'rate_limit: refused tries add no audit row');
select is((select view_count from public.profile_share_links where id=(current_setting('test.l2')::jsonb->>'id')::uuid),2,'rate_limit: refused tries do not count as views');
set local role service_role;
select is((select count(*)::int from generate_series(1,11) where public.view_shared_profile(current_setting('test.t2'),'h3')->>'status'='OK'),11,'rate_limit: h3 is free and successful views are not counted');
reset role;
update public.audit_logs set occurred_at=occurred_at-interval '14 minutes' where action='SHARE_VIEW' and metadata->>'ip_hash'='h2';
set local role service_role;
select is(public.view_shared_profile(current_setting('test.t2'),'h2')->>'status','RATE_LIMITED','rate_limit: still refused after 14 minutes');
reset role;
update public.audit_logs set occurred_at=occurred_at-interval '2 minutes' where action='SHARE_VIEW' and metadata->>'ip_hash'='h2';
set local role service_role;
select is(public.view_shared_profile(current_setting('test.t2'),'h2')->>'status','OK','rate_limit: h2 allowed again after 16 minutes');
reset role;

set local role service_role;
select is((select count(*)::int from generate_series(1,12) where public.view_shared_profile(current_setting('test.t1'),'d1')='{"status":"INVALID"}'),12,'dead_link_not_counted: revoked link opened 12 times is INVALID every time');
select is(public.view_shared_profile(current_setting('test.t2'),'d1')->>'status','OK','dead_link_not_counted: a valid link from the same ip hash still works');
select is((select count(*)::int from generate_series(1,9) where public.view_shared_profile(repeat('1',64),'d2')='{"status":"INVALID"}'),9,'unknown_still_limited: 9 unknown codes');
select is((select count(*)::int from generate_series(1,12) where public.view_shared_profile(current_setting('test.t1'),'d2')='{"status":"INVALID"}'),12,'dead_link_not_counted: dead tries mixed with unknown ones');
select is(public.view_shared_profile(current_setting('test.t2'),'d2')->>'status','OK','unknown_still_limited: 9 unknown plus 12 dead is still allowed');
select is(public.view_shared_profile(repeat('1',64),'d2'),'{"status":"INVALID"}'::jsonb,'unknown_still_limited: 10th unknown');
select is(public.view_shared_profile(current_setting('test.t2'),'d2'),'{"status":"RATE_LIMITED"}'::jsonb,'unknown_still_limited: then a valid code is limited');
reset role;
select results_eq($$select count(*)::int from public.audit_logs where action='SHARE_VIEW' and metadata->>'ip_hash'='d1' and entity_id=(current_setting('test.l1')::jsonb->>'id') and profile_id=current_setting('test.a_child')::uuid and metadata->>'result'='DENIED'$$,array[12],'dead_link_is_named: 12 rows name the revoked link and its profile');

update public.users set is_active=false where id='11111111-1111-1111-1111-111111111111';
set local role service_role;
select is(public.view_shared_profile(current_setting('test.t2'),'h4'),'{"status":"INVALID"}'::jsonb,'link_dies_with_locked_owner');
reset role;
select results_eq($$select entity_id||'/'||profile_id::text from public.audit_logs where action='SHARE_VIEW' and metadata->>'ip_hash'='h4' and metadata->>'result'='DENIED'$$,$$values ((current_setting('test.l2')::jsonb->>'id')||'/'||current_setting('test.a_child'))$$,'dead_link_is_named: locked owner row names the link');
update public.users set is_active=true where id='11111111-1111-1111-1111-111111111111';
update public.users set role='receptionist' where id='11111111-1111-1111-1111-111111111111';
set local role service_role;
select is(public.view_shared_profile(current_setting('test.t2'),'h6'),'{"status":"INVALID"}'::jsonb,'link_dies_with_owner_role_change: owner is now staff');
reset role;
select results_eq($$select entity_id, profile_id, metadata from public.audit_logs where action='SHARE_VIEW' and metadata->>'ip_hash'='h6'$$,$$values (current_setting('test.l2')::jsonb->>'id',current_setting('test.a_child')::uuid,'{"result":"DENIED","ip_hash":"h6"}'::jsonb)$$,'link_dies_with_owner_role_change: one DENIED row names the link');
update public.users set role='patient' where id='11111111-1111-1111-1111-111111111111';
set local role service_role;
select is(public.view_shared_profile(current_setting('test.t2'),'h4')->>'status','OK','link works again when the owner is unlocked');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select lives_ok($$select public.soft_delete_profile(current_setting('test.a_child')::uuid)$$,'owner soft deletes the profile');
reset role;
set local role service_role;
set local request.jwt.claims = '{"role":"service_role"}';
select is(public.view_shared_profile(current_setting('test.t2'),'h4'),'{"status":"INVALID"}'::jsonb,'link_dies_with_profile');
reset role;
select results_eq($$select entity_id||'/'||profile_id::text from public.audit_logs where action='SHARE_VIEW' and metadata->>'ip_hash'='h4' and metadata->>'result'='DENIED' order by id$$,$$values ((current_setting('test.l2')::jsonb->>'id')||'/'||current_setting('test.a_child')),((current_setting('test.l2')::jsonb->>'id')||'/'||current_setting('test.a_child'))$$,'dead_link_is_named: soft-deleted profile row names the link');

select * from finish();
rollback;
