# Phase 2: Dữ liệu sức khỏe tự khai, chia sẻ hồ sơ, đăng nhập web – Kế hoạch thực thi

> **Dành cho agent thực thi:** BẮT BUỘC dùng skill superpowers:subagent-driven-development hoặc superpowers:executing-plans để làm theo từng task. Các bước dùng ô đánh dấu (`- [ ]`) để theo dõi.

- **Ngày**: 2026-12-12
- **Trạng thái**: xong (2026-12-13), trừ Task 8 vì chưa có tệp ICD-10; đã gộp vào `main` (2026-12-13), chưa push

**Mục tiêu:** Bệnh nhân đăng ký, xác nhận email và đăng nhập web được; nhân viên đăng nhập vào đúng cổng của mình. CSDL có danh mục hoạt chất và ICD-10, dị ứng, bệnh nền, nhóm máu, liên kết chia sẻ hồ sơ, đều có kiểm quyền, nhật ký và pgTAP.

**Kiến trúc:** Dữ liệu sức khỏe tự khai chỉ đọc và ghi qua hàm RPC `security definer`, nên mọi lần đọc đều có dòng `READ` trong `audit_logs`; bảng không cấp quyền trực tiếp cho client. Người ngoài xem liên kết chia sẻ qua Edge Function gọi một RPC chỉ khóa bí mật dùng được. Web dùng `@supabase/ssr` giữ phiên bằng cookie, `proxy.ts` làm mới phiên, layout từng cổng kiểm vai trò; RLS vẫn là lớp bảo vệ thật.

**Tech stack:** như Phase 1, thêm `@supabase/supabase-js`, `@supabase/ssr`, `zod`, `@playwright/test`, và `npm:@supabase/server@1` trong Edge Function (Deno).

**Đặc tả:** SRS 2.0 (FR-01.1, FR-01.2, FR-01.4), `docs/01-requirements/flows/01-tai-khoan-ho-so-gia-dinh.md` (UC-01, UC-02, UC-04, UC-08), `docs/02-architecture/database-design.md` (mục 1, 2, 3.2, 3.10, 4.2–4.5, 4.8, 5), ADR-0002.

## Phạm vi
- **Có:**
  - Bảng `active_ingredients`, `icd10_codes`, `profile_health_info`, `profile_allergies`, `profile_conditions`, `profile_share_links` cùng hàm và RLS.
  - Mục 10, 11, 12 của `docs/90-decisions-pending.md`.
  - Edge Function `view-shared-profile`.
  - Web: trang đầu, đăng ký, xác nhận email, đăng nhập, đăng xuất, chính sách dữ liệu, chặn sai cổng.
  - Kiểm thử đầu-cuối bằng Playwright trên Supabase cục bộ.
- **Không:**
  - Giao diện quản lý hồ sơ, dị ứng, bệnh nền, thành viên, chia sẻ (kể cả mã QR và trang xem cho bác sĩ tuyến ngoài): Phase 3, cùng lúc đưa vào shadcn/ui và TanStack Query.
  - Quyền của bác sĩ với dị ứng, bệnh nền (`is_treating_doctor`): phase đặt lịch, vì cần bảng `appointments`.
  - `drugs`, `drug_ingredients`, `drug_interactions`, `drug_condition_rules`, `lab_test_catalog`: phase kê đơn.
  - "Thuốc đang dùng" trong bản chia sẻ (UC-08): phase kê đơn thêm vào `view_shared_profile`.
  - Tài khoản nhân viên (mục 7), xóa tài khoản (mục 13), quên mật khẩu (chưa có trong đặc tả), đăng nhập trên app di động.

## Quyết định của kế hoạch (người dùng duyệt cùng kế hoạch)
| # | Quyết định | Lý do |
|---|---|---|
| L1 | Mục 10: chuyển `blood_type` sang bảng mới `profile_health_info` (bảng bổ sung thứ 13), kèm `height_cm`, `weight_kg` | Lễ tân và quản trị viên không còn thấy nhóm máu. FR-01.2 yêu cầu chiều cao, cân nặng trong hồ sơ nhưng thiết kế CSDL chưa có chỗ lưu |
| L2 | Bảng sức khỏe không cấp SELECT, INSERT, UPDATE cho client; đọc qua `get_profile_health`, ghi qua hàm | Đặc tả yêu cầu ghi nhật ký mọi lần đọc; đọc thẳng bảng thì không ghi được. Quyền thực tế vẫn đúng ma trận mục 5 |
| L3 | Mục 11: email không có tài khoản và email của nhân viên cùng trả `MEMBER_EMAIL_NOT_FOUND`; bỏ `MEMBER_NOT_PATIENT` | Không lộ email nhân viên. Vẫn dò được email nào có tài khoản bệnh nhân; đây là hệ quả của UC-05 |
| L4 | Mục 12: trigger ghi `STATUS_CHANGE` khi `users.role` hoặc `users.is_active` đổi, kèm giá trị cũ và mới | Truy vết được ai khóa, ai đổi quyền |
| L5 | ICD-10: tạo bảng và hàm tìm; nạp danh mục đầy đủ ở Task 8, **chỉ khi có tệp Excel do người dùng tải** | PDF Thông tư 06/2026/TT-BYT (5 trang) không kèm phụ lục. Bản Excel tìm được nằm ở LuatVietnam, cần tài khoản thành viên. Chưa có tệp thì bệnh nền vẫn nhập được bằng chữ |
| L6 | `icd10_codes.is_active = false` khi cột 26 có đánh dấu | Thông tư cấm dùng các mã này vì đã có mã 4 hoặc 5 ký tự cụ thể hơn; hàm tìm không trả chúng |
| L7 | `active_ingredients`: nạp trước 34 hoạt chất hay gây dị ứng, trong migration; các hoạt chất khác thêm ở phase kê đơn | Đủ để khai dị ứng có đối chiếu |
| L8 | Liên kết chia sẻ: mã 32 byte ngẫu nhiên, CSDL chỉ lưu SHA-256; quá 10 lần sai trong 15 phút từ một địa chỉ thì chặn. Địa chỉ IP lưu dạng HMAC | UC-08 yêu cầu giới hạn số lần thử. Lớp bảo vệ chính là độ dài mã, vì địa chỉ IP giả được |
| L9 | Mật khẩu tối thiểu 8 ký tự (đang là 6) | Ghi chú Phase 1 |
| L10 | Đăng ký trùng email hiện cùng thông báo như đăng ký mới ("Kiểm tra hộp thư") | Supabase Auth cố ý không báo trùng; hiện lỗi riêng sẽ lộ email có tài khoản |
| L11 | Trang chính sách dữ liệu `/privacy`, phiên bản `2026-12`; nội dung ở Task 6 cần người dùng đọc duyệt | Không thể xin đồng ý với chính sách mà người đăng ký không đọc được |
| L12 | Giao diện phase này dùng Tailwind và phần tử HTML gốc | Chỉ có ba biểu mẫu; shadcn/ui vào cùng Phase 3 |
| L13 | Làm trên nhánh `feat/phase-2-suc-khoe-dang-nhap` tách từ `main` | |

## Ràng buộc chung
- Không comment trong mã. Dòng `--` trong khối test của kế hoạch là ghi chú, không chép vào tệp.
- Chỉ dữ liệu giả lập, email thử đuôi `@test.local`. Không khóa, không mật khẩu trong repo; mật khẩu thử sinh ngẫu nhiên lúc chạy.
- Khóa bí mật chỉ có trong Edge Function và tiến trình Playwright trên máy; không có tiền tố `NEXT_PUBLIC_`.
- Migration cũ giữ nguyên; mọi thay đổi là migration mới tạo bằng `npx supabase migration new <tên>`.
- Hàm `security definer`: `set search_path = ''`, tên đầy đủ schema, `revoke execute ... from public, anon` rồi cấp đúng vai trò. Với hàm và bảng mới phải revoke tường minh cả `authenticated` và `service_role` khi không dùng: quyền mặc định của schema `public` cấp cho cả ba vai trò (đã kiểm trên CSDL cục bộ).
- Lỗi nghiệp vụ: `errcode = 'P0001'`, `message` là mã viết hoa.
- Giao diện tiếng Việt. Component không truy vấn CSDL trực tiếp, đi qua `packages/shared`.
- Phía máy chủ xác thực bằng `auth.getClaims()`, không dùng `getSession()` để quyết định quyền.
- `cacheComponents` đang bật: đọc cookie phải nằm trong `<Suspense>`.
- Build trong shell của agent: `NEXT_TELEMETRY_DISABLED=1`.
- Commit có đuôi `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Trọng tâm rà soát
1. Liên kết còn hạn nhưng hồ sơ đã xóa mềm hoặc chủ hồ sơ bị khóa: không trả dữ liệu (Task 4, `link_dies_with_profile`, `link_dies_with_locked_owner`).
2. Tìm ICD-10 với chuỗi có `%`, `_`, chữ hoa, có dấu hoặc chỉ có khoảng trắng: không trả toàn bộ danh mục (Task 1).
3. Thành viên liên kết, hoặc chủ hồ sơ, sửa dị ứng do bác sĩ ghi: bị từ chối (Task 3).
4. Mở liên kết xác nhận email lần hai hoặc khi đã hết hạn: hiện thông báo tiếng Việt, vẫn đăng nhập được nếu đã xác nhận (Task 6).
5. Tài khoản bị khóa đăng nhập hoặc bị khóa giữa phiên: thấy thông báo khóa, không bị chuyển trang vòng lặp (Task 5).

## Cấu trúc tệp mới
```
supabase/migrations/<ts>_catalog.sql               Task 1
supabase/migrations/<ts>_access_audit.sql          Task 2
supabase/migrations/<ts>_profile_health.sql        Task 3
supabase/migrations/<ts>_profile_share_links.sql   Task 4
supabase/tests/08..11_*.sql                        Task 1–4
supabase/functions/view-shared-profile/index.ts    Task 7
supabase/templates/confirmation.html               Task 6
packages/shared/src/auth.ts                        Task 5
apps/web/src/proxy.ts, src/lib/supabase/, src/lib/auth.ts, src/app/(auth)/   Task 5, 6
tests/e2e/                                         Task 5–7
scripts/icd10_to_sql.py                            Task 8
```

---

### Task 1: Danh mục hoạt chất và ICD-10

**Tệp:** Tạo migration `catalog`, `supabase/tests/08_catalog_test.sql`.

**Giao diện tạo ra:**
- `public.active_ingredients(id uuid, name text unique, atc_code text, description text)`
- `public.icd10_codes(code text PK, name_vi text not null, name_en text, chapter text, allow_primary_diagnosis boolean not null default true, is_active boolean not null default true)`
- `private.normalize_search(p_text text) returns text`, `immutable`
- `public.search_icd10_codes(p_query text, p_limit int default 20) returns table (code text, name_vi text, allow_primary_diagnosis boolean)`, `stable`, `security invoker`

- [ ] **Bước 1: Tạo nhánh.** `git switch main && git switch -c feat/phase-2-suc-khoe-dang-nhap`; cây làm việc phải sạch (các sửa đổi tài liệu của mục 8, 9 và kế hoạch này được commit vào `main` trước).

- [ ] **Bước 2: Viết test.** Nạp bốn mã giả lập trong test: `('I10','Tăng huyết áp vô căn',true,true)`, `('E11','Đái tháo đường típ 2',true,false)`, `('E11.9','Đái tháo đường típ 2 chưa có biến chứng',true,true)`, `('Z99_T','Mã thử 100%',false,true)`.

```sql
select is(private.normalize_search('  Tăng  HUYẾT áp Đái '), 'tang huyet ap dai', 'lowercase, unaccent, single spaces');
select results_eq($$select code from public.search_icd10_codes('tang huyet')$$, array['I10'], 'unaccented query');
select results_eq($$select code from public.search_icd10_codes('TĂNG HUYẾT')$$, array['I10'], 'accented uppercase query');
select results_eq($$select code from public.search_icd10_codes('e11')$$, array['E11.9'], 'code prefix, inactive code hidden');
select results_eq($$select code from public.search_icd10_codes('100%')$$, array['Z99_T'], 'percent is literal');
select is_empty($$select * from public.search_icd10_codes('_')$$ , 'underscore is literal');
select is_empty($$select * from public.search_icd10_codes('   ')$$, 'blank query returns nothing');
select is_empty($$select * from public.search_icd10_codes(null)$$, 'null query returns nothing');
select is((select count(*)::int from public.active_ingredients), 34, 'seeded ingredients');
```
Test `'_'` đúng vì tên đã chuẩn hóa không mã nào chứa `_`, còn tiền tố mã `_` không khớp `Z99_T`. Thêm kiểm quyền: bệnh nhân, lễ tân, bác sĩ đọc được cả hai bảng; bệnh nhân INSERT bị `42501`; quản trị viên thêm, sửa, xóa được; `anon` và người có `user_role` null không đọc được dòng nào; `p_limit` bằng 1000 chỉ trả tối đa 50 dòng (nạp thêm 60 mã trong test).

- [ ] **Bước 3: Chạy `npm run db:test`.** Kỳ vọng: tệp 08 lỗi vì thiếu bảng.

- [ ] **Bước 4: Viết migration.**
  - `create extension if not exists unaccent with schema extensions;` và tương tự `pg_trgm`.
  - `normalize_search`: `btrim`, gộp khoảng trắng, `lower`, `extensions.unaccent('extensions.unaccent'::regdictionary, ...)`. Cấp execute cho `authenticated`.
  - `search_icd10_codes`: chỉ mã `is_active`; khớp khi `code` bắt đầu bằng chuỗi nhập (không phân biệt hoa thường) hoặc tên đã chuẩn hóa chứa chuỗi đã chuẩn hóa; thoát `\`, `%`, `_` trước khi dùng `like`. Thứ tự: khớp tiền tố mã trước, rồi `extensions.similarity` giảm dần, rồi `code`. Giới hạn `least(greatest(coalesce(p_limit, 20), 1), 50)`.
  - Chỉ mục GIN `extensions.gin_trgm_ops` trên `private.normalize_search(name_vi)`.
  - RLS: đọc khi `private.app_role()` khác null; ghi khi là `admin`.
  - Nạp 34 hoạt chất, tên INN và mã ATC sau. Trước khi nạp, đối chiếu từng mã tại `https://atcddd.fhi.no/atc_ddd_index/`; mã nào khác thì dùng mã của WHO và ghi vào báo cáo.

| Nhóm | Hoạt chất (ATC) |
|---|---|
| Penicillin | amoxicillin (J01CA04), ampicillin (J01CA01), benzylpenicillin (J01CE01), phenoxymethylpenicillin (J01CE02) |
| Cephalosporin | cefalexin (J01DB01), cefuroxime (J01DC02), ceftriaxone (J01DD04), cefixime (J01DD08) |
| Kháng sinh khác | sulfamethoxazole (J01EC01), trimethoprim (J01EA01), ciprofloxacin (J01MA02), levofloxacin (J01MA12), erythromycin (J01FA01), azithromycin (J01FA10), clarithromycin (J01FA09), clindamycin (J01FF01), tetracycline (J01AA07), doxycycline (J01AA02), metronidazole (J01XD01), vancomycin (J01XA01) |
| Giảm đau, kháng viêm | acetylsalicylic acid (N02BA01), paracetamol (N02BE01), ibuprofen (M01AE01), diclofenac (M01AB05), naproxen (M01AE02), meloxicam (M01AC06), celecoxib (M01AH01), codeine (R05DA04), morphine (N02AA01), tramadol (N02AX02) |
| Khác | allopurinol (M04AA01), carbamazepine (N03AF01), phenytoin (N03AB02), lidocaine (N01BB02) |

- [ ] **Bước 5: Kiểm tra.** `npm run db:reset && npm run db:test`: mọi tệp `ok`. `npx supabase db lint` không báo lỗi.
- [ ] **Bước 6: Commit** `feat(db): danh muc hoat chat va ICD-10, tim ma khong dau`.

---

### Task 2: Nhật ký đổi quyền tài khoản, gộp lỗi lời mời

**Tệp:** Tạo migration `access_audit`, `supabase/tests/09_access_audit_test.sql`; sửa `supabase/tests/06_profile_members_test.sql`.

**Giao diện:** `invite_profile_member(uuid, text)` giữ chữ ký; không còn lỗi `MEMBER_NOT_PATIENT`.

- [ ] **Bước 1: Viết test.** Trong tệp 06, lời mời tới `doctor@test.local` giờ phải trả `MEMBER_EMAIL_NOT_FOUND`. Trong tệp 09:
  - quản trị viên đặt `is_active = false` cho bệnh nhân A: đúng một dòng `audit_logs` có `action = 'STATUS_CHANGE'`, `entity = 'users'`, `entity_id` là mã của A, `actor_user_id` là quản trị viên, `profile_id` null, và
    `metadata = '{"role":{"from":"patient","to":"patient"},"is_active":{"from":true,"to":false}}'::jsonb`;
  - A sửa `phone` của mình: không thêm dòng `STATUS_CHANGE`;
  - quản trị viên cập nhật `is_active` bằng chính giá trị cũ: không thêm dòng;
  - A tự đổi `role`: vẫn lỗi `FORBIDDEN_COLUMN` và không thêm dòng.
- [ ] **Bước 2: Chạy `npm run db:test`.** Kỳ vọng: tệp 06 và 09 có test hỏng.
- [ ] **Bước 3: Viết migration.** `private.audit_user_access()` (`security definer`, trả `trigger`), gắn `after update on public.users for each row when ((old.role, old.is_active) is distinct from (new.role, new.is_active))`. `create or replace` hàm `invite_profile_member`, gộp điều kiện `role = 'patient'` vào câu tìm người dùng.
- [ ] **Bước 4: Kiểm tra.** `npm run db:reset && npm run db:test`: đạt hết.
- [ ] **Bước 5: Commit** `feat(db): ghi nhat ky doi vai tro va khoa tai khoan, gop loi loi moi`.

---

### Task 3: Nhóm máu, dị ứng, bệnh nền

**Tệp:** Tạo migration `profile_health`, `supabase/tests/10_profile_health_test.sql`; sửa `supabase/tests/01_identity_core_test.sql` (danh sách quyền theo cột có `blood_type`).

**Giao diện tạo ra** (tất cả `security definer`, chỉ `authenticated` gọi được):

| Hàm | Trả về |
|---|---|
| `get_profile_health(p_profile_id uuid)` | `jsonb` |
| `save_profile_health_info(p_profile_id uuid, p_blood_type blood_type, p_height_cm numeric default null, p_weight_kg numeric default null)` | `void` |
| `save_profile_allergy(p_profile_id uuid, p_allergen_text text default null, p_ingredient_id uuid default null, p_reaction text default null, p_severity allergy_severity default null, p_id uuid default null)` | `uuid` |
| `delete_profile_allergy(p_id uuid)` | `void` |
| `save_profile_condition(p_profile_id uuid, p_condition_text text default null, p_icd10_code text default null, p_onset_date date default null, p_id uuid default null)` | `uuid` |
| `delete_profile_condition(p_id uuid)` | `void` |

`get_profile_health` trả:
```json
{"blood_type":"O_POS","height_cm":165,"weight_kg":55.5,
 "allergies":[{"id":"…","allergen_text":"amoxicillin","ingredient_id":"…","reaction":"Nổi mẩn","severity":"MODERATE","source":"SELF_REPORTED"}],
 "conditions":[{"id":"…","condition_text":"Tăng huyết áp vô căn","icd10_code":"I10","onset_date":"2020-01-01","source":"SELF_REPORTED"}]}
```
Hồ sơ chưa khai: `blood_type` là `"UNKNOWN"`, hai số là `null`, hai mảng là `[]`. Mảng xếp theo `created_at`.

- [ ] **Bước 1: Viết test.** Người dùng A (chủ), M (thành viên `ACTIVE` của hồ sơ con của A), B (không liên quan), lễ tân, bác sĩ, quản trị viên, A với `user_role` null.

| Tên test | Khẳng định |
|---|---|
| `owner_saves_and_reads` | A lưu nhóm máu, một dị ứng, một bệnh nền rồi đọc lại đúng JSON trên |
| `empty_profile_shape` | hồ sơ chưa khai trả đúng giá trị mặc định |
| `text_falls_back_to_catalog` | chỉ truyền `p_ingredient_id` thì `allergen_text` là tên hoạt chất; chỉ truyền `p_icd10_code` thì `condition_text` là `name_vi` |
| `text_required` | không truyền cả hai, hoặc chữ chỉ có khoảng trắng: `ALLERGEN_REQUIRED`, `CONDITION_REQUIRED` |
| `catalog_must_exist` | mã lạ: `INGREDIENT_NOT_FOUND`, `ICD10_CODE_NOT_FOUND` |
| `onset_not_in_future` | ngày mai theo giờ Việt Nam: `ONSET_DATE_IN_FUTURE` |
| `measure_limits` | chiều cao 29 hoặc 251, cân nặng 0.4 hoặc 301: lỗi `23514`; biên 30, 250, 0.5, 300 nhận |
| `member_reads_only` | M đọc được; mọi hàm ghi trả `NOT_PROFILE_OWNER` |
| `others_blocked` | B, lễ tân, bác sĩ, quản trị viên, A vai trò null: `get_profile_health` trả `PROFILE_NOT_FOUND`, không thêm dòng `READ` |
| `no_direct_access` | `authenticated` không có quyền nào trên ba bảng; `anon` không gọi được hàm nào |
| `doctor_rows_locked` | dòng `source = 'DOCTOR'` (chèn bằng `postgres`): A sửa hoặc xóa trả `RECORD_LOCKED` |
| `update_cannot_move_profile` | A gọi `save_profile_allergy` với `p_id` thuộc hồ sơ khác của chính A: `RECORD_NOT_FOUND` |
| `delete_is_soft` | sau khi xóa, dòng còn trong bảng với `deleted_at` có giá trị, không còn trong JSON; xóa lần hai: `RECORD_NOT_FOUND` |
| `deleted_profile_blocked` | sau `soft_delete_profile`, mọi hàm trả lỗi quyền |
| `audit_rows` | đọc ghi một dòng `READ`/`profile_health`; ghi, sửa, xóa ghi `CREATE`, `UPDATE`, `DELETE` đúng `entity`, `entity_id`, `profile_id`; `metadata` là `{}` |
| `blood_type_moved` | `family_profiles` không còn cột `blood_type` |

- [ ] **Bước 2: Chạy `npm run db:test`.** Kỳ vọng: tệp 10 lỗi vì thiếu hàm.
- [ ] **Bước 3: Viết migration.**
  - Enum `record_source` (`SELF_REPORTED`, `DOCTOR`), `allergy_severity` (`MILD`, `MODERATE`, `SEVERE`).
  - `profile_health_info`: `profile_id` (PK, FK), `blood_type` not null mặc định `UNKNOWN`, `height_cm numeric(4,1)` check 30–250, `weight_kg numeric(4,1)` check 0.5–300, `updated_by`, `updated_at`.
  - `profile_allergies`, `profile_conditions` theo database-design 4.2, 4.3; check chữ không để trống; `recorded_by` là `auth.uid()`; chỉ mục trên `profile_id` với `deleted_at is null`.
  - Chép `blood_type` khác `UNKNOWN` sang `profile_health_info` rồi `alter table public.family_profiles drop column blood_type`.
  - Bật RLS cả ba bảng, không tạo chính sách, revoke hết quyền của `anon`, `authenticated`.
  - Hàm ghi kiểm `is_profile_owner` trước mọi việc khác; hàm xóa và sửa tìm hồ sơ từ dòng dữ liệu, dòng của hồ sơ không thuộc mình cũng trả `RECORD_NOT_FOUND`.
- [ ] **Bước 4: Kiểm tra.** `npm run db:reset && npm run db:test` đạt; `npx supabase db advisors` không có cảnh báo mới ngoài "RLS bật, không có chính sách" của ba bảng này.
- [ ] **Bước 5:** `npm run db:types && npm run typecheck`, kỳ vọng thoát 0.
- [ ] **Bước 6: Commit** `feat(db): nhom mau, di ung, benh nen doc ghi qua ham co nhat ky`.

---

### Task 4: Liên kết chia sẻ hồ sơ

**Tệp:** Tạo migration `profile_share_links`, `supabase/tests/11_share_links_test.sql`.

**Giao diện tạo ra:**
- `create_share_link(p_profile_id uuid, p_duration_minutes int) returns table (id uuid, token text, expires_at timestamptz)`: `authenticated`
- `revoke_share_link(p_link_id uuid) returns void`: `authenticated`
- `view_shared_profile(p_token_hash text, p_ip_hash text) returns jsonb`: **chỉ `service_role`**

`view_shared_profile` không `raise` khi mã sai, vì lỗi sẽ hủy luôn dòng nhật ký của lần thử. Nó trả một trong ba dạng:
```json
{"status":"INVALID"}
{"status":"RATE_LIMITED"}
{"status":"OK","expires_at":"…","profile":{"full_name":"…","birth_year":1990,"blood_type":"O_POS",
  "allergies":[{"allergen_text":"…","reaction":"…","severity":"…","source":"…"}],
  "conditions":[{"condition_text":"…","icd10_code":"…","source":"…"}]}}
```

- [ ] **Bước 1: Viết test.**

| Tên test | Khẳng định |
|---|---|
| `create_returns_token_once` | mã khớp `^[A-Za-z0-9_-]{43}$`; `token_hash` trong bảng bằng `encode(sha256(convert_to(token,'UTF8')),'hex')`; hai lần tạo cho hai mã khác nhau |
| `only_two_durations` | 30 và 1440 nhận; 29, 1441, 0, null: `SHARE_DURATION_INVALID` |
| `only_owner` | M, B, lễ tân, bác sĩ, quản trị viên: `NOT_PROFILE_OWNER` khi tạo; `SHARE_LINK_NOT_FOUND` khi thu hồi |
| `owner_lists_without_hash` | A đọc được dòng của mình; đọc cột `token_hash` bị `42501`; M, B thấy 0 dòng |
| `view_exact_shape` | đúng các khóa trên, không có `id`, ngày sinh đầy đủ, SĐT, số BHYT, chiều cao, cân nặng |
| `view_counts_and_audits` | `view_count` tăng 1, `last_viewed_at` có giá trị, một dòng `SHARE_VIEW` có `actor_user_id` null và `metadata = {"result":"OK","ip_hash":"h1"}` |
| `expired_or_revoked_or_unknown` | cả ba trả đúng `{"status":"INVALID"}` và ghi `SHARE_VIEW` với `result = 'DENIED'` |
| `link_dies_with_profile` | sau `soft_delete_profile` trả `INVALID` |
| `link_dies_with_locked_owner` | chủ hồ sơ `is_active = false` thì trả `INVALID` |
| `rate_limit` | sau 10 lần sai từ `h2`, lần 11 với mã đúng trả `RATE_LIMITED` và không thêm dòng nhật ký; `h3` vẫn xem được; lùi `occurred_at` 16 phút thì `h2` xem lại được |
| `client_cannot_view` | `anon`, `authenticated` gọi `view_shared_profile` bị `42501` |
| `revoke_twice` | lần hai không lỗi và không thêm dòng `SHARE_REVOKE` |

- [ ] **Bước 2: Chạy `npm run db:test`.** Kỳ vọng: tệp 11 lỗi.
- [ ] **Bước 3: Viết migration.** Bảng theo database-design 4.4, check `expires_at <= created_at + interval '24 hours'`. Mã: `extensions.gen_random_bytes(32)` đổi sang base64url, bỏ `=`. Chính sách SELECT cho chủ hồ sơ, cấp quyền theo cột trừ `token_hash`. Đếm lần sai từ `audit_logs` (`actor_user_id is null`, `action = 'SHARE_VIEW'`, 15 phút gần nhất) để dùng chỉ mục sẵn có. Ghi `SHARE_CREATE`, `SHARE_REVOKE`.
- [ ] **Bước 4: Kiểm tra.** `npm run db:reset && npm run db:test`, `npm run db:types && npm run typecheck` đạt.
- [ ] **Bước 5: Commit** `feat(db): lien ket chia se ho so co han, thu hoi va gioi han thu`.

---

### Task 5: Đăng nhập web, chặn sai cổng, khung Playwright

**Tệp:**
- Tạo: `packages/shared/src/auth.ts`; `apps/web/.env.example`; `apps/web/src/lib/supabase/server.ts`, `src/lib/supabase/proxy.ts`, `src/proxy.ts`, `src/lib/auth.ts`, `src/components/role-gate.tsx`; `src/app/(auth)/login/page.tsx`, `src/app/(auth)/actions.ts`; `tests/e2e/playwright.config.ts`, `tsconfig.json`, `support/local-stack.ts`, `fixtures/staff.sql`, `auth.spec.ts`
- Sửa: bốn layout của route group, `src/app/layout.tsx` (`lang="vi"`, tiêu đề "Smart Clinic"), `src/app/page.tsx`, `packages/shared/src/index.ts`, các `package.json`, `.gitignore`, `supabase/config.jsonc`
- Xóa: 5 tệp `.svg` mẫu trong `apps/web/public`

**Giao diện tạo ra:**
```ts
export const HOME_PATH_BY_ROLE: Record<AppRole, string>
export const loginSchema: z.ZodType<{ email: string; password: string }>
export type CurrentUser = { id: string; fullName: string; role: AppRole }
export function fetchCurrentUser(client: SupabaseClient<Database>): Promise<CurrentUser | null>
```
`HOME_PATH_BY_ROLE`: `patient` → `/patient`, `receptionist` → `/reception`, `doctor` → `/doctor`, `admin` → `/admin`. `fetchCurrentUser` lấy `sub` từ `getClaims()` rồi đọc dòng `users` của mình; không có phiên hoặc RLS không trả dòng (tài khoản bị khóa) thì trả `null`.
Web: `createClient()` (máy chủ), `updateSession(request)` (proxy), `<RoleGate role={…}>`, server action `login`, `logout`.

- [ ] **Bước 1: Cài gói.** `npm i @supabase/supabase-js zod -w @smart-clinic/shared`; `npm i @supabase/supabase-js @supabase/ssr -w @smart-clinic/web`; `npm i -D @playwright/test`; `npx playwright install chromium`.

- [ ] **Bước 2: Cấu hình.**
  - `.env.example`: `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=` (để trống). `.env.local` phải bị git bỏ qua, `.env.example` thì không.
  - `config.jsonc`: `site_url` và `additional_redirect_urls` dùng `http://localhost:3000`; `minimum_password_length` là 8; `auth.rate_limit.sign_in_sign_ups` là 300 (mặc định 30 lần mỗi 5 phút, chạy bộ kiểm thử hai lần liền sẽ chạm trần). Tệp này chỉ cấu hình stack cục bộ.
  - Script gốc `test:e2e`: `playwright test -c tests/e2e`; `typecheck` gốc chạy thêm `tsc -p tests/e2e --noEmit`.

- [ ] **Bước 3: Khung kiểm thử.** `local-stack.ts` đọc `supabase status -o env`, từ chối chạy nếu `API_URL` không phải `127.0.0.1` hay `localhost`, và cung cấp:
  - `createPatient(): Promise<{email, password, id}>`: `POST /auth/v1/admin/users` với `email_confirm: true`, `user_metadata` như mẫu pgTAP Phase 1.
  - `staff(role): Promise<{email, password}>`: chạy `fixtures/staff.sql` một lần, rồi đặt mật khẩu ngẫu nhiên qua `PUT /auth/v1/admin/users/<id>`.
  - `setActive(id, boolean)`.

  `staff.sql` chèn thẳng `auth.users` ba người (`receptionist`, `doctor`, `admin`), `on conflict (id) do nothing`, với `raw_app_meta_data` có `app_role`, `full_name`, `provider`; `aud` và `role` là `authenticated`; `email_confirmed_at = now()`; bốn cột `confirmation_token`, `recovery_token`, `email_change`, `email_change_token_new` là chuỗi rỗng. Cách này đã thử trên máy ngày 2026-12-12: đăng nhập được và claim đúng vai trò. Nó chỉ dùng để kiểm thử, không giải quyết mục 7.
  `playwright.config.ts`: `baseURL` `http://localhost:3000`, `webServer` chạy build rồi start với biến môi trường lấy từ `local-stack.ts`.

- [ ] **Bước 4: Viết `auth.spec.ts`.**

| Test | Khẳng định |
|---|---|
| mỗi vai trò vào đúng cổng | đăng nhập bốn vai trò, URL là `/patient`, `/reception`, `/doctor`, `/admin`, trang có họ tên |
| chưa đăng nhập | mở `/patient` về `/login` |
| sai cổng | bệnh nhân mở `/admin` về `/patient` |
| sai mật khẩu | "Email hoặc mật khẩu không đúng." và ô email giữ giá trị |
| khóa trước khi đăng nhập | "Tài khoản đã bị khóa. Vui lòng liên hệ phòng khám." và không còn cookie phiên |
| khóa giữa phiên | tải lại `/patient` về `/login?error=locked` với cùng thông báo, không lặp chuyển trang |
| đăng xuất | bấm "Đăng xuất" về `/login`, mở lại `/patient` vẫn về `/login` |

- [ ] **Bước 5: Chạy `npm run test:e2e`.** Kỳ vọng: hỏng vì chưa có trang đăng nhập.

- [ ] **Bước 6: Viết mã web.** Theo mẫu `proxy.ts` hiện hành của Supabase (`https://supabase.com/docs/guides/auth/server-side/creating-a-client`): `setAll(cookies, headers)` phải chép cả `headers` chống lưu đệm vào phản hồi. `RoleGate` là Server Component bọc `children`, đặt trong `<Suspense>` ở layout: có phiên nhưng `fetchCurrentUser` trả `null` thì về `/login?error=locked`; sai vai trò thì về `HOME_PATH_BY_ROLE`. Trang `/login` không tự chuyển người đã có phiên, để tránh vòng lặp với tài khoản bị khóa. Nhãn ô nhập gắn `<label>`, lỗi đặt trong vùng `role="alert"`. Trang `/` chỉ có tên hệ thống và hai liên kết "Đăng nhập", "Đăng ký".

- [ ] **Bước 7: Kiểm tra.** `npm run test:e2e`, `npm run lint`, `npm run typecheck`, `npm run build -w @smart-clinic/web` đạt; `cd apps/mobile && npx expo-doctor` vẫn 20/20.
- [ ] **Bước 8: Commit** `feat(web): dang nhap, dang xuat, chan sai cong theo vai tro`.

---

### Task 6: Đăng ký, xác nhận email, chính sách dữ liệu

**Tệp:** Tạo `apps/web/src/app/(auth)/register/page.tsx`, `src/app/auth/confirm/route.ts`, `src/app/privacy/page.tsx`, `supabase/templates/confirmation.html`, `tests/e2e/register.spec.ts`; sửa `packages/shared/src/auth.ts`, `(auth)/actions.ts`, `(auth)/login/page.tsx`, `supabase/config.jsonc`.

**Giao diện tạo ra:**
```ts
export const POLICY_VERSION = '2026-12'
export const registerSchema: z.ZodType<RegisterInput>
export type RegisterInput = {
  fullName: string; email: string; password: string; dateOfBirth: string
  gender: 'MALE' | 'FEMALE' | 'OTHER'; phone?: string; consent: true
}
```
Quy tắc: `fullName` cắt khoảng trắng, không rỗng; `password` từ 8 ký tự; `dateOfBirth` dạng `YYYY-MM-DD`, từ `1900-01-01` đến hôm nay theo `Asia/Ho_Chi_Minh`; `phone` rỗng hoặc khớp `^(0|\+84)\d{9,10}$`.

- [ ] **Bước 1: Viết `register.spec.ts`.** Thư đọc từ Mailpit (`MAILPIT_URL`, `GET /api/v1/search?query=to:<email>`).

| Test | Khẳng định |
|---|---|
| đăng ký trọn vẹn | điền biểu mẫu, thấy "Kiểm tra hộp thư để xác nhận email."; mở liên kết trong thư thì vào `/patient` với đúng họ tên; CSDL có một hồ sơ `self` và một `user_consents` phiên bản `2026-12` |
| chưa xác nhận | đăng nhập trước khi mở thư: "Email chưa được xác nhận. Vui lòng kiểm tra hộp thư." |
| không đồng ý chính sách | không gửi được, hiện "Bạn cần đồng ý với chính sách xử lý dữ liệu."; không tạo người dùng |
| dữ liệu sai | ngày sinh ở tương lai, mật khẩu 7 ký tự: lỗi cạnh đúng ô, các ô khác trừ mật khẩu giữ giá trị |
| email đã có tài khoản | cùng thông báo "Kiểm tra hộp thư để xác nhận email."; số dòng `users` không đổi; mật khẩu cũ vẫn đăng nhập được |
| mở liên kết xác nhận lần hai | về `/login?error=confirm` với "Liên kết xác nhận không hợp lệ hoặc đã hết hạn."; đăng nhập được |

- [ ] **Bước 2: Chạy `npm run test:e2e`.** Kỳ vọng: `register.spec.ts` hỏng.
- [ ] **Bước 3: Mẫu thư.** `config.jsonc` thêm `auth.email.template.confirmation` với `subject` "Xác nhận email Smart Clinic" và `content_path` `./supabase/templates/confirmation.html`. Liên kết trong thư: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`. Khởi động lại stack (`npm run db:stop && npm run db:start`) để nhận cấu hình.
- [ ] **Bước 4: Viết mã.** Action `register` kiểm bằng `registerSchema` rồi `signUp` với `options.data` gồm `full_name`, `date_of_birth`, `gender`, `phone`, `consent_health_data: true`, `policy_version: POLICY_VERSION`. Route `/auth/confirm` gọi `verifyOtp({ type: 'email', token_hash })`; chỉ chấp nhận `type=email`; luôn chuyển tới đường dẫn cố định, không đọc `next` từ URL.
- [ ] **Bước 5: Trang `/privacy`.** Ghi rõ đây là đồ án, chỉ dùng dữ liệu giả lập. Nội dung gồm các mục sau, lấy từ `docs/06-compliance/README.md` và luồng 1, không thêm cam kết mới:
  1. Dữ liệu thu thập: thông tin tài khoản, hồ sơ thành viên, dữ liệu sức khỏe người dùng tự khai.
  2. Mục đích: đặt khám, quản lý hồ sơ sức khỏe, nhắc thuốc.
  3. Ai xem được: chủ hồ sơ, thành viên được mời, bác sĩ đang điều trị; lễ tân và quản trị viên không xem dữ liệu sức khỏe.
  4. Chia sẻ ra ngoài: chỉ qua liên kết do chủ hồ sơ tạo, tối đa 24 giờ, thu hồi được. Tính năng AI cần đồng ý riêng.
  5. Nhật ký: mọi lần đọc và thay đổi dữ liệu y tế được ghi lại.
  6. Quyền của người dùng: xem, sửa mục tự khai, rút lại đồng ý.
  7. Căn cứ: Luật 91/2025/QH15, Nghị định 356/2025/NĐ-CP. Phiên bản `2026-12`.
- [ ] **Bước 6: Kiểm tra.** `npm run test:e2e`, `npm run db:test`, `npm run lint`, `npm run typecheck`, build web đạt.
- [ ] **Bước 7: Commit** `feat(web): dang ky benh nhan, xac nhan email, trang chinh sach du lieu`.

---

### Task 7: Edge Function `view-shared-profile`

**Tệp:** Tạo `supabase/functions/view-shared-profile/index.ts`, `deno.json`, `tests/e2e/share.spec.ts`; sửa `supabase/config.jsonc` (`functions.view-shared-profile.verify_jwt = false`), `supabase/README.md`.

**Giao diện tạo ra:** `POST /functions/v1/view-shared-profile`, header `apikey` là khóa publishable, body `{"token":"<43 ký tự>"}`.

| Kết quả RPC | HTTP | Body |
|---|---|---|
| `OK` | 200 | `{"expires_at":"…","profile":{…}}` |
| `INVALID` | 404 | `{"error":"SHARE_LINK_INVALID"}` |
| `RATE_LIMITED` | 429 | `{"error":"SHARE_RATE_LIMITED"}` |
| body sai dạng | 400 | `{"error":"INVALID_REQUEST"}` |
| RPC lỗi | 500 | `{"error":"INTERNAL_ERROR"}`, không kèm chi tiết |

- [ ] **Bước 1: Viết `share.spec.ts`** (dùng `request` của Playwright, không mở trình duyệt). Bệnh nhân đăng nhập, khai một dị ứng, tạo liên kết 30 phút qua RPC, rồi:
  - mã đúng: 200, body khớp dạng ở Task 4, header `Cache-Control: no-store`;
  - sau `revoke_share_link`: 404; mã ngẫu nhiên: 404; body rỗng, không phải JSON, mã 42 ký tự: 400 và không thêm dòng `audit_logs`;
  - thiếu `apikey`: 401; `GET`: 405;
  - `OPTIONS` trả header CORS cho phép `POST` với `apikey`, `content-type`.
- [ ] **Bước 2: Chạy `npm run test:e2e`.** Kỳ vọng: tệp này hỏng vì chưa có function.
- [ ] **Bước 3: Viết function.** `withSupabase({ auth: 'publishable' }, …)` của `npm:@supabase/server@1`, gọi `ctx.supabaseAdmin.rpc('view_shared_profile', …)`. Băm mã bằng SHA-256 dạng hex ngay trong function, nên CSDL không nhận mã gốc. `p_ip_hash` là HMAC-SHA256 của địa chỉ đầu tiên trong `x-forwarded-for` (thiếu thì chuỗi `unknown`), khóa HMAC là khóa `default` trong `SUPABASE_SECRET_KEYS`. Không ghi mã, địa chỉ hay nội dung hồ sơ ra log. Trước khi viết, in **tên** biến môi trường trong function để chắc stack cục bộ có `SUPABASE_SECRET_KEYS`; không in giá trị.
  - **Ghi chú 2026-12-13, mã khác bước này:** function dùng địa chỉ **cuối** trong `x-forwarded-for`, không phải địa chỉ đầu. Phần đầu do người gọi tự gửi: kẻ dò mã đổi nó mỗi lần để không bao giờ bị chặn, hoặc điền địa chỉ của người khác để chặn người đó. Phần cuối do cổng cục bộ tự thêm. Cách này giữ đúng ý của L8 (10 lần sai trên một địa chỉ). Phải kiểm lại trên môi trường thật trước khi triển khai, theo `supabase/README.md`.
- [ ] **Bước 4: Kiểm tra.** `npm run test:e2e` đạt; xem log của container `supabase_edge_runtime_smart-clinic-ehr` không có mã hay họ tên.
- [ ] **Bước 5: Commit** `feat(functions): xem ho so chia se qua lien ket`.

---

### Task 8: Nạp danh mục ICD-10 (chỉ khi có tệp)

**Điều kiện:** người dùng đã tải tệp Excel phụ lục Thông tư 06/2026/TT-BYT và lưu dạng CSV UTF-8. Chưa có tệp thì bỏ qua task này, ghi vào `docs/90-decisions-pending.md` và chuyển sang Task 9.

**Tệp:** Tạo `scripts/icd10_to_sql.py` (chỉ thư viện chuẩn), `scripts/test_icd10_to_sql.py`, migration `icd10_data`. Không commit tệp Excel và CSV; chỉ commit migration sinh ra.

**Giao diện:** `python scripts/icd10_to_sql.py <csv> --code N --name-vi N --name-en N --chapter N --skip-rows N > <migration>`. Số cột đếm từ 1 như thông tư. Cột 24 và 26 cố định theo Điều 4: ô khác rỗng nghĩa là có đánh dấu.

- [ ] **Bước 1: Viết test** bằng `unittest` với CSV giả lập 4 dòng: cột 24 có dấu → `allow_primary_diagnosis` false; cột 26 có dấu → `is_active` false; tên có dấu nháy đơn và dấu phẩy giữ nguyên trong SQL; mã trùng hoặc thiếu tên tiếng Việt → thoát mã 1, nêu số dòng.
- [ ] **Bước 2:** `python -m unittest discover -s scripts`, kỳ vọng hỏng; viết script; chạy lại, kỳ vọng đạt.
- [ ] **Bước 3: Đối chiếu tệp thật.** In hàng tiêu đề, số dòng, các giá trị khác nhau ở cột 24 và 26. Chọn tay 10 mã, gồm ít nhất 3 mã có dấu cột 24, so với trang tra cứu theo Thông tư 06/2026; ghi kết quả vào báo cáo. Nếu cột 24, 26 có giá trị mang nghĩa "không", dừng và sửa quy tắc.
- [ ] **Bước 4:** Sinh migration, `npm run db:reset && npm run db:test` đạt. Mã giả lập trong test 08 dùng `on conflict do update` để không vướng dữ liệu thật; các khẳng định so với danh sách đầy đủ phải lọc theo mã giả lập.
- [ ] **Bước 5: Commit** `feat(db): nap danh muc ICD-10 theo Thong tu 06/2026`.

---

### Task 9: Tài liệu và kiểm tra cuối phase

- [ ] **Bước 1: Cập nhật tài liệu.**
  - `database-design.md`: bỏ `blood_type` ở 3.2; thêm 4.13 `profile_health_info`; 4.2–4.4 ghi đọc ghi qua hàm; 4.8 thêm nghĩa cột 26; sửa ma trận mục 5; tiêu đề mục 4 thành 13 bảng.
  - SRS 2.1: mục 5 bỏ `blood_type` khỏi `family_profiles`, thêm bảng số 30 `profile_health_info`; ghi lịch sử phiên bản.
  - Luồng 1: UC-01 (thông báo trùng email), UC-05 (gộp lỗi), UC-08 (thuốc đang dùng thêm ở phase kê đơn).
  - `docs/90-decisions-pending.md`: chuyển mục 10, 11, 12 sang "Đã chốt".
  - `docs/05-testing/README.md`: cách chạy pgTAP và Playwright.
  - `repository-structure.md`, `CLAUDE.md` (số bảng, trạng thái, lệnh kiểm tra), `PROGRESS.md`, README của các thư mục đã có mã.
- [ ] **Bước 2: Kiểm tra từ trạng thái sạch.** `npm ci`, `npm run lint`, `npm run typecheck`, `npm run build -w @smart-clinic/web`, `npm run db:reset`, `npm run db:test`, `npm run test:e2e`, `cd apps/mobile && npx expo-doctor`. Tất cả phải đạt.
- [ ] **Bước 3: Quét bí mật.** Tìm `sb_secret_`, `service_role`, `eyJ` trong tệp git theo dõi và trong `apps/web/.next/static`: không có khóa thật.
- [ ] **Bước 4: Commit** `docs: cap nhat tai lieu sau phase 2`. Không gộp vào `main`, không push; báo kết quả để người dùng quyết định.

## Rủi ro và câu hỏi mở
- **Tệp ICD-10:** cần người dùng tải (L5). Chưa kiểm được nội dung tệp của LuatVietnam có khớp phụ lục hay không; Task 8 bước 3 kiểm việc này.
- **Rút đồng ý `HEALTH_DATA_PROCESSING`:** đặc tả chưa nói hệ thống phải làm gì sau đó. Phase này không xử lý; cần chốt trước khi triển khai thật.
- **Quên mật khẩu:** đặc tả chưa có. Đề xuất thêm ở Phase 3.
- **Giới hạn đăng nhập khi triển khai thật:** đăng nhập chạy ở máy chủ Next.js nên Supabase Auth thấy mọi người dùng chung một địa chỉ IP, dễ chạm trần giới hạn tần suất. Cần xử lý ở kế hoạch triển khai.
- **Mã ATC:** danh sách ở Task 1 chưa đối chiếu với WHO; việc đối chiếu nằm trong bước 4 của task đó.
- **Thay cột `blood_type`:** không giữ tương thích ngược vì chưa có môi trường nào ngoài máy cục bộ.

## Cách kiểm chứng
Task 9 bước 2 và 3. Phase đạt khi mọi lệnh thoát 0 và mọi mục ở "Trọng tâm rà soát" có test đạt.
