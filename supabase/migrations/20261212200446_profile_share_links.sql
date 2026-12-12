create table public.profile_share_links (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.family_profiles (id),
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_by uuid not null references public.users (id),
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  view_count int not null default 0,
  last_viewed_at timestamptz,
  constraint profile_share_links_token_hash_format check (token_hash ~ '^[0-9a-f]{64}$'),
  constraint profile_share_links_max_duration check (expires_at <= created_at + interval '24 hours')
);
create index profile_share_links_profile_id_idx on public.profile_share_links (profile_id);

alter table public.profile_share_links enable row level security;

revoke all on public.profile_share_links from anon, authenticated, service_role;
grant select (id, profile_id, expires_at, created_by, created_at, revoked_at, view_count, last_viewed_at)
on public.profile_share_links to authenticated;

create policy profile_share_links_select on public.profile_share_links
for select to authenticated
using (
  (select private.app_role()) = 'patient'
  and private.is_profile_owner(profile_id)
);

create function public.create_share_link(p_profile_id uuid, p_duration_minutes int)
returns table (id uuid, token text, expires_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_profile_owner(p_profile_id) then
    raise exception 'NOT_PROFILE_OWNER' using errcode = 'P0001';
  end if;
  if p_duration_minutes is null or p_duration_minutes not in (30, 1440) then
    raise exception 'SHARE_DURATION_INVALID' using errcode = 'P0001';
  end if;

  token := rtrim(translate(encode(extensions.gen_random_bytes(32), 'base64'), '+/', '-_'), '=');

  insert into public.profile_share_links as l (profile_id, token_hash, expires_at, created_by)
  values (
    p_profile_id,
    encode(sha256(convert_to(token, 'UTF8')), 'hex'),
    now() + make_interval(mins => p_duration_minutes),
    auth.uid()
  )
  returning l.id, l.expires_at into id, expires_at;

  perform private.write_audit_log('SHARE_CREATE', 'profile_share_links', id::text, p_profile_id);
  return next;
end;
$$;

create function public.revoke_share_link(p_link_id uuid) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile_id uuid;
begin
  select l.profile_id into v_profile_id
  from public.profile_share_links l
  where l.id = p_link_id and private.is_profile_owner(l.profile_id);
  if not found then
    raise exception 'SHARE_LINK_NOT_FOUND' using errcode = 'P0001';
  end if;

  update public.profile_share_links
  set revoked_at = now()
  where id = p_link_id and revoked_at is null;
  if not found then
    return;
  end if;

  perform private.write_audit_log('SHARE_REVOKE', 'profile_share_links', p_link_id::text, v_profile_id);
end;
$$;

create function public.view_shared_profile(p_token_hash text, p_ip_hash text) returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_ip_hash text := coalesce(regexp_replace(p_ip_hash, '^\s+|\s+$', '', 'g'), '');
  v_link record;
begin
  perform pg_advisory_xact_lock(hashtextextended('view_shared_profile:' || v_ip_hash, 0));

  if (
    select count(*) from public.audit_logs a
    where a.actor_user_id is null
      and a.action = 'SHARE_VIEW'
      and a.occurred_at > now() - interval '15 minutes'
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
    perform private.write_audit_log('SHARE_VIEW', 'profile_share_links', null, null, jsonb_build_object('result', 'DENIED', 'ip_hash', v_ip_hash));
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

revoke execute on function
  public.create_share_link(uuid, int),
  public.revoke_share_link(uuid),
  public.view_shared_profile(text, text)
from public, anon, authenticated, service_role;
grant execute on function
  public.create_share_link(uuid, int),
  public.revoke_share_link(uuid)
to authenticated;
grant execute on function public.view_shared_profile(text, text) to service_role;
