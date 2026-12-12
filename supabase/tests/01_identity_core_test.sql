begin;
create extension if not exists pgtap with schema extensions;
select plan(49);

select has_table('public','users','users exists');
select has_table('public','family_profiles','family_profiles exists');
select is((select count(*)::int from pg_tables where schemaname='public' and tablename in ('users','family_profiles','profile_members','user_consents','audit_logs','profile_devices') and rowsecurity),6,'rls enabled on all 6 tables');
select enum_has_labels('public','blood_type', array['A_POS','A_NEG','B_POS','B_NEG','AB_POS','AB_NEG','O_POS','O_NEG','UNKNOWN'],'blood_type labels');
select enum_has_labels('public','gender', array['MALE','FEMALE','OTHER'],'gender labels');
select is((select count(*)::int from pg_enum e join pg_type t on t.oid=e.enumtypid where t.typname='audit_action' and t.typnamespace='public'::regnamespace),12,'audit_action has 12 labels');

select results_eq($$select (grantee||':'||table_name||':'||string_agg(privilege_type::text,',' order by privilege_type::text)) collate "default" from information_schema.role_table_grants where grantee in ('anon','authenticated','PUBLIC') and table_schema='public' and table_name in ('users','family_profiles','profile_members','user_consents','audit_logs','profile_devices') group by grantee, table_name order by table_name$$, array['authenticated:audit_logs:SELECT','authenticated:family_profiles:SELECT','authenticated:profile_devices:DELETE,SELECT','authenticated:profile_members:SELECT','authenticated:user_consents:SELECT','authenticated:users:SELECT'],'anon holds no table grants and authenticated holds only the listed ones');
select results_eq($$select (c.grantee||':'||c.table_name||':'||c.privilege_type||':'||string_agg(c.column_name::text,',' order by c.column_name::text)) collate "default" from information_schema.role_column_grants c where c.grantee in ('anon','authenticated','PUBLIC') and c.table_schema='public' and c.table_name in ('users','family_profiles','profile_members','user_consents','audit_logs','profile_devices') and not exists (select 1 from information_schema.role_table_grants t where t.grantee=c.grantee and t.table_schema=c.table_schema and t.table_name=c.table_name and t.privilege_type=c.privilege_type) group by c.grantee, c.table_name, c.privilege_type order by c.table_name, c.privilege_type$$, array['authenticated:family_profiles:INSERT:blood_type,date_of_birth,deleted_at,full_name,gender,insurance_number,owner_user_id,phone,relationship','authenticated:family_profiles:UPDATE:blood_type,date_of_birth,deleted_at,full_name,gender,insurance_number,owner_user_id,phone,relationship','authenticated:profile_devices:INSERT:device_name,expo_push_token,is_active,platform,profile_id,registered_by','authenticated:profile_devices:UPDATE:device_name,expo_push_token,is_active,platform,profile_id,registered_by','authenticated:user_consents:INSERT:policy_version,profile_id,purpose,user_id','authenticated:users:UPDATE:avatar_path,email,full_name,is_active,phone,role'],'column grants are exactly the listed ones');
select is((select has_table_privilege('service_role','public.audit_logs','insert') or has_table_privilege('service_role','public.audit_logs','update') or has_table_privilege('service_role','public.audit_logs','delete') or has_table_privilege('service_role','public.audit_logs','truncate')),false,'service_role cannot write audit_logs');
select is((select has_function_privilege('authenticated','private.write_audit_log(public.audit_action,text,text,uuid,jsonb)','execute') or has_function_privilege('anon','private.write_audit_log(public.audit_action,text,text,uuid,jsonb)','execute')),false,'write_audit_log not executable by clients');
select is((select prosecdef from pg_proc where oid='private.guard_family_profile()'::regprocedure),false,'guard_family_profile is security invoker');

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local',
 '{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"MALE","consent_health_data":true,"policy_version":"2026-12","app_role":"admin"}','{}');

select is((select role::text from public.users where id='11111111-1111-1111-1111-111111111111'),'patient','test_signup_ignores_role_in_user_metadata');
select is((select count(*)::int from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111' and relationship='self'),1,'signup creates one self profile');
select is((select full_name from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111' and relationship='self'),'Nguoi Dung A','self profile copies full_name');
select is((select created_by from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111' and relationship='self'),'11111111-1111-1111-1111-111111111111'::uuid,'self profile created_by is the new user');
select is((select count(*)::int from public.user_consents where user_id='11111111-1111-1111-1111-111111111111' and purpose='HEALTH_DATA_PROCESSING' and policy_version='2026-12'),1,'signup stores consent');
select is((select email from public.users where id='11111111-1111-1111-1111-111111111111'),'a@test.local','users.email copied');

select throws_ok($$insert into auth.users (id,email,raw_user_meta_data) values ('22222222-2222-2222-2222-222222222222','b@test.local','{"full_name":"B","date_of_birth":"1990-01-01","gender":"MALE","policy_version":"2026-12"}')$$,'P0001','CONSENT_REQUIRED','signup without consent fails');
select throws_ok($$insert into auth.users (id,email,raw_user_meta_data) values ('22222222-2222-2222-2222-222222222222','b@test.local','{"full_name":"B","date_of_birth":"1990-01-01","gender":"MALE","consent_health_data":"true","policy_version":"2026-12"}')$$,'P0001','CONSENT_REQUIRED','string consent is not accepted');
select throws_ok($$insert into auth.users (id,email,raw_user_meta_data) values ('33333333-3333-3333-3333-333333333333','c@test.local','{"full_name":"C","date_of_birth":"2999-01-01","gender":"MALE","consent_health_data":true,"policy_version":"2026-12"}')$$,'P0001','DATE_OF_BIRTH_IN_FUTURE','future date of birth fails');

insert into auth.users (id,email,raw_app_meta_data) values ('44444444-4444-4444-4444-444444444444','doctor@test.local','{"app_role":"doctor","full_name":"Bac Si D"}');
select is((select role::text from public.users where id='44444444-4444-4444-4444-444444444444'),'doctor','staff role comes from app metadata');
select is((select full_name from public.users where id='44444444-4444-4444-4444-444444444444'),'Bac Si D','staff full_name from app metadata');
select is((select count(*)::int from public.family_profiles where owner_user_id='44444444-4444-4444-4444-444444444444'),0,'staff gets no self profile');

select throws_ok($$insert into public.family_profiles (owner_user_id,full_name,date_of_birth,gender,relationship) values ('11111111-1111-1111-1111-111111111111','A2','1990-01-01','MALE','self')$$,'23505',null,'second self profile rejected');
select throws_ok($$insert into public.family_profiles (full_name,date_of_birth,gender,relationship) values ('Vang Lai','1980-01-01','FEMALE','other')$$,'23514',null,'walk-in without owner and phone rejected');
select lives_ok($$insert into public.family_profiles (full_name,date_of_birth,gender,relationship,phone) values ('Vang Lai','1980-01-01','FEMALE','other','0900000000')$$,'walk-in with phone accepted');
select lives_ok($$insert into public.family_profiles (owner_user_id,full_name,date_of_birth,gender,relationship) values ('11111111-1111-1111-1111-111111111111','Be Hom Nay',(now() at time zone 'Asia/Ho_Chi_Minh')::date,'FEMALE','child')$$,'date of birth equal to Vietnam today accepted');
select throws_ok($$insert into public.family_profiles (owner_user_id,full_name,date_of_birth,gender,relationship) values ('11111111-1111-1111-1111-111111111111','Be Mai',(now() at time zone 'Asia/Ho_Chi_Minh')::date + 1,'FEMALE','child')$$,'P0001','DATE_OF_BIRTH_IN_FUTURE','date of birth after Vietnam today rejected');

select is((select count(*)::int from public.audit_logs where action='CREATE' and entity='family_profiles' and profile_id=(select id from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111' and relationship='self')),1,'self profile creation audited');

select set_config('request.jwt.claims','{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}',true);
insert into public.family_profiles (id,owner_user_id,full_name,date_of_birth,gender,relationship) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','11111111-1111-1111-1111-111111111111','Con A','2015-05-05','MALE','child');
select is((select actor_user_id::text||'/'||actor_role from public.audit_logs where entity_id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and action='CREATE'),'11111111-1111-1111-1111-111111111111/patient','audit actor taken from jwt claims');
select set_config('request.jwt.claims','',true);

update public.family_profiles set full_name='Con A2' where id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
select is((select count(*)::int from public.audit_logs where entity_id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and action='UPDATE'),1,'plain update writes UPDATE row');
select is((select actor_role is null and actor_user_id is null from public.audit_logs where entity_id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and action='UPDATE'),true,'empty claims give null actor');

update public.family_profiles set deleted_at=now() where id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
select is((select count(*)::int from public.audit_logs where entity_id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and action='DELETE'),1,'soft delete writes one DELETE row');
select is((select count(*)::int from public.audit_logs where entity_id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and action='UPDATE'),1,'soft delete writes no extra UPDATE row');
select is((select metadata from public.audit_logs where entity_id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and action='DELETE'),'{}'::jsonb,'audit metadata holds no profile data');

select is((select count(*)::int from pg_constraint where conrelid='public.audit_logs'::regclass and contype='f'),0,'audit_logs has no foreign keys');

select throws_ok($$insert into auth.users (id,email,raw_user_meta_data,raw_app_meta_data) values ('55555555-5555-5555-5555-555555555555','e@test.local','{"date_of_birth":"1990-01-01","gender":"MALE","consent_health_data":true,"policy_version":"2026-12"}','{}')$$,'P0001','FULL_NAME_REQUIRED','patient missing name');
select throws_ok($$insert into auth.users (id,email,raw_user_meta_data,raw_app_meta_data) values ('55555555-5555-5555-5555-555555555555','e@test.local','{"full_name":"   ","date_of_birth":"1990-01-01","gender":"MALE","consent_health_data":true,"policy_version":"2026-12"}','{}')$$,'P0001','FULL_NAME_REQUIRED','patient blank name');
select throws_ok($$insert into auth.users (id,email,raw_user_meta_data,raw_app_meta_data) values ('55555555-5555-5555-5555-555555555555','e@test.local','{"full_name":"Khong Dung"}','{"app_role":"doctor"}')$$,'P0001','FULL_NAME_REQUIRED','staff missing name');
select throws_ok($$insert into auth.users (id,email,raw_user_meta_data,raw_app_meta_data) values ('55555555-5555-5555-5555-555555555555','e@test.local','{"full_name":"E","date_of_birth":"1990-01-01","gender":"MALE","consent_health_data":true,"policy_version":" "}','{}')$$,'P0001','CONSENT_REQUIRED','blank policy_version');
select throws_ok($$insert into auth.users (id,email,raw_user_meta_data,raw_app_meta_data) values ('55555555-5555-5555-5555-555555555555','e@test.local','{"full_name":"E","gender":"MALE","consent_health_data":true,"policy_version":"2026-12"}','{}')$$,'23502',null,'missing dob');
select throws_ok($$insert into auth.users (id,email,raw_user_meta_data,raw_app_meta_data) values ('55555555-5555-5555-5555-555555555555','e@test.local','{"full_name":"E","date_of_birth":"1990-01-01","gender":"X","consent_health_data":true,"policy_version":"2026-12"}','{}')$$,'22P02',null,'bad gender');
select has_index('public','family_profiles','family_profiles_owner_user_id_idx','owner_user_id index exists');

select throws_ok($$update public.users set full_name='  ' where id='11111111-1111-1111-1111-111111111111'$$,'23514','new row for relation "users" violates check constraint "users_full_name_not_blank"','blank user name rejected');
select throws_ok($$insert into public.family_profiles (owner_user_id,full_name,date_of_birth,gender,relationship) values ('11111111-1111-1111-1111-111111111111','  ','2018-05-05','FEMALE','child')$$,'23514','new row for relation "family_profiles" violates check constraint "family_profiles_full_name_not_blank"','blank profile name rejected');
select throws_ok($$insert into public.family_profiles (owner_user_id,full_name,date_of_birth,gender,relationship) values ('11111111-1111-1111-1111-111111111111','Cu','1899-12-31','FEMALE','parent')$$,'23514','new row for relation "family_profiles" violates check constraint "family_profiles_date_of_birth_min"','date of birth before 1900 rejected');
select throws_ok($$insert into public.family_profiles (owner_user_id,full_name,date_of_birth,gender,relationship) values ('11111111-1111-1111-1111-111111111111','Cu','-infinity','FEMALE','parent')$$,'23514','new row for relation "family_profiles" violates check constraint "family_profiles_date_of_birth_min"','date of birth -infinity rejected');
select lives_ok($$insert into public.family_profiles (owner_user_id,full_name,date_of_birth,gender,relationship) values ('11111111-1111-1111-1111-111111111111','Cu','1900-01-01','FEMALE','parent')$$,'date of birth 1900-01-01 accepted');
select is((select bool_or(has_sequence_privilege(r,'public.audit_logs_id_seq',p)) from unnest(array['anon','authenticated']) r, unnest(array['usage','select','update']) p),false,'clients hold no privilege on the audit_logs sequence');

select * from finish();
rollback;
