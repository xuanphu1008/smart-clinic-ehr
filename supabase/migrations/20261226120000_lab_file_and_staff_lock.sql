create function private.readable_lab_file(p_order_id uuid) returns public.lab_orders_and_results
language sql
stable
security definer
set search_path = ''
as $$
  select o
  from public.lab_orders_and_results o
  join public.medical_records m on m.id = o.medical_record_id
  where o.id = p_order_id
    and o.attachment_path is not null
    and (
      m.doctor_id = private.current_doctor_id()
      or (m.signed_at is not null and o.status = 'COMPLETED' and private.can_view_profile(o.profile_id))
    )
$$;
revoke execute on function private.readable_lab_file(uuid) from public, anon, authenticated, service_role;

create function public.open_lab_file(p_order_id uuid) returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.lab_orders_and_results := private.readable_lab_file(p_order_id);
begin
  if v_order.id is null then
    raise exception 'FILE_NOT_FOUND' using errcode = 'P0001';
  end if;
  perform private.write_audit_log('READ', 'lab_file', v_order.id::text, v_order.profile_id);
  return v_order.attachment_path;
end;
$$;
revoke execute on function public.open_lab_file(uuid) from public, anon, authenticated, service_role;
grant execute on function public.open_lab_file(uuid) to authenticated;

create or replace function private.can_read_medical_file(p_name text) returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_name is null or p_name !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/labs/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[^/]+$' then
    return false;
  end if;
  return exists (
    select 1
    from public.audit_logs l
    where l.actor_user_id = (select auth.uid())
      and l.action = 'READ'
      and l.occurred_at > now() - interval '1 minute'
      and l.entity = 'lab_file'
      and l.entity_id = split_part(p_name, '/', 3)
  ) and exists (
    select 1
    from private.readable_lab_file(split_part(p_name, '/', 3)::uuid) o
    where o.attachment_path = p_name
  );
end;
$$;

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
    if (new.role, new.is_active) is distinct from (old.role, old.is_active) and new.id = (select auth.uid()) then
      raise exception 'OWN_ACCOUNT' using errcode = 'P0001';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;
