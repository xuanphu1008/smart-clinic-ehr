begin;
create extension if not exists pgtap with schema extensions;
select plan(44);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('44444444-4444-4444-4444-444444444444','doctor@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D"}'),
('55555555-5555-5555-5555-555555555555','e@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E"}');

create temp table pair as
select a.name as x, b.name as y, i.severity::text as severity, i.mechanism, i.clinical_management, i.source
from public.drug_interactions i
join public.active_ingredients a on a.id = i.ingredient_a_id
join public.active_ingredients b on b.id = i.ingredient_b_id;

select is((select count(*)::int from public.drugs), 32, 'seeded drugs');
select is((select count(*)::int from public.drug_ingredients), 36, 'every ingredient row of the seed resolved');
select is_empty($$select brand_name from public.drugs d where not exists (select 1 from public.drug_ingredients i where i.drug_id = d.id)$$, 'every drug has an ingredient');
select is((select count(*)::int from public.drug_interactions), 177, 'every interaction row of the seed resolved');
select results_eq($$select severity, count(*)::int from pair group by severity order by severity$$, $$values ('HIGH',23),('LOW',30),('MODERATE',124)$$, 'interactions per severity');
select is((select count(*)::int from public.drug_condition_rules), 47, 'every rule of the seed is stored');
select is_empty($$select x from pair where severity = 'HIGH' and (mechanism is null or clinical_management is null)$$, 'high pairs carry mechanism and management');
select is_empty($$select x from pair where source !~ '^DDInter 2\.0 \(CC BY-NC-SA 4\.0\), https://ddinter2\.scbdd\.com/server/interact/[0-9]+/$'$$, 'every pair names its source');
select is_empty($$select source from public.drug_interactions group by source having count(*) > 1$$, 'no source id used twice');
select is((select count(*)::int from public.drugs where registration_number is not null), 0, 'registration numbers stay empty until verified');
select results_eq($$select severity from pair where 'warfarin' in (x,y) and 'acetylsalicylic acid' in (x,y)$$, array['HIGH'], 'warfarin with aspirin is high');
select results_eq($$select severity from pair where 'glimepiride' in (x,y) and 'metformin' in (x,y)$$, array['MODERATE'], 'glimepiride with metformin is moderate');
select results_eq($$select severity from pair where 'loratadine' in (x,y) and 'clarithromycin' in (x,y)$$, array['LOW'], 'loratadine with clarithromycin is low');
select is_empty($$select x from pair where 'ibuprofen' in (x,y) and 'paracetamol' in (x,y)$$, 'a pair without data has no row');
select results_eq($$select icd10_prefix from public.drug_condition_rules where atc_prefix = 'M01A' and severity = 'HIGH' order by 1$$, array['J45','K25','K26','K27','K28','N18'], 'NSAID group rules');
select is((select count(*)::int from public.active_ingredients where atc_code like 'M01A%' and name in ('ibuprofen','diclofenac','meloxicam')), 3, 'the NSAID prefix covers the seeded NSAIDs');
select ok(exists(select 1 from public.active_ingredients where atc_code like 'C10AA%'), 'the statin prefix covers seeded ingredients');

select throws_ok($$insert into public.drug_interactions (ingredient_a_id, ingredient_b_id, severity, source) select greatest(a.id,b.id), least(a.id,b.id), 'LOW', 's' from public.active_ingredients a, public.active_ingredients b where a.name='codeine' and b.name='morphine'$$, '23514', null, 'pairs are stored in one order');
select throws_ok($$insert into public.drug_interactions (ingredient_a_id, ingredient_b_id, severity, source) select ingredient_a_id, ingredient_b_id, 'LOW', 's' from public.drug_interactions limit 1$$, '23505', null, 'a pair is stored once');
select throws_ok($$insert into public.drug_condition_rules (icd10_prefix, severity, note, source) values ('K25','HIGH','n','s')$$, '23514', null, 'a rule needs an ingredient or a group');
select throws_ok($$insert into public.drug_condition_rules (ingredient_id, atc_prefix, icd10_prefix, severity, note, source) select id, 'M01A', 'K25', 'HIGH', 'n', 's' from public.active_ingredients limit 1$$, '23514', null, 'a rule cannot have both');
select throws_ok($$insert into public.drug_condition_rules (atc_prefix, icd10_prefix, severity, note, source) values ('M01A','K25','LOW','n','s')$$, '23505', null, 'a rule is stored once');
select throws_ok($$insert into public.drug_condition_rules (atc_prefix, icd10_prefix, severity, note, source) values ('M01A','%','LOW','n','s')$$, '23514', null, 'a rule prefix must look like an ICD-10 code');

insert into public.drugs (id, brand_name, dosage_form, strength, unit, route, is_active) values
('d0000000-0000-0000-0000-000000000001','Thuốc Ngừng Bán','viên nén','1 mg','viên','uống',false),
('d0000000-0000-0000-0000-000000000002','Thuốc Đặc 100%','viên nén','2 mg','viên','uống',true);
insert into public.drugs (brand_name, dosage_form, strength, unit, route)
select 'Hangloat '||g, 'viên nén', '1 mg', 'viên', 'uống' from generate_series(1,60) g;

select results_eq($$select (p.prosecdef::text||':'||has_function_privilege('anon',p.oid,'execute')::text||':'||has_function_privilege('authenticated',p.oid,'execute')::text||':'||has_function_privilege('service_role',p.oid,'execute')::text) collate "default" from pg_proc p where p.proname='search_drugs' and p.pronamespace='public'::regnamespace$$, array['true:false:true:false'], 'search function is security definer, only authenticated executes');
select is_empty($$select t, r from unnest(array['drugs','drug_ingredients','drug_interactions','drug_condition_rules']) t, unnest(array['anon','service_role']) r where has_table_privilege(r, 'public.'||t, 'select,insert,update,delete')$$, 'anon and service_role have no table privileges');

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select results_eq($$select brand_name from public.search_drugs('panadol') order by 1$$, array['Panadol','Panadol Extra'], 'search by brand name');
select results_eq($$select brand_name from public.search_drugs('PARACETAMOL') order by 1$$, array['Efferalgan','Panadol','Panadol Extra','Ultracet'], 'search by ingredient');
select results_eq($$select ingredients from public.search_drugs('augmentin')$$, $$values (array['amoxicillin','clavulanic acid'])$$, 'all ingredients are returned');
select is((select brand_name from public.search_drugs('amoxicillin') limit 1), 'Amoxicillin', 'brand match comes before ingredient match');
select results_eq($$select strength from public.search_drugs('thuoc dac')$$, array['2 mg'], 'unaccented query');
select results_eq($$select strength from public.search_drugs('THUỐC  ĐẶC')$$, array['2 mg'], 'accented uppercase query with extra spaces');
select results_eq($$select brand_name from public.search_drugs('100%')$$, array['Thuốc Đặc 100%'], 'percent is literal');
select is_empty($$select * from public.search_drugs('ngung ban')$$, 'inactive drug is hidden');
select is_empty($$select * from public.search_drugs('  ')$$, 'blank query returns nothing');
select is_empty($$select * from public.search_drugs(null)$$, 'null query returns nothing');
select results_eq($$select (select count(*)::int from public.search_drugs('hangloat', 1000)), (select count(*)::int from public.search_drugs('hangloat', 0)), (select count(*)::int from public.search_drugs('hangloat', null))$$, $$values (50, 1, 20)$$, 'limit is bounded');
select throws_ok($$insert into public.drugs (brand_name, dosage_form, strength, unit, route) values ('x','x','x','x','x')$$, '42501', null, 'doctor cannot insert a drug');
select throws_ok($$insert into public.drug_condition_rules (atc_prefix, icd10_prefix, severity, note, source) values ('M01A','K29','LOW','n','s')$$, '42501', null, 'doctor cannot insert a rule');
select is_empty($$update public.drug_interactions set severity = 'LOW' returning id$$, 'doctor cannot change a severity');
select is_empty($$delete from public.drug_ingredients returning drug_id$$, 'doctor cannot delete ingredients of a drug');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
select is_empty($$select * from public.search_drugs('panadol')$$, 'null user_role search returns nothing');
select is((select count(*)::int from public.drugs) + (select count(*)::int from public.drug_ingredients) + (select count(*)::int from public.drug_interactions) + (select count(*)::int from public.drug_condition_rules), 0, 'null user_role reads no rows');

reset role;
set local role anon;
select throws_ok($$select * from public.search_drugs('panadol')$$, '42501', null, 'anon cannot call search');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select lives_ok($$update public.drugs set is_active = false where brand_name = 'Zocor'$$, 'admin updates a drug');

select * from finish();
rollback;
