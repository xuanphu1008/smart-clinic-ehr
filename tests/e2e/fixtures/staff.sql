insert into auth.users (
  instance_id, id, aud, role, email, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new
)
select
  '00000000-0000-0000-0000-000000000000', s.id, 'authenticated', 'authenticated', s.email, now(),
  jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email'), 'app_role', s.app_role, 'full_name', s.full_name),
  '{}', now(), now(), '', '', '', ''
from (values
  ('e2e00000-0000-4000-8000-000000000001'::uuid, 'e2e-receptionist@test.local', 'receptionist', 'Lễ Tân Thử Nghiệm'),
  ('e2e00000-0000-4000-8000-000000000002'::uuid, 'e2e-doctor@test.local', 'doctor', 'Bác Sĩ Thử Nghiệm'),
  ('e2e00000-0000-4000-8000-000000000003'::uuid, 'e2e-admin@test.local', 'admin', 'Quản Trị Thử Nghiệm')
) as s (id, email, app_role, full_name)
on conflict (id) do nothing;
