create or replace function private.guard_user_columns() returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.full_name is distinct from old.full_name and char_length(new.full_name) > 200 then
    raise exception 'FULL_NAME_TOO_LONG' using errcode = 'P0001';
  end if;
  if current_user = 'authenticated' then
    if (new.role, new.is_active, new.email) is distinct from (old.role, old.is_active, old.email)
      and private.app_role() is distinct from 'admin' then
      raise exception 'FORBIDDEN_COLUMN' using errcode = 'P0001';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.save_profile_allergy(
  p_profile_id uuid,
  p_allergen_text text default null,
  p_ingredient_id uuid default null,
  p_reaction text default null,
  p_severity public.allergy_severity default null,
  p_id uuid default null
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_source public.record_source;
  v_name text;
  v_reaction text := nullif(regexp_replace(p_reaction, '^\s+|\s+$', '', 'g'), '');
  v_text text := nullif(regexp_replace(p_allergen_text, '^\s+|\s+$', '', 'g'), '');
begin
  if not private.is_profile_owner(p_profile_id) then
    raise exception 'NOT_PROFILE_OWNER' using errcode = 'P0001';
  end if;
  if char_length(v_text) > 200 or char_length(v_reaction) > 500 then
    raise exception 'TEXT_TOO_LONG' using errcode = 'P0001';
  end if;

  if p_id is not null then
    select a.source into v_source
    from public.profile_allergies a
    where a.id = p_id and a.profile_id = p_profile_id and a.deleted_at is null
    for update;
    if not found then
      raise exception 'RECORD_NOT_FOUND' using errcode = 'P0001';
    end if;
    if v_source = 'DOCTOR' then
      raise exception 'RECORD_LOCKED' using errcode = 'P0001';
    end if;
  end if;

  if p_ingredient_id is not null then
    select i.name into v_name from public.active_ingredients i where i.id = p_ingredient_id;
    if not found then
      raise exception 'INGREDIENT_NOT_FOUND' using errcode = 'P0001';
    end if;
  end if;

  v_text := coalesce(v_text, v_name);
  if v_text is null then
    raise exception 'ALLERGEN_REQUIRED' using errcode = 'P0001';
  end if;

  if p_id is null then
    insert into public.profile_allergies (profile_id, ingredient_id, allergen_text, reaction, severity, source, recorded_by)
    values (p_profile_id, p_ingredient_id, v_text, v_reaction, p_severity, 'SELF_REPORTED', auth.uid())
    returning id into v_id;
    perform private.write_audit_log('CREATE', 'profile_allergies', v_id::text, p_profile_id);
  else
    update public.profile_allergies
    set ingredient_id = p_ingredient_id,
        allergen_text = v_text,
        reaction = v_reaction,
        severity = p_severity
    where id = p_id
    returning id into v_id;
    perform private.write_audit_log('UPDATE', 'profile_allergies', v_id::text, p_profile_id);
  end if;
  return v_id;
end;
$$;

create or replace function public.save_profile_condition(
  p_profile_id uuid,
  p_condition_text text default null,
  p_icd10_code text default null,
  p_onset_date date default null,
  p_id uuid default null
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_source public.record_source;
  v_old_code text;
  v_name text;
  v_text text := nullif(regexp_replace(p_condition_text, '^\s+|\s+$', '', 'g'), '');
begin
  if not private.is_profile_owner(p_profile_id) then
    raise exception 'NOT_PROFILE_OWNER' using errcode = 'P0001';
  end if;
  if char_length(v_text) > 200 then
    raise exception 'TEXT_TOO_LONG' using errcode = 'P0001';
  end if;
  if p_onset_date < date '1900-01-01' then
    raise exception 'ONSET_DATE_TOO_EARLY' using errcode = 'P0001';
  end if;

  if p_id is not null then
    select c.source, c.icd10_code into v_source, v_old_code
    from public.profile_conditions c
    where c.id = p_id and c.profile_id = p_profile_id and c.deleted_at is null
    for update;
    if not found then
      raise exception 'RECORD_NOT_FOUND' using errcode = 'P0001';
    end if;
    if v_source = 'DOCTOR' then
      raise exception 'RECORD_LOCKED' using errcode = 'P0001';
    end if;
  end if;

  if p_icd10_code is not null then
    select i.name_vi into v_name
    from public.icd10_codes i
    where i.code = p_icd10_code and (i.is_active or i.code = v_old_code);
    if not found then
      raise exception 'ICD10_CODE_NOT_FOUND' using errcode = 'P0001';
    end if;
  end if;

  v_text := coalesce(v_text, v_name);
  if v_text is null then
    raise exception 'CONDITION_REQUIRED' using errcode = 'P0001';
  end if;
  if p_onset_date > (now() at time zone 'Asia/Ho_Chi_Minh')::date then
    raise exception 'ONSET_DATE_IN_FUTURE' using errcode = 'P0001';
  end if;

  if p_id is null then
    insert into public.profile_conditions (profile_id, icd10_code, condition_text, onset_date, source, recorded_by)
    values (p_profile_id, p_icd10_code, v_text, p_onset_date, 'SELF_REPORTED', auth.uid())
    returning id into v_id;
    perform private.write_audit_log('CREATE', 'profile_conditions', v_id::text, p_profile_id);
  else
    update public.profile_conditions
    set icd10_code = p_icd10_code,
        condition_text = v_text,
        onset_date = p_onset_date
    where id = p_id
    returning id into v_id;
    perform private.write_audit_log('UPDATE', 'profile_conditions', v_id::text, p_profile_id);
  end if;
  return v_id;
end;
$$;

create or replace function public.view_shared_profile(p_token_hash text, p_ip_hash text) returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_ip_hash text := coalesce(regexp_replace(p_ip_hash, '^\s+|\s+$', '', 'g'), '');
  v_link record;
  v_dead record;
begin
  perform pg_advisory_xact_lock(hashtextextended('view_shared_profile:' || v_ip_hash, 0));

  if (
    select count(*) from public.audit_logs a
    where a.actor_user_id is null
      and a.action = 'SHARE_VIEW'
      and a.occurred_at > now() - interval '15 minutes'
      and a.entity_id is null
      and a.metadata @> jsonb_build_object('result', 'DENIED', 'ip_hash', v_ip_hash)
  ) >= 10 then
    return jsonb_build_object('status', 'RATE_LIMITED');
  end if;

  update public.profile_share_links l
  set view_count = l.view_count + 1,
      last_viewed_at = now()
  from public.family_profiles f
  join public.users u on u.id = f.owner_user_id
  where l.token_hash = p_token_hash
    and v_ip_hash <> ''
    and l.revoked_at is null
    and l.expires_at > clock_timestamp()
    and f.id = l.profile_id
    and f.deleted_at is null
    and u.is_active
    and u.role = 'patient'
  returning l.id, l.profile_id, l.expires_at, f.full_name, extract(year from f.date_of_birth)::int as birth_year
  into v_link;
  if not found then
    select l.id, l.profile_id into v_dead
    from public.profile_share_links l
    where l.token_hash = p_token_hash and v_ip_hash <> '';
    perform private.write_audit_log('SHARE_VIEW', 'profile_share_links', v_dead.id::text, v_dead.profile_id, jsonb_build_object('result', 'DENIED', 'ip_hash', v_ip_hash));
    return jsonb_build_object('status', 'INVALID');
  end if;

  perform private.write_audit_log('SHARE_VIEW', 'profile_share_links', v_link.id::text, v_link.profile_id, jsonb_build_object('result', 'OK', 'ip_hash', v_ip_hash));

  return jsonb_build_object(
    'status', 'OK',
    'expires_at', v_link.expires_at,
    'profile', jsonb_build_object(
      'full_name', v_link.full_name,
      'birth_year', v_link.birth_year,
      'blood_type', coalesce((select h.blood_type from public.profile_health_info h where h.profile_id = v_link.profile_id), 'UNKNOWN'),
      'allergies', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'allergen_text', a.allergen_text,
          'reaction', a.reaction,
          'severity', a.severity,
          'source', a.source
        ) order by a.created_at, a.id), '[]'::jsonb)
        from public.profile_allergies a
        where a.profile_id = v_link.profile_id and a.deleted_at is null
      ),
      'conditions', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'condition_text', c.condition_text,
          'icd10_code', c.icd10_code,
          'source', c.source
        ) order by c.created_at, c.id), '[]'::jsonb)
        from public.profile_conditions c
        where c.profile_id = v_link.profile_id and c.deleted_at is null
      )
    )
  );
end;
$$;

create or replace function private.guard_family_profile() returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user = 'authenticated' then
    if tg_op = 'INSERT' then
      if new.deleted_at is not null then
        raise exception 'FORBIDDEN_COLUMN' using errcode = 'P0001';
      end if;
    else
      if (old.relationship = 'self') <> (new.relationship = 'self')
        or (old.relationship = 'self' and new.owner_user_id is distinct from old.owner_user_id) then
        raise exception 'SELF_PROFILE_LOCKED' using errcode = 'P0001';
      end if;
      if new.deleted_at is distinct from old.deleted_at then
        raise exception 'FORBIDDEN_COLUMN' using errcode = 'P0001';
      end if;
      if old.owner_user_id is not null
        and new.owner_user_id is distinct from old.owner_user_id
        and private.app_role() is distinct from 'admin' then
        raise exception 'FORBIDDEN_COLUMN' using errcode = 'P0001';
      end if;
    end if;
  end if;
  if (tg_op = 'INSERT' or new.full_name is distinct from old.full_name) and char_length(new.full_name) > 200 then
    raise exception 'FULL_NAME_TOO_LONG' using errcode = 'P0001';
  end if;
  if new.date_of_birth > (now() at time zone 'Asia/Ho_Chi_Minh')::date then
    raise exception 'DATE_OF_BIRTH_IN_FUTURE' using errcode = 'P0001';
  end if;
  new.updated_at := now();
  return new;
end;
$$;
