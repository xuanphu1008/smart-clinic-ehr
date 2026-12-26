create or replace function private.current_doctor_id() returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.doctors where user_id = auth.uid() and (select private.app_role()) = 'doctor';
$$;

create or replace function public.record_doctor_allergy(
  p_appointment_id uuid,
  p_allergen_text text default null,
  p_ingredient_id uuid default null,
  p_reaction text default null,
  p_severity public.allergy_severity default null
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_record public.medical_records;
  v_id uuid;
  v_name text;
  v_reaction text := nullif(regexp_replace(p_reaction, '^\s+|\s+$', '', 'g'), '');
  v_text text := nullif(regexp_replace(p_allergen_text, '^\s+|\s+$', '', 'g'), '');
begin
  select * into v_record
  from public.medical_records m
  where m.appointment_id = p_appointment_id
    and m.doctor_id = private.current_doctor_id()
    and m.signed_at > now() - interval '24 hours';
  if not found then
    v_record := private.lock_open_encounter(p_appointment_id);
  end if;

  if char_length(v_text) > 200 or char_length(v_reaction) > 500 then
    raise exception 'TEXT_TOO_LONG' using errcode = 'P0001';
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

  insert into public.profile_allergies (profile_id, ingredient_id, allergen_text, reaction, severity, source, recorded_by)
  values (v_record.profile_id, p_ingredient_id, v_text, v_reaction, p_severity, 'DOCTOR', auth.uid())
  returning id into v_id;
  perform private.write_audit_log('CREATE', 'profile_allergies', v_id::text, v_record.profile_id);
  return v_id;
end;
$$;
