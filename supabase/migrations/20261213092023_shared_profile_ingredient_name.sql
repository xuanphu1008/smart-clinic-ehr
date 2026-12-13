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
          'source', a.source,
          'ingredient_name', (select i.name from public.active_ingredients i where i.id = a.ingredient_id)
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
