begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111','a@test.local','{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"FEMALE","consent_health_data":true,"policy_version":"2026-12"}','{}'),
('33333333-3333-3333-3333-333333333333','r@test.local','{}','{"app_role":"receptionist","full_name":"Le Tan R"}'),
('44444444-4444-4444-4444-444444444444','doctor@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D"}'),
('55555555-5555-5555-5555-555555555555','e@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E"}');

insert into public.doctors (id, user_id, specialty_id, license_number, degree, experience_years, room_number, consultation_fee, bio, is_active) values
('77777777-7777-7777-7777-777777777777','44444444-4444-4444-4444-444444444444',(select id from public.specialties where code='NOIKHOA'),'LIC-READ-01','Thac si',5,'P101',200000,'Chuyen noi khoa',true);

select set_config('test.a_self',(select id::text from public.family_profiles where owner_user_id='11111111-1111-1111-1111-111111111111' and relationship='self'),true);

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select results_eq($$select full_name from public.doctors_directory where id='77777777-7777-7777-7777-777777777777'$$,array['Bac Si D'],'everyone_reads: patient sees doctor full_name');
select results_eq($$select specialty_name from public.doctors_directory where id='77777777-7777-7777-7777-777777777777'$$,array['Nội khoa'],'everyone_reads: patient sees specialty_name');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select ok((select count(*) from public.doctors_directory) = 1,'everyone_reads: receptionist sees the doctor row');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select ok((select count(*) from public.doctors_directory) = 1,'everyone_reads: doctor sees the doctor row');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
select is_empty($$select * from public.doctors_directory$$,'null user_role reads no doctors_directory rows');
reset role;

reset role;
set local role anon;
select throws_ok($$select * from public.doctors_directory$$,'42501',null,'anon_cannot_read: doctors_directory has no anon grant');
reset role;

select hasnt_column('public','doctors_directory','license_number','doctors_directory_hides_license_number');

set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select set_config('test.sched',(select public.save_doctor_schedule('77777777-7777-7777-7777-777777777777',extract(dow from current_date+1)::smallint,'08:00','12:00',30::smallint,1::smallint))::text,true);
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
select throws_ok(
  format($$select public.book_appointment(%L,%L,current_date+1,'08:00'::time,%L)$$, current_setting('test.a_self'), '77777777-7777-7777-7777-777777777777', repeat('a',501)),
  'P0001','SYMPTOMS_NOTE_TOO_LONG','symptoms_note_limit: 501 characters rejected'
);
select lives_ok(
  format($$select public.book_appointment(%L,%L,current_date+1,'08:00'::time,%L)$$, current_setting('test.a_self'), '77777777-7777-7777-7777-777777777777', repeat('a',500)),
  'symptoms_note_limit: 500 characters accepted'
);
reset role;

select is((select char_length(symptoms_note) from public.appointments where doctor_id='77777777-7777-7777-7777-777777777777' and status='CONFIRMED'),500,'symptoms_note_limit: stored note is 500 characters');

select * from finish();
rollback;
