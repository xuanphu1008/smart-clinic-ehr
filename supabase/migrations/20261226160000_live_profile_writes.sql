create function private.require_live_profile() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform 1 from public.family_profiles
  where id = new.profile_id and deleted_at is null
  for key share;
  if not found then
    raise exception 'PROFILE_REMOVED' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke execute on function private.require_live_profile() from public, anon, authenticated, service_role;

create trigger appointments_live_profile
before insert on public.appointments
for each row execute function private.require_live_profile();

create trigger profile_health_info_live_profile
before insert on public.profile_health_info
for each row execute function private.require_live_profile();

create trigger profile_allergies_live_profile
before insert on public.profile_allergies
for each row when (new.source = 'SELF_REPORTED') execute function private.require_live_profile();

create trigger profile_conditions_live_profile
before insert on public.profile_conditions
for each row when (new.source = 'SELF_REPORTED') execute function private.require_live_profile();

create trigger profile_members_live_profile
before insert on public.profile_members
for each row execute function private.require_live_profile();

create trigger profile_share_links_live_profile
before insert on public.profile_share_links
for each row execute function private.require_live_profile();
