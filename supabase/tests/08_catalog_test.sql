begin;
create extension if not exists pgtap with schema extensions;
select plan(35);
delete from public.icd10_codes;

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('33333333-3333-3333-3333-333333333333','r@test.local','{}','{"app_role":"receptionist","full_name":"Le Tan R"}'),
('44444444-4444-4444-4444-444444444444','doctor@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D"}'),
('55555555-5555-5555-5555-555555555555','e@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E"}');
insert into public.icd10_codes (code, name_vi, allow_primary_diagnosis, is_active) values
('I10','Tăng huyết áp vô căn',true,true),
('E11','Đái tháo đường típ 2',true,false),
('E11.9','Đái tháo đường típ 2 chưa có biến chứng',true,true),
('Z99_T','Mã thử 100%',false,true);

select is(private.normalize_search('  Tăng  HUYẾT áp Đái '), 'tang huyet ap dai', 'lowercase, unaccent, single spaces');
select is((select count(*)::int from public.active_ingredients), 53, 'seeded ingredients');
select results_eq($$select name from public.active_ingredients where atc_code is null or atc_code !~ '^[A-Z][0-9]{2}[A-Z]{2}[0-9]{2}$'$$, array['clavulanic acid'], 'ATC codes well formed, clavulanic acid has none of its own');
select results_eq($$select (p.prosecdef::text||':'||has_function_privilege('anon',p.oid,'execute')::text||':'||has_function_privilege('authenticated',p.oid,'execute')::text||':'||has_function_privilege('service_role',p.oid,'execute')::text) collate "default" from pg_proc p where p.proname='search_icd10_codes' and p.pronamespace='public'::regnamespace$$, array['true:false:true:false'], 'search function is security definer, only authenticated executes');
select results_eq($$select (has_function_privilege('anon',p.oid,'execute')::text||':'||has_function_privilege('authenticated',p.oid,'execute')::text) collate "default" from pg_proc p where p.proname='normalize_search' and p.pronamespace='private'::regnamespace$$, array['false:true'], 'normalize_search executable only by authenticated');
select results_eq($$select (has_table_privilege('anon','public.icd10_codes','select')::text||has_table_privilege('service_role','public.icd10_codes','select')::text||has_table_privilege('anon','public.active_ingredients','select')::text||has_table_privilege('service_role','public.active_ingredients','select')::text) collate "default"$$, array['falsefalsefalsefalse'], 'anon and service_role have no table privileges');

insert into public.icd10_codes (code, name_vi)
select 'B'||lpad(g::text,3,'0'), 'Bulk benh '||g from generate_series(1,60) g;

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select results_eq($$select code from public.search_icd10_codes('tang huyet')$$, array['I10'], 'unaccented query');
select results_eq($$select code from public.search_icd10_codes('TĂNG HUYẾT')$$, array['I10'], 'accented uppercase query');
select results_eq($$select code from public.search_icd10_codes('e11')$$, array['E11.9'], 'code prefix, inactive code hidden');
select results_eq($$select code from public.search_icd10_codes('100%')$$, array['Z99_T'], 'percent is literal');
select is_empty($$select * from public.search_icd10_codes('_')$$, 'underscore is literal');
select results_eq($$select code from public.search_icd10_codes('%')$$, array['Z99_T'], 'bare percent is literal, not a wildcard');
select is_empty($$select * from public.search_icd10_codes('   ')$$, 'blank query returns nothing');
select is_empty($$select * from public.search_icd10_codes(E'\t')$$, 'tab-only query returns nothing');
select is_empty($$select * from public.search_icd10_codes(E' \n ')$$, 'newline query returns nothing');
select is_empty($$select * from public.search_icd10_codes(null)$$, 'null query returns nothing');
select is((select count(*)::int from public.search_icd10_codes('bulk', 1000)), 50, 'limit capped at 50');
select is((select count(*)::int from public.search_icd10_codes('bulk', 0)), 1, 'limit floored at 1');
select is((select count(*)::int from public.search_icd10_codes('bulk', null)), 20, 'null limit defaults to 20');
select results_eq($$select code from public.search_icd10_codes('i10')$$, array['I10'], 'code match is case-insensitive');
select is((select count(*)::int from public.active_ingredients), 53, 'patient reads ingredients');
select throws_ok($$insert into public.icd10_codes (code, name_vi) values ('P01','x')$$, '42501', null, 'patient cannot insert icd10');
select throws_ok($$insert into public.active_ingredients (name) values ('x')$$, '42501', null, 'patient cannot insert ingredient');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select ok((select count(*) from public.icd10_codes) > 0 and (select count(*) from public.active_ingredients) = 53, 'receptionist reads both tables');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select ok((select count(*) from public.icd10_codes) > 0 and (select count(*) from public.active_ingredients) = 53, 'doctor reads both tables');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
select is_empty($$select * from public.icd10_codes$$, 'null user_role reads no icd10 rows');
select is_empty($$select * from public.active_ingredients$$, 'null user_role reads no ingredient rows');
select is_empty($$select * from public.search_icd10_codes('i10')$$, 'null user_role search returns nothing');

reset role;
set local role anon;
select throws_ok($$select * from public.icd10_codes$$, '42501', null, 'anon cannot read icd10');
select throws_ok($$select * from public.search_icd10_codes('i10')$$, '42501', null, 'anon cannot call search');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select lives_ok($$insert into public.icd10_codes (code, name_vi) values ('P01','Mã mới')$$, 'admin inserts icd10');
select lives_ok($$update public.icd10_codes set name_vi='Mã sửa' where code='P01'$$, 'admin updates icd10');
select lives_ok($$delete from public.icd10_codes where code='P01'$$, 'admin deletes icd10');
select lives_ok($$insert into public.active_ingredients (name, atc_code) values ('testium','A00AA00')$$, 'admin inserts ingredient');
select results_eq($$select count(*)::int from public.active_ingredients where name='testium'$$, array[1], 'admin insert visible');

select * from finish();
rollback;
