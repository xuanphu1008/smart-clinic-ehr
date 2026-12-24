create type public.account_deletion_status as enum ('PENDING','CANCELLED','COMPLETED');

create table public.account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id),
  status public.account_deletion_status not null default 'PENDING',
  requested_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.users (id),
  constraint account_deletion_requests_resolution check (
    (status = 'PENDING' and resolved_at is null and resolved_by is null)
    or (status <> 'PENDING' and resolved_at is not null and resolved_by is not null)
  )
);
create unique index account_deletion_requests_one_pending on public.account_deletion_requests (user_id) where status = 'PENDING';
create index account_deletion_requests_user_id_idx on public.account_deletion_requests (user_id);

alter table public.account_deletion_requests enable row level security;
revoke all on public.account_deletion_requests from anon, authenticated, service_role;
grant select on public.account_deletion_requests to authenticated;

create policy account_deletion_requests_select on public.account_deletion_requests
for select to authenticated
using (
  (select private.app_role()) = 'admin'
  or ((select private.app_role()) = 'patient' and user_id = (select auth.uid()))
);

create function public.request_account_deletion() returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if private.app_role() is distinct from 'patient' then
    raise exception 'NOT_ALLOWED' using errcode = 'P0001';
  end if;

  insert into public.account_deletion_requests (user_id)
  values (auth.uid())
  on conflict (user_id) where status = 'PENDING' do nothing
  returning id into v_id;
  if v_id is null then
    raise exception 'DELETION_ALREADY_REQUESTED' using errcode = 'P0001';
  end if;

  perform private.write_audit_log('CREATE', 'account_deletion_requests', v_id::text, null);
  return v_id;
end;
$$;

create function public.cancel_account_deletion() returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if private.app_role() is distinct from 'patient' then
    raise exception 'NOT_ALLOWED' using errcode = 'P0001';
  end if;

  update public.account_deletion_requests
  set status = 'CANCELLED', resolved_at = now(), resolved_by = auth.uid()
  where user_id = auth.uid() and status = 'PENDING'
  returning id into v_id;
  if v_id is null then
    raise exception 'DELETION_REQUEST_NOT_FOUND' using errcode = 'P0001';
  end if;

  perform private.write_audit_log('STATUS_CHANGE', 'account_deletion_requests', v_id::text, null, jsonb_build_object('from', 'PENDING', 'to', 'CANCELLED'));
end;
$$;

create function public.complete_account_deletion(p_request_id uuid) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_appt record;
  v_member record;
  v_link record;
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  if (select private.app_role()) is distinct from 'admin' then
    raise exception 'NOT_ADMIN' using errcode = 'P0001';
  end if;

  select r.user_id into v_user_id
  from public.account_deletion_requests r
  where r.id = p_request_id and r.status = 'PENDING'
  for update;
  if not found then
    raise exception 'DELETION_REQUEST_NOT_FOUND' using errcode = 'P0001';
  end if;

  perform 1 from public.users u where u.id = v_user_id for update;

  for v_appt in
    select a.id, a.status, a.appointment_date
    from public.appointments a
    join public.family_profiles f on f.id = a.profile_id
    where f.owner_user_id = v_user_id
      and a.status in ('CONFIRMED','CHECKED_IN','IN_CONSULTATION','TESTING')
    order by a.id
    for update of a
  loop
    if v_appt.status <> 'CONFIRMED' then
      raise exception 'DELETION_VISIT_IN_PROGRESS' using errcode = 'P0001';
    end if;
    if v_appt.appointment_date >= v_today then
      perform private.transition_appointment(v_appt.id, 'CANCELLED', 'Bệnh nhân yêu cầu xóa tài khoản');
    end if;
  end loop;

  for v_member in
    update public.profile_members m
    set status = 'REVOKED', revoked_at = now()
    where m.status in ('INVITED','ACTIVE')
      and (
        m.user_id = v_user_id
        or m.profile_id in (select f.id from public.family_profiles f where f.owner_user_id = v_user_id)
      )
    returning m.id, m.profile_id
  loop
    perform private.write_audit_log('MEMBER_CHANGE', 'profile_members', v_member.id::text, v_member.profile_id, jsonb_build_object('status', 'REVOKED'));
  end loop;

  for v_link in
    update public.profile_share_links l
    set revoked_at = now()
    where l.revoked_at is null
      and l.expires_at > now()
      and l.profile_id in (select f.id from public.family_profiles f where f.owner_user_id = v_user_id)
    returning l.id, l.profile_id
  loop
    perform private.write_audit_log('SHARE_REVOKE', 'profile_share_links', v_link.id::text, v_link.profile_id);
  end loop;

  update public.profile_devices d
  set is_active = false
  where d.is_active
    and (
      d.registered_by = v_user_id
      or d.profile_id in (select f.id from public.family_profiles f where f.owner_user_id = v_user_id)
    );

  update public.users set is_active = false where id = v_user_id;

  update public.account_deletion_requests
  set status = 'COMPLETED', resolved_at = now(), resolved_by = auth.uid()
  where id = p_request_id;

  perform private.write_audit_log('STATUS_CHANGE', 'account_deletion_requests', p_request_id::text, null, jsonb_build_object('from', 'PENDING', 'to', 'COMPLETED'));
end;
$$;

revoke execute on function
  public.request_account_deletion(),
  public.cancel_account_deletion(),
  public.complete_account_deletion(uuid)
from public, anon, service_role;
grant execute on function
  public.request_account_deletion(),
  public.cancel_account_deletion(),
  public.complete_account_deletion(uuid)
to authenticated;
