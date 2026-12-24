create type public.lab_status as enum ('ORDERED','COMPLETED','CANCELLED');
create type public.lab_source as enum ('CLINIC_SYSTEM','OCR_UPLOAD');

create table public.lab_test_catalog (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  specimen text,
  metrics_template jsonb not null check (case when jsonb_typeof(metrics_template) = 'array' then jsonb_array_length(metrics_template) > 0 else false end),
  price numeric(12,0) not null check (price >= 0),
  is_active boolean not null default true
);

alter table public.lab_test_catalog enable row level security;
revoke all on public.lab_test_catalog from anon, authenticated, service_role;
grant select, insert, update, delete on public.lab_test_catalog to authenticated;

create policy lab_test_catalog_select on public.lab_test_catalog
  for select to authenticated using ((select private.app_role()) is not null);
create policy lab_test_catalog_admin_insert on public.lab_test_catalog
  for insert to authenticated with check ((select private.app_role()) = 'admin');
create policy lab_test_catalog_admin_update on public.lab_test_catalog
  for update to authenticated using ((select private.app_role()) = 'admin') with check ((select private.app_role()) = 'admin');
create policy lab_test_catalog_admin_delete on public.lab_test_catalog
  for delete to authenticated using ((select private.app_role()) = 'admin');

insert into public.lab_test_catalog (code, name, specimen, price, metrics_template) values
('CBC','Tổng phân tích tế bào máu','Máu toàn phần',60000,'[
  {"code":"WBC","name":"Bạch cầu","unit":"G/L","ref_low":4,"ref_high":10},
  {"code":"RBC","name":"Hồng cầu","unit":"T/L","ref_low":3.8,"ref_high":5.8},
  {"code":"HGB","name":"Hemoglobin","unit":"g/L","ref_low":120,"ref_high":170},
  {"code":"HCT","name":"Hematocrit","unit":"%","ref_low":36,"ref_high":50},
  {"code":"PLT","name":"Tiểu cầu","unit":"G/L","ref_low":150,"ref_high":400}]'),
('GLU','Glucose máu lúc đói','Huyết tương',30000,'[
  {"code":"GLU","name":"Glucose","unit":"mmol/L","ref_low":3.9,"ref_high":6.1}]'),
('HBA1C','HbA1c','Máu toàn phần',120000,'[
  {"code":"HBA1C","name":"HbA1c","unit":"%","ref_low":null,"ref_high":5.6}]'),
('LIPID','Bộ mỡ máu','Huyết thanh',130000,'[
  {"code":"CHOL","name":"Cholesterol toàn phần","unit":"mmol/L","ref_low":null,"ref_high":5.2},
  {"code":"TG","name":"Triglycerid","unit":"mmol/L","ref_low":null,"ref_high":1.7},
  {"code":"HDL","name":"HDL-C","unit":"mmol/L","ref_low":1.0,"ref_high":null},
  {"code":"LDL","name":"LDL-C","unit":"mmol/L","ref_low":null,"ref_high":3.4}]'),
('LIVER','Men gan','Huyết thanh',70000,'[
  {"code":"AST","name":"AST (GOT)","unit":"U/L","ref_low":null,"ref_high":40},
  {"code":"ALT","name":"ALT (GPT)","unit":"U/L","ref_low":null,"ref_high":40},
  {"code":"GGT","name":"GGT","unit":"U/L","ref_low":null,"ref_high":60}]'),
('RENAL','Chức năng thận','Huyết thanh',70000,'[
  {"code":"UREA","name":"Urê","unit":"mmol/L","ref_low":2.5,"ref_high":7.5},
  {"code":"CREA","name":"Creatinin","unit":"µmol/L","ref_low":53,"ref_high":115}]'),
('URIC','Acid uric máu','Huyết thanh',35000,'[
  {"code":"URIC","name":"Acid uric","unit":"µmol/L","ref_low":150,"ref_high":420}]'),
('ELEC','Điện giải đồ','Huyết thanh',60000,'[
  {"code":"NA","name":"Natri","unit":"mmol/L","ref_low":135,"ref_high":145},
  {"code":"K","name":"Kali","unit":"mmol/L","ref_low":3.5,"ref_high":5.0},
  {"code":"CL","name":"Clo","unit":"mmol/L","ref_low":98,"ref_high":106}]'),
('INR','Thời gian prothrombin và INR','Huyết tương citrat',65000,'[
  {"code":"INR","name":"INR","unit":null,"ref_low":0.8,"ref_high":1.2}]'),
('THYROID','Chức năng tuyến giáp','Huyết thanh',220000,'[
  {"code":"TSH","name":"TSH","unit":"mIU/L","ref_low":0.4,"ref_high":4.0},
  {"code":"FT4","name":"FT4","unit":"pmol/L","ref_low":12,"ref_high":22}]'),
('URINE','Tổng phân tích nước tiểu','Nước tiểu',40000,'[
  {"code":"PH","name":"pH","unit":null,"ref_low":5.0,"ref_high":8.0},
  {"code":"SG","name":"Tỷ trọng","unit":null,"ref_low":1.005,"ref_high":1.030},
  {"code":"PRO","name":"Protein","unit":null,"ref_low":null,"ref_high":null},
  {"code":"GLU","name":"Glucose","unit":null,"ref_low":null,"ref_high":null},
  {"code":"LEU","name":"Bạch cầu","unit":null,"ref_low":null,"ref_high":null},
  {"code":"NIT","name":"Nitrit","unit":null,"ref_low":null,"ref_high":null}]'),
('XRCHEST','X-quang ngực thẳng',null,120000,'[
  {"code":"CONCL","name":"Kết luận","unit":null,"ref_low":null,"ref_high":null}]');

create table public.lab_orders_and_results (
  id uuid primary key default gen_random_uuid(),
  medical_record_id uuid references public.medical_records (id),
  profile_id uuid not null references public.family_profiles (id),
  lab_test_id uuid references public.lab_test_catalog (id),
  test_name text not null,
  status public.lab_status not null default 'ORDERED',
  metrics jsonb not null default '[]',
  attachment_path text,
  source_type public.lab_source not null,
  ordered_by uuid references public.users (id),
  performed_at timestamptz,
  cancelled_reason text,
  source_files text[],
  ocr_metadata jsonb,
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default now(),
  constraint lab_orders_cancel_reason check (status <> 'CANCELLED' or cancelled_reason is not null),
  constraint lab_orders_clinic_fields check (source_type <> 'CLINIC_SYSTEM' or (medical_record_id is not null and lab_test_id is not null))
);
create index lab_orders_medical_record_id_idx on public.lab_orders_and_results (medical_record_id);
create index lab_orders_profile_id_idx on public.lab_orders_and_results (profile_id);
create index lab_orders_lab_test_id_idx on public.lab_orders_and_results (lab_test_id);
create index lab_orders_ordered_by_idx on public.lab_orders_and_results (ordered_by);

alter table public.lab_orders_and_results enable row level security;
revoke all on public.lab_orders_and_results from anon, authenticated, service_role;

create function private.guard_signed_lab_order() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ids uuid[];
begin
  if tg_op = 'INSERT' then
    v_ids := array[new.medical_record_id];
  elsif tg_op = 'DELETE' then
    v_ids := array[old.medical_record_id];
  else
    v_ids := array[old.medical_record_id, new.medical_record_id];
  end if;
  if exists (select 1 from public.medical_records m where m.id = any (v_ids) and m.signed_at is not null) then
    raise exception 'RECORD_SIGNED' using errcode = 'P0001';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;
revoke execute on function private.guard_signed_lab_order() from public, anon, authenticated, service_role;

create trigger lab_orders_guard_signed
before insert or update or delete on public.lab_orders_and_results
for each row execute function private.guard_signed_lab_order();

create function private.normalize_lab_metrics(p_metrics jsonb) returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_item jsonb;
  v_result jsonb := '[]';
  v_codes text[] := '{}';
  v_code text;
  v_name text;
  v_text text;
  v_value jsonb;
  v_number numeric;
  v_low numeric;
  v_high numeric;
begin
  if p_metrics is null then
    return v_result;
  end if;
  if jsonb_typeof(p_metrics) <> 'array' then
    raise exception 'METRIC_INVALID' using errcode = 'P0001';
  end if;
  if jsonb_array_length(p_metrics) > 50 then
    raise exception 'METRIC_INVALID' using errcode = 'P0001';
  end if;

  for v_item in select e.item from jsonb_array_elements(p_metrics) with ordinality as e(item, ord) order by e.ord loop
    if jsonb_typeof(v_item) <> 'object' then
      raise exception 'METRIC_INVALID' using errcode = 'P0001';
    end if;
    if exists (
        select 1 from jsonb_each(v_item) f
        where jsonb_typeof(f.value) = 'string' and char_length(f.value #>> '{}') > 200
      )
      or jsonb_typeof(v_item -> 'code') is distinct from 'string'
      or jsonb_typeof(v_item -> 'name') is distinct from 'string'
      or coalesce(jsonb_typeof(v_item -> 'value'), 'null') not in ('number','string','null')
      or coalesce(jsonb_typeof(v_item -> 'unit'), 'null') not in ('string','null')
      or coalesce(jsonb_typeof(v_item -> 'ref_text'), 'null') not in ('string','null')
      or coalesce(jsonb_typeof(v_item -> 'ref_low'), 'null') not in ('number','null')
      or coalesce(jsonb_typeof(v_item -> 'ref_high'), 'null') not in ('number','null') then
      raise exception 'METRIC_INVALID' using errcode = 'P0001';
    end if;

    v_code := regexp_replace(v_item ->> 'code', '^\s+|\s+$', '', 'g');
    v_name := regexp_replace(v_item ->> 'name', '^\s+|\s+$', '', 'g');
    v_low := (v_item ->> 'ref_low')::numeric;
    v_high := (v_item ->> 'ref_high')::numeric;
    if v_code = '' or v_name = '' or v_code = any (v_codes) or v_low > v_high then
      raise exception 'METRIC_INVALID' using errcode = 'P0001';
    end if;
    v_codes := v_codes || v_code;

    v_text := nullif(regexp_replace(v_item ->> 'value', '^\s+|\s+$', '', 'g'), '');
    continue when v_text is null;
    if jsonb_typeof(v_item -> 'value') = 'number' or v_text ~ '^-?[0-9]+(\.[0-9]+)?$' then
      v_number := v_text::numeric;
      v_value := to_jsonb(v_number);
    else
      v_number := null;
      v_value := to_jsonb(v_text);
    end if;

    v_result := v_result || jsonb_build_object(
      'code', v_code,
      'name', v_name,
      'value', v_value,
      'unit', v_item ->> 'unit',
      'ref_low', v_low,
      'ref_high', v_high,
      'ref_text', v_item ->> 'ref_text',
      'flag', case
        when v_number is null or (v_low is null and v_high is null) then null
        when v_number < v_low then 'LOW'
        when v_number > v_high then 'HIGH'
        else 'NORMAL'
      end
    );
  end loop;
  return v_result;
end;
$$;
revoke execute on function private.normalize_lab_metrics(jsonb) from public, anon, authenticated, service_role;

create function public.order_lab_tests(p_appointment_id uuid, p_lab_test_ids uuid[]) returns uuid[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_record public.medical_records := private.lock_open_encounter(p_appointment_id);
  v_test_id uuid;
  v_id uuid;
  v_ids uuid[] := '{}';
begin
  if coalesce(cardinality(p_lab_test_ids), 0) = 0 then
    raise exception 'LAB_TEST_REQUIRED' using errcode = 'P0001';
  end if;
  if cardinality(p_lab_test_ids) > 20 then
    raise exception 'TOO_MANY_TESTS' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from unnest(p_lab_test_ids) as u(id)
    where not exists (select 1 from public.lab_test_catalog c where c.id = u.id and c.is_active)
  ) then
    raise exception 'LAB_TEST_NOT_FOUND' using errcode = 'P0001';
  end if;
  if (select count(distinct u.id) from unnest(p_lab_test_ids) as u(id)) < cardinality(p_lab_test_ids)
    or exists (
      select 1 from public.lab_orders_and_results o
      where o.medical_record_id = v_record.id and o.status = 'ORDERED' and o.lab_test_id = any (p_lab_test_ids)
    ) then
    raise exception 'LAB_ORDER_DUPLICATE' using errcode = 'P0001';
  end if;

  foreach v_test_id in array p_lab_test_ids loop
    insert into public.lab_orders_and_results (medical_record_id, profile_id, lab_test_id, test_name, source_type, ordered_by)
    select v_record.id, v_record.profile_id, c.id, c.name, 'CLINIC_SYSTEM', auth.uid()
    from public.lab_test_catalog c
    where c.id = v_test_id
    returning id into v_id;
    v_ids := v_ids || v_id;
    perform private.write_audit_log('CREATE', 'lab_orders_and_results', v_id::text, v_record.profile_id);
  end loop;

  if (select a.status from public.appointments a where a.id = p_appointment_id) = 'IN_CONSULTATION' then
    perform private.transition_appointment(p_appointment_id, 'TESTING');
  end if;

  return v_ids;
end;
$$;

create function private.lock_lab_order(p_order_id uuid) returns public.lab_orders_and_results
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_appointment_id uuid;
  v_order public.lab_orders_and_results;
begin
  select m.appointment_id into v_appointment_id
  from public.lab_orders_and_results o
  join public.medical_records m on m.id = o.medical_record_id
  where o.id = p_order_id;
  if not found then
    raise exception 'LAB_ORDER_NOT_FOUND' using errcode = 'P0001';
  end if;

  perform private.lock_open_encounter(v_appointment_id);

  select * into v_order from public.lab_orders_and_results where id = p_order_id for update;
  return v_order;
end;
$$;
revoke execute on function private.lock_lab_order(uuid) from public, anon, authenticated, service_role;

create function public.record_lab_result(
  p_order_id uuid,
  p_metrics jsonb default null,
  p_attachment_path text default null,
  p_performed_at timestamptz default now()
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.lab_orders_and_results := private.lock_lab_order(p_order_id);
  v_metrics jsonb;
  v_prefix text;
  v_file text;
begin
  if v_order.status = 'CANCELLED' then
    raise exception 'INVALID_LAB_STATUS' using errcode = 'P0001';
  end if;

  v_metrics := private.normalize_lab_metrics(p_metrics);

  if p_attachment_path is not null then
    v_prefix := v_order.profile_id::text || '/labs/' || v_order.id::text || '/';
    v_file := substr(p_attachment_path, char_length(v_prefix) + 1);
    if not starts_with(p_attachment_path, v_prefix) or v_file = '' or strpos(v_file, '/') > 0 then
      raise exception 'ATTACHMENT_INVALID' using errcode = 'P0001';
    end if;
    if not exists (select 1 from storage.objects s where s.bucket_id = 'medical-files' and s.name = p_attachment_path) then
      raise exception 'ATTACHMENT_NOT_FOUND' using errcode = 'P0001';
    end if;
  end if;

  if jsonb_array_length(v_metrics) = 0 and p_attachment_path is null then
    raise exception 'RESULT_REQUIRED' using errcode = 'P0001';
  end if;
  if p_performed_at > now() + interval '5 minutes' then
    raise exception 'PERFORMED_AT_IN_FUTURE' using errcode = 'P0001';
  end if;

  update public.lab_orders_and_results
  set status = 'COMPLETED',
      metrics = v_metrics,
      attachment_path = p_attachment_path,
      performed_at = coalesce(p_performed_at, now()),
      updated_at = now()
  where id = v_order.id;

  perform private.write_audit_log('UPDATE', 'lab_orders_and_results', v_order.id::text, v_order.profile_id);
end;
$$;

create function public.cancel_lab_order(p_order_id uuid, p_reason text) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.lab_orders_and_results := private.lock_lab_order(p_order_id);
  v_reason text := nullif(regexp_replace(p_reason, '^\s+|\s+$', '', 'g'), '');
begin
  if v_order.status <> 'ORDERED' then
    raise exception 'INVALID_LAB_STATUS' using errcode = 'P0001';
  end if;
  if v_reason is null then
    raise exception 'CANCEL_REASON_REQUIRED' using errcode = 'P0001';
  end if;
  if char_length(v_reason) > 500 then
    raise exception 'TEXT_TOO_LONG' using errcode = 'P0001';
  end if;

  update public.lab_orders_and_results
  set status = 'CANCELLED', cancelled_reason = v_reason, updated_at = now()
  where id = v_order.id;

  perform private.write_audit_log('STATUS_CHANGE', 'lab_orders_and_results', v_order.id::text, v_order.profile_id, jsonb_build_object('from', v_order.status, 'to', 'CANCELLED'));
end;
$$;

revoke execute on function
  public.order_lab_tests(uuid, uuid[]),
  public.record_lab_result(uuid, jsonb, text, timestamptz),
  public.cancel_lab_order(uuid, text)
from public, anon, service_role;
grant execute on function
  public.order_lab_tests(uuid, uuid[]),
  public.record_lab_result(uuid, jsonb, text, timestamptz),
  public.cancel_lab_order(uuid, text)
to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('medical-files', 'medical-files', false, 10485760, array['application/pdf','image/jpeg','image/png']);

create function private.can_upload_medical_file(p_name text) returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_name is null or p_name !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/labs/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[^/]+$' then
    return false;
  end if;
  return private.app_role() is not distinct from 'doctor' and exists (
    select 1
    from public.lab_orders_and_results o
    join public.medical_records m on m.id = o.medical_record_id
    join public.appointments a on a.id = m.appointment_id
    where o.id = split_part(p_name, '/', 3)::uuid
      and o.profile_id = split_part(p_name, '/', 1)::uuid
      and o.status <> 'CANCELLED'
      and m.signed_at is null
      and a.doctor_id = private.current_doctor_id()
      and a.status in ('IN_CONSULTATION','TESTING')
  );
end;
$$;

create function private.can_read_medical_file(p_name text) returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_name is null or p_name !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/labs/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[^/]+$' then
    return false;
  end if;
  return private.app_role() is not distinct from 'doctor' and exists (
    select 1
    from public.lab_orders_and_results o
    join public.medical_records m on m.id = o.medical_record_id
    where o.id = split_part(p_name, '/', 3)::uuid
      and o.profile_id = split_part(p_name, '/', 1)::uuid
      and m.doctor_id = private.current_doctor_id()
  );
end;
$$;

revoke execute on function private.can_upload_medical_file(text), private.can_read_medical_file(text) from public, anon, service_role;
grant execute on function private.can_upload_medical_file(text), private.can_read_medical_file(text) to authenticated;

create policy medical_files_insert on storage.objects
  for insert to authenticated with check (bucket_id = 'medical-files' and private.can_upload_medical_file(name));
create policy medical_files_select on storage.objects
  for select to authenticated using (bucket_id = 'medical-files' and private.can_read_medical_file(name));

create or replace function public.cancel_appointment(p_id uuid, p_reason text)
returns public.appointments
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role public.app_role := private.app_role();
  v_appt public.appointments;
  v_now_vn timestamp := now() at time zone 'Asia/Ho_Chi_Minh';
  v_appt_at timestamp;
  v_order_id uuid;
begin
  select * into v_appt from public.appointments where id = p_id for update;
  if not found then
    raise exception 'APPOINTMENT_NOT_FOUND' using errcode = 'P0001';
  end if;

  if v_role = 'patient' then
    if not private.is_profile_owner(v_appt.profile_id) then
      raise exception 'NOT_PROFILE_OWNER' using errcode = 'P0001';
    end if;
    if v_appt.status <> 'CONFIRMED' then
      raise exception 'INVALID_TRANSITION' using errcode = 'P0001';
    end if;
    v_appt_at := v_appt.appointment_date + v_appt.slot_start_time;
    if v_appt_at <= v_now_vn + interval '2 hours' then
      raise exception 'CANCEL_TOO_LATE' using errcode = 'P0001';
    end if;
  elsif v_role in ('receptionist','admin') then
    if v_appt.status not in ('CONFIRMED','CHECKED_IN') then
      raise exception 'INVALID_TRANSITION' using errcode = 'P0001';
    end if;
  elsif v_role = 'doctor' then
    if v_appt.doctor_id is distinct from private.current_doctor_id() then
      raise exception 'NOT_TREATING_DOCTOR' using errcode = 'P0001';
    end if;
    if v_appt.status not in ('IN_CONSULTATION','TESTING') then
      raise exception 'INVALID_TRANSITION' using errcode = 'P0001';
    end if;
  else
    raise exception 'NOT_ALLOWED' using errcode = 'P0001';
  end if;

  v_appt := private.transition_appointment(p_id, 'CANCELLED', p_reason);

  if v_role = 'doctor' then
    for v_order_id in
      update public.lab_orders_and_results o
      set status = 'CANCELLED', cancelled_reason = p_reason, updated_at = now()
      from public.medical_records m
      where m.appointment_id = p_id and o.medical_record_id = m.id and o.status = 'ORDERED'
      returning o.id
    loop
      perform private.write_audit_log('STATUS_CHANGE', 'lab_orders_and_results', v_order_id::text, v_appt.profile_id, jsonb_build_object('from', 'ORDERED', 'to', 'CANCELLED'));
    end loop;
  end if;

  return v_appt;
end;
$$;

create or replace function public.get_encounter(p_appointment_id uuid) returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_appt public.appointments;
  v_record public.medical_records;
  v_weight numeric;
  v_height numeric;
begin
  select * into v_appt from public.appointments where id = p_appointment_id;
  if not found then
    raise exception 'APPOINTMENT_NOT_FOUND' using errcode = 'P0001';
  end if;
  if private.app_role() is distinct from 'doctor' or v_appt.doctor_id is distinct from private.current_doctor_id() then
    raise exception 'NOT_TREATING_DOCTOR' using errcode = 'P0001';
  end if;
  select * into v_record from public.medical_records where appointment_id = p_appointment_id;
  if not found then
    raise exception 'ENCOUNTER_NOT_FOUND' using errcode = 'P0001';
  end if;

  perform private.write_audit_log('READ', 'medical_records', v_record.id::text, v_record.profile_id);

  v_weight := (v_record.vital_signs ->> 'weight_kg')::numeric;
  v_height := (v_record.vital_signs ->> 'height_cm')::numeric / 100;

  return jsonb_build_object(
    'appointment', jsonb_build_object(
      'id', v_appt.id,
      'booking_code', v_appt.booking_code,
      'status', v_appt.status,
      'appointment_date', v_appt.appointment_date,
      'slot_start_time', v_appt.slot_start_time,
      'queue_number', v_appt.queue_number,
      'symptoms_note', v_appt.symptoms_note
    ),
    'profile', (
      select jsonb_build_object('id', f.id, 'full_name', f.full_name, 'date_of_birth', f.date_of_birth, 'gender', f.gender)
      from public.family_profiles f
      where f.id = v_record.profile_id
    ),
    'record', jsonb_build_object(
      'id', v_record.id,
      'vital_signs', v_record.vital_signs,
      'bmi', round(v_weight / (v_height * v_height), 1),
      'subjective_symptoms', v_record.subjective_symptoms,
      'objective_findings', v_record.objective_findings,
      'icd10_code', v_record.icd10_code,
      'icd10_name', (select i.name_vi from public.icd10_codes i where i.code = v_record.icd10_code),
      'secondary_icd10', (
        select coalesce(jsonb_agg(jsonb_build_object('code', i.code, 'name_vi', i.name_vi) order by u.ord), '[]'::jsonb)
        from unnest(v_record.secondary_icd10_codes) with ordinality as u(code, ord)
        join public.icd10_codes i on i.code = u.code
      ),
      'diagnosis_text', v_record.diagnosis_text,
      'doctor_advice', v_record.doctor_advice,
      're_exam_date', v_record.re_exam_date,
      'signed_at', v_record.signed_at
    ),
    'lab_orders', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', o.id,
        'lab_test_id', o.lab_test_id,
        'test_code', c.code,
        'test_name', o.test_name,
        'specimen', c.specimen,
        'metrics_template', c.metrics_template,
        'status', o.status,
        'metrics', o.metrics,
        'attachment_path', o.attachment_path,
        'performed_at', o.performed_at,
        'cancelled_reason', o.cancelled_reason
      ) order by o.created_at, o.id), '[]'::jsonb)
      from public.lab_orders_and_results o
      left join public.lab_test_catalog c on c.id = o.lab_test_id
      where o.medical_record_id = v_record.id
    )
  );
end;
$$;
