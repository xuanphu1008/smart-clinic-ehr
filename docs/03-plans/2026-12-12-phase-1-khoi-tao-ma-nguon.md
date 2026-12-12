# Phase 1: Khởi tạo mã nguồn và lõi định danh – Kế hoạch thực thi

> **Dành cho agent thực thi:** BẮT BUỘC dùng skill superpowers:subagent-driven-development hoặc superpowers:executing-plans để làm theo từng task. Các bước dùng ô đánh dấu (`- [ ]`) để theo dõi.

**Mục tiêu:** Dựng monorepo npm workspaces gồm Next.js (`apps/web`), Expo (`apps/mobile`), `packages/shared`, `packages/config`, Supabase CLI chạy cục bộ, và ba migration đầu tiên cho lõi định danh của luồng 1 (tài khoản, hồ sơ gia đình, liên kết người thân, đồng ý, nhật ký, thiết bị), có pgTAP kiểm RLS.

**Kiến trúc:** Nghiệp vụ lõi nằm trong hàm PostgreSQL gọi qua RPC + ràng buộc + RLS (ADR-0002). Vai trò người dùng vào JWT bằng Custom Access Token Hook (claim `user_role`). Hàm trợ giúp phân quyền nằm ở schema `private` (không lộ qua API); hàm client gọi được nằm ở `public`. Kiểu dữ liệu TypeScript sinh từ schema vào `packages/shared`, web và app dùng chung.

**Tech stack:** Node 22 LTS, npm workspaces, Next.js (App Router, TypeScript, Tailwind, ESLint; bản mới nhất lúc chạy `create-next-app@latest`, yêu cầu Node ≥ 20.9), Expo (`create-expo-app@latest`, template `blank-typescript`), Supabase CLI (devDependency `supabase`, cần Docker Desktop), PostgreSQL + pgTAP.

**Đặc tả:** `docs/sources/tai-lieu-dac-ta-yeu-cau-he-thong.md` (SRS 2.0), `docs/01-requirements/flows/01-tai-khoan-ho-so-gia-dinh.md`, `docs/02-architecture/database-design.md` (mục 1, 2, 3.1–3.3, 4.1, 4.5, 4.6, 5), `docs/02-architecture/repository-structure.md`, ADR-0001, ADR-0002.

## Phạm vi
- **Có:** khung monorepo, web, mobile, shared, config; `supabase init`; migration `identity_core`, `auth_hook_and_rls`, `profile_members`; pgTAP; sinh kiểu dữ liệu.
- **Không (phase sau, mỗi phase một kế hoạch):** shadcn/ui, TanStack Query, đăng nhập giao diện, `@supabase/ssr`; Edge Function tạo tài khoản nhân viên; `profile_allergies`, `profile_conditions`, `profile_share_links`, danh mục (ICD-10, thuốc, xét nghiệm); `appointments` và chính sách của bác sĩ (`is_treating_doctor`); `services/ai`; `seed.sql`.
- SRS mục 8 ghi giai đoạn 1 là "toàn bộ migrations". Kế hoạch này tách: phase 1 chỉ lõi định danh, các bảng khác thêm theo luồng ở phase sau để mỗi phase có kiểm thử riêng.

## Quyết định của kế hoạch (người dùng duyệt cùng kế hoạch)
| # | Quyết định | Lý do |
|---|---|---|
| K1 | Trình quản lý gói: **npm workspaces** | Có sẵn cùng Node, Expo hỗ trợ chính thức, không cần cấu hình `nodeLinker` như pnpm |
| K2 | Tên gói: `@smart-clinic/web`, `@smart-clinic/mobile`, `@smart-clinic/shared`, `@smart-clinic/config` | |
| K3 | `packages/shared` xuất mã nguồn TS trực tiếp (không build); web khai báo `transpilePackages` | Ít bước build |
| K4 | Giá trị enum chưa được tài liệu định: `gender` = `MALE`, `FEMALE`, `OTHER`; `blood_type` = `A_POS`, `A_NEG`, `B_POS`, `B_NEG`, `AB_POS`, `AB_NEG`, `O_POS`, `O_NEG`, `UNKNOWN`. Giữ chữ thường cho `app_role`, `relationship` như SRS | |
| K5 | Vai trò nhân viên lấy từ `raw_app_meta_data->>'app_role'` (chỉ khóa quản trị ghi được); siêu dữ liệu người dùng tự gửi không bao giờ quyết định vai trò | Chặn tự nâng quyền khi đăng ký |
| K6 | Lỗi nghiệp vụ trong hàm: `raise exception` với `errcode = 'P0001'` và `message` là mã viết hoa (ví dụ `NOT_PROFILE_OWNER`); giao diện dịch sang tiếng Việt | Giao diện ánh xạ ổn định |
| K7 | Tài khoản `is_active = false`: hook đặt `user_role` là JSON `null`; mọi chính sách yêu cầu vai trò khác null | UC-02 |
| K8 | Đường dẫn web: `/patient`, `/reception`, `/doctor`, `/admin` trong route group cùng tên | |
| K9 | Làm trên nhánh `feat/phase-1-khoi-tao`, tách từ `main` sau khi gộp `docs/chot-thiet-ke` | |

## Ràng buộc chung
- Không comment trong mã (CLAUDE.md nguyên tắc 6). Các dòng `--` trong khối test của kế hoạch là ghi chú cho người thực thi, không chép vào tệp.
- Chạy lệnh trong Git Bash (Windows) để `mv`, `&&`, `( … )` hoạt động như ghi.
- Chỉ dữ liệu giả lập; không khóa, mật khẩu thật trong repo. Email thử dùng đuôi `@test.local`.
- Khóa `service_role` không bao giờ xuống web/app.
- Không xử lý HTTP trong PL/pgSQL.
- Mọi bảng bật RLS; chính sách dùng `(select auth.uid())`.
- Hàm `security definer` đặt `set search_path = ''` và gọi đối tượng bằng tên đầy đủ schema.
- Migration tạo bằng `npx supabase migration new <tên>`; không sửa migration sau khi đã đẩy lên môi trường dùng chung (cục bộ thì sửa rồi `db reset` được trước khi commit).
- Thời gian nghiệp vụ theo `Asia/Ho_Chi_Minh`.
- Commit có đuôi:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  ```

## Trọng tâm rà soát
1. Người đăng ký gửi `raw_user_meta_data` có `"app_role":"admin"` vẫn chỉ là `patient` (Task 4, `test_signup_ignores_role_in_user_metadata`).
2. Tài khoản bị khóa vẫn còn JWT cũ có claim: chính sách vẫn chặn khi claim `user_role` là null (Task 5, `inactive_user_sees_nothing`).
3. Thành viên bị thu hồi không còn thấy hồ sơ và thiết bị của họ ngừng nhận thông báo (Task 6, `revoked_member_loses_access`).
4. Chủ hồ sơ cố tạo hồ sơ `self` thứ hai, đổi quan hệ của hồ sơ `self`, hoặc xóa mềm hồ sơ `self` (Task 4 và 5).
5. Bệnh nhân gọi REST sửa `users.role`, `users.is_active` của chính mình (Task 5, `patient_cannot_change_role`).

## Mẫu dùng chung trong pgTAP
Mỗi tệp: `begin; create extension if not exists pgtap with schema extensions; select plan(N); ... select * from finish(); rollback;`.

Tạo người dùng thử (trigger đăng ký chạy theo):
```sql
insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
('11111111-1111-1111-1111-111111111111', 'a@test.local',
 '{"full_name":"Nguoi Dung A","date_of_birth":"1990-01-01","gender":"MALE","consent_health_data":true,"policy_version":"2026-12"}', '{}');
```
Đóng vai người dùng:
```sql
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","user_role":"patient"}';
```

---

### Task 1: Workspace gốc, `packages/config`, Supabase CLI

**Tệp:**
- Tạo: `package.json`, `.nvmrc`, `packages/config/package.json`, `packages/config/tsconfig.base.json`
- Sửa: `.gitignore`, `packages/config/README.md`

**Giao diện:**
- Tạo ra: script gốc `typecheck`, `lint`, `db:start`, `db:stop`, `db:reset`, `db:test`, `db:types`; `@smart-clinic/config/tsconfig.base.json`.

- [ ] **Bước 1: Chuẩn bị nhánh và kiểm tra công cụ**

Chạy: `git switch main && git merge --ff-only docs/chot-thiet-ke && git switch -c feat/phase-1-khoi-tao`
Chạy: `node -v`, `npm -v`, `docker version`
Kỳ vọng: Node 22.x; Docker trả cả Client và Server (Docker Desktop đang chạy). Thiếu thì dừng, báo người dùng cài.

Tệp `docs/sources/originals/# TÀI LIỆU ĐẶC TẢ YÊU CẦU HỆ THỐNG.txt` đang khác HEAD chỉ vì ký tự xuống dòng (CRLF). Không stage tệp này; hỏi người dùng có muốn `git restore` không.

- [ ] **Bước 2: Tạo `package.json` gốc**

`"name": "smart-clinic-ehr"`, `"private": true`, `"workspaces": ["apps/*", "packages/*"]`, `"engines": {"node": ">=22"}`. Scripts:
- `typecheck`: `npm run typecheck --workspaces --if-present`
- `lint`: `npm run lint --workspaces --if-present`
- `db:start`: `supabase start`, `db:stop`: `supabase stop`, `db:reset`: `supabase db reset`, `db:test`: `supabase test db`
- `db:types`: `supabase gen types typescript --local > packages/shared/src/database.types.ts`

`.nvmrc`: `22`.

- [ ] **Bước 3: Tạo `packages/config`**

`package.json`: `"name": "@smart-clinic/config"`, `"private": true`, `"files": ["tsconfig.base.json"]`. `tsconfig.base.json`: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes: false`, `moduleResolution: "Bundler"`, `module: "ESNext"`, `target: "ES2022"`, `skipLibCheck`, `isolatedModules`. Cập nhật README: trạng thái "đã khởi tạo".

- [ ] **Bước 4: Cài Supabase CLI**

Chạy: `npm install supabase --save-dev`
Chạy: `npx supabase --version`
Kỳ vọng: in số phiên bản, không lỗi.

- [ ] **Bước 5: Bổ sung `.gitignore`**

Thêm: `.next/`, `.expo/`, `*.tsbuildinfo`, `supabase/.temp/`, `supabase/.branches/`.

- [ ] **Bước 6: Commit**

```bash
git add package.json package-lock.json .nvmrc .gitignore packages/config
git commit -m "chore: khoi tao npm workspaces, packages/config, supabase cli"
```

### Task 2: `apps/web` (Next.js) với 4 route group

**Tệp:**
- Tạo (sinh bởi CLI): `apps/web/*`
- Tạo: `apps/web/src/app/(patient)/layout.tsx`, `apps/web/src/app/(patient)/patient/page.tsx`, tương tự cho `(reception)/reception`, `(doctor)/doctor`, `(admin)/admin`
- Sửa: `apps/web/package.json`, `apps/web/next.config.ts`, `apps/web/README.md`

**Giao diện:**
- Tiêu thụ: `@smart-clinic/shared` (Task 7) qua `transpilePackages`.
- Tạo ra: script `typecheck` (`tsc --noEmit`), `lint`, `build` của `@smart-clinic/web`.

- [ ] **Bước 1: Tạm chuyển README rồi sinh dự án**

Chạy: `mv apps/web/README.md ../web-README.md.tmp`
Chạy: `npx create-next-app@latest apps/web --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --disable-git`
Chạy: `mv ../web-README.md.tmp apps/web/README.md` (ghi đè README sinh ra)
Kỳ vọng: không có `apps/web/package-lock.json` riêng (xóa nếu CLI tạo, khóa phụ thuộc nằm ở gốc); `npm install` ở gốc chạy sạch.

- [ ] **Bước 2: Đặt tên gói và script**

`apps/web/package.json`: `"name": "@smart-clinic/web"`, thêm `"typecheck": "tsc --noEmit"`, dependency `"@smart-clinic/shared": "*"`. `next.config.ts`: `transpilePackages: ["@smart-clinic/shared"]`.

- [ ] **Bước 3: Tạo 4 route group**

Mỗi group có `layout.tsx` trả `children` và `page.tsx` hiển thị một tiêu đề: "Cổng bệnh nhân", "Cổng lễ tân", "Cổng bác sĩ", "Cổng quản trị". Trang `/` sinh sẵn giữ nguyên.

- [ ] **Bước 4: Kiểm tra**

Chạy: `npm run lint -w @smart-clinic/web && npm run typecheck -w @smart-clinic/web && npm run build -w @smart-clinic/web`
Kỳ vọng: cả ba thành công; bảng route của `next build` có `/patient`, `/reception`, `/doctor`, `/admin`.

- [ ] **Bước 5: Commit**

```bash
git add apps/web package.json package-lock.json
git commit -m "feat(web): khoi tao Next.js voi 4 route group"
```

### Task 3: `apps/mobile` (Expo)

**Tệp:**
- Tạo (sinh bởi CLI): `apps/mobile/*`
- Sửa: `apps/mobile/package.json`, `apps/mobile/app.json`, `apps/mobile/README.md`

**Giao diện:**
- Tạo ra: script `typecheck` của `@smart-clinic/mobile`.

- [ ] **Bước 1: Tạm chuyển README rồi sinh dự án**

Chạy: `mv apps/mobile/README.md ../mobile-README.md.tmp`
Chạy: `npx create-expo-app@latest apps/mobile --template blank-typescript --no-install`
Chạy: `mv ../mobile-README.md.tmp apps/mobile/README.md`, rồi `npm install` ở gốc.

- [ ] **Bước 2: Đặt tên và cấu hình**

`package.json`: `"name": "@smart-clinic/mobile"`, `"typecheck": "tsc --noEmit"`, dependency `"@smart-clinic/shared": "*"`. `app.json`: `name` "Smart Clinic", `slug` "smart-clinic-ehr". Không tạo `metro.config.js` (Expo tự cấu hình Metro cho monorepo).

- [ ] **Bước 3: Kiểm tra**

Chạy: `npm run typecheck -w @smart-clinic/mobile`
Chạy: `cd apps/mobile && npx expo-doctor`
Kỳ vọng: typecheck sạch; expo-doctor không báo lỗi. Nếu báo trùng `react` giữa web và mobile: thêm `"overrides": {"react": "<phiên bản Expo yêu cầu>", "react-dom": "<cùng phiên bản>"}` ở `package.json` gốc (npm dùng `overrides`), `npm install`, chạy lại cả Task 2 bước 4 và bước này.

- [ ] **Bước 4: Commit**

```bash
git add apps/mobile package.json package-lock.json
git commit -m "feat(mobile): khoi tao Expo blank-typescript"
```

### Task 4: `supabase init` và migration `identity_core`

**Tệp:**
- Tạo: `supabase/config.toml` (sinh bởi CLI), `supabase/migrations/<ts>_identity_core.sql`, `supabase/tests/01_identity_core_test.sql`
- Sửa: `supabase/README.md`

**Giao diện:**
- Tạo ra:
  - Enum `public.app_role` (`patient`, `receptionist`, `doctor`, `admin`), `public.gender` (K4), `public.relationship` (`self`, `child`, `parent`, `spouse`, `other`), `public.blood_type` (K4), `public.member_status` (`INVITED`, `ACTIVE`, `REVOKED`, `DECLINED`), `public.device_platform` (`ANDROID`, `IOS`), `public.audit_action` (12 giá trị ở database-design 4.5), `public.consent_purpose` (`HEALTH_DATA_PROCESSING`, `AI_PROCESSING`).
  - Bảng `public.users`, `public.family_profiles`, `public.profile_members`, `public.user_consents`, `public.audit_logs`, `public.profile_devices` đúng cột ở database-design 3.1, 3.2, 3.3, 4.1, 4.5, 4.6; bật RLS cả 6 bảng (chưa có chính sách ở task này).
  - `private.write_audit_log(p_action public.audit_action, p_entity text, p_entity_id text, p_profile_id uuid, p_metadata jsonb default '{}'::jsonb) returns void`, `security definer`; thu hồi quyền chạy từ `public`, `anon`, `authenticated`.
  - Trigger `on_auth_user_created` (after insert on `auth.users`) gọi `private.handle_new_user()`.

- [ ] **Bước 1: Khởi tạo Supabase**

Chạy: `npx supabase init` (trả lời N cho các câu hỏi cài đặt trình soạn thảo). Giữ `README.md` và các `.gitkeep` có sẵn.
Sửa `config.toml`: `project_id = "smart-clinic-ehr"`; `[auth.email] enable_confirmations = true`.
Chạy: `npm run db:start` rồi `npx supabase status`
Kỳ vọng: có API URL, DB URL, Studio URL cục bộ.

- [ ] **Bước 2: Viết test thất bại `supabase/tests/01_identity_core_test.sql`**

```sql
select has_table('public','users','users exists');
select has_table('public','family_profiles','family_profiles exists');
select enum_has_labels('public','blood_type', array['A_POS','A_NEG','B_POS','B_NEG','AB_POS','AB_NEG','O_POS','O_NEG','UNKNOWN'],'blood_type labels');

-- người dùng A đăng ký (mẫu dùng chung), gửi thêm "app_role":"admin" trong raw_user_meta_data
select is((select role::text from public.users where id='1111...1111'),'patient','test_signup_ignores_role_in_user_metadata');
select is((select count(*)::int from public.family_profiles where owner_user_id='1111...1111' and relationship='self'),1,'signup creates one self profile');
select is((select full_name from public.family_profiles where owner_user_id='1111...1111' and relationship='self'),'Nguoi Dung A','self profile copies full_name');
select is((select count(*)::int from public.user_consents where user_id='1111...1111' and purpose='HEALTH_DATA_PROCESSING' and policy_version='2026-12'),1,'signup stores consent');

select throws_ok($$insert into auth.users (id,email,raw_user_meta_data) values ('22222222-2222-2222-2222-222222222222','b@test.local','{"full_name":"B","date_of_birth":"1990-01-01","gender":"MALE","policy_version":"2026-12"}')$$,'P0001','CONSENT_REQUIRED','signup without consent fails');
select throws_ok($$insert into auth.users (id,email,raw_user_meta_data) values ('33333333-3333-3333-3333-333333333333','c@test.local','{"full_name":"C","date_of_birth":"2999-01-01","gender":"MALE","consent_health_data":true,"policy_version":"2026-12"}')$$,'P0001','DATE_OF_BIRTH_IN_FUTURE','future date of birth fails');

insert into auth.users (id,email,raw_app_meta_data) values ('44444444-4444-4444-4444-444444444444','doctor@test.local','{"app_role":"doctor","full_name":"Bac Si D"}');
select is((select role::text from public.users where id='4444...4444'),'doctor','staff role comes from app metadata');
select is((select count(*)::int from public.family_profiles where owner_user_id='4444...4444'),0,'staff gets no self profile');

select throws_ok($$insert into public.family_profiles (owner_user_id,full_name,date_of_birth,gender,relationship) values ('1111...1111','A2','1990-01-01','MALE','self')$$,'23505',null,'second self profile rejected');
select throws_ok($$insert into public.family_profiles (full_name,date_of_birth,gender,relationship) values ('Vang Lai','1980-01-01','FEMALE','other')$$,'23514',null,'walk-in without owner and phone rejected');
```
(UUID viết tắt `1111...1111` trong kế hoạch là UUID đầy đủ ở mẫu dùng chung.)

- [ ] **Bước 3: Chạy test, xác nhận thất bại**

Chạy: `npm run db:test`
Kỳ vọng: FAIL (bảng chưa có).

- [ ] **Bước 4: Viết migration `identity_core`**

Chạy: `npx supabase migration new identity_core`. Nội dung:
- `create schema if not exists private;` `grant usage on schema private to authenticated;`
- Enum và bảng như mục Giao diện; `family_profiles`: check `owner_user_id is not null or phone is not null`; chỉ mục duy nhất một phần `(owner_user_id) where relationship = 'self' and deleted_at is null`; `profile_members`: chỉ mục duy nhất một phần `(profile_id, user_id) where status in ('INVITED','ACTIVE')`; `profile_devices`: unique `(profile_id, expo_push_token)`; `audit_logs.id` `bigint generated always as identity`, chỉ mục `(actor_user_id, action, occurred_at)`.
- `private.handle_new_user()` (`security definer`): vai trò = `raw_app_meta_data->>'app_role'` nếu thuộc `receptionist`, `doctor`, `admin`, ngược lại `patient` (K5). Chèn `public.users` (email từ `auth.users.email`, `full_name` từ metadata tương ứng). Nếu `patient`: thiếu `consent_health_data = true` thì `CONSENT_REQUIRED`; tạo hồ sơ `self` (họ tên, ngày sinh, giới tính, SĐT nếu có, `created_by` = id mới) và dòng `user_consents` `HEALTH_DATA_PROCESSING` với `policy_version` từ metadata.
- Trigger `before insert or update` trên `family_profiles` gọi `private.guard_family_profile()`: `date_of_birth > current_date` thì `DATE_OF_BIRTH_IN_FUTURE` (không dùng check vì `current_date` không bất biến); cập nhật `updated_at`. Phần chặn theo vai trò ở Task 5.
- Trigger `after insert or update` trên `family_profiles` ghi `private.write_audit_log` (`CREATE`, `UPDATE`, hoặc `DELETE` khi `deleted_at` vừa được đặt; `metadata` không chứa dữ liệu hồ sơ).

- [ ] **Bước 5: Chạy lại test**

Chạy: `npm run db:reset && npm run db:test`
Kỳ vọng: PASS toàn bộ `01_identity_core_test.sql`.

- [ ] **Bước 6: Commit**

```bash
git add supabase
git commit -m "feat(db): migration identity_core va trigger dang ky"
```

### Task 5: Hook vai trò, hàm trợ giúp, RLS (`auth_hook_and_rls`)

**Tệp:**
- Tạo: `supabase/migrations/<ts>_auth_hook_and_rls.sql`, `supabase/tests/02_auth_hook_test.sql`, `supabase/tests/03_users_rls_test.sql`, `supabase/tests/04_family_profiles_rls_test.sql`, `supabase/tests/05_consents_audit_devices_rls_test.sql`
- Sửa: `supabase/config.toml`

**Giao diện:**
- Tiêu thụ: bảng và enum của Task 4.
- Tạo ra:
  - `public.custom_access_token_hook(event jsonb) returns jsonb` (`stable`): claim `user_role` = `users.role` khi `is_active`, JSON `null` khi không (K7). `grant execute ... to supabase_auth_admin`; `revoke ... from authenticated, anon, public`; chính sách `select` trên `public.users` cho `supabase_auth_admin`.
  - `private.app_role() returns public.app_role` — đọc `auth.jwt() ->> 'user_role'`, chuỗi rỗng hoặc null thì null.
  - `private.is_profile_owner(p uuid) returns boolean`, `private.is_profile_member(p uuid) returns boolean`, `private.can_view_profile(p uuid) returns boolean` — đúng định nghĩa database-design mục 2, cộng điều kiện `private.app_role() = 'patient'`. Tất cả `security definer`, `stable`, `grant execute to authenticated`.
  - `public.withdraw_consent(p_consent_id uuid) returns void`.
  - `public.soft_delete_profile(p_profile_id uuid) returns void`: chỉ chủ hồ sơ; hồ sơ `self` thì `SELF_PROFILE_LOCKED`; đặt `deleted_at`. Xóa mềm phải qua hàm này vì `UPDATE` trực tiếp đặt `deleted_at` sẽ làm dòng mới trượt khỏi chính sách select (`deleted_at is null`).

- [ ] **Bước 1: Viết test thất bại**

`02_auth_hook_test.sql`:
```sql
select is((public.custom_access_token_hook(jsonb_build_object('user_id','1111...1111','claims','{}'::jsonb))->'claims'->>'user_role'),'patient','hook adds patient role');
update public.users set is_active=false where id='1111...1111';
select ok((public.custom_access_token_hook(jsonb_build_object('user_id','1111...1111','claims','{}'::jsonb))->'claims'->'user_role') = 'null'::jsonb,'inactive user gets null role');
```
`03_users_rls_test.sql` (người dùng A, B là `patient`; E là `admin` qua `raw_app_meta_data`):
```sql
-- đóng vai A
select results_eq($$select full_name from public.users$$, array['Nguoi Dung A'],'patient reads only own user row');
select throws_ok($$update public.users set role='admin' where id='1111...1111'$$,'P0001','FORBIDDEN_COLUMN','patient_cannot_change_role');
select throws_ok($$update public.users set is_active=false where id='1111...1111'$$,'P0001','FORBIDDEN_COLUMN','patient cannot change is_active');
select results_eq($$update public.users set phone='0900000000' where id='1111...1111' returning phone$$, array['0900000000'],'patient updates own phone');
-- đóng vai admin E
select results_eq($$select count(*)::int from public.users$$, array[3],'admin reads all users');
-- đóng vai A với claim user_role null
select is_empty($$select * from public.users$$,'inactive_user_sees_nothing');
```
`04_family_profiles_rls_test.sql`:
```sql
-- đóng vai A
select results_eq($$insert into public.family_profiles (owner_user_id,full_name,date_of_birth,gender,relationship) values ('1111...1111','Con A','2018-05-05','FEMALE','child') returning full_name$$, array['Con A'],'owner adds child profile');
select throws_ok($$insert into public.family_profiles (owner_user_id,full_name,date_of_birth,gender,relationship) values ('2222...2222','Gia','2018-05-05','FEMALE','child')$$,'42501',null,'cannot create profile for another owner');
select throws_ok($$update public.family_profiles set relationship='child' where owner_user_id='1111...1111' and relationship='self'$$,'P0001','SELF_PROFILE_LOCKED','cannot change self relationship');
select throws_ok($$select public.soft_delete_profile((select id from public.family_profiles where owner_user_id='1111...1111' and relationship='self'))$$,'P0001','SELF_PROFILE_LOCKED','cannot soft delete self');
select throws_ok($$update public.family_profiles set deleted_at=now() where full_name='Con A'$$,'P0001','FORBIDDEN_COLUMN','no direct soft delete');
select lives_ok($$select public.soft_delete_profile((select id from public.family_profiles where full_name='Con A'))$$,'owner soft deletes child');
select is_empty($$select * from public.family_profiles where full_name='Con A'$$,'soft deleted profile hidden from owner');
-- đóng vai B
select is_empty($$select * from public.family_profiles where owner_user_id='1111...1111'$$,'other patient sees nothing of A');
select is_empty($$update public.family_profiles set full_name='X' where owner_user_id='1111...1111' returning 1$$,'other patient updates nothing');
-- đóng vai lễ tân R
select results_eq($$insert into public.family_profiles (full_name,date_of_birth,gender,relationship,phone) values ('Vang Lai','1980-01-01','FEMALE','other','0911111111') returning full_name$$, array['Vang Lai'],'receptionist creates walk-in');
select is_empty($$update public.family_profiles set full_name='X' where owner_user_id='1111...1111' returning 1$$,'receptionist cannot edit owned profile');
select throws_ok($$delete from public.family_profiles$$,'42501',null,'no hard delete');
select is((select count(*)::int from public.audit_logs where entity='family_profiles' and action='DELETE'),1,'soft delete audited');
```
`05_consents_audit_devices_rls_test.sql`:
```sql
-- đóng vai A
select results_eq($$select purpose::text from public.user_consents$$, array['HEALTH_DATA_PROCESSING'],'patient reads own consent');
select lives_ok($$select public.withdraw_consent((select id from public.user_consents limit 1))$$,'patient withdraws own consent');
select isnt((select withdrawn_at from public.user_consents where user_id='1111...1111' limit 1), null,'withdrawn_at set');
select is_empty($$select * from public.audit_logs$$,'patient cannot read audit_logs');
select results_eq($$insert into public.profile_devices (profile_id,device_name,expo_push_token,platform,registered_by) select id,'Pixel','ExponentPushToken[a]','ANDROID','1111...1111' from public.family_profiles where owner_user_id='1111...1111' and relationship='self' returning device_name$$, array['Pixel'],'owner registers device');
-- đóng vai B
select throws_ok($$insert into public.profile_devices (profile_id,device_name,expo_push_token,platform,registered_by) select id,'X','ExponentPushToken[b]','IOS','2222...2222' from public.family_profiles where owner_user_id='1111...1111' limit 1$$,'42501',null,'cannot register device on others profile');
select is_empty($$select * from public.profile_devices$$,'other patient sees no devices');
-- đóng vai admin E
select ok((select count(*) from public.audit_logs) > 0,'admin reads audit_logs');
select is_empty($$select * from public.profile_devices$$,'admin sees no devices');
```
Các tài khoản R (lễ tân) và E (admin) tạo bằng `raw_app_meta_data` như bác sĩ ở Task 4. Mỗi `throws_ok` từ chối ghi phải kèm một câu kiểm tra dòng đích còn nguyên khi dòng đó tồn tại.

- [ ] **Bước 2: Chạy test, xác nhận thất bại**

Chạy: `npm run db:test`
Kỳ vọng: FAIL ở `02`–`05`.

- [ ] **Bước 3: Viết migration `auth_hook_and_rls`**

Chạy: `npx supabase migration new auth_hook_and_rls`. Nội dung:
- Hook và hàm trợ giúp như mục Giao diện.
- Trigger `before update` trên `public.users` (`private.guard_user_columns()`): đổi `role`, `is_active`, `email` khi `current_user = 'authenticated'` và `private.app_role()` khác `admin` thì `FORBIDDEN_COLUMN`; cập nhật `updated_at`. Dùng `current_user` để hàm `security definer` (chạy với quyền chủ hàm) không bị chặn.
- Mở rộng `private.guard_family_profile()` (khi `current_user = 'authenticated'`): với hồ sơ `self`, đổi `relationship` hoặc `owner_user_id` thì `SELF_PROFILE_LOCKED`; đặt `deleted_at` trực tiếp thì `FORBIDDEN_COLUMN` (chỉ qua `soft_delete_profile`); không phải `admin` mà đổi `owner_user_id` của hồ sơ đã có chủ thì `FORBIDDEN_COLUMN`; không đổi `relationship` thành `self`.
- Chính sách theo database-design mục 5 cho 5 bảng (`users`, `family_profiles`, `user_consents`, `audit_logs`, `profile_devices`), trừ phần của bác sĩ (phase sau) và phần lễ tân đọc họ tên người đặt lịch (phase lịch hẹn):
  - `users`: select/update dòng của mình (vai trò khác null); admin select/update tất cả.
  - `family_profiles`: select khi `deleted_at is null and private.can_view_profile(id)`, hoặc vai trò `receptionist`/`admin`; insert bởi `patient` khi `owner_user_id = (select auth.uid())` và `relationship <> 'self'`, bởi `receptionist` khi `owner_user_id is null`; update bởi chủ (`private.is_profile_owner(id)`) hoặc `receptionist` khi `owner_user_id is null`; không có chính sách delete.
  - `user_consents`: select của mình hoặc admin; insert của mình với `profile_id is null or private.is_profile_owner(profile_id)`; rút lại chỉ qua `public.withdraw_consent`.
  - `audit_logs`: select chỉ admin; không chính sách ghi.
  - `profile_devices`: mọi thao tác khi `registered_by = (select auth.uid())` và `private.can_view_profile(profile_id)`.
- `config.toml`: `[auth.hook.custom_access_token] enabled = true`, `uri = "pg-functions://postgres/public/custom_access_token_hook"`.

- [ ] **Bước 4: Chạy lại test**

Chạy: `npx supabase stop && npm run db:start && npm run db:reset && npm run db:test`
Kỳ vọng: PASS `01`–`05`.

- [ ] **Bước 5: Kiểm tra hook thật qua Auth**

Đăng ký một người dùng giả lập bằng Studio cục bộ (Authentication) với metadata như mẫu, xác nhận email trong hộp thư cục bộ (Mailpit/Inbucket ở `npx supabase status`), đăng nhập qua `POST {API_URL}/auth/v1/token?grant_type=password` với khóa `anon`/publishable; giải mã `access_token` (base64 phần giữa).
Kỳ vọng: payload có `"user_role":"patient"`.

- [ ] **Bước 6: Commit**

```bash
git add supabase
git commit -m "feat(db): hook vai tro, ham tro giup phan quyen va RLS loi dinh danh"
```

### Task 6: Liên kết người thân (`profile_members`)

**Tệp:**
- Tạo: `supabase/migrations/<ts>_profile_members.sql`, `supabase/tests/06_profile_members_test.sql`

**Giao diện:**
- Tiêu thụ: `private.is_profile_owner`, `private.can_view_profile`, `private.write_audit_log`.
- Tạo ra (đều `security definer`, `grant execute to authenticated`):
  - `public.invite_profile_member(p_profile_id uuid, p_email text) returns uuid`. Lỗi: `NOT_PROFILE_OWNER`, `MEMBER_EMAIL_NOT_FOUND`, `MEMBER_NOT_PATIENT`, `MEMBER_IS_OWNER`, `MEMBER_ALREADY_LINKED`.
  - `public.respond_profile_invitation(p_member_id uuid, p_accept boolean) returns public.member_status`. Lỗi: `INVITATION_NOT_FOUND` (không phải của người gọi hoặc không còn `INVITED`).
  - `public.revoke_profile_member(p_member_id uuid) returns void`. Lỗi: `NOT_PROFILE_OWNER`. Đặt `REVOKED`, `revoked_at`, và `is_active = false` cho `profile_devices` của hồ sơ đó do thành viên đăng ký.
  - Mọi thay đổi ghi `audit_logs` `MEMBER_CHANGE`.

- [ ] **Bước 1: Viết test thất bại `06_profile_members_test.sql`**

Người dùng A (chủ), M (người thân, `patient`), S (bác sĩ).
```sql
-- đóng vai A
select throws_ok($$select public.invite_profile_member((select id from public.family_profiles where owner_user_id='1111...1111' and relationship='self'),'none@test.local')$$,'P0001','MEMBER_EMAIL_NOT_FOUND','unknown email');
select throws_ok($$select public.invite_profile_member(<hồ sơ self của A>,'doctor@test.local')$$,'P0001','MEMBER_NOT_PATIENT','staff cannot be member');
select throws_ok($$select public.invite_profile_member(<hồ sơ self của A>,'a@test.local')$$,'P0001','MEMBER_IS_OWNER','cannot invite owner');
select isnt(public.invite_profile_member(<hồ sơ con của A>,'m@test.local'), null,'owner invites relative');
select throws_ok($$select public.invite_profile_member(<hồ sơ con của A>,'m@test.local')$$,'P0001','MEMBER_ALREADY_LINKED','duplicate invite');
-- đóng vai M
select is_empty($$select * from public.family_profiles where owner_user_id='1111...1111'$$,'invited member cannot see profile yet');
select is(public.respond_profile_invitation(<id lời mời>, true),'ACTIVE'::public.member_status,'member accepts');
select results_eq($$select full_name from public.family_profiles where owner_user_id='1111...1111'$$, array['Con A'],'active member sees only linked profile');
insert into public.profile_devices (...) values (<hồ sơ con của A>,'May M','ExponentPushToken[m]','ANDROID','<M>');
-- đóng vai A
select lives_ok($$select public.revoke_profile_member(<id lời mời>)$$,'owner revokes');
select is((select is_active from public.profile_devices where expo_push_token='ExponentPushToken[m]'), false,'revoked member device deactivated');
-- đóng vai M
select is_empty($$select * from public.family_profiles where owner_user_id='1111...1111'$$,'revoked_member_loses_access');
select throws_ok($$insert into public.profile_members (profile_id,user_id,status) values (<hồ sơ con của A>,'<M>','ACTIVE')$$,'42501',null,'no direct insert into profile_members');
```
Đọc `is((select is_active ...))` ở vai `postgres` (`reset role`) vì máy của M không còn thuộc hồ sơ M xem được.

- [ ] **Bước 2: Chạy test, xác nhận thất bại**

Chạy: `npm run db:test` → FAIL ở `06`.

- [ ] **Bước 3: Viết migration `profile_members`**

Chạy: `npx supabase migration new profile_members`. Ba hàm như mục Giao diện; chính sách `profile_members`: select khi `user_id = (select auth.uid())` hoặc `private.is_profile_owner(profile_id)`; không chính sách ghi.

- [ ] **Bước 4: Chạy lại toàn bộ test**

Chạy: `npm run db:reset && npm run db:test` → PASS `01`–`06`.

- [ ] **Bước 5: Commit**

```bash
git add supabase
git commit -m "feat(db): lien ket nguoi than qua profile_members"
```

### Task 7: `packages/shared` và kiểu dữ liệu sinh từ schema

**Tệp:**
- Tạo: `packages/shared/package.json`, `packages/shared/tsconfig.json`, `packages/shared/src/database.types.ts` (sinh), `packages/shared/src/index.ts`
- Sửa: `packages/shared/README.md`

**Giao diện:**
- Tạo ra: `export type { Database } from './database.types'`; `export type AppRole = Database['public']['Enums']['app_role']`; `export { Constants } from './database.types'` (Supabase CLI hiện sinh kèm `Constants` chứa giá trị enum; nếu bản CLI không sinh thì bỏ dòng này).

- [ ] **Bước 1: Tạo gói**

`package.json`: `"name": "@smart-clinic/shared"`, `"private": true`, `"main": "src/index.ts"`, `"types": "src/index.ts"`, `"typecheck": "tsc --noEmit"`, devDependency `"@smart-clinic/config": "*"`, `typescript`. `tsconfig.json` kế thừa `@smart-clinic/config/tsconfig.base.json`, `include: ["src"]`.

- [ ] **Bước 2: Sinh kiểu và xuất**

Chạy: `npm run db:types`
Kỳ vọng: `database.types.ts` có `family_profiles`, `profile_members`, enum `app_role`.
Viết `src/index.ts` như mục Giao diện.

- [ ] **Bước 3: Kiểm tra liên kết workspace**

Thêm vào `apps/web/src/app/(admin)/admin/page.tsx` và `apps/mobile/App.tsx` một `import type { AppRole } from "@smart-clinic/shared"` dùng để gõ kiểu một hằng hiển thị vai trò của cổng (web: `"admin"`; mobile: `"patient"`).
Chạy: `npm run typecheck` (gốc)
Chạy: `node -e "console.log(require.resolve('@smart-clinic/shared/package.json',{paths:['apps/mobile']}))"`
Kỳ vọng: typecheck sạch ở cả 3 workspace; lệnh `node` in đường dẫn tới `packages/shared/package.json`.
Chạy: `npm run build -w @smart-clinic/web` → thành công.

- [ ] **Bước 4: Commit**

```bash
git add packages/shared apps/web/src apps/mobile/App.tsx
git commit -m "feat(shared): kieu du lieu sinh tu schema dung chung cho web va mobile"
```

### Task 8: Cập nhật tài liệu và kiểm tra cuối phase

**Tệp:**
- Sửa: `CLAUDE.md` (mục Trạng thái), `docs/04-progress/PROGRESS.md`, `docs/02-architecture/repository-structure.md` (mục "Chưa làm": ghi K1 npm workspaces, bỏ các việc đã xong), `apps/web/README.md`, `apps/mobile/README.md`, `supabase/README.md` (trạng thái "đã khởi tạo", danh sách migration)

- [ ] **Bước 1: Chạy toàn bộ kiểm tra từ trạng thái sạch**

Chạy: `npm ci && npm run lint && npm run typecheck && npm run build -w @smart-clinic/web && npm run db:reset && npm run db:test && (cd apps/mobile && npx expo-doctor)`
Kỳ vọng: tất cả thành công; pgTAP báo đủ số test của `01`–`06`.

- [ ] **Bước 2: Quét bí mật**

Chạy: `git grep -nIE "AIza|sk-[A-Za-z0-9]{20}|sb_secret_|service_role.{0,5}ey|BEGIN [A-Z ]*PRIVATE KEY"`
Kỳ vọng: không có kết quả (khóa cục bộ của `supabase status` không được chép vào repo; `.env*` đã bị bỏ qua).

- [ ] **Bước 3: Cập nhật tài liệu**

PROGRESS: thêm dòng nhật ký phase 1 và "Việc kế tiếp" là kế hoạch phase 2 (danh mục, dị ứng, bệnh nền, chia sẻ hồ sơ, đăng nhập web). CLAUDE.md: "Phase 1 xong". READMEs: đổi trạng thái khung rỗng thành đã khởi tạo.

- [ ] **Bước 4: Commit và báo người dùng**

```bash
git add CLAUDE.md docs apps/web/README.md apps/mobile/README.md supabase/README.md
git commit -m "docs: cap nhat tien do sau phase 1"
```
Không gộp vào `main`, không push; báo người dùng để họ quyết định.
