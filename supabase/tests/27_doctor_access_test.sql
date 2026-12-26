begin;
create extension if not exists pgtap with schema extensions;
select plan(33);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('33333333-3333-3333-3333-333333333333','r@test.local','{}','{"app_role":"receptionist","full_name":"Le Tan R"}'),
('44444444-4444-4444-4444-444444444444','doctor@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D1"}'),
('99999999-9999-9999-9999-999999999999','doctor2@test.local','{}','{"app_role":"doctor","full_name":"Bac Si D2"}'),
('55555555-5555-5555-5555-555555555555','e@test.local','{}','{"app_role":"admin","full_name":"Quan Tri E"}');
insert into public.doctors (id, user_id, specialty_id, license_number, is_active) values
('77777777-7777-7777-7777-777777777777','44444444-4444-4444-4444-444444444444',(select id from public.specialties where code='NOIKHOA'),'LIC-DA-D1',false),
('88888888-8888-8888-8888-888888888888','99999999-9999-9999-9999-999999999999',(select id from public.specialties where code='NHI'),'LIC-DA-D2',true);
insert into public.doctor_schedules (doctor_id, day_of_week, start_time, end_time, slot_duration_minutes, max_patients_per_slot)
select '77777777-7777-7777-7777-777777777777', d, '08:00', '12:00', 30, 5 from generate_series(0,6) d;
insert into public.icd10_codes (code, name_vi, allow_primary_diagnosis, is_active) values ('T27A','Benh chinh',true,true);
insert into public.family_profiles (id, owner_user_id, full_name, date_of_birth, gender, relationship, phone) values
('fa111111-1111-1111-1111-111111111111',null,'Khach Mot','1985-05-05','MALE','other','0900000001');
insert into public.appointments (id, booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status, queue_number) values
('aa000000-0000-0000-0000-000000000001','DA000001','fa111111-1111-1111-1111-111111111111','77777777-7777-7777-7777-777777777777',(now() at time zone 'Asia/Ho_Chi_Minh')::date,'08:00','08:30','CHECKED_IN',1);

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select is(private.current_doctor_id(), '77777777-7777-7777-7777-777777777777'::uuid, 'paused: doctor still resolves to the doctor row');
select results_eq($$select booking_code from public.appointments_for_doctor$$, array['DA000001'], 'paused: queue is readable');
select lives_ok($$select public.call_patient('aa000000-0000-0000-0000-000000000001')$$, 'paused: calls the waiting patient');
select lives_ok($$select public.get_encounter('aa000000-0000-0000-0000-000000000001')$$, 'paused: opens the encounter');
select lives_ok($$select public.get_patient_ehr('fa111111-1111-1111-1111-111111111111')$$, 'paused: reads the summary');
select set_config('test.lab', (public.order_lab_tests('aa000000-0000-0000-0000-000000000001', array[(select id from public.lab_test_catalog where code='GLU')]))[1]::text, true);
select lives_ok($$select public.cancel_lab_order(current_setting('test.lab')::uuid, 'khong lam')$$, 'paused: manages lab orders');
select lives_ok($$select public.call_patient('aa000000-0000-0000-0000-000000000001')$$, 'paused: calls the patient back');
select lives_ok($$select public.save_diagnosis('aa000000-0000-0000-0000-000000000001', p_icd10_code => 'T27A')$$, 'paused: saves the diagnosis');
select lives_ok($$select public.sign_encounter('aa000000-0000-0000-0000-000000000001')$$, 'paused: signs the visit');
select is((select status::text from public.appointments_for_doctor where booking_code='DA000001'), 'COMPLETED', 'paused: visit is completed');

set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select throws_ok($$select public.book_appointment('fa111111-1111-1111-1111-111111111111','77777777-7777-7777-7777-777777777777',(now() at time zone 'Asia/Ho_Chi_Minh')::date + 1,'09:00')$$, 'P0001', 'DOCTOR_INACTIVE', 'paused: new bookings are refused');
reset role;

create function pg_temp.signed(p_ago interval) returns void language plpgsql as $f$
begin
  alter table public.medical_records disable trigger medical_records_guard_signed;
  update public.medical_records set signed_at = now() - p_ago where appointment_id = 'aa000000-0000-0000-0000-000000000001';
  alter table public.medical_records enable trigger medical_records_guard_signed;
  update public.appointments set completed_at = now() - p_ago where id = 'aa000000-0000-0000-0000-000000000001';
end $f$;
create function pg_temp.allergies() returns int language sql security definer as
  'select count(*)::int from public.profile_allergies where deleted_at is null';

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select throws_ok($$select public.record_doctor_allergy('aa000000-0000-0000-0000-000000000001', '  ')$$, 'P0001', 'ALLERGEN_REQUIRED', 'signed: input is still checked');
select lives_ok($$select set_config('test.al', public.record_doctor_allergy('aa000000-0000-0000-0000-000000000001', p_ingredient_id => (select id from public.active_ingredients where name='amoxicillin'), p_reaction => 'Noi me day', p_severity => 'SEVERE')::text, true)$$, 'signed: doctor of the visit records an allergy');
select is(jsonb_array_length(public.check_prescription_safety('aa000000-0000-0000-0000-000000000001', array[(select id from public.drugs where brand_name='Augmentin')])->'warnings') > 0, true, 'signed: the safety check sees the new allergy');
select is(public.get_patient_ehr('fa111111-1111-1111-1111-111111111111')->'health'->'allergies'->0->>'can_delete', 'true', 'signed: own entry is marked deletable');
reset role;
select is((select concat_ws('/', source, severity, reaction, allergen_text, recorded_by) from public.profile_allergies where id = current_setting('test.al')::uuid), 'DOCTOR/SEVERE/Noi me day/amoxicillin/44444444-4444-4444-4444-444444444444', 'signed: entry is stored under the doctor');
select is((select count(*)::int from public.audit_logs where action='CREATE' and entity='profile_allergies' and entity_id=current_setting('test.al') and actor_user_id='44444444-4444-4444-4444-444444444444'), 1, 'signed: entry is logged');

set local role authenticated;
select lives_ok($$select public.delete_doctor_health_entry('ALLERGY', current_setting('test.al')::uuid)$$, 'signed: a mistaken entry can be removed');
select throws_ok(q, 'P0001', 'RECORD_SIGNED', 'signed: still closed: ' || q) from (values
  ($$select public.record_doctor_condition('aa000000-0000-0000-0000-000000000001', 'x')$$),
  ($$select public.save_vital_signs('aa000000-0000-0000-0000-000000000001')$$),
  ($$select public.save_diagnosis('aa000000-0000-0000-0000-000000000001')$$)
) t(q);
set local request.jwt.claims = '{"sub":"99999999-9999-9999-9999-999999999999","role":"authenticated","user_role":"doctor"}';
select throws_ok($$select public.record_doctor_allergy('aa000000-0000-0000-0000-000000000001', 'x')$$, 'P0001', 'NOT_TREATING_DOCTOR', 'signed: other doctor is refused');
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","user_role":"receptionist"}';
select throws_ok($$select public.record_doctor_allergy('aa000000-0000-0000-0000-000000000001', 'x')$$, 'P0001', 'NOT_TREATING_DOCTOR', 'signed: receptionist is refused');
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","user_role":"admin"}';
select throws_ok($$select public.record_doctor_allergy('aa000000-0000-0000-0000-000000000001', 'x')$$, 'P0001', 'NOT_TREATING_DOCTOR', 'signed: admin is refused');
reset role;
set local role anon;
select throws_ok($$select public.record_doctor_allergy('aa000000-0000-0000-0000-000000000001', 'x')$$, '42501', null, 'signed: anonymous is refused');
reset role;

set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","user_role":"doctor"}';
select pg_temp.signed(interval '24 hours');
set local role authenticated;
select throws_ok($$select public.record_doctor_allergy('aa000000-0000-0000-0000-000000000001', 'x')$$, 'P0001', 'RECORD_SIGNED', 'late: closed at 24 hours');
reset role;
select is(pg_temp.allergies(), 0, 'late: nothing is stored');
select pg_temp.signed(interval '23 hours 59 minutes');
set local role authenticated;
select lives_ok($$select public.record_doctor_allergy('aa000000-0000-0000-0000-000000000001', 'x')$$, 'late: open just before 24 hours');
reset role;
select is(pg_temp.allergies(), 1, 'late: entry is stored');

update public.users set is_active = false where id = '44444444-4444-4444-4444-444444444444';
set local role authenticated;
select is(private.current_doctor_id(), null, 'locked: resolves to no doctor');
select throws_ok($$select public.record_doctor_allergy('aa000000-0000-0000-0000-000000000001', 'x')$$, 'P0001', 'NOT_TREATING_DOCTOR', 'locked: cannot record an allergy');
select throws_ok($$select public.get_encounter('aa000000-0000-0000-0000-000000000001')$$, 'P0001', 'NOT_TREATING_DOCTOR', 'locked: cannot open the visit');
select is_empty($$select id from public.appointments_for_doctor$$, 'locked: reads no appointments');
reset role;

select * from finish();
rollback;
