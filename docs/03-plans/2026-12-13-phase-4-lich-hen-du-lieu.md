# Phase 4: Lịch hẹn khám bệnh — tầng dữ liệu – Kế hoạch thực thi

> **Dành cho agent thực thi:** BẮT BUỘC dùng skill superpowers:subagent-driven-development hoặc superpowers:executing-plans để làm theo từng task. Các bước dùng ô đánh dấu (`- [ ]`) để theo dõi.

- **Ngày**: 2026-12-13
- **Trạng thái**: đã duyệt
- **Liên quan**: SRS 2.2 (FR-02, FR-05.2), `docs/01-requirements/flows/02-dat-lich-hang-doi.md`, `docs/02-architecture/database-design.md` mục 2, 3.4–3.7, 4.2, 4.7, 4.10, ma trận mục 5; ADR-0002; `docs/90-decisions-pending.md` mục 7, 20

**Mục tiêu:** Dựng xong tầng dữ liệu của luồng 2: danh mục chuyên khoa và bác sĩ, lịch làm việc, bảng `appointments` với máy trạng thái, mọi hàm RPC đặt/hủy/check-in/điều phối, quyền bác sĩ đang điều trị với dị ứng và bệnh nền. Gỡ hai điểm chờ "phải chốt trước phase đặt lịch": tài khoản nhân viên (mục 7) và quyền bác sĩ (mục 20). Xong khi mọi hàm có pgTAP xanh, kiểm thử đặt trùng slot đồng thời xanh, và Phase 2–3 (lint, typecheck, build, e2e) không gãy. Giao diện bốn vai trò để Phase 5.

**Kiến trúc:** Nghiệp vụ lõi (ADR-0002) nằm trong hàm PostgreSQL `security definer`; chống trùng slot bằng `pg_advisory_xact_lock` theo (`doctor_id`, `date`, `slot_start`); lễ tân và quản trị viên đọc lịch hẹn qua view `security_invoker = false` để che `symptoms_note` mà cột-grant của Postgres không làm được theo vai trò; nhân viên vào hệ thống qua bảng lời mời để `private.handle_new_user` gán đúng vai trò ngay từ dòng đầu của `auth.users`, không còn đường "tạo như bệnh nhân rồi đổi vai trò".

**Tech stack:** như Phase 1–3 (Supabase CLI, pgTAP, Node cho script kiểm thử đồng thời). Không thêm gói mới.

**Đặc tả:** `docs/01-requirements/flows/02-dat-lich-hang-doi.md` toàn bộ; `docs/02-architecture/database-design.md` mục 2 (`current_doctor_id`, `is_treating_doctor`), 3.4–3.7, 4.2 (đoạn "chưa có, thêm ở phase đặt lịch"), 4.7, 4.10, ma trận mục 5.

## Phạm vi

**Có:**
- Mục 7: bảng lời mời nhân viên, sửa `private.handle_new_user`.
- Mục 3.4, 3.5: `specialties`, `doctors`, `private.current_doctor_id()`.
- Mục 3.6, 3.7, 4.7, 4.10: `doctor_schedules`, `doctor_schedule_exceptions`, `appointments`, `notification_outbox`, view `appointments_for_reception`, `private.is_treating_doctor()`, trigger ghi `notification_outbox`.
- Mọi hàm RPC của luồng 2 mục 2–5, 8: `get_available_slots`, `book_appointment`, `cancel_appointment`, `check_in`, `call_patient`, `send_to_testing`, `complete_appointment`, `mark_no_shows`, `save_doctor_schedule`, `add_schedule_exception`, `delete_schedule_exception`, `invite_staff`, `revoke_staff_invitation`.
- Mục 20: mở quyền đọc `get_profile_health` cho bác sĩ đang điều trị.
- pgTAP cho 4 migration, script kiểm thử đặt trùng đồng thời, `npm run db:types`.
- Cập nhật tài liệu: `database-design.md`, luồng 1 mục 3, `90-decisions-pending.md`, `PROGRESS.md`, `CLAUDE.md`, `docs/05-testing/README.md`.

**Không:**
- Giao diện `(patient)`, `(reception)`, `(doctor)`, `(admin)`, màn hình phòng chờ, TanStack Query, client Supabase trong trình duyệt → Phase 5.
- Broadcast thời gian thực và chính sách `realtime.messages` → phase giao diện hàng đợi (cần chốt mục 18.3 trước).
- Edge Function `process-notification-outbox`, `pg_cron`, `pg_net`, `cron_secret` → phase di động (chưa có app nhận đẩy; bảng và trigger đã sẵn dữ liệu để dùng sau).
- Gửi thư mời nhân viên qua Auth admin API, màn hình quản trị nhân viên → Phase 5. Phase 4 chỉ làm phần SQL; kiểm thử chứng minh đăng ký đúng email đã mời thì nhận đúng vai trò.
- Hàm **ghi** dị ứng/bệnh nền nguồn `DOCTOR` → phase khám bệnh (luồng 3, cần ngữ cảnh lượt khám).
- `list_doctors_with_next_slot` (gợi ý bác sĩ theo chuyên khoa, FR-02.1) → Phase 5.
- Điều kiện "bệnh án đã ký" của `complete_appointment` (luồng 2 mục 4 chú thích "luồng 3") — `medical_records` chưa tồn tại; Phase 4 cho bác sĩ hoàn tất tự do, ghi lại ở `90-decisions-pending.md`.
- Module mới trong `packages/shared` (chưa có giao diện dùng).

## Ràng buộc chung
- Không comment trong mã SQL/TS.
- Hàm `security definer`: `set search_path = ''`, tên đầy đủ schema, `revoke execute ... from public, anon, service_role` rồi cấp lại đúng vai trò cần (hàm nội bộ `private.*` không cấp cho `authenticated`). Lỗi nghiệp vụ: `errcode = 'P0001'`, message là mã viết hoa, không tiếng Việt.
- Tham số `p_`, biến `v_`, hàm lưu-hoặc-sửa khóa theo `p_id` như `save_profile_allergy`.
- Kiểm quyền trước, kiểm giá trị sau, kiểm tồn tại sau cùng — đúng thứ tự `save_profile_allergy` đã làm, vì ràng buộc `check` của bảng ghi cả dòng dữ liệu vào log máy chủ khi từ chối.
- Giờ nghiệp vụ theo `(now() at time zone 'Asia/Ho_Chi_Minh')`; hằng số 2 giờ, 30 ngày đặt trong hàm, không làm màn hình cấu hình.
- Mọi lần ghi nghiệp vụ gọi `private.write_audit_log`. Migration cũ giữ nguyên; thay đổi hàm cũ dùng `create or replace` trong migration mới (như `health_input_rules` đã làm với `save_profile_allergy`).
- Migration mới: `npx supabase migration new <tên> < /dev/null`. pgTAP tiếp theo số đã có (`13_...` đến `16_...`), fixture UUID cố định theo vai trò, `set local request.jwt.claims`, `throws_ok(..., 'P0001', 'CODE')`.
- Commit có đuôi `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Trọng tâm rà soát
1. Thành viên liên kết (`profile_members` trạng thái `ACTIVE`, không phải chủ) không đặt được lịch cho hồ sơ đó, kể cả khi gọi thẳng `book_appointment` (Task 4).
2. Hai giao dịch đặt đúng slot cuối cùng cùng lúc: đúng một lần thành công, lần kia `SLOT_FULL`, không vượt `max_patients_per_slot` (Task 4, kiểm thử đồng thời).
3. Lễ tân và quản trị viên đọc `appointments_for_reception` không bao giờ thấy `symptoms_note`; bệnh nhân và bác sĩ đọc view này được 0 dòng vì điều kiện vai trò nằm trong view (Task 3).
4. Sửa ca làm việc khi đã có lịch `CONFIRMED` tương lai: giảm `max_patients_per_slot` dưới số đã đặt, hoặc đổi giờ làm lịch cũ rơi ra ngoài ca, đều bị chặn (Task 4).
5. Đổi vai trò nhân viên qua lời mời không được phá vỡ nhánh đăng ký bệnh nhân hiện có: `CONSENT_REQUIRED` vẫn đúng khi bệnh nhân đăng ký thiếu đồng ý, và các tệp pgTAP 01–12 vẫn xanh sau khi sửa `private.handle_new_user` (Task 1).

## Cấu trúc tệp mới
```
supabase/migrations/<ts>_staff_accounts.sql          Task 1
supabase/migrations/<ts>_doctors_directory.sql       Task 2
supabase/migrations/<ts>_appointments.sql             Task 3
supabase/migrations/<ts>_appointments_rpc.sql          Task 4
supabase/tests/13_staff_accounts_test.sql             Task 1
supabase/tests/14_doctors_directory_test.sql          Task 2
supabase/tests/15_appointments_test.sql                Task 3
supabase/tests/16_appointments_rpc_test.sql             Task 4
scripts/concurrent-booking.mjs                          Task 5
package.json (gốc, thêm script test:concurrency)        Task 5
docs/02-architecture/database-design.md                 Task 6
docs/01-requirements/flows/01-tai-khoan-ho-so-gia-dinh.md Task 6
docs/90-decisions-pending.md                             Task 6
docs/04-progress/PROGRESS.md, CLAUDE.md                  Task 6
docs/05-testing/README.md                                Task 6
```

---

### Task 1: Tài khoản nhân viên qua lời mời

**Tệp:** tạo migration `staff_accounts`, `supabase/tests/13_staff_accounts_test.sql`.

**Giao diện tạo ra:**
- `public.staff_invitations`: `id uuid pk default gen_random_uuid()`, `email text not null`, `role public.app_role not null` (check `role in ('receptionist','doctor','admin')`), `full_name text not null`, `invited_by uuid references public.users(id)`, `created_at timestamptz not null default now()`, `expires_at timestamptz not null default now() + interval '7 days'`, `consumed_at timestamptz`, `consumed_user_id uuid references public.users(id)`. Unique một phần `lower(email)` khi `consumed_at is null`.
- `private.handle_new_user()` (`create or replace`, giữ nguyên thân cũ, chỉ đổi đoạn xác định `v_role`/`v_name`): tìm lời mời còn hạn khớp `lower(email)`, `for update`; có thì `v_role` và `v_name` lấy từ lời mời, đánh dấu `consumed_at = now()`, `consumed_user_id = new.id` sau khi `insert into users`; không có thì giữ nguyên nhánh cũ (`app_meta app_role` rồi mặc định `patient`, kiểm `CONSENT_REQUIRED` như hiện nay — chỉ áp dụng khi role cuối cùng là `patient`).
- `public.invite_staff(p_email text, p_role public.app_role, p_full_name text) returns uuid`: chỉ admin (`NOT_ADMIN`); `p_role` phải thuộc `receptionist`/`doctor`/`admin` (`INVALID_ROLE`); email chuẩn hóa chữ thường, bắt buộc có `@` (`EMAIL_REQUIRED`); từ chối nếu đã có tài khoản với email đó (`EMAIL_ALREADY_REGISTERED`) hoặc đã có lời mời còn hạn (`INVITATION_ALREADY_SENT`); `full_name` bắt buộc, tối đa 200 ký tự (`FULL_NAME_REQUIRED`, `FULL_NAME_TOO_LONG`). Ghi `audit_logs` `CREATE`, `entity = 'staff_invitations'`.
- `public.revoke_staff_invitation(p_id uuid) returns void`: chỉ admin; xóa dòng `consumed_at is null`; không thấy thì `INVITATION_NOT_FOUND`. Ghi `DELETE`.
- RLS `staff_invitations`: bật, không cấp quyền ghi trực tiếp; policy `staff_invitations_select_admin` cho `select` khi `(select private.app_role()) = 'admin'`.

- [ ] **Bước 1: Viết test hỏng** trong `13_staff_accounts_test.sql` (fixture: admin `5555…` có sẵn từ `01_identity_core_test.sql`, dùng lại theo đúng khuôn các tệp trước):
  - `invite_then_register`: admin mời `bacsi.moi@test.local` vai trò `doctor`, tên "Bác sĩ Mới"; đăng ký `auth.users` với email đó và `raw_app_meta_data` rỗng (giả lập trang đặt mật khẩu không gửi `app_role`) → `users.role = 'doctor'`, `users.full_name = 'Bác sĩ Mới'`, không cần `raw_user_meta_data.consent_health_data`; `staff_invitations.consumed_at` khác null, `consumed_user_id` đúng.
  - `invitation_expired_falls_back_to_patient`: lời mời có `expires_at` trong quá khứ, đăng ký cùng email, không có `app_meta`, có đủ `consent_health_data`/`policy_version` → vai trò `patient` (lời mời hết hạn bị bỏ qua), `consumed_at` vẫn null.
  - `patient_registration_unaffected`: đăng ký email không có lời mời, không `app_meta`, thiếu `consent_health_data` → vẫn `CONSENT_REQUIRED` như trước (không gãy nhánh cũ).
  - `app_meta_role_still_works`: đăng ký với `raw_app_meta_data = {"app_role":"receptionist","full_name":"..."}`, không có lời mời khớp email → vai trò `receptionist` như cơ chế hiện tại (giữ tương thích `staff.sql` của Playwright).
  - `invite_duplicate_rejected`: mời lần hai cùng email đang còn hạn → `INVITATION_ALREADY_SENT`.
  - `invite_existing_account_rejected`: mời email đã có trong `users` → `EMAIL_ALREADY_REGISTERED`.
  - `invite_non_admin_rejected`: lễ tân hoặc bác sĩ gọi `invite_staff` → `NOT_ADMIN`.
  - `invite_invalid_role_rejected`: `p_role = 'patient'` → `INVALID_ROLE`.
  - `revoke_then_invite_again`: thu hồi lời mời rồi mời lại cùng email → thành công, không còn `INVITATION_ALREADY_SENT`.
  - `select_admin_only`: lễ tân/bác sĩ/bệnh nhân `select * from staff_invitations` → 0 dòng (chặn bởi RLS, không lỗi).
  - Quyền thực thi: `anon`, `service_role` không gọi được `invite_staff`, `revoke_staff_invitation`; `authenticated` gọi được (quyền kiểm trong thân hàm).
- [ ] **Bước 2:** `npm run db:reset && npm run db:test` → tệp 13 hỏng vì thiếu bảng và hàm.
- [ ] **Bước 3: Viết migration** theo giao diện trên.
- [ ] **Bước 4:** `npm run db:reset && npm run db:test` → mọi tệp (01–13) đạt. Đây là điểm xác nhận trọng tâm rà soát #5.
- [ ] **Bước 5:** commit `feat(db): tai khoan nhan vien qua loi moi theo email`.

### Task 2: Danh mục chuyên khoa và bác sĩ

**Tệp:** tạo migration `doctors_directory`, `supabase/tests/14_doctors_directory_test.sql`.

**Giao diện tạo ra:**
- `public.specialties(id uuid pk default gen_random_uuid(), code text unique not null, name text not null, description text, is_active boolean not null default true)`. Nạp sẵn trong migration: `NOIKHOA`, `NGOAIKHOA`, `NHI`, `SANPHUKHOA`, `TAIMUIHONG`, `DALIEU`, `RANGHAMMAT`, `MAT` (tám chuyên khoa phổ biến, đủ cho giả lập).
- `public.doctors(id uuid pk default gen_random_uuid(), user_id uuid not null unique references public.users(id), specialty_id uuid not null references public.specialties(id), degree text, license_number text unique, experience_years smallint not null default 0 check (experience_years >= 0), room_number text, consultation_fee numeric(12,0) not null default 0 check (consultation_fee >= 0), bio text, is_active boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now())`.
- RLS: `specialties`, `doctors` — `select` cho mọi `authenticated`; admin `insert/update/delete` qua policy (không cần RPC, theo khuôn `active_ingredients_admin_insert`); cấp cột `grant update on public.doctors to authenticated` (mọi cột, vì Postgres không chia quyền cột theo vai trò lúc chạy) và chặn bằng trigger `private.guard_doctor_columns()`: nếu người gọi không phải admin thì mọi cột trừ `bio` phải giữ nguyên, sai thì `FORBIDDEN_COLUMN`; policy `doctors_update` cho phép admin (mọi dòng) hoặc chính bác sĩ (`user_id = (select auth.uid())`).
- `private.current_doctor_id() returns uuid` — `language sql stable security definer set search_path = ''`: `select id from public.doctors where user_id = auth.uid() and is_active`. Cấp `execute` cho `authenticated`.

- [ ] **Bước 1: Viết test hỏng** trong `14_doctors_directory_test.sql` (thêm bác sĩ cố định UUID `7777…`, gán `doctors.user_id` trỏ `4444…` đã có sẵn từ các tệp trước):
  - `specialties_seeded`: `select count(*) from specialties` = 8.
  - `everyone_reads`: bệnh nhân, lễ tân, bác sĩ đều đọc được `specialties` và `doctors`.
  - `admin_writes`: admin thêm/sửa/xóa một dòng `doctors` thành công.
  - `non_admin_cannot_insert`: lễ tân `insert into doctors` → bị RLS chặn (`42501` hoặc 0 dòng ảnh hưởng tùy PostgREST, dùng `throws_ok` mã `42501` theo khuôn `profile_devices`).
  - `doctor_self_update_bio_only`: bác sĩ sửa `bio` của chính mình → được; cùng câu `update` cố sửa thêm `consultation_fee` → `FORBIDDEN_COLUMN`, không dòng nào đổi.
  - `doctor_cannot_update_others`: bác sĩ sửa `bio` của bác sĩ khác → 0 dòng ảnh hưởng (chặn bởi policy, không lỗi).
  - `current_doctor_id`: đóng vai bác sĩ `7777…` → trả đúng id; đóng vai bệnh nhân hoặc bác sĩ không `is_active` → null.
  - Quyền thực thi `current_doctor_id`: `authenticated` có, `anon` không.
- [ ] **Bước 2:** chạy `db:test`, tệp 14 hỏng.
- [ ] **Bước 3: Viết migration** theo giao diện trên.
- [ ] **Bước 4:** `npm run db:reset && npm run db:test` → 01–14 đạt.
- [ ] **Bước 5:** commit `feat(db): danh muc chuyen khoa va bac si`.

### Task 3: Bảng lịch hẹn, lịch làm việc, view cho lễ tân

**Tệp:** tạo migration `appointments`, `supabase/tests/15_appointments_test.sql`.

**Giao diện tạo ra:**
- Enum `public.appointment_status` (`'PENDING'`, `'CONFIRMED'`, `'CHECKED_IN'`, `'IN_CONSULTATION'`, `'TESTING'`, `'COMPLETED'`, `'CANCELLED'`, `'NO_SHOW'`); `public.notification_kind` (`'APPOINTMENT_STATUS'`, `'APPOINTMENT_CANCELLED_BY_CLINIC'`, `'QUEUE_CALLED'`) — thêm nhãn khác bằng `alter type ... add value` ở phase sau khi cần, không thêm nhãn chưa dùng.
- `public.doctor_schedules(id uuid pk default gen_random_uuid(), doctor_id uuid not null references public.doctors(id), day_of_week smallint not null check (day_of_week between 0 and 6), start_time time not null, end_time time not null check (end_time > start_time), slot_duration_minutes smallint not null check (slot_duration_minutes in (15,20,30)), max_patients_per_slot smallint not null check (max_patients_per_slot >= 1), is_active boolean not null default true, updated_at timestamptz not null default now(), constraint doctor_schedules_duration_fits check (extract(epoch from (end_time - start_time))::int / 60 % slot_duration_minutes = 0))`.
- `public.doctor_schedule_exceptions(id uuid pk default gen_random_uuid(), doctor_id uuid not null references public.doctors(id), exception_date date not null, start_time time, end_time time, reason text not null, created_by uuid references public.users(id), created_at timestamptz not null default now(), constraint doctor_schedule_exceptions_range check ((start_time is null and end_time is null) or (start_time is not null and end_time is not null and end_time > start_time)))`.
- `public.appointments(id uuid pk default gen_random_uuid(), booking_code text unique not null, profile_id uuid not null references public.family_profiles(id), doctor_id uuid not null references public.doctors(id), appointment_date date not null, slot_start_time time not null, slot_end_time time not null check (slot_end_time > slot_start_time), symptoms_note text, queue_number int, status public.appointment_status not null default 'CONFIRMED', booked_by uuid references public.users(id), checked_in_at timestamptz, called_at timestamptz, completed_at timestamptz, cancelled_at timestamptz, cancel_reason text, cancelled_by uuid references public.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(), constraint appointments_cancel_fields check (status <> 'CANCELLED' or (cancel_reason is not null and cancelled_by is not null)))`. Chỉ mục: `(doctor_id, appointment_date, slot_start_time) where status not in ('CANCELLED','NO_SHOW')`; `(profile_id, appointment_date)`; unique một phần `(doctor_id, appointment_date, queue_number) where queue_number is not null`.
- `public.notification_outbox` đúng mục 4.10 (`id`, `profile_id`, `kind`, `payload jsonb not null`, `created_at`, `sent_at`, `attempts int not null default 0`, `last_error`).
- `private.is_treating_doctor(p uuid) returns boolean` — `language sql stable security definer set search_path = ''`: đúng tồn tại lịch của bác sĩ đang đăng nhập với hồ sơ `p` ở `CONFIRMED`/`CHECKED_IN`/`IN_CONSULTATION`/`TESTING`, hoặc `COMPLETED` có `completed_at > now() - interval '24 hours'`. Cấp `execute` cho `authenticated`.
- View `public.appointments_for_reception` tạo với `with (security_invoker = false)`, các cột `appointments` trừ `symptoms_note` cộng `profile_full_name`, `doctor_full_name`; mệnh đề `where (select private.app_role()) in ('receptionist', 'admin')`. `grant select` cho `authenticated`.
- Trigger `appointments_notify` (`after update of status on public.appointments for each row when (old.status is distinct from new.status) execute function private.notify_appointment_status()`): `kind` là `'APPOINTMENT_CANCELLED_BY_CLINIC'` khi `new.status = 'CANCELLED'` và `(select private.app_role()) in ('receptionist','admin')`; `'QUEUE_CALLED'` khi `new.status in ('CHECKED_IN','IN_CONSULTATION')`; còn lại `'APPOINTMENT_STATUS'`. `payload` chỉ gồm `appointment_id`, `booking_code`, `status`, `queue_number`, `slot_start_time`.
- RLS: `doctor_schedules`, `doctor_schedule_exceptions` — `select` cho `authenticated`, không cấp ghi trực tiếp (ghi qua RPC ở Task 4). `appointments` — không cấp insert/update/delete trực tiếp; policy `appointments_select_patient` (`private.can_view_profile(profile_id)`), `appointments_select_doctor` (`doctor_id = (select private.current_doctor_id())`). `notification_outbox` — không cấp ghi; policy `notification_outbox_select_admin`.

- [ ] **Bước 1: Viết test hỏng** trong `15_appointments_test.sql` (chèn thẳng một dòng `doctor_schedules` và vài dòng `appointments` bằng `insert` dưới vai `postgres`/chủ bảng để dựng dữ liệu, vì Task 3 chưa có RPC ghi):
  - `schedule_duration_check`: ca 08:00–08:50 với `slot_duration_minutes = 30` → vi phạm `doctor_schedules_duration_fits` (`23514`); 08:00–09:00 thì được.
  - `everyone_reads_schedule`, `no_direct_write_schedule`: mọi vai trò đọc được `doctor_schedules`/`doctor_schedule_exceptions`; không ai `insert` trực tiếp được (`42501`).
  - `patient_sees_own_appointments`: chủ hồ sơ và thành viên `ACTIVE` đọc được lịch của hồ sơ; người không liên quan đọc 0 dòng.
  - `doctor_sees_own_appointments`: bác sĩ đọc đúng lịch gán cho mình, không thấy lịch của bác sĩ khác.
  - `no_direct_write_appointments`: bệnh nhân, lễ tân `insert`/`update` trực tiếp `appointments` → `42501`.
  - `reception_view_hides_symptoms`: lễ tân và admin `select * from appointments_for_reception` thấy đúng số dòng, không có cột `symptoms_note` (`hasnt_column`), có `profile_full_name`.
  - `reception_view_denies_others`: bệnh nhân và bác sĩ `select` từ view → 0 dòng (không lỗi).
  - `is_treating_doctor_true_false`: bác sĩ có lịch `CHECKED_IN` với hồ sơ → true; lịch `COMPLETED` quá 25 giờ → false; bác sĩ không liên quan → false.
  - `notify_on_status_change`: cập nhật thẳng `status` từ `CONFIRMED` sang `CHECKED_IN` (với vai chủ bảng, bỏ qua RLS) → có đúng một dòng `notification_outbox` mới, `kind = 'QUEUE_CALLED'`, `payload` không có khóa chứa `symptoms_note`; cập nhật sang `CANCELLED` dưới vai lễ tân (set role + claim trước khi update) → `kind = 'APPOINTMENT_CANCELLED_BY_CLINIC'`.
  - `queue_number_unique`: chèn hai dòng cùng `doctor_id`, `appointment_date`, `queue_number` → vi phạm unique (`23505`).
- [ ] **Bước 2:** chạy `db:test`, tệp 15 hỏng.
- [ ] **Bước 3: Viết migration** theo giao diện trên.
- [ ] **Bước 4:** `npm run db:reset && npm run db:test` → 01–15 đạt. Xác nhận trọng tâm rà soát #3.
- [ ] **Bước 5:** commit `feat(db): bang lich hen, lich lam viec, view cho le tan`.

### Task 4: Hàm RPC đặt lịch, máy trạng thái, quản trị lịch làm việc

**Tệp:** tạo migration `appointments_rpc`, `supabase/tests/16_appointments_rpc_test.sql`; sửa `public.get_profile_health` (`create or replace`, giữ nguyên thân, chỉ thêm điều kiện quyền).

**Giao diện tạo ra:**
- `public.get_available_slots(p_doctor_id uuid, p_from date, p_to date) returns table(slot_date date, slot_start time, slot_end time, remaining int)` — `stable security definer`. Giới hạn `p_from`/`p_to` về khoảng [hôm nay, hôm nay + 30]; với mỗi ngày trong khoảng, ghép `doctor_schedules` theo `day_of_week` và `is_active`, sinh slot bằng `generate_series` theo `slot_duration_minutes`, loại slot rơi vào `doctor_schedule_exceptions` (cả ngày hoặc trùng giờ) và slot đã qua (khi `slot_date = hôm nay` và `slot_start <=` giờ hiện tại theo `Asia/Ho_Chi_Minh`); `remaining = max_patients_per_slot - (đếm appointments cùng doctor/date/slot_start có status not in ('CANCELLED','NO_SHOW'))`.
- `public.book_appointment(p_profile_id uuid, p_doctor_id uuid, p_date date, p_slot_start time, p_symptoms_note text default null) returns text` (trả `booking_code`) — theo đúng 7 bước luồng 2 mục 3: vai `patient` phải `is_profile_owner` (`NOT_PROFILE_OWNER`), vai `receptionist` luôn được, vai khác `NOT_ALLOWED`; slot phải khớp một `doctor_schedules` đang `is_active` đúng lưới giờ (`SLOT_INVALID`), không rơi vào ngày nghỉ (`SLOT_ON_LEAVE`), không ở quá khứ (`SLOT_IN_PAST`), không quá 30 ngày (`SLOT_TOO_FAR`), bác sĩ phải `is_active` (`DOCTOR_INACTIVE`); không có lịch hiệu lực khác cùng hồ sơ cùng bác sĩ trong ngày (`DUPLICATE_DOCTOR_SAME_DAY`) hay trùng giờ với bác sĩ khác (`DUPLICATE_TIME_SLOT`); `pg_advisory_xact_lock(hashtextextended(p_doctor_id::text || p_date::text || p_slot_start::text, 0))`; đếm lại, đầy thì `SLOT_FULL`; sinh `booking_code` ngẫu nhiên 8 ký tự từ `encode(gen_random_bytes(6), 'base64')` lọc còn chữ-số viết hoa, thử lại tối đa 5 lần khi trùng (`BOOKING_CODE_GENERATION_FAILED` nếu vẫn trùng); ghi `audit_logs` `CREATE`.
- `private.transition_appointment(p_id uuid, p_to public.appointment_status, p_reason text default null) returns public.appointments` — hàm nội bộ (không cấp `authenticated`) giữ bảng chuyển hợp lệ của luồng 2 mục 4; sai báo `INVALID_TRANSITION`; `p_to = 'CANCELLED'` bắt buộc `p_reason` (`CANCEL_REASON_REQUIRED`), ghi `cancel_reason`, `cancelled_by = auth.uid()`, `cancelled_at = now()`; các mốc khác (`checked_in_at`, `called_at`, `completed_at`) cập nhật đúng cột; ghi `audit_logs` `STATUS_CHANGE`.
- `public.cancel_appointment(p_id uuid, p_reason text) returns public.appointments`: `for update` khóa dòng; vai `patient` phải `is_profile_owner`, chỉ hủy được khi còn `CONFIRMED` và còn ít nhất 2 giờ tới giờ hẹn (`CANCEL_TOO_LATE`); vai `receptionist`/`admin` hủy được `CONFIRMED` hoặc `CHECKED_IN`; gọi `private.transition_appointment(p_id, 'CANCELLED', p_reason)`.
- `public.check_in(p_booking_code text) returns public.appointments`: chỉ `receptionist`/`admin` (`NOT_ALLOWED`); không thấy mã thì `BOOKING_NOT_FOUND`; sai ngày thì `CHECK_IN_WRONG_DATE`; lấy khóa tư vấn theo (`doctor_id`, `appointment_date`), cấp `queue_number = max hiện có + 1`, rồi gọi `transition_appointment(id, 'CHECKED_IN')`.
- `public.call_patient(p_id uuid) returns public.appointments`: vai `doctor` phải đúng `doctor_id = private.current_doctor_id()` (`NOT_TREATING_DOCTOR`), vai `receptionist`/`admin` luôn được; gọi `transition_appointment(p_id, 'IN_CONSULTATION')`.
- `public.send_to_testing(p_id uuid) returns public.appointments`, `public.complete_appointment(p_id uuid) returns public.appointments`: chỉ bác sĩ đúng `current_doctor_id()` (`NOT_TREATING_DOCTOR`); gọi `transition_appointment` sang `TESTING`/`COMPLETED`.
- `public.mark_no_shows() returns void`: mọi `appointments` còn `CONFIRMED` có `appointment_date < hôm nay` → `transition_appointment(id, 'NO_SHOW')`. Không cấp cho `authenticated`/`anon`.
- `public.save_doctor_schedule(p_doctor_id uuid, p_day_of_week smallint, p_start_time time, p_end_time time, p_slot_duration_minutes smallint, p_max_patients_per_slot smallint, p_id uuid default null) returns uuid`: chỉ admin (`NOT_ADMIN`); kiểm không chồng giờ với ca khác cùng bác sĩ cùng thứ (`SCHEDULE_OVERLAP`, loại trừ chính `p_id`); khi sửa (`p_id` khác null): không cho giảm `max_patients_per_slot` dưới số đã đặt của bất kỳ slot tương lai nào thuộc ca (`SCHEDULE_MAX_BELOW_BOOKED`), không cho đổi giờ làm lịch `CONFIRMED` tương lai rơi ra ngoài ca mới (`SCHEDULE_CHANGE_BREAKS_BOOKING`).
- `public.add_schedule_exception(p_doctor_id uuid, p_exception_date date, p_reason text, p_start_time time default null, p_end_time time default null, p_cancel_confirmed boolean default false) returns uuid`: chỉ admin; nếu có lịch `CONFIRMED` rơi vào khoảng nghỉ và `p_cancel_confirmed = false` → `EXCEPTION_CONFLICTS_WITH_BOOKINGS`; `p_cancel_confirmed = true` thì hủy từng lịch đó bằng `transition_appointment(id, 'CANCELLED', 'Lịch nghỉ đột xuất của phòng khám')`.
- `public.delete_schedule_exception(p_id uuid) returns void`: chỉ admin; không thấy thì `EXCEPTION_NOT_FOUND`.
- `public.get_profile_health` (sửa điều kiện quyền): đổi `if not private.can_view_profile(p_profile_id) then raise exception 'PROFILE_NOT_FOUND' ...` thành kiểm thêm `or private.is_treating_doctor(p_profile_id)`, giữ nguyên phần còn lại của thân hàm (ghi `READ` như cũ).

- [ ] **Bước 1: Viết test hỏng** trong `16_appointments_rpc_test.sql`. Dựng nền: admin tạo một bác sĩ (`7777…`, chuyên khoa bất kỳ) và một ca làm việc thứ hôm nay 08:00–12:00, `slot_duration_minutes = 30`, `max_patients_per_slot = 1` (gọi `save_doctor_schedule` trực tiếp để vừa kiểm vừa dựng nền):
  - `available_slots_shape`: `get_available_slots` trả đúng số slot của ca, `remaining = 1` khi chưa ai đặt.
  - `owner_books_successfully`: chủ hồ sơ `1111…` đặt slot 08:00 → trả `booking_code` 8 ký tự, dòng `appointments` có `status = 'CONFIRMED'`.
  - `member_cannot_book`: thành viên liên kết `6666…` gọi `book_appointment` cho hồ sơ đó → `NOT_PROFILE_OWNER`.
  - `receptionist_books_for_anyone`: lễ tân `3333…` đặt hộ hồ sơ vãng lai → thành công.
  - `slot_full`: sau khi slot 08:00 đã có 1 lịch (`max = 1`), người khác đặt cùng slot → `SLOT_FULL`.
  - `duplicate_same_doctor_same_day`: hồ sơ đã có lịch với bác sĩ đó trong ngày, đặt slot khác cùng ngày cùng bác sĩ → `DUPLICATE_DOCTOR_SAME_DAY`.
  - `duplicate_time_slot_other_doctor`: hồ sơ đặt trùng giờ với bác sĩ khác trong khi đã có lịch giờ đó → `DUPLICATE_TIME_SLOT`.
  - `slot_on_leave`: thêm `doctor_schedule_exceptions` cả ngày cho ngày mai, đặt slot ngày đó → `SLOT_ON_LEAVE`.
  - `slot_too_far`: đặt ngày quá 30 ngày kể từ hôm nay → `SLOT_TOO_FAR`.
  - `invalid_transition`: gọi `private.transition_appointment` (qua một hàm test tạm hoặc gián tiếp qua `call_patient`) đưa lịch `CONFIRMED` thẳng sang `COMPLETED` → `INVALID_TRANSITION`.
  - `cancel_window`: chủ hồ sơ hủy lịch còn hơn 2 giờ → thành công; đặt lại một lịch có giờ hẹn trong vòng 2 giờ tới rồi chủ hồ sơ hủy → `CANCEL_TOO_LATE`; lễ tân hủy lịch đó vẫn được.
  - `check_in_flow`: lễ tân `check_in` bằng `booking_code` đúng ngày → `queue_number = 1`, status `CHECKED_IN`; check-in lần hai cùng mã → `INVALID_TRANSITION` (đã rời `CONFIRMED`). Hai lịch cùng bác sĩ cùng ngày check-in theo thứ tự → `queue_number` 1 rồi 2.
  - `check_in_wrong_date`: check-in lịch của ngày khác → `CHECK_IN_WRONG_DATE`.
  - `treating_doctor_flow`: bác sĩ đúng `current_doctor_id()` gọi `call_patient` (`CHECKED_IN → IN_CONSULTATION`), `send_to_testing` (`→ TESTING`), `call_patient` lại (`TESTING → IN_CONSULTATION`), `complete_appointment` (`→ COMPLETED`) đều thành công theo đúng thứ tự; bác sĩ khác gọi bất kỳ bước nào → `NOT_TREATING_DOCTOR`.
  - `mark_no_shows`: tạo lịch `CONFIRMED` ngày hôm qua, gọi `mark_no_shows()` (dưới vai chủ bảng) → chuyển `NO_SHOW`; lịch hôm nay không bị đụng.
  - `schedule_overlap_rejected`: admin thêm ca thứ hai cùng bác sĩ cùng thứ chồng giờ ca đã có → `SCHEDULE_OVERLAP`.
  - `schedule_shrink_rejected`: slot 08:00 đã có 1 lịch `CONFIRMED`; admin sửa ca giảm `max_patients_per_slot` xuống 0 → `SCHEDULE_MAX_BELOW_BOOKED`.
  - `schedule_time_change_rejected`: admin sửa giờ bắt đầu ca muộn hơn giờ của slot đã có lịch `CONFIRMED` tương lai → `SCHEDULE_CHANGE_BREAKS_BOOKING`.
  - `exception_conflict_then_force`: thêm ngày nghỉ đụng lịch `CONFIRMED` tương lai không có `p_cancel_confirmed` → `EXCEPTION_CONFLICTS_WITH_BOOKINGS`; gọi lại với `p_cancel_confirmed = true` → thành công, lịch đó chuyển `CANCELLED`, có dòng `notification_outbox` `kind = 'APPOINTMENT_CANCELLED_BY_CLINIC'`.
  - `treating_doctor_reads_health`: bác sĩ đang điều trị (lịch `CHECKED_IN`) gọi `get_profile_health` → thành công; bác sĩ không liên quan → `PROFILE_NOT_FOUND` (trọng tâm rà soát: mục 20).
  - `admin_only_schedule_rpc`: lễ tân/bác sĩ gọi `save_doctor_schedule`, `add_schedule_exception`, `delete_schedule_exception` → `NOT_ADMIN`.
  - Quyền thực thi: `private.transition_appointment` không cấp cho `authenticated`; `mark_no_shows` không cấp cho `authenticated`/`anon`; các hàm còn lại cấp đúng `authenticated`, không cấp `anon`/`service_role`.
- [ ] **Bước 2:** chạy `db:test`, tệp 16 hỏng.
- [ ] **Bước 3: Viết migration** theo giao diện trên; sửa `get_profile_health` bằng `create or replace` trong cùng migration.
- [ ] **Bước 4:** `npm run db:reset && npm run db:test` → 01–16 đạt. Xác nhận trọng tâm rà soát #1, #4.
- [ ] **Bước 5:** `npm run db:types`, `npm run typecheck`.
- [ ] **Bước 6:** commit `feat(db): ham dat lich, may trang thai, quan tri lich lam viec`.

### Task 5: Kiểm thử đặt trùng slot đồng thời

**Tệp:** `scripts/concurrent-booking.mjs`, sửa `package.json` (gốc).

**Giao diện tạo ra:** script Node độc lập (không phụ thuộc mới), gọi `npx supabase db query` (giống cách `tests/e2e/support/local-stack.ts` gọi CLI) để chạy N tiến trình con song song, mỗi tiến trình mở một kết nối riêng và trong một giao dịch gọi `book_appointment` cho cùng một slot còn đúng 1 chỗ trống; script đếm số lần trả `booking_code` thành công và số lần lỗi `SLOT_FULL`, thoát mã khác 0 nếu số thành công khác 1 hoặc tổng khác N.

- [ ] **Bước 1:** Viết `scripts/concurrent-booking.mjs`: dùng `child_process.spawn` chạy N (mặc định 8) tiến trình `npx supabase db query --read-only=false -o json <câu SQL book_appointment>` song song (mỗi câu tự tạo một bác sĩ/ca/slot còn 1 chỗ dùng chung giữa các tiến trình qua một bước dựng nền chạy trước bằng chính CLI đó), thu `Promise.allSettled`, đếm kết quả.
- [ ] **Bước 2:** Thêm script gốc: `"test:concurrency": "node scripts/concurrent-booking.mjs"`.
- [ ] **Bước 3:** Chạy thử trên stack cục bộ (`npm run db:start` nếu chưa chạy) → `npm run test:concurrency`; sửa tới khi đúng một lần thành công, còn lại `SLOT_FULL`, không có lỗi khác.
- [ ] **Bước 4:** commit `test(db): kiem thu dat trung slot dong thoi`.

### Task 6: Cập nhật tài liệu, đóng mục chờ

**Tệp:** `docs/02-architecture/database-design.md`, `docs/01-requirements/flows/01-tai-khoan-ho-so-gia-dinh.md`, `docs/90-decisions-pending.md`, `docs/04-progress/PROGRESS.md`, `CLAUDE.md`, `docs/05-testing/README.md`.

- [ ] **Bước 1:** `database-design.md`: thêm `staff_invitations` vào mục 4 (bảng bổ sung thứ 14), đổi câu "chưa có trong mã" của mục 4.2 và ma trận mục 5 (bác sĩ đang điều trị) thành đã có; ghi chú view `appointments_for_reception` chạy bằng quyền chủ view và lý do; cập nhật dòng trạng thái ở đầu tệp.
- [ ] **Bước 2:** `01-tai-khoan-ho-so-gia-dinh.md` mục 3: sửa theo quyết định P4 (bác sĩ đang điều trị chỉ đọc và tạo mục nguồn `DOCTOR`, không sửa/xóa mục tự khai) cho khớp ma trận RLS.
- [ ] **Bước 3:** `90-decisions-pending.md`: chuyển mục 7 và 20 xuống "Đã chốt" với ngày 2026-12-13 và tóm tắt cách làm; thêm dòng mới nếu phát sinh (ví dụ: điều kiện "bệnh án đã ký" của `complete_appointment` chưa làm, chờ luồng 3).
- [ ] **Bước 4:** `PROGRESS.md`, `CLAUDE.md`: ghi Phase 4 xong, danh sách migration mới, việc để lại cho Phase 5.
- [ ] **Bước 5:** `docs/05-testing/README.md`: thêm bước `npm run test:concurrency` vào chuỗi kiểm tra.
- [ ] **Bước 6:** commit `docs: ghi nhan xong Phase 4 tang du lieu lich hen`.

## Cách kiểm chứng
Trên nhánh `feat/phase-4-lich-hen-du-lieu`, theo đúng chuỗi ở `CLAUDE.md`:
1. `npm ci`, `npm run lint`, `npm run typecheck`, `npm run check:functions`, `npm run build -w @smart-clinic/web`.
2. `npm run db:start` (nếu chưa chạy) → `npm run db:reset && npm run db:test` — pgTAP 01–16 xanh.
3. `npm run test:concurrency` — đúng một lần đặt thành công trên slot cuối cùng.
4. `npm run db:reset && npm run test:e2e` — Phase 2, 3 không gãy (đăng ký bệnh nhân sau khi sửa `handle_new_user`, chia sẻ hồ sơ sau khi sửa `get_profile_health`).
5. Rà soát toàn nhánh cuối phase bằng subagent chỉ định `opus` (như Phase 2, 3 đã làm), dùng skill `code-review`.

## Rủi ro và câu hỏi mở
- Sửa `private.handle_new_user` động vào đường đăng ký của mọi vai trò; Task 1 bước 4 và bước xác minh #4 ở trên là chốt chặn.
- View `appointments_for_reception` chạy bằng quyền chủ view bỏ qua RLS của `appointments`: hàng rào duy nhất nằm ở mệnh đề `where` của view — Task 3 có ca kiểm riêng (`reception_view_denies_others`).
- `complete_appointment` chưa kiểm "bệnh án đã ký" vì `medical_records` thuộc luồng 3; ghi rõ ở `90-decisions-pending.md` (Task 6) để không quên khi làm phase khám bệnh.
- `check:functions` đang ghi cứng đường dẫn một Edge Function; Phase 4 không thêm function nên chưa ảnh hưởng.
