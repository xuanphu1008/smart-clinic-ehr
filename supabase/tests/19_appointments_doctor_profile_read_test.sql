begin;
create extension if not exists pgtap with schema extensions;
select plan(3);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('44444444-4444-4444-4444-444444444444','doctor@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D1"}'),
('99999999-9999-9999-9999-999999999999','doctor2@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D2"}');

insert into public.doctors (id, user_id, specialty_id, license_number, is_active) values
('77777777-7777-7777-7777-777777777777','44444444-4444-4444-4444-444444444444',(select id from public.specialties where code='NOIKHOA'),'LIC-READ-01',true),
('88888888-8888-8888-8888-888888888888','99999999-9999-9999-9999-999999999999',(select id from public.specialties where code='NHI'),'LIC-READ-02',true);

select set_config('test.a_self',(select id::text from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111' and relationship='self'),true);

insert into public.appointments (id, booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status, queue_number) values
('a1111111-1111-1111-1111-111111111111','BK-R001',current_setting('test.a_self')::uuid,'77777777-7777-7777-7777-777777777777',current_date,'08:00','08:30','CHECKED_IN',1);

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select is((select full_name from public.family_profiles where id=current_setting('test.a_self')::uuid),'Nguoi Dung A','doctor_reads_treated_profile: bac si dang dieu tri doc duoc ten ho so');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"99999999-9999-9999-9999-999999999999","role":"authenticated","user_role":"doctor"}';
select ok((select count(*) from public.family_profiles where id=current_setting('test.a_self')::uuid)=0,'doctor_denied_untreated_profile: bac si khac khong doc duoc ho so');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
update public.family_profiles set full_name='Hack' where id=current_setting('test.a_self')::uuid;
reset role;
select is((select full_name from public.family_profiles where id=current_setting('test.a_self')::uuid),'Nguoi Dung A','doctor_still_cannot_write: update cua bac si dang dieu tri khong doi duoc full_name (0 dong khop RLS)');

select * from finish();
rollback;
