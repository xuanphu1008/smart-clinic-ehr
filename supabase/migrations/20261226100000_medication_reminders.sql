create extension if not exists pg_cron with schema pg_catalog;

alter type public.notification_kind add value 'MEDICATION_MISSED';

create function private.item_end_date(p_start date, p_days int, p_slots time[], p_from timestamptz) returns date
language sql
stable
security definer
set search_path = ''
as $$
  select p_start + p_days - 1
    + coalesce(bool_or((p_start + t.slot) at time zone 'Asia/Ho_Chi_Minh' <= p_from), false)::int
  from unnest(p_slots) as t(slot);
$$;

create or replace function private.generate_medication_logs(p_prescription_id uuid) returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count int;
begin
  insert into public.medication_logs (prescription_item_id, profile_id, scheduled_at)
  select i.id, p.profile_id, (p.start_date + d.day + t.slot) at time zone 'Asia/Ho_Chi_Minh'
  from public.prescriptions p
  join public.prescription_items i on i.prescription_id = p.id
  cross join lateral unnest(i.time_slots) as t(slot)
  cross join lateral (
    select ((p.start_date + t.slot) at time zone 'Asia/Ho_Chi_Minh' <= now())::int as day
  ) as first
  cross join lateral generate_series(first.day, first.day + i.duration_days - 1) as d(day)
  where p.id = p_prescription_id;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

create or replace function private.issue_prescription(p_prescription_id uuid, p_record_id uuid, p_override_reason text, p_high_signature text) returns public.warning_severity
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile_id uuid;
  v_result jsonb;
  v_max public.warning_severity;
  v_reason text := nullif(regexp_replace(p_override_reason, '^\s+|\s+$', '', 'g'), '');
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  select p.profile_id into v_profile_id from public.prescriptions p where p.id = p_prescription_id;

  if exists (
    select 1 from public.prescription_items i
    join public.drugs d on d.id = i.drug_id
    where i.prescription_id = p_prescription_id and not d.is_active
  ) then
    raise exception 'DRUG_INACTIVE' using errcode = 'P0001';
  end if;

  v_result := private.evaluate_prescription_safety(
    v_profile_id,
    array(select i.drug_id from public.prescription_items i where i.prescription_id = p_prescription_id),
    p_record_id
  );
  v_max := (v_result ->> 'max_severity')::public.warning_severity;

  if v_max is not distinct from 'HIGH' then
    if v_reason is null then
      raise exception 'OVERRIDE_REASON_REQUIRED' using errcode = 'P0001';
    end if;
    if char_length(v_reason) > 500 then
      raise exception 'TEXT_TOO_LONG' using errcode = 'P0001';
    end if;
    if p_high_signature is distinct from v_result ->> 'high_signature' then
      raise exception 'SAFETY_WARNINGS_CHANGED' using errcode = 'P0001';
    end if;
  else
    v_reason := null;
  end if;

  update public.prescriptions
  set status = 'ACTIVE',
      signed_at = now(),
      start_date = v_today,
      end_date = (
        select max(private.item_end_date(v_today, i.duration_days, i.time_slots, now()))
        from public.prescription_items i
        where i.prescription_id = p_prescription_id
      ),
      safety_check_result = v_result,
      max_warning_severity = v_max,
      override_warning_reason = v_reason,
      updated_at = now()
  where id = p_prescription_id;

  perform private.generate_medication_logs(p_prescription_id);
  perform private.write_audit_log('SIGN', 'prescriptions', p_prescription_id::text, v_profile_id);
  return v_max;
end;
$$;

create or replace function private.build_current_medications(p_profile_id uuid) returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'drug_name', i.drug_name_raw,
    'dose_quantity', i.dose_quantity,
    'dose_unit', i.dose_unit,
    'dosage_per_time', i.dosage_per_time,
    'time_slots', array(select left(t.slot::text, 5) from unnest(i.time_slots) with ordinality as t(slot, ord) order by t.ord),
    'meal_relation', i.meal_relation,
    'start_date', p.start_date,
    'end_date', e.end_date,
    'doctor_name', u.full_name,
    'source_type', p.source_type
  ) order by p.signed_at desc nulls last, p.id, i.position), '[]'::jsonb)
  from public.prescriptions p
  join public.prescription_items i on i.prescription_id = p.id
  cross join lateral (
    select least(private.item_end_date(p.start_date, i.duration_days, i.time_slots, p.signed_at), p.end_date) as end_date
  ) e
  left join public.doctors d on d.id = p.doctor_id
  left join public.users u on u.id = d.user_id
  where p.profile_id = p_profile_id
    and p.status = 'ACTIVE'
    and e.end_date >= (now() at time zone 'Asia/Ho_Chi_Minh')::date;
$$;

create function private.dose_accepts(p_from public.medication_status, p_to public.medication_status, p_scheduled_at timestamptz) returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case p_from
    when 'PENDING' then p_to in ('TAKEN','SKIPPED')
      and (p_scheduled_at at time zone 'Asia/Ho_Chi_Minh')::date <= (now() at time zone 'Asia/Ho_Chi_Minh')::date
    when 'MISSED' then p_to = 'TAKEN' and p_scheduled_at >= now() - interval '12 hours'
    else false
  end;
$$;

create function public.get_reminder_schedule(p_profile_ids uuid[]) returns table (profile_id uuid, scheduled_at timestamptz, dose_ids uuid[])
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ids uuid[] := array(
    select distinct u.id from unnest(p_profile_ids) as u(id) where private.can_view_profile(u.id)
  );
  v_id uuid;
begin
  foreach v_id in array v_ids loop
    perform private.write_audit_log('READ', 'medication_schedule', v_id::text, v_id);
  end loop;

  return query
  select l.profile_id, l.scheduled_at, array_agg(l.id order by l.id)
  from public.medication_logs l
  where l.profile_id = any (v_ids)
    and l.status = 'PENDING'
    and l.scheduled_at > now() - interval '60 minutes'
  group by l.profile_id, l.scheduled_at
  order by l.scheduled_at, l.profile_id
  limit 60;
end;
$$;

create function public.get_medication_day(p_profile_id uuid, p_date date) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if private.can_view_profile(p_profile_id) is not true then
    raise exception 'PROFILE_NOT_FOUND' using errcode = 'P0001';
  end if;

  perform private.write_audit_log('READ', 'medication_logs', p_profile_id::text, p_profile_id);

  return jsonb_build_object(
    'has_member', exists (
      select 1 from public.profile_members m
      join public.users u on u.id = m.user_id
      where m.profile_id = p_profile_id and m.status = 'ACTIVE' and u.is_active
    ),
    'doses', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', l.id,
        'time', to_char(l.scheduled_at at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI'),
        'status', l.status,
        'drug_name', i.drug_name_raw,
        'dose_quantity', i.dose_quantity,
        'dose_unit', i.dose_unit,
        'dosage_per_time', i.dosage_per_time,
        'meal_relation', i.meal_relation,
        'notes', i.notes,
        'can_take', private.dose_accepts(l.status, 'TAKEN', l.scheduled_at),
        'can_skip', private.dose_accepts(l.status, 'SKIPPED', l.scheduled_at)
      ) order by l.scheduled_at, p.signed_at, p.id, i.position), '[]'::jsonb)
      from public.medication_logs l
      join public.prescription_items i on i.id = l.prescription_item_id
      join public.prescriptions p on p.id = i.prescription_id
      where l.profile_id = p_profile_id
        and l.status <> 'CANCELLED'
        and l.scheduled_at >= p_date::timestamp at time zone 'Asia/Ho_Chi_Minh'
        and l.scheduled_at < (p_date + 1)::timestamp at time zone 'Asia/Ho_Chi_Minh'
    )
  );
end;
$$;

create function public.confirm_medication(p_dose_ids uuid[], p_status public.medication_status) returns table (id uuid, status public.medication_status)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_changed record;
begin
  if p_status is null or p_status not in ('TAKEN','SKIPPED')
    or p_dose_ids is null or cardinality(p_dose_ids) not between 1 and 200 then
    raise exception 'DOSE_INVALID' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from unnest(p_dose_ids) as u(dose_id)
    left join public.medication_logs l on l.id = u.dose_id
    where l.id is null or private.can_view_profile(l.profile_id) is not true
  ) then
    raise exception 'DOSE_NOT_FOUND' using errcode = 'P0001';
  end if;

  for v_changed in
    with changed as (
      update public.medication_logs l
      set status = p_status,
          taken_at = case when p_status = 'TAKEN' then now() end,
          confirmed_by = auth.uid(),
          status_changed_at = now()
      where l.id = any (p_dose_ids) and private.dose_accepts(l.status, p_status, l.scheduled_at)
      returning l.profile_id
    )
    select c.profile_id, count(*)::int as doses from changed c group by c.profile_id
  loop
    perform private.write_audit_log('STATUS_CHANGE', 'medication_logs', v_changed.profile_id::text, v_changed.profile_id,
      jsonb_build_object('doses', v_changed.doses));
  end loop;

  return query
  select l.id, l.status from public.medication_logs l where l.id = any (p_dose_ids) order by l.scheduled_at, l.id;
end;
$$;

create function public.get_adherence(p_profile_id uuid, p_from date, p_to date, p_bucket text) returns table (bucket_start date, taken int, skipped int, missed int)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (private.can_view_profile(p_profile_id) is true or private.is_treating_doctor(p_profile_id)) then
    raise exception 'PROFILE_NOT_FOUND' using errcode = 'P0001';
  end if;
  if p_bucket is null or p_bucket not in ('week','month') or p_from is null or p_to is null or p_to - p_from not between 0 and 366
    or (private.can_view_profile(p_profile_id) is not true and p_from < (now() at time zone 'Asia/Ho_Chi_Minh')::date - 29) then
    raise exception 'RANGE_INVALID' using errcode = 'P0001';
  end if;

  perform private.write_audit_log('READ', 'medication_adherence', p_profile_id::text, p_profile_id);

  return query
  select date_trunc(p_bucket, l.scheduled_at at time zone 'Asia/Ho_Chi_Minh')::date,
    (count(*) filter (where l.status = 'TAKEN'))::int,
    (count(*) filter (where l.status = 'SKIPPED'))::int,
    (count(*) filter (where l.status = 'MISSED'))::int
  from public.medication_logs l
  where l.profile_id = p_profile_id
    and l.status in ('TAKEN','SKIPPED','MISSED')
    and l.scheduled_at >= p_from::timestamp at time zone 'Asia/Ho_Chi_Minh'
    and l.scheduled_at < (p_to + 1)::timestamp at time zone 'Asia/Ho_Chi_Minh'
  group by 1
  order by 1;
end;
$$;

create function private.mark_missed_doses() returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count int;
begin
  with changed as (
    update public.medication_logs l
    set status = 'MISSED', status_changed_at = now()
    where l.status = 'PENDING' and l.scheduled_at <= now() - interval '60 minutes'
    returning l.profile_id, l.scheduled_at
  ),
  notified as (
    insert into public.notification_outbox (profile_id, kind, payload)
    select c.profile_id, 'MEDICATION_MISSED', jsonb_build_object('profile_id', c.profile_id, 'scheduled_at', c.scheduled_at)
    from (select distinct profile_id, scheduled_at from changed) c
    join public.family_profiles f on f.id = c.profile_id and f.deleted_at is null
    where exists (
      select 1 from public.profile_members m where m.profile_id = c.profile_id and m.status = 'ACTIVE'
    )
  )
  select count(*) into v_count from changed;
  return v_count;
end;
$$;

revoke execute on function
  private.item_end_date(date, int, time[], timestamptz),
  private.dose_accepts(public.medication_status, public.medication_status, timestamptz),
  private.mark_missed_doses(),
  public.get_reminder_schedule(uuid[]),
  public.get_medication_day(uuid, date),
  public.confirm_medication(uuid[], public.medication_status),
  public.get_adherence(uuid, date, date, text)
from public, anon, authenticated, service_role;
grant execute on function
  public.get_reminder_schedule(uuid[]),
  public.get_medication_day(uuid, date),
  public.confirm_medication(uuid[], public.medication_status),
  public.get_adherence(uuid, date, date, text)
to authenticated;

alter policy notification_outbox_select_admin on public.notification_outbox
  using ((select private.app_role()) = 'admin' and kind::text <> 'MEDICATION_MISSED');

select cron.schedule('mark-missed-doses', '*/15 * * * *', 'select private.mark_missed_doses()');
select cron.schedule('mark-no-shows', '5 17 * * *', 'select public.mark_no_shows()');
