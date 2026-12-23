drop policy family_profiles_select on public.family_profiles;

create policy family_profiles_select on public.family_profiles
for select to authenticated
using (
  (select private.app_role()) in ('receptionist', 'admin')
  or private.is_treating_doctor(id)
  or (
    deleted_at is null
    and (
      ((select private.app_role()) = 'patient' and owner_user_id = (select auth.uid()))
      or private.is_profile_member(id)
    )
  )
);
