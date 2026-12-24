begin;
create extension if not exists pgtap with schema extensions;
select plan(164);
delete from public.icd10_codes;

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('22222222-2222-2222-2222-222222222222','b@test.local','{"full_name":"Nguoi Dung B","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('66666666-6666-6666-6666-666666666666','m@test.local','{"full_name":"Nguoi Than M","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('33333333-3333-3333-3333-333333333333','r@test.local','{}','{"app_role":"receptionist","full_name":"Le Tan R"}'),
('44444444-4444-4444-4444-444444444444','doctor@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D"}'),
('55555555-5555-5555-5555-555555555555','e@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E"}');
insert into public.family_profiles (owner_user_id,full_name,date_of_birth,gender,relationship) values
('11111111-1111-1111-1111-111111111111','Con A','2015-05-05','MALE','child');
insert into public.icd10_codes (code,name_vi,is_active) values
('I10','Tăng huyết áp vô căn',true),
('E11','Đái tháo đường típ 2',true),
('J45','Hen phế quản',false)
on conflict (code) do update set name_vi=excluded.name_vi, is_active=excluded.is_active;
select set_config('test.a_self',(select id::text from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111' and relationship='self'),true);
select set_config('test.b_self',(select id::text from public.family_profiles where owner_user_id='22222222-2222-2222-2222-222222222222' and relationship='self'),true);
select set_config('test.a_child',(select id::text from public.family_profiles where full_name='Con A'),true);
select set_config('test.amox',(select id::text from public.active_ingredients where name='amoxicillin'),true);
insert into public.profile_members (profile_id,user_id,status) values (current_setting('test.a_child')::uuid,'66666666-6666-6666-6666-666666666666','ACTIVE');

select hasnt_column('public','family_profiles','blood_type','blood_type_moved: family_profiles has no blood_type');
select col_type_is('public','profile_health_info','blood_type','blood_type','blood_type_moved: profile_health_info holds blood_type');
select enum_has_labels('public','record_source',array['SELF_REPORTED','DOCTOR'],'record_source labels');
select enum_has_labels('public','allergy_severity',array['MILD','MODERATE','SEVERE'],'allergy_severity labels');
select is((select count(*)::int from pg_tables where schemaname='public' and tablename in ('profile_health_info','profile_allergies','profile_conditions') and rowsecurity),3,'no_direct_access: rls enabled on all 3 tables');
select is_empty($$select tablename, policyname from pg_policies where schemaname='public' and tablename in ('profile_health_info','profile_allergies','profile_conditions')$$,'no_direct_access: no policies');
select is_empty($$select c.relname, x.grantee::regrole, x.privilege_type from pg_class c cross join lateral aclexplode(c.relacl) x where c.relnamespace='public'::regnamespace and c.relname in ('profile_health_info','profile_allergies','profile_conditions') and x.grantee<>c.relowner$$,'no_direct_access: nobody but the owner role holds table privileges');
select results_eq($$select (p.proname||':'||p.prosecdef::text||':'||p.provolatile::text||':'||has_function_privilege('anon',p.oid,'execute')::text||':'||has_function_privilege('authenticated',p.oid,'execute')::text||':'||has_function_privilege('service_role',p.oid,'execute')::text) collate "default" from pg_proc p where p.pronamespace='public'::regnamespace and p.proname in ('get_profile_health','save_profile_health_info','save_profile_allergy','delete_profile_allergy','save_profile_condition','delete_profile_condition') order by p.proname$$, array['delete_profile_allergy:true:v:false:true:false','delete_profile_condition:true:v:false:true:false','get_profile_health:true:v:false:true:false','save_profile_allergy:true:v:false:true:false','save_profile_condition:true:v:false:true:false','save_profile_health_info:true:v:false:true:false'],'no_direct_access: functions are security definer, volatile and executable only by authenticated');

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select is(public.get_profile_health(current_setting('test.a_self')::uuid),'{"blood_type":"UNKNOWN","height_cm":null,"weight_kg":null,"allergies":[],"conditions":[]}'::jsonb,'empty_profile_shape');
select lives_ok($$select public.save_profile_health_info(current_setting('test.a_self')::uuid,'O_POS',165,55.5)$$,'owner_saves_and_reads: owner saves health info');
select set_config('test.al',public.save_profile_allergy(current_setting('test.a_self')::uuid,p_ingredient_id=>current_setting('test.amox')::uuid,p_reaction=>'Nổi mẩn',p_severity=>'MODERATE')::text,true);
select set_config('test.co',public.save_profile_condition(current_setting('test.a_self')::uuid,p_icd10_code=>'I10',p_onset_date=>'2020-01-01')::text,true);
select is(public.get_profile_health(current_setting('test.a_self')::uuid),
jsonb_build_object('blood_type','O_POS','height_cm',165,'weight_kg',55.5,
'allergies',jsonb_build_array(jsonb_build_object('id',current_setting('test.al'),'allergen_text','amoxicillin','ingredient_id',current_setting('test.amox'),'reaction','Nổi mẩn','severity','MODERATE','source','SELF_REPORTED')),
'conditions',jsonb_build_array(jsonb_build_object('id',current_setting('test.co'),'condition_text','Tăng huyết áp vô căn','icd10_code','I10','onset_date','2020-01-01','source','SELF_REPORTED'))),'owner_saves_and_reads, text_falls_back_to_catalog: exact json');
select is(public.get_profile_health(current_setting('test.a_child')::uuid),'{"blood_type":"UNKNOWN","height_cm":null,"weight_kg":null,"allergies":[],"conditions":[]}'::jsonb,'data of one profile does not show on another profile of the same owner');
reset role;
select results_eq($$select recorded_by::text from public.profile_allergies union all select recorded_by::text from public.profile_conditions union all select updated_by::text from public.profile_health_info$$,array['11111111-1111-1111-1111-111111111111','11111111-1111-1111-1111-111111111111','11111111-1111-1111-1111-111111111111'],'rows store who recorded them');

set local role authenticated;
select is(public.save_profile_allergy(current_setting('test.a_self')::uuid,E' \tHải sản\n',p_id=>current_setting('test.al')::uuid)::text,current_setting('test.al'),'updating an allergy returns the same id');
select is(public.save_profile_condition(current_setting('test.a_self')::uuid,'Huyết áp cao','I10',(now() at time zone 'Asia/Ho_Chi_Minh')::date,current_setting('test.co')::uuid)::text,current_setting('test.co'),'updating a condition returns the same id, onset today in Vietnam accepted');
select lives_ok($$select public.save_profile_health_info(current_setting('test.a_self')::uuid,'A_NEG')$$,'owner saves health info again');
select is(public.get_profile_health(current_setting('test.a_self')::uuid),
jsonb_build_object('blood_type','A_NEG','height_cm',null,'weight_kg',null,
'allergies',jsonb_build_array(jsonb_build_object('id',current_setting('test.al'),'allergen_text','Hải sản','ingredient_id',null,'reaction',null,'severity',null,'source','SELF_REPORTED')),
'conditions',jsonb_build_array(jsonb_build_object('id',current_setting('test.co'),'condition_text','Huyết áp cao','icd10_code','I10','onset_date',(now() at time zone 'Asia/Ho_Chi_Minh')::date,'source','SELF_REPORTED'))),'update replaces every field, own text wins over the catalog name and is trimmed');

select throws_ok($$select public.save_profile_allergy(current_setting('test.a_self')::uuid)$$,'P0001','ALLERGEN_REQUIRED','text_required: allergy without text and ingredient');
select throws_ok($$select public.save_profile_allergy(current_setting('test.a_self')::uuid,E' \t\n ')$$,'P0001','ALLERGEN_REQUIRED','text_required: allergy with whitespace only');
select throws_ok($$select public.save_profile_condition(current_setting('test.a_self')::uuid)$$,'P0001','CONDITION_REQUIRED','text_required: condition without text and code');
select throws_ok($$select public.save_profile_condition(current_setting('test.a_self')::uuid,E' \t\n ')$$,'P0001','CONDITION_REQUIRED','text_required: condition with whitespace only');
select throws_ok($$select public.save_profile_allergy(current_setting('test.a_self')::uuid,'X','99999999-9999-9999-9999-999999999999')$$,'P0001','INGREDIENT_NOT_FOUND','catalog_must_exist: unknown ingredient');
select throws_ok($$select public.save_profile_condition(current_setting('test.a_self')::uuid,'X','ZZZ')$$,'P0001','ICD10_CODE_NOT_FOUND','catalog_must_exist: unknown code');
select throws_ok($$select public.save_profile_condition(current_setting('test.a_self')::uuid,'X','J45')$$,'P0001','ICD10_CODE_NOT_FOUND','catalog_must_exist: inactive code on a new row');
select throws_ok($$select public.save_profile_condition(current_setting('test.a_self')::uuid,'X','J45',null,current_setting('test.co')::uuid)$$,'P0001','ICD10_CODE_NOT_FOUND','catalog_must_exist: changing to an inactive code');
select throws_ok($$select public.save_profile_condition(current_setting('test.a_self')::uuid,'X',null,(now() at time zone 'Asia/Ho_Chi_Minh')::date+1)$$,'P0001','ONSET_DATE_IN_FUTURE','onset_not_in_future');
select throws_ok($$select public.save_profile_health_info(current_setting('test.a_self')::uuid,'O_POS',29)$$,'P0001','MEASURE_OUT_OF_RANGE','measure_limits: height 29');
select throws_ok($$select public.save_profile_health_info(current_setting('test.a_self')::uuid,'O_POS',251)$$,'P0001','MEASURE_OUT_OF_RANGE','measure_limits: height 251');
select throws_ok($$select public.save_profile_health_info(current_setting('test.a_self')::uuid,'O_POS',null,0.4)$$,'P0001','MEASURE_OUT_OF_RANGE','measure_limits: weight 0.4');
select throws_ok($$select public.save_profile_health_info(current_setting('test.a_self')::uuid,'O_POS',null,301)$$,'P0001','MEASURE_OUT_OF_RANGE','measure_limits: weight 301');
select throws_ok($$select public.save_profile_health_info(current_setting('test.a_self')::uuid,'O_POS',1000)$$,'P0001','MEASURE_OUT_OF_RANGE','measure_limits: height 1000');
select throws_ok($$select public.save_profile_health_info(current_setting('test.a_self')::uuid,'O_POS',null,1000)$$,'P0001','MEASURE_OUT_OF_RANGE','measure_limits: weight 1000');
select throws_ok($$select public.save_profile_health_info(current_setting('test.a_self')::uuid,'O_POS',250.05)$$,'P0001','MEASURE_OUT_OF_RANGE','measure_limits: height 250.05 is stored as 250.1');
select throws_ok($$select public.save_profile_health_info(current_setting('test.a_self')::uuid,null,165,55)$$,'P0001','BLOOD_TYPE_REQUIRED','null blood type');
select throws_ok($$select public.save_profile_health_info(current_setting('test.b_self')::uuid,null,29)$$,'P0001','NOT_PROFILE_OWNER','owner check comes before the value checks');
select lives_ok($$select public.save_profile_health_info(current_setting('test.a_self')::uuid,'O_POS',30,0.5)$$,'measure_limits: lower bounds accepted');
select lives_ok($$select public.save_profile_health_info(current_setting('test.a_self')::uuid,'O_POS',250,300)$$,'measure_limits: upper bounds accepted');
reset role;
update public.icd10_codes set is_active=false where code='I10';
set local role authenticated;
select lives_ok($$select public.save_profile_condition(current_setting('test.a_self')::uuid,null,'I10',null,current_setting('test.co')::uuid)$$,'unchanged code that became inactive can still be saved');
reset role;
select results_eq($$select condition_text||'/'||icd10_code from public.profile_conditions where id=current_setting('test.co')::uuid$$,array['Tăng huyết áp vô căn/I10'],'unchanged inactive code still falls back to its name');
select is((select count(*)::int from public.profile_allergies)+(select count(*)::int from public.profile_conditions),2,'rejected saves leave no row');
select throws_ok($$update public.profile_health_info set height_cm=29$$,'23514',null,'measure_limits: the table still rejects height 29');
select throws_ok($$update public.profile_health_info set weight_kg=301$$,'23514',null,'measure_limits: the table still rejects weight 301');
select throws_ok($$insert into public.profile_allergies (profile_id,allergen_text,source,recorded_by) values (current_setting('test.a_self')::uuid,E' \t','DOCTOR','44444444-4444-4444-4444-444444444444')$$,'23514',null,'blank allergen_text rejected by the table');
select throws_ok($$insert into public.profile_conditions (profile_id,condition_text,source,recorded_by) values (current_setting('test.a_self')::uuid,E' \t','DOCTOR','44444444-4444-4444-4444-444444444444')$$,'23514',null,'blank condition_text rejected by the table');

insert into public.profile_allergies (id,profile_id,allergen_text,source,recorded_by,created_at) values
('d1111111-1111-1111-1111-111111111111',current_setting('test.a_child')::uuid,'ibuprofen','DOCTOR','44444444-4444-4444-4444-444444444444','2020-01-02'),
('f1111111-1111-1111-1111-111111111111',current_setting('test.a_child')::uuid,'Phấn hoa','SELF_REPORTED','11111111-1111-1111-1111-111111111111','2020-01-01');
insert into public.profile_conditions (id,profile_id,condition_text,source,recorded_by,created_at) values
('d2222222-2222-2222-2222-222222222222',current_setting('test.a_child')::uuid,'Hen','DOCTOR','44444444-4444-4444-4444-444444444444','2020-01-02'),
('f2222222-2222-2222-2222-222222222222',current_setting('test.a_child')::uuid,'Cận thị','SELF_REPORTED','11111111-1111-1111-1111-111111111111','2020-01-01');
set local role authenticated;
select results_eq($$select x->>'allergen_text' from jsonb_array_elements(public.get_profile_health(current_setting('test.a_child')::uuid)->'allergies') with ordinality t(x,n) order by n$$,array['Phấn hoa','ibuprofen'],'allergies ordered by created_at');
select results_eq($$select x->>'condition_text' from jsonb_array_elements(public.get_profile_health(current_setting('test.a_child')::uuid)->'conditions') with ordinality t(x,n) order by n$$,array['Cận thị','Hen'],'conditions ordered by created_at');
select throws_ok($$select public.save_profile_allergy(current_setting('test.a_child')::uuid,'X',p_id=>'d1111111-1111-1111-1111-111111111111')$$,'P0001','RECORD_LOCKED','doctor_rows_locked: owner cannot edit doctor allergy');
select throws_ok($$select public.delete_profile_allergy('d1111111-1111-1111-1111-111111111111')$$,'P0001','RECORD_LOCKED','doctor_rows_locked: owner cannot delete doctor allergy');
select throws_ok($$select public.save_profile_condition(current_setting('test.a_child')::uuid,'X',p_id=>'d2222222-2222-2222-2222-222222222222')$$,'P0001','RECORD_LOCKED','doctor_rows_locked: owner cannot edit doctor condition');
select throws_ok($$select public.delete_profile_condition('d2222222-2222-2222-2222-222222222222')$$,'P0001','RECORD_LOCKED','doctor_rows_locked: owner cannot delete doctor condition');
select throws_ok($$select public.save_profile_allergy(current_setting('test.a_child')::uuid,'X',p_id=>current_setting('test.al')::uuid)$$,'P0001','RECORD_NOT_FOUND','update_cannot_move_profile: allergy');
select throws_ok($$select public.save_profile_condition(current_setting('test.a_child')::uuid,'X',p_id=>current_setting('test.co')::uuid)$$,'P0001','RECORD_NOT_FOUND','update_cannot_move_profile: condition');
select throws_ok($$select public.save_profile_allergy(current_setting('test.b_self')::uuid,'X')$$,'P0001','NOT_PROFILE_OWNER','owner cannot write to a profile of B');
select throws_ok($$select * from public.profile_health_info$$,'42501',null,'no_direct_access: owner cannot read health info table');
select throws_ok($$select * from public.profile_allergies$$,'42501',null,'no_direct_access: owner cannot read allergies table');
select throws_ok($$select * from public.profile_conditions$$,'42501',null,'no_direct_access: owner cannot read conditions table');
reset role;

select set_config('test.logs',(select count(*)::text from public.audit_logs),true);
create temp table writes (n int, q text, err text) on commit drop;
insert into writes values
(1,$$select public.save_profile_health_info(current_setting('test.a_child')::uuid,'O_POS')$$,'NOT_PROFILE_OWNER'),
(2,$$select public.save_profile_allergy(current_setting('test.a_child')::uuid,'X')$$,'NOT_PROFILE_OWNER'),
(3,$$select public.save_profile_allergy(current_setting('test.a_child')::uuid,'X',p_id=>'f1111111-1111-1111-1111-111111111111')$$,'NOT_PROFILE_OWNER'),
(4,$$select public.save_profile_condition(current_setting('test.a_child')::uuid,'X')$$,'NOT_PROFILE_OWNER'),
(5,$$select public.save_profile_condition(current_setting('test.a_child')::uuid,'X',p_id=>'f2222222-2222-2222-2222-222222222222')$$,'NOT_PROFILE_OWNER'),
(6,$$select public.delete_profile_allergy('f1111111-1111-1111-1111-111111111111')$$,'RECORD_NOT_FOUND'),
(7,$$select public.delete_profile_allergy('d1111111-1111-1111-1111-111111111111')$$,'RECORD_NOT_FOUND'),
(8,$$select public.delete_profile_condition('f2222222-2222-2222-2222-222222222222')$$,'RECORD_NOT_FOUND'),
(9,$$select public.delete_profile_condition('d2222222-2222-2222-2222-222222222222')$$,'RECORD_NOT_FOUND');
grant select on writes to authenticated;

set local role authenticated;
set local request.jwt.claims = '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated","user_role":"patient"}';
select throws_ok(q,'P0001',err,'member_reads_only: member refused: '||q) from writes order by n;
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","user_role":"patient"}';
select throws_ok(q,'P0001',err,'others_blocked: unrelated patient refused: '||q) from writes order by n;
select throws_ok($$select public.get_profile_health(current_setting('test.a_child')::uuid)$$,'P0001','PROFILE_NOT_FOUND','others_blocked: unrelated patient cannot read');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select throws_ok(q,'P0001',err,'others_blocked: receptionist refused: '||q) from writes order by n;
select throws_ok($$select public.get_profile_health(current_setting('test.a_child')::uuid)$$,'P0001','PROFILE_NOT_FOUND','others_blocked: receptionist cannot read');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select throws_ok(q,'P0001',err,'others_blocked: doctor refused: '||q) from writes order by n;
select throws_ok($$select public.get_profile_health(current_setting('test.a_child')::uuid)$$,'P0001','PROFILE_NOT_FOUND','others_blocked: doctor cannot read');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select throws_ok(q,'P0001',err,'others_blocked: admin refused: '||q) from writes order by n;
select throws_ok($$select public.get_profile_health(current_setting('test.a_child')::uuid)$$,'P0001','PROFILE_NOT_FOUND','others_blocked: admin cannot read');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":null}';
select throws_ok(q,'P0001',err,'others_blocked: owner with null role refused: '||q) from writes order by n;
select throws_ok($$select public.get_profile_health(current_setting('test.a_child')::uuid)$$,'P0001','PROFILE_NOT_FOUND','others_blocked: owner with null role cannot read');
reset role;

select is((select count(*)::text from public.audit_logs),current_setting('test.logs'),'others_blocked: refused calls add no audit row');
set local role authenticated;
set local request.jwt.claims = '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated","user_role":"patient"}';
select is(jsonb_array_length(public.get_profile_health(current_setting('test.a_child')::uuid)->'allergies'),2,'member_reads_only: member reads the linked profile');
select throws_ok($$select public.get_profile_health(current_setting('test.a_self')::uuid)$$,'P0001','PROFILE_NOT_FOUND','member cannot read another profile of the same owner');
reset role;
select results_eq($$select actor_user_id::text||'/'||action::text||'/'||entity||'/'||entity_id||'/'||profile_id::text||'/'||metadata::text from public.audit_logs order by id desc limit 1$$,array['66666666-6666-6666-6666-666666666666/READ/profile_health/'||current_setting('test.a_child')||'/'||current_setting('test.a_child')||'/{}'],'audit_rows: member read is audited');

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok($$select public.get_profile_health(current_setting('test.a_child')::uuid)$$,'42501',null,'no_direct_access: anon cannot call get_profile_health');
select throws_ok($$select * from public.profile_allergies$$,'42501',null,'no_direct_access: anon cannot read allergies table');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select throws_ok($$select public.get_profile_health(null)$$,'P0001','PROFILE_NOT_FOUND','null profile id');
select throws_ok($$select public.delete_profile_allergy(null)$$,'P0001','RECORD_NOT_FOUND','null allergy id');
select throws_ok($$select public.delete_profile_condition('99999999-9999-9999-9999-999999999999')$$,'P0001','RECORD_NOT_FOUND','unknown condition id');
select lives_ok($$select public.delete_profile_allergy(current_setting('test.al')::uuid)$$,'delete_is_soft: owner deletes allergy');
select lives_ok($$select public.delete_profile_condition(current_setting('test.co')::uuid)$$,'delete_is_soft: owner deletes condition');
select throws_ok($$select public.delete_profile_allergy(current_setting('test.al')::uuid)$$,'P0001','RECORD_NOT_FOUND','delete_is_soft: second allergy delete');
select throws_ok($$select public.delete_profile_condition(current_setting('test.co')::uuid)$$,'P0001','RECORD_NOT_FOUND','delete_is_soft: second condition delete');
select throws_ok($$select public.save_profile_allergy(current_setting('test.a_self')::uuid,'X',p_id=>current_setting('test.al')::uuid)$$,'P0001','RECORD_NOT_FOUND','deleted allergy cannot be edited');
select throws_ok($$select public.save_profile_condition(current_setting('test.a_self')::uuid,'X',p_id=>current_setting('test.co')::uuid)$$,'P0001','RECORD_NOT_FOUND','deleted condition cannot be edited');
select is((public.get_profile_health(current_setting('test.a_self')::uuid))-'{blood_type,height_cm,weight_kg}'::text[],'{"allergies":[],"conditions":[]}'::jsonb,'delete_is_soft: deleted rows leave the json');
reset role;
select results_eq($$select allergen_text||'/'||(deleted_at is not null)::text from public.profile_allergies where id=current_setting('test.al')::uuid union all select condition_text||'/'||(deleted_at is not null)::text from public.profile_conditions where id=current_setting('test.co')::uuid$$,array['Hải sản/true','Tăng huyết áp vô căn/true'],'delete_is_soft: rows stay with deleted_at');

select results_eq($$select action::text||'/'||entity||'/'||entity_id from public.audit_logs where profile_id=current_setting('test.a_self')::uuid and entity<>'family_profiles' order by id$$,array[
'READ/profile_health/'||current_setting('test.a_self'),
'CREATE/profile_health_info/'||current_setting('test.a_self'),
'CREATE/profile_allergies/'||current_setting('test.al'),
'CREATE/profile_conditions/'||current_setting('test.co'),
'READ/profile_health/'||current_setting('test.a_self'),
'UPDATE/profile_allergies/'||current_setting('test.al'),
'UPDATE/profile_conditions/'||current_setting('test.co'),
'UPDATE/profile_health_info/'||current_setting('test.a_self'),
'READ/profile_health/'||current_setting('test.a_self'),
'UPDATE/profile_health_info/'||current_setting('test.a_self'),
'UPDATE/profile_health_info/'||current_setting('test.a_self'),
'UPDATE/profile_conditions/'||current_setting('test.co'),
'DELETE/profile_allergies/'||current_setting('test.al'),
'DELETE/profile_conditions/'||current_setting('test.co'),
'READ/profile_health/'||current_setting('test.a_self')],'audit_rows: every read and write audited once, in order');
select is_empty($$select * from public.audit_logs where profile_id=current_setting('test.a_self')::uuid and entity<>'family_profiles' and (metadata<>'{}' or actor_user_id is distinct from '11111111-1111-1111-1111-111111111111' or actor_role is distinct from 'patient')$$,'audit_rows: actor recorded, metadata empty');

set local role authenticated;
select lives_ok($$select public.soft_delete_profile(current_setting('test.a_child')::uuid)$$,'owner soft deletes the child profile');
select throws_ok(q,'P0001',err,'deleted_profile_blocked: '||q) from writes order by n;
select throws_ok($$select public.get_profile_health(current_setting('test.a_child')::uuid)$$,'P0001','PROFILE_NOT_FOUND','deleted_profile_blocked: owner cannot read');
set local request.jwt.claims = '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated","user_role":"patient"}';
select throws_ok($$select public.get_profile_health(current_setting('test.a_child')::uuid)$$,'P0001','PROFILE_NOT_FOUND','deleted_profile_blocked: member cannot read');
reset role;

set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select set_config('test.n_al',(select count(*)::text from public.profile_allergies),true);
select set_config('test.n_co',(select count(*)::text from public.profile_conditions),true);
select lives_ok($$select public.save_profile_allergy(current_setting('test.a_self')::uuid,'Blank reaction',null,E' \n\t')$$,'reaction_blank_is_null: whitespace reaction accepted');
select is((select reaction from public.profile_allergies where allergen_text='Blank reaction'),null,'reaction_blank_is_null: stored as null');
select lives_ok($$select public.save_profile_allergy(current_setting('test.a_self')::uuid,'Padded',null,'  Noi man  ')$$,'reaction_trimmed: accepted');
select is((select reaction from public.profile_allergies where allergen_text='Padded'),'Noi man','reaction_trimmed: stored trimmed');
select lives_ok($$select public.save_profile_allergy(current_setting('test.a_self')::uuid,repeat('a',200),null,repeat('r',500))$$,'text_limits: 200 and 500 accepted');
select throws_ok($$select public.save_profile_allergy(current_setting('test.a_self')::uuid,repeat('a',201))$$,'P0001','TEXT_TOO_LONG','text_limits: allergen 201');
select throws_ok($$select public.save_profile_allergy(current_setting('test.a_self')::uuid,'X',null,repeat('r',501))$$,'P0001','TEXT_TOO_LONG','text_limits: reaction 501');
select throws_ok($$select public.save_profile_allergy(current_setting('test.a_self')::uuid,'X',null,repeat('r',501),p_id=>(select id from public.profile_allergies where allergen_text='Padded'))$$,'P0001','TEXT_TOO_LONG','text_limits: reaction 501 on update');
select is((select reaction from public.profile_allergies where allergen_text='Padded'),'Noi man','text_limits: refused update left row unchanged');
select lives_ok($$select public.save_profile_condition(current_setting('test.a_self')::uuid,repeat('c',200))$$,'text_limits: condition 200 accepted');
select throws_ok($$select public.save_profile_condition(current_setting('test.a_self')::uuid,repeat('c',201))$$,'P0001','TEXT_TOO_LONG','text_limits: condition 201');
select is((select count(*)::int from public.profile_allergies),current_setting('test.n_al')::int+3,'text_limits: refused allergy calls added no row');
select is((select count(*)::int from public.profile_conditions),current_setting('test.n_co')::int+1,'text_limits: refused condition call added no row');
select throws_ok($$select public.save_profile_condition(current_setting('test.a_self')::uuid,'Early',null,date '1899-12-31')$$,'P0001','ONSET_DATE_TOO_EARLY','onset_lower_bound: 1899-12-31');
select lives_ok($$select public.save_profile_condition(current_setting('test.a_self')::uuid,'Early ok',null,date '1900-01-01')$$,'onset_lower_bound: 1900-01-01');
select throws_ok($$select public.save_profile_condition(current_setting('test.a_self')::uuid,'Future',null,(now() at time zone 'Asia/Ho_Chi_Minh')::date+1)$$,'P0001','ONSET_DATE_IN_FUTURE','onset_lower_bound: future still refused');
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","user_role":"patient"}';
select throws_ok($$select public.save_profile_allergy(current_setting('test.a_self')::uuid,repeat('a',201),null,repeat('r',501))$$,'P0001','NOT_PROFILE_OWNER','limits_checked_after_owner: allergy');
select throws_ok($$select public.save_profile_condition(current_setting('test.a_self')::uuid,repeat('c',201),null,date '1800-01-01')$$,'P0001','NOT_PROFILE_OWNER','limits_checked_after_owner: condition');

select * from finish();
rollback;
