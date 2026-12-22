begin;
create extension if not exists pgtap with schema extensions;
select plan(2);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('44444444-4444-4444-4444-444444444444','doctor@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D"}'),
('55555555-5555-5555-5555-555555555555','e@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E"}');

insert into public.doctors (id, user_id, specialty_id, license_number, is_active) values
('77777777-7777-7777-7777-777777777777','44444444-4444-4444-4444-444444444444',(select id from public.specialties where code='NOIKHOA'),'LIC-GUARD-01',true);

select set_config('test.a_self',(select id::text from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111' and relationship='self'),true);
select set_config('test.dow1',(extract(dow from (now() at time zone 'Asia/Ho_Chi_Minh')::date + 1))::int::text,true);

set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select public.save_doctor_schedule('77777777-7777-7777-7777-777777777777',current_setting('test.dow1')::smallint,'08:00','12:00',30::smallint,1::smallint);
update public.users set is_active = false where id = '44444444-4444-4444-4444-444444444444';
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select throws_ok(
  $$select public.book_appointment((select current_setting('test.a_self'))::uuid,'77777777-7777-7777-7777-777777777777',(now() at time zone 'Asia/Ho_Chi_Minh')::date + 1,'08:00'::time)$$,
  'P0001','DOCTOR_INACTIVE','doctor_account_guard: khoa tai khoan bac si thi khong dat duoc lich du doctors.is_active con true'
);
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
update public.users set is_active = true where id = '44444444-4444-4444-4444-444444444444';
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select lives_ok(
  $$select public.book_appointment((select current_setting('test.a_self'))::uuid,'77777777-7777-7777-7777-777777777777',(now() at time zone 'Asia/Ho_Chi_Minh')::date + 1,'08:00'::time)$$,
  'doctor_account_guard: mo khoa tai khoan bac si thi dat lai duoc'
);
reset role;

select * from finish();
rollback;
