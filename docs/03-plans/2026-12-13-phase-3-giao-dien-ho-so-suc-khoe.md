# Phase 3: Giao diện hồ sơ gia đình, dữ liệu sức khỏe, chia sẻ – Kế hoạch thực thi

> **Dành cho agent thực thi:** BẮT BUỘC dùng skill superpowers:subagent-driven-development hoặc superpowers:executing-plans để làm theo từng task. Các bước dùng ô đánh dấu (`- [ ]`) để theo dõi.

- **Ngày**: 2026-12-13
- **Trạng thái**: xong (2026-12-13) trên nhánh `feat/phase-3-giao-dien-ho-so-suc-khoe`, chưa gộp vào `main`, pull request #1 đang mở

**Mục tiêu:** Bệnh nhân dùng web để quản lý hồ sơ cả nhà: thông tin hành chính, nhóm máu, chiều cao, cân nặng, dị ứng, bệnh nền; mời người thân; tạo liên kết và mã QR cho bác sĩ tuyến ngoài xem. Người đăng ký trước bằng email của người khác không còn vào được tài khoản.

**Kiến trúc:** Trang là Server Component, lấy dữ liệu qua `packages/shared` bằng phiên của người xem; ghi bằng Server Action gọi RPC hoặc bảng có RLS. Hồ sơ đang xem nằm trong đường dẫn (`/patient/profiles/[profileId]`), không có kho trạng thái ở trình duyệt. Trang `/share` công khai gọi thẳng Edge Function từ trình duyệt, mã nằm sau dấu `#` nên không lên máy chủ web.

**Tech stack:** như Phase 2, thêm shadcn/ui (`radix-nova`, CLI 4.24.1) và `qrcode.react` 4.2.0.

**Đặc tả:** SRS 2.1 (FR-01.1, FR-01.2, FR-01.4), `docs/01-requirements/flows/01-tai-khoan-ho-so-gia-dinh.md` (UC-01, UC-02, UC-04, UC-05, UC-06, UC-08), `docs/02-architecture/database-design.md` (mục 2, 3.2, 4.1–4.4, 4.13, 5).

## Phạm vi
- **Có:**
  - Mục 15, 17, 19 của `docs/90-decisions-pending.md` (người dùng chốt 2026-12-13).
  - Đăng ký không hỏi mật khẩu, trang xác nhận có nút bấm, quên mật khẩu.
  - Màn hình hồ sơ, dữ liệu sức khỏe, thành viên và lời mời, liên kết chia sẻ kèm mã QR, trang xem cho bác sĩ tuyến ngoài.
  - Các điểm hoãn lại từ Phase 2 có liên quan: giới hạn độ dài, ngày khởi phát, phản ứng để trắng, liên kết hết hạn bị tính là thử sai, trang lỗi tiếng Việt, trạng thái chờ của nút đăng xuất, thông báo khi Auth gặp sự cố.
- **Không:**
  - TanStack Query: phase đặt lịch (người dùng chốt).
  - Chọn mã ICD-10 cho bệnh nền: chờ tệp danh mục (mục 14). Phase này khai bằng chữ.
  - Dòng thời gian y tế (UC-07), "thuốc đang dùng" trong bản chia sẻ: cần dữ liệu khám và đơn thuốc.
  - Màn hình rút đồng ý (mục 16), xóa tài khoản (mục 13), tài khoản nhân viên (mục 7), quyền bác sĩ (mục 20).
  - App di động; báo lời mời bằng email hoặc thông báo đẩy. Người được mời thấy lời mời khi mở `/patient`.

## Các cách đã cân nhắc
| Cách | Được | Mất |
|---|---|---|
| **Trang riêng cho từng biểu mẫu, ghi bằng Server Action (chọn)** | Giống trang đăng nhập đang có. Nút lùi và đường dẫn hoạt động đúng, ít mã ở trình duyệt, trình duyệt không cần đọc phiên | Mỗi lần sửa là một lần chuyển trang |
| Hộp thoại trên một trang, dữ liệu giữ bằng TanStack Query | Thao tác liền mạch hơn | Phải chốt mục 18.3, thêm tầng gọi dữ liệu ở trình duyệt |
| Gộp tất cả vào một biểu mẫu lớn | Ít trang nhất | Một ô sai chặn cả biểu mẫu; dị ứng là danh sách nên vẫn cần chỗ sửa riêng |

## Quyết định của kế hoạch (người dùng duyệt cùng kế hoạch)
| # | Quyết định | Lý do |
|---|---|---|
| M1 | Mục 15: biểu mẫu đăng ký bỏ ô mật khẩu, máy chủ tự sinh mật khẩu ngẫu nhiên. Thư dẫn tới trang có biểu mẫu đặt mật khẩu và ô đồng ý; mã trong thư chỉ bị dùng khi bấm nút | Đã thử trên Auth cục bộ: mật khẩu của người đăng ký trước vẫn dùng được sau khi chủ email xác nhận, và mất hiệu lực cùng mọi phiên ngay khi đặt mật khẩu mới |
| M2 | Quên mật khẩu dùng chung trang ở M1, mọi vai trò dùng được | Một trang cho hai việc; tài khoản nhân viên sau này cũng cần |
| M3 | Giữ ô đồng ý ở biểu mẫu đăng ký, hỏi lại một lần ở trang xác nhận, mỗi lần ghi một dòng `user_consents` | Đăng ký đã lưu họ tên, ngày sinh nên cần đồng ý ngay. Lần hai là bằng chứng của chính chủ email |
| M4 | `invite_profile_member` chỉ nhận tài khoản đã xác nhận email; chưa xác nhận thì trả `MEMBER_EMAIL_NOT_FOUND` | Phần còn lại của mục 15 |
| M5 | Mục 19: `is_profile_member` chỉ đúng khi chủ hồ sơ còn hoạt động và vẫn là bệnh nhân | Người dùng chốt. Mở khóa thì quyền tự trở lại |
| M6 | Thêm hai hàm đọc: `list_profile_members` và `list_my_invitations` | RLS không cho đọc tên người khác. Chủ hồ sơ chỉ thấy họ tên người được mời sau khi họ chấp nhận; người được mời thấy tên hồ sơ và tên chủ để biết ai mời |
| M7 | Sửa họ tên của hồ sơ `self` thì trigger cập nhật luôn `users.full_name` | Tên ở đầu trang và trong lời mời lấy từ `users`; không đồng bộ thì hiện tên cũ |
| M8 | Giới hạn: họ tên 200, chất gây dị ứng 200, phản ứng 500, bệnh nền 200 ký tự; ngày khởi phát từ 01/01/1900. Kiểm trong hàm và trigger, trả lỗi `P0001` | Ràng buộc `check` của bảng ghi cả dòng dữ liệu sức khỏe vào log khi từ chối |
| M9 | Liên kết có thật nhưng đã hết hạn hoặc thu hồi không tính là lần thử sai; nhật ký ghi đó là liên kết nào | Bác sĩ tải lại một liên kết cũ 10 lần thì cả bệnh viện dùng chung mạng bị chặn 15 phút |
| M10 | Mã chia sẻ đặt sau `#` (`/share#<mã>`); người xem bấm nút mới tải dữ liệu | Phần sau `#` không vào log máy chủ và header `Referer`. Bộ xem trước liên kết không làm tăng số lượt xem |
| M11 | Hồ sơ hành chính ghi thẳng bảng `family_profiles` qua RLS như Phase 1 đã cấp quyền; không viết thêm RPC | RLS, trigger kiểm và trigger nhật ký đã có và đã kiểm thử |
| M12 | shadcn/ui: nền Radix, chạy `eject` để gói `shadcn` không nằm trong phụ thuộc lúc chạy. Màu chính xanh mòng két (teal), sáng tối theo hệ điều hành như hiện nay | Đã thử trên bản sao: build, lint, typecheck đạt. Đổi màu chỉ sửa biến `--primary` |
| M13 | Số thẻ BHYT: 10 đến 15 chữ và số, không bắt buộc | Thẻ các đời có độ dài khác nhau; chưa kết nối cổng giám định nên không kiểm chặt |
| M14 | SRS lên 2.2: FR-01.1 ghi đăng ký bằng email (bỏ "số điện thoại") | Khớp quyết định 5 của luồng 1, đã chốt từ 2026-12-12 |
| M15 | Làm trên nhánh `feat/phase-3-giao-dien-ho-so-suc-khoe` tách từ `main` | |

## Phác thảo màn hình
```
/patient                                  /patient/profiles/[id]
┌ Nguyễn Văn A            [Đăng xuất] ┐   ┌ ← Hồ sơ gia đình                     ┐
│ Lời mời                             │   │ Nguyễn Văn A   Bản thân              │
│  Trần B mời bạn xem hồ sơ "Bé C"    │   │ Thông tin hành chính          [Sửa]  │
│              [Từ chối] [Chấp nhận]  │   │ Chỉ số: O+ · 165 cm · 55,5 kg [Sửa]  │
│ Hồ sơ gia đình         [Thêm hồ sơ] │   │ Dị ứng                        [Thêm] │
│  Nguyễn Văn A · Bản thân            │   │  Amoxicillin · Vừa · Nổi mẩn  [Sửa]  │
│  Nguyễn C · Con                     │   │ Bệnh nền                      [Thêm] │
│ Được chia sẻ với bạn                │   │ [Thành viên và chia sẻ]              │
│  Trần D · chỉ xem                   │   │ [Xóa hồ sơ]  (không có ở hồ sơ self) │
└─────────────────────────────────────┘   └──────────────────────────────────────┘
```
Người được liên kết thấy cùng trang chi tiết nhưng không có nút Sửa, Thêm, Xóa, Chia sẻ.

## Ràng buộc chung
- Không comment trong mã, trừ dòng do CLI shadcn sinh ra thì xóa.
- Chỉ dữ liệu giả lập, email thử đuôi `@test.local`. Không khóa, không mật khẩu trong repo; mật khẩu thử sinh ngẫu nhiên lúc chạy.
- Khóa bí mật chỉ có trong Edge Function và tiến trình Playwright trên máy.
- Migration cũ giữ nguyên; thay đổi là migration mới: `npx supabase migration new <tên> < /dev/null`.
- Hàm `security definer`: `set search_path = ''`, tên đầy đủ schema, revoke `execute` khỏi `public, anon, authenticated, service_role` rồi cấp lại đúng vai trò cần. Lỗi nghiệp vụ: `errcode = 'P0001'`, `message` là mã viết hoa.
- Giá trị sức khỏe không được vào log, đường dẫn, `console` hay thông báo lỗi.
- Component không truy vấn CSDL trực tiếp, đi qua `packages/shared`. Web không có client Supabase chạy ở trình duyệt.
- Trang có dữ liệu tự gọi `requireRole("patient")` và nằm trong `<Suspense>`. Server Action cũng gọi `requireRole("patient")` trước khi làm gì khác.
- Trang chi tiết phải `await params` **trước** khi lấy dữ liệu, để lần nạp trước (prefetch) không gọi `get_profile_health`.
- Sau khi ghi: `revalidatePath("/patient", "layout")` rồi `redirect()`.
- Mỗi trang có `metadata.title` riêng và một `h1`. Ô nhập có nhãn; lỗi gắn bằng `aria-describedby` và `aria-invalid` như trang đăng ký hiện nay.
- Giao diện tiếng Việt. Chạy lệnh Next trong shell của agent: `NEXT_TELEMETRY_DISABLED=1`. Lệnh `npx` có thể hỏi lại: thêm `< /dev/null`.
- Commit có đuôi `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Trọng tâm rà soát
1. Mở `/patient` (các liên kết được nạp trước) không sinh dòng `READ` nào; mở một hồ sơ sinh đúng một dòng (Task 6, `chỉ mở hồ sơ mới ghi nhật ký đọc`).
2. Người được liên kết hoặc người lạ gõ thẳng đường dẫn sửa của hồ sơ người khác: thấy "Không tìm thấy", dữ liệu không đổi (Task 5, 6, 7).
3. Nhập cân nặng kiểu Việt Nam "55,5": lưu đúng 55.5; nhập "1.65" vào chiều cao: báo lỗi khoảng giá trị (Task 6).
4. Bản chia sẻ hoặc hồ sơ chưa khai dị ứng: hiện "Chưa khai báo", không bao giờ hiện như là không dị ứng (Task 6, 8).
5. Tài khoản bị khóa giữa phiên rồi bấm liên kết trong cổng (không tải lại trang): về trang đăng nhập với thông báo khóa, cookie phiên bị xóa (Task 5).

## Cấu trúc tệp mới
```
supabase/migrations/<ts>_profile_member_rules.sql     Task 1
supabase/migrations/<ts>_health_input_rules.sql       Task 2
supabase/tests/12_profile_member_rules_test.sql       Task 1
supabase/templates/recovery.html                      Task 4
packages/shared/src/{errors,labels,profiles}.ts       Task 5
packages/shared/src/health.ts                         Task 6
packages/shared/src/members.ts                        Task 7
packages/shared/src/sharing.ts                        Task 8
apps/web/components.json, src/components/ui/          Task 3
apps/web/src/lib/{utils,form}.ts                      Task 3
apps/web/src/app/{error,not-found}.tsx                Task 3
apps/web/src/app/auth/confirm/{page.tsx,actions.ts}   Task 4 (thay route.ts)
apps/web/src/app/(auth)/forgot-password/page.tsx      Task 4
apps/web/src/app/(patient)/patient/profiles/...       Task 5–8
apps/web/src/app/share/page.tsx                       Task 8
tests/e2e/{profiles,health,members,share-page}.spec.ts  Task 5–8
```

---

### Task 1: Quyền của thành viên và lời mời

**Tệp:** tạo migration `profile_member_rules`, `supabase/tests/12_profile_member_rules_test.sql`; sửa dữ liệu nền của `06_profile_members_test.sql`, `07_stale_claim_test.sql` nếu cần (đặt `email_confirmed_at` cho tài khoản được mời).

**Giao diện tạo ra:**
- `private.is_profile_member(p uuid) returns boolean`: thêm điều kiện chủ hồ sơ (`family_profiles.owner_user_id` → `users`) có `is_active` và `role = 'patient'`.
- `public.invite_profile_member(p_profile_id uuid, p_email text) returns uuid`: thêm điều kiện `auth.users.email_confirmed_at is not null`.
- `public.list_profile_members(p_profile_id uuid) returns table (id uuid, email text, full_name text, status public.member_status, invited_at timestamptz, accepted_at timestamptz)`: chỉ chủ hồ sơ, ngược lại `NOT_PROFILE_OWNER`; chỉ trả `INVITED` và `ACTIVE`; `email` lấy từ `public.users`; `full_name` là null khi `INVITED`; xếp theo `invited_at, id`.
- `public.list_my_invitations() returns table (id uuid, profile_full_name text, owner_full_name text, invited_at timestamptz)`: lời mời `INVITED` của người gọi khi `private.app_role() = 'patient'`, hồ sơ chưa xóa mềm, chủ hồ sơ còn hoạt động và là bệnh nhân; không phải bệnh nhân thì trả rỗng.
- Trigger `family_profiles_sync_self_name`: `after update of full_name` trên `family_profiles`, khi `relationship = 'self'` và tên đổi thì cập nhật `public.users.full_name` của chủ.
- `private.guard_family_profile()`: thêm `char_length(btrim(new.full_name)) > 200` → `FULL_NAME_TOO_LONG`. Chép lại nguyên phần còn lại của bản trong `auth_hook_and_rls`.

Hai hàm `list_*` là `stable`, `security definer`, chỉ cấp cho `authenticated`.

- [ ] **Bước 1: Viết test hỏng.** Trong `12_profile_member_rules_test.sql`, dùng người A (chủ), M (thành viên `ACTIVE` của `Con A`), B (bệnh nhân khác), R (lễ tân):
  - `member_loses_access_when_owner_locked`: khóa A rồi đóng vai M: `select count(*) from family_profiles where id = <Con A>` là 0, `get_profile_health(<Con A>)` ném `PROFILE_NOT_FOUND`; mở khóa A thì cả hai lại được.
  - `member_loses_access_when_owner_becomes_staff`: đổi `users.role` của A thành `receptionist`, kết quả như trên.
  - `member_keeps_own_profile`: trong lúc A bị khóa, M vẫn đọc được hồ sơ `self` của mình.
  - `invite_unconfirmed_rejected`: mời email có `email_confirmed_at` null → `MEMBER_EMAIL_NOT_FOUND`, không có dòng `profile_members` mới.
  - `list_members_owner_only`: A thấy đúng M kèm họ tên; B, M, R gọi → `NOT_PROFILE_OWNER`.
  - `list_members_hides_name_until_accepted`: người `INVITED` có `email`, `full_name` null; sau khi chấp nhận thì có tên.
  - `list_members_hides_closed`: dòng `REVOKED` và `DECLINED` không xuất hiện.
  - `my_invitations`: người được mời thấy đúng `('Con A', 'Nguoi Dung A')`; người khác thấy 0 dòng; A bị khóa thì 0 dòng; R thấy 0 dòng.
  - `self_name_synced`: A sửa tên hồ sơ `self` → `users.full_name` đổi theo; sửa tên `Con A` → không đổi.
  - `full_name_limit`: 201 ký tự `ế` → `FULL_NAME_TOO_LONG`; 200 ký tự thì được; đăng ký với tên 201 ký tự thất bại và không để lại dòng `users`.
  - Quyền thực thi của hai hàm `list_*`: `anon` và `service_role` không có, `authenticated` có.
- [ ] **Bước 2:** `npm run db:reset && npm run db:test` → tệp 12 hỏng vì thiếu hàm và quyền.
- [ ] **Bước 3: Viết migration** theo giao diện trên.
- [ ] **Bước 4:** `npm run db:reset && npm run db:test` → mọi tệp đạt.
- [ ] **Bước 5:** `npm run db:types`, `npm run typecheck`, commit `feat(db): quyen thanh vien theo trang thai chu ho so, danh sach thanh vien va loi moi`.

### Task 2: Giới hạn dữ liệu tự khai, liên kết hết hạn

**Tệp:** tạo migration `health_input_rules`; thêm test vào `10_profile_health_test.sql`, `11_share_links_test.sql`.

**Giao diện:** chữ ký các hàm không đổi. Thay thân của:
- `save_profile_allergy`: sau khi kiểm chủ hồ sơ, cắt khoảng trắng của `p_reaction` và coi chuỗi trắng là null; `allergen_text` quá 200 hoặc `reaction` quá 500 ký tự → `TEXT_TOO_LONG`.
- `save_profile_condition`: `condition_text` quá 200 ký tự → `TEXT_TOO_LONG`; `p_onset_date < date '1900-01-01'` → `ONSET_DATE_TOO_EARLY`.
- `view_shared_profile`: khi không trả được dữ liệu mà `token_hash` khớp một liên kết có thật, dòng `DENIED` ghi `entity_id` và `profile_id` của liên kết đó. Bộ đếm chỉ đếm dòng `DENIED` có `entity_id is null`. Câu trả lời vẫn là `INVALID`, không nói lý do.

- [ ] **Bước 1: Viết test hỏng.**
  - Tệp 10: `reaction_blank_is_null` (`E' \n\t'` → null); `text_limits` (200 và 500 ký tự được, 201 và 501 → `TEXT_TOO_LONG`, không thêm dòng); `onset_lower_bound` (`1899-12-31` → `ONSET_DATE_TOO_EARLY`, `1900-01-01` được); `limits_checked_after_owner` (người lạ gửi chữ quá dài → `NOT_PROFILE_OWNER`).
  - Tệp 11: `dead_link_not_counted` (mở liên kết đã thu hồi 12 lần từ một `ip_hash` → lần nào cũng `INVALID`; sau đó mã đúng khác từ cùng `ip_hash` → `OK`); `dead_link_is_named` (dòng `DENIED` có đúng `entity_id`, `profile_id`); `unknown_still_limited` (10 mã lạ rồi mã đúng → `RATE_LIMITED`). Sửa các khẳng định cũ về dòng `DENIED` của liên kết hết hạn, thu hồi cho khớp M9; không nới khẳng định nào khác.
- [ ] **Bước 2:** chạy `db:test`, test mới hỏng.
- [ ] **Bước 3: Viết migration** bằng `create or replace`, giữ nguyên phần còn lại của thân hàm. Kiểm quyền thực thi không đổi (test quyền có sẵn ở tệp 10, 11).
- [ ] **Bước 4:** `npm run db:reset && npm run db:test` đạt; `npm run test:e2e -- share.spec.ts` đạt.
- [ ] **Bước 5:** commit `feat(db): gioi han du lieu tu khai, lien ket het han khong tinh la thu sai`.

### Task 3: shadcn/ui, trang lỗi, trạng thái chờ

**Tệp:** `apps/web/components.json`, `src/components/ui/*`, `src/lib/{utils,form}.ts`, `src/app/globals.css`, `src/app/layout.tsx`, `src/app/error.tsx`, `src/app/not-found.tsx`, `src/components/{role-gate,logout-button}.tsx`, `src/lib/auth.ts`, `src/app/(auth)/{login,register}/page.tsx`, `src/app/page.tsx`.

**Giao diện tạo ra:**
- `type FormState<V> = { message: string; errors: Partial<Record<keyof V, string>>; values: V }` và `fieldErrors<V>(issues): Partial<Record<keyof V, string>>` ở `src/lib/form.ts` (lấy lỗi đầu tiên của mỗi ô, tách từ `register`).
- `SubmitButton({ children, ...ButtonProps })` ở `src/components/submit-button.tsx`, dùng `useFormStatus`, `disabled` khi đang gửi.

- [ ] **Bước 1: Cài.** Trong `apps/web`:
  ```
  npx --yes shadcn@4.24.1 init --base radix --preset nova --yes --no-monorepo < /dev/null
  npx --yes shadcn@4.24.1 add button input label field native-select textarea card badge alert alert-dialog --yes < /dev/null
  npx shadcn eject --yes < /dev/null
  ```
- [ ] **Bước 2: Sửa phần CLI làm sai với dự án** (đã kiểm trên bản sao):
  - `globals.css`: `--font-sans: var(--font-sans)` trỏ vòng → `var(--font-geist-sans)`; xóa dòng `@custom-variant dark (...)`; chuyển khối `.dark { ... }` thành `@media (prefers-color-scheme: dark) { :root { ... } }`; xóa comment.
  - `--primary`: sáng `oklch(0.511 0.096 186.391)` với `--primary-foreground: oklch(0.985 0 0)`; tối `oklch(0.777 0.152 181.912)` với `--primary-foreground: oklch(0.205 0 0)`. `--ring` dùng cùng giá trị với `--primary`.
  - `layout.tsx`: phông Geist thêm `subsets: ["latin", "vietnamese"]`.
  - `package.json` không còn `shadcn` trong `dependencies`.
- [ ] **Bước 3: Trang lỗi.** `error.tsx` là Client Component nhận `{ error, retry }` (tên prop ở Next 16.5.1): tiêu đề "Có lỗi xảy ra", câu "Chưa tải được trang này. Vui lòng thử lại.", nút "Thử lại"; không hiện nội dung `error`. `not-found.tsx`: "Không tìm thấy trang", câu "Trang không tồn tại hoặc bạn không có quyền xem.", liên kết "Về trang chính" tới `/`.
- [ ] **Bước 4: `requireRole`.** Khi `getClaims()` trả lỗi mà `isAuthRetryableFetchError(error)` đúng thì ném lỗi đó để hiện trang lỗi; các lỗi khác vẫn về `/login`.
- [ ] **Bước 5:** chuyển đăng nhập, đăng ký, trang đầu, đầu trang cổng sang component mới, **giữ nguyên nhãn, vai trò ARIA và câu chữ**. Nút đăng xuất dùng `SubmitButton`.
- [ ] **Bước 6: Test** trong `auth.spec.ts`: `trang không tồn tại` (`/khong-co` có `h1` "Không tìm thấy trang", trạng thái 404); `không có thanh cuộn ngang ở điện thoại` (khung 375×812, `/login`, `/register`, `/patient`: `scrollWidth <= clientWidth`).
- [ ] **Bước 7:** `npm run lint`, `npm run typecheck`, `npm run build -w @smart-clinic/web`, `npm run test:e2e` đạt, các test cũ không phải sửa. Tự xem trang đăng ký ở chế độ sáng và tối. Commit `feat(web): shadcn/ui, trang loi tieng Viet, trang thai cho`.

### Task 4: Xác nhận email, đặt mật khẩu, quên mật khẩu

**Tệp:** `packages/shared/src/auth.ts`, `apps/web/src/app/(auth)/{actions.ts,register/page.tsx,login/page.tsx,forgot-password/page.tsx}`, `apps/web/src/app/auth/confirm/{page.tsx,actions.ts}` (xóa `route.ts`), `supabase/templates/{confirmation,recovery}.html`, `supabase/config.jsonc`, `tests/e2e/register.spec.ts`, `tests/e2e/support/local-stack.ts`.

**Giao diện tạo ra:**
- `registerSchema`, `RegisterInput`: bỏ `password`.
- `passwordSchema`: 8 ký tự đến 72 byte, câu lỗi như hiện nay.
- `recordHealthConsent(client, userId: string): Promise<void>`: chèn `user_consents` với `HEALTH_DATA_PROCESSING`, `POLICY_VERSION`.
- Server Action `confirmAccount(prev, formData)`, `requestPasswordReset(prev, formData)`.

**Trang `/auth/confirm?token_hash=…&type=email|recovery`:** mở trang không gọi Auth. `metadata.referrer = "no-referrer"`. Thiếu mã hoặc `type` khác hai giá trị trên thì hiện "Liên kết không hợp lệ hoặc đã hết hạn." kèm liên kết tới `/login` và `/forgot-password`.

| `type` | Tiêu đề | Ô | Nút |
|---|---|---|---|
| `email` | Xác nhận email | Mật khẩu (ít nhất 8 ký tự); ô đồng ý như trang đăng ký | Xác nhận và đăng nhập |
| `recovery` | Đặt lại mật khẩu | Mật khẩu mới (ít nhất 8 ký tự) | Đặt mật khẩu |

Trang `email` có câu: "Nếu bạn không đăng ký tài khoản này, hãy đóng trang."

**Thứ tự trong `confirmAccount`:**
1. Kiểm mật khẩu và ô đồng ý. Sai thì báo cạnh ô, chưa dùng mã.
2. `verifyOtp({ type, token_hash })`. Lỗi `isAuthRetryableFetchError` → "Chưa xác nhận được lúc này. Vui lòng thử lại."; lỗi khác → `/login?error=confirm`.
3. `updateUser({ password })` ngay sau đó. `same_password` coi là thành công. Lỗi khác → đăng xuất, `/login?error=password`: "Email đã được xác nhận nhưng chưa đặt được mật khẩu. Vui lòng dùng Quên mật khẩu."
4. `fetchCurrentUser`: không có → đăng xuất, `/login?error=locked`; ném lỗi → đăng xuất, `/login?error=unavailable`.
5. `type = email` và vai trò `patient` → `recordHealthConsent`; lỗi thì đăng xuất, `/login?error=unavailable`.
6. Về `HOME_PATH_BY_ROLE[role]`.

**Quên mật khẩu:** gọi `resetPasswordForEmail` bằng client không cookie. Mọi email hợp lệ đều thấy "Nếu email này có tài khoản, thư đặt lại mật khẩu đang được gửi.", kể cả khi Auth trả `over_email_send_rate_limit`; chỉ lỗi `isAuthRetryableFetchError` mới hiện "Không gửi được lúc này. Vui lòng thử lại sau." Log chỉ ghi mã lỗi, không ghi email.

**Đăng ký:** `signUp` với mật khẩu `randomBytes(32).toString("base64url")`, không lưu, không log. Sau khi gửi hiện thêm: "Đã có tài khoản? Dùng Quên mật khẩu."

**Thư:** `recovery.html` tiêu đề "Đặt lại mật khẩu Smart Clinic", liên kết `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`, cùng kiểu với `confirmation.html`. Sửa `confirmation.html`: liên kết dẫn tới trang đặt mật khẩu. Đổi `config.jsonc` xong phải `npm run db:stop && npm run db:start`.

- [ ] **Bước 1: Viết test hỏng** trong `register.spec.ts` (sửa các test cũ có ô mật khẩu ở trang đăng ký):
  - `đăng ký trọn vẹn`: không có ô mật khẩu ở `/register`; mở liên kết **hai lần** vẫn chưa có phiên; đặt mật khẩu và tích đồng ý → `/patient`; `user_consents` có 2 dòng; đăng xuất rồi đăng nhập lại được bằng mật khẩu đó.
  - `người đăng ký trước mất quyền`: gọi thẳng `/auth/v1/signup` bằng khóa publishable với mật khẩu S; chủ email mở thư, đặt mật khẩu P; đăng nhập bằng S báo "Email hoặc mật khẩu không đúng.", bằng P thì được.
  - `mật khẩu sai quy tắc không dùng mất mã`: 7 ký tự, 73 byte, không tích đồng ý → báo cạnh ô; sửa lại thì xác nhận được.
  - `mở liên kết đã dùng` → `/login?error=confirm`.
  - `quên mật khẩu trọn vẹn`: mật khẩu cũ hết dùng, mật khẩu mới dùng được, phiên đang mở ở trình duyệt khác không làm mới được.
  - `quên mật khẩu không lộ email`: nội dung `main` và cookie giống hệt nhau giữa email có và không có tài khoản, và khi gửi hai lần liền.
  - `nhân viên đặt lại mật khẩu`: lễ tân về `/reception`, không có dòng `user_consents`.
  - `tài khoản bị khóa trước khi xác nhận` → thông báo khóa, không còn cookie phiên.
  - `type lạ` (`signup`, `magiclink`, trống) → câu liên kết không hợp lệ, không có ô mật khẩu.
- [ ] **Bước 2:** chạy, xác nhận test hỏng. **Bước 3:** viết mã. **Bước 4:** `npm run test:e2e` đạt.
- [ ] **Bước 5:** commit `feat(web): dat mat khau sau khi xac nhan email, quen mat khau`.

### Task 5: Danh sách và thông tin hành chính của hồ sơ

**Tệp:** `packages/shared/src/{errors,labels,profiles,index}.ts`; `apps/web/src/app/(patient)/patient/{page.tsx,profiles/actions.ts,profiles/new/page.tsx,profiles/[profileId]/page.tsx,profiles/[profileId]/edit/page.tsx}`, `tests/e2e/profiles.spec.ts`.

**Giao diện tạo ra:**
- `errorMessage(error: unknown): string`: lấy mã `P0001` trong `error.message`, tra bảng dưới; mã lạ và lỗi khác → "Chưa lưu được lúc này. Vui lòng thử lại."
- `GENDER_LABELS`, `RELATIONSHIP_LABELS` (Bản thân, Con, Cha mẹ, Vợ/chồng, Khác), `BLOOD_TYPE_LABELS` (`A_POS` → "A+" …, `UNKNOWN` → "Chưa rõ"), `SEVERITY_LABELS` (Nhẹ, Vừa, Nặng).
- `type ProfileSummary = { id: string; fullName: string; dateOfBirth: string; gender: Gender; relationship: Relationship; phone: string | null; insuranceNumber: string | null; isOwner: boolean }`
- `fetchProfiles(client, userId: string): Promise<ProfileSummary[]>`: `self` trước, rồi hồ sơ của mình theo tên, rồi hồ sơ được liên kết.
- `fetchProfile(client, userId: string, profileId: string): Promise<ProfileSummary | null>`: mã không phải UUID → null, không gọi CSDL.
- `profileSchema`: `fullName` 1–200 ký tự sau khi cắt khoảng trắng; `dateOfBirth`, `gender`, `phone` cùng quy tắc với đăng ký; `relationship` thuộc `child | parent | spouse | other`; `insuranceNumber` bỏ khoảng trắng, viết hoa, khớp `/^$|^[A-Z0-9]{10,15}$/`.
- `createProfile(client, userId, input): Promise<string>`, `updateProfile(client, profileId, input): Promise<void>` (0 dòng đổi → ném `PROFILE_NOT_FOUND`), `deleteProfile(client, profileId): Promise<void>` (`soft_delete_profile`).

| Mã | Câu hiện cho người dùng |
|---|---|
| `NOT_PROFILE_OWNER`, `PROFILE_NOT_FOUND` | Không tìm thấy hồ sơ hoặc bạn không có quyền sửa. |
| `RECORD_NOT_FOUND` | Mục này không còn. Vui lòng tải lại trang. |
| `RECORD_LOCKED` | Mục do bác sĩ ghi, không sửa hay xóa được. |
| `SELF_PROFILE_LOCKED` | Không xóa được hồ sơ của chính bạn. |
| `TEXT_TOO_LONG`, `FULL_NAME_TOO_LONG` | Nội dung quá dài. |
| `MEASURE_OUT_OF_RANGE` | Chiều cao từ 30 đến 250 cm, cân nặng từ 0,5 đến 300 kg. |
| `ONSET_DATE_IN_FUTURE`, `ONSET_DATE_TOO_EARLY` | Ngày khởi phát phải từ 01/01/1900 đến hôm nay. |
| `MEMBER_EMAIL_NOT_FOUND` | Không có tài khoản bệnh nhân nào đã xác nhận email này. |
| `MEMBER_IS_OWNER` | Đây là email của chính bạn. |
| `MEMBER_ALREADY_LINKED` | Người này đã được mời hoặc đã liên kết. |
| `INVITATION_NOT_FOUND` | Lời mời không còn hiệu lực. |
| `SHARE_LINK_NOT_FOUND` | Không tìm thấy liên kết chia sẻ. |

**Màn hình:** như phác thảo. Hồ sơ `self` không có ô quan hệ và nút xóa. Xóa hỏi lại bằng `AlertDialog`: "Xóa hồ sơ {tên}?", "Người thân được liên kết sẽ không xem được nữa và các liên kết chia sẻ ngừng hoạt động. Bạn không tự khôi phục được hồ sơ.", nút "Xóa hồ sơ" và "Giữ lại".

- [ ] **Bước 1: Viết test hỏng** trong `profiles.spec.ts`:
  - `thêm, sửa, xóa hồ sơ`: thêm "Bé Thử" là Con → về trang hồ sơ, `/patient` có tên ngay mà không tải lại; sửa tên; xóa → mất khỏi danh sách, mở lại đường dẫn cũ thấy "Không tìm thấy trang".
  - `sửa tên của mình`: sửa hồ sơ `self` → tên ở đầu trang đổi theo; trang không có nút xóa.
  - `dữ liệu sai`: ngày sinh mai sau, BHYT `12`, SĐT `123` → ba lỗi cạnh ô, giữ giá trị các ô khác.
  - `ngày sinh biên`: `1900-01-01` được, `1899-12-31` báo lỗi.
  - `hồ sơ của người khác`: bệnh nhân B mở `/patient/profiles/<hồ sơ A>` và `/edit` → "Không tìm thấy trang"; `/patient/profiles/abc` cũng vậy.
  - `bị khóa giữa phiên khi bấm liên kết`: khóa tài khoản rồi bấm một hồ sơ → `/login?error=locked`, thông báo khóa, không còn cookie phiên.
  - `điện thoại`: 375×812, danh sách và biểu mẫu không có thanh cuộn ngang.
- [ ] **Bước 2:** chạy, hỏng. **Bước 3:** viết mã. **Bước 4:** lint, typecheck, `test:e2e` đạt.
- [ ] **Bước 5:** commit `feat(web): quan ly ho so gia dinh`.

### Task 6: Chỉ số, dị ứng, bệnh nền

**Tệp:** `packages/shared/src/health.ts`; `apps/web/src/app/(patient)/patient/profiles/[profileId]/{page.tsx,health/page.tsx,allergies/new/page.tsx,allergies/[recordId]/page.tsx,conditions/new/page.tsx,conditions/[recordId]/page.tsx}`, `.../profiles/health-actions.ts`; `tests/e2e/health.spec.ts`.

**Giao diện tạo ra:**
- `type ProfileHealth = { bloodType: BloodType; heightCm: number | null; weightKg: number | null; allergies: Allergy[]; conditions: Condition[] }`; `Allergy = { id; allergenText; ingredientId: string | null; reaction: string | null; severity: Severity | null; source: RecordSource }`; `Condition = { id; conditionText; icd10Code: string | null; onsetDate: string | null; source: RecordSource }`.
- `fetchProfileHealth(client, profileId): Promise<ProfileHealth>`: kiểm hình dạng JSON bằng zod; sai hình dạng thì ném lỗi không kèm dữ liệu.
- `fetchIngredients(client): Promise<{ id: string; name: string }[]>`.
- `healthInfoSchema`: chiều cao, cân nặng là chuỗi có thể trống, nhận dấu phẩy hoặc dấu chấm thập phân, tối đa một chữ số thập phân; khoảng như CSDL.
- `allergySchema` (phải chọn hoạt chất hoặc nhập mô tả), `conditionSchema`.
- `saveHealthInfo`, `saveAllergy`, `deleteAllergy`, `saveCondition`, `deleteCondition`: gọi RPC cùng tên. `saveCondition` khi sửa truyền lại `icd10Code` đang có.

**Màn hình:**
- Dị ứng: `NativeSelect` hoạt chất (dòng đầu "Không có trong danh sách"), ô "Mô tả", "Phản ứng", "Mức độ" (có "Chưa rõ"). Dòng không có `ingredientId` gắn nhãn "Chưa đối chiếu được".
- Mục nguồn `DOCTOR` gắn nhãn "Bác sĩ ghi", không có nút Sửa, Xóa.
- Danh sách rỗng: dị ứng "Chưa khai báo. Không có nghĩa là không dị ứng."; bệnh nền "Chưa khai báo."
- Ô chiều cao, cân nặng: `type="text"`, `inputMode="decimal"`.

- [ ] **Bước 1: Viết test hỏng** trong `health.spec.ts`:
  - `khai chỉ số`: O+, 165, "55,5" → trang hiện "O+", "165 cm", "55,5 kg"; CSDL lưu 55.5.
  - `chỉ số sai`: cao "1.65", nặng "abc", nặng "55,55" → lỗi cạnh ô, không ghi.
  - `dị ứng`: chọn Amoxicillin, mức Vừa; thêm mục chỉ có mô tả "Tôm" → có nhãn "Chưa đối chiếu được"; sửa; xóa có hỏi lại.
  - `bệnh nền`: thêm "Hen phế quản" từ 2020-01-01, sửa, xóa; ngày mai → lỗi.
  - `mục của bác sĩ`: chèn một dòng `DOCTOR` bằng fixture SQL → có nhãn, không có nút; mở thẳng đường dẫn sửa → "Không tìm thấy trang".
  - `mục vừa bị xóa ở tab khác`: lưu → "Mục này không còn. Vui lòng tải lại trang."
  - `chưa khai báo`: hồ sơ mới hiện đúng câu ở trên.
  - `chỉ mở hồ sơ mới ghi nhật ký đọc`: đếm `READ` của hồ sơ trong `audit_logs`; mở `/patient`, chờ mạng rảnh → không tăng; bấm vào hồ sơ → tăng đúng 1.
- [ ] **Bước 2:** chạy, hỏng. **Bước 3:** viết mã. **Bước 4:** lint, typecheck, `test:e2e` đạt.
- [ ] **Bước 5:** commit `feat(web): khai chi so, di ung, benh nen`.

### Task 7: Thành viên và lời mời

**Tệp:** `packages/shared/src/members.ts`; `apps/web/src/app/(patient)/patient/page.tsx`, `.../profiles/member-actions.ts`, `.../profiles/[profileId]/sharing/page.tsx`; `tests/e2e/members.spec.ts`.

**Giao diện tạo ra:**
- `fetchMembers(client, profileId): Promise<Member[]>` với `Member = { id; email; fullName: string | null; status: "INVITED" | "ACTIVE"; invitedAt: string; acceptedAt: string | null }`.
- `fetchInvitations(client): Promise<Invitation[]>` với `Invitation = { id; profileFullName; ownerFullName; invitedAt }`.
- `inviteMember(client, profileId, email): Promise<void>`, `respondInvitation(client, invitationId, accept: boolean): Promise<void>`, `revokeMember(client, memberId): Promise<void>`.

**Màn hình:** trang `sharing` chỉ chủ hồ sơ mở được, người khác thấy "Không tìm thấy trang". Trước ô email có câu "Người được mời sẽ xem được toàn bộ dữ liệu sức khỏe của hồ sơ này, không sửa được." Thu hồi hỏi lại bằng `AlertDialog`.

- [ ] **Bước 1: Viết test hỏng** trong `members.spec.ts` với hai trình duyệt A (chủ) và M:
  - `mời, chấp nhận, xem, thu hồi`: A mời M → A thấy email, chưa thấy tên; M thấy lời mời có tên hồ sơ và tên A, chấp nhận → hồ sơ ở nhóm "Được chia sẻ với bạn", mở được dữ liệu sức khỏe, không có nút Sửa, Thêm, Xóa; A thu hồi → M tải lại thấy "Không tìm thấy trang".
  - `từ chối`: lời mời biến mất, hồ sơ không xuất hiện; A mời lại được.
  - `thành viên gõ thẳng đường dẫn sửa và chia sẻ` → "Không tìm thấy trang".
  - `email không hợp lệ để mời`: email lạ, email nhân viên, email chưa xác nhận → cùng một câu; email của mình; mời trùng.
  - `chủ bị khóa thì thành viên mất quyền`: khóa A → M không còn thấy hồ sơ; mở khóa → thấy lại.
- [ ] **Bước 2:** chạy, hỏng. **Bước 3:** viết mã. **Bước 4:** lint, typecheck, `test:e2e` đạt.
- [ ] **Bước 5:** commit `feat(web): moi va thu hoi thanh vien ho so`.

### Task 8: Liên kết chia sẻ, mã QR, trang xem

**Tệp:** `packages/shared/src/sharing.ts`; `.../profiles/share-actions.ts`, `.../profiles/[profileId]/sharing/page.tsx`, `apps/web/src/components/share-link-form.tsx`, `apps/web/src/app/share/{page.tsx,shared-profile.tsx}`; `tests/e2e/share-page.spec.ts`. Thêm `qrcode.react@4.2.0` vào `apps/web`.

**Giao diện tạo ra:**
- `fetchShareLinks(client, profileId): Promise<ShareLink[]>`: chỉ liên kết chưa thu hồi và còn hạn; `ShareLink = { id; expiresAt; createdAt; viewCount; lastViewedAt: string | null }`.
- `createShareLink(client, profileId, minutes: 30 | 1440): Promise<{ token: string; expiresAt: string }>`, `revokeShareLink(client, linkId): Promise<void>`.
- `viewSharedProfile({ supabaseUrl, publishableKey, token }): Promise<{ status: "OK"; expiresAt: string; profile: SharedProfile } | { status: "INVALID" | "RATE_LIMITED" | "UNAVAILABLE" }>`: dùng `fetch`, không dùng client Supabase; mã không khớp `/^[A-Za-z0-9_-]{43}$/` → `INVALID`, không gọi mạng; lỗi mạng hoặc 5xx → `UNAVAILABLE`.

**Màn hình tạo:** chọn 30 phút hoặc 24 giờ, nút "Tạo liên kết". Tạo xong hiện một lần: ô địa chỉ chỉ đọc (`${location.origin}/share#${token}`), nút "Sao chép", mã QR có `title`, giờ hết hạn, câu "Liên kết chỉ hiện một lần. Ai có liên kết đều xem được bản tóm tắt." Danh sách liên kết còn hạn có số lượt xem và nút "Thu hồi".

**Trang `/share`:** công khai, `robots: { index: false }`, `referrer: "no-referrer"`. Nút "Xem hồ sơ" mới gọi function. Hiện họ tên, năm sinh, nhóm máu, dị ứng kèm mức độ và phản ứng, bệnh nền, giờ hết hạn, câu "Thông tin do người bệnh tự khai, chưa được cơ sở y tế xác nhận." khi có mục `SELF_REPORTED`; danh sách rỗng như Task 6.

| Trạng thái | Câu |
|---|---|
| `INVALID` | Liên kết không hợp lệ, đã hết hạn hoặc đã bị thu hồi. Vui lòng xin người bệnh liên kết mới. |
| `RATE_LIMITED` | Mạng của bạn đã thử sai quá nhiều lần. Vui lòng thử lại sau 15 phút. |
| `UNAVAILABLE` | Chưa tải được lúc này. Vui lòng thử lại. |

- [ ] **Bước 1: Viết test hỏng** trong `share-page.spec.ts`:
  - `tạo, xem, thu hồi`: tạo liên kết 30 phút → mở địa chỉ ở trình duyệt không đăng nhập → chưa bấm nút thì `view_count` là 0; bấm → thấy đúng dữ liệu, `view_count` là 1; chủ thu hồi → người xem bấm lại thấy câu `INVALID`.
  - `mã không lên máy chủ web`: ghi mọi yêu cầu tới `localhost:3000` khi mở và bấm; không yêu cầu nào có mã trong URL, header hay body.
  - `mã QR khớp địa chỉ`: đọc `d` của QR là khác rỗng và `title` đúng; nội dung QR kiểm tay bằng điện thoại, ghi vào báo cáo.
  - `liên kết hỏng`: `/share`, `/share#abc` → câu `INVALID`, không có yêu cầu tới function.
  - `tải lại trang tạo`: địa chỉ và QR không còn, danh sách còn một liên kết.
  - `chưa khai dị ứng`: trang xem hiện "Chưa khai báo. Không có nghĩa là không dị ứng."
  - `điện thoại`: 375×812 không có thanh cuộn ngang.
- [ ] **Bước 2:** chạy, hỏng. **Bước 3:** viết mã. **Bước 4:** lint, typecheck, `test:e2e` đạt.
- [ ] **Bước 5:** commit `feat(web): lien ket chia se, ma QR, trang xem cho bac si tuyen ngoai`.

### Task 9: Chính sách dữ liệu, tài liệu, kiểm tra cuối

- [ ] **Bước 1: `/privacy` và `POLICY_VERSION = "2026-12.2"`** trong cùng commit, sửa phiên bản ghi cứng trong test. Nội dung thay:
  - Mục 1, câu cuối: bỏ ("Hiện trang web chỉ thu thập…").
  - Mục 3: thêm "Khi bạn mời một người, họ thấy tên hồ sơ và tên của bạn; sau khi họ chấp nhận, bạn thấy họ tên của họ. Nếu tài khoản của chủ hồ sơ bị khóa, thành viên cũng ngừng xem được." và "Quản trị viên xem được thông tin tài khoản, các lần đồng ý và nhật ký truy cập, không xem được dữ liệu sức khỏe."
  - Mục 4: thay câu cuối đoạn đầu bằng "Ai có liên kết đều xem được bản tóm tắt: họ tên, năm sinh, nhóm máu, dị ứng, bệnh nền. Bạn tạo, xem số lượt mở và thu hồi liên kết trong trang Thành viên và chia sẻ."
  - Mục 5: thêm "Khi có người mở liên kết chia sẻ, hệ thống lưu thời điểm và một mã băm của địa chỉ mạng, không lưu địa chỉ gốc."
  - Mục 6: "Bạn có quyền xem, sửa và xóa các mục tự khai trong trang hồ sơ. Màn hình rút lại đồng ý và xóa tài khoản chưa có."
  - Mục mới 8, "Liên hệ và thời hạn lưu": "Đây là đồ án dùng dữ liệu giả lập nên chưa có đầu mối liên hệ chính thức và chưa đặt thời hạn lưu dữ liệu. Hai nội dung này sẽ được bổ sung trước khi triển khai thật."
  - Commit `docs(web): chinh sach du lieu phien ban 2026-12.2`.
- [ ] **Bước 2: Tài liệu.**
  - SRS 2.2 (M14) kèm lịch sử phiên bản.
  - Luồng 1: UC-01 (M1, M3), UC-02 (quên mật khẩu), UC-04 (giới hạn), UC-05 (M4, M5, M6), UC-06 (đường dẫn), UC-08 (M9, M10).
  - `database-design.md`: mục 2, 3.2, 4.1, 4.2, 4.3, 4.4.
  - `docs/90-decisions-pending.md`: chuyển mục 15, 17, 19 sang "Đã chốt"; ghi vào mục 18 rằng triển khai thật phải đặt lại mẫu thư `recovery`, và đầu mối liên hệ, thời hạn lưu của `/privacy` còn thiếu.
  - `repository-structure.md`, `docs/05-testing/README.md`, `docs/06-compliance/README.md`, `supabase/README.md`, `CLAUDE.md`, `README.md`, `PROGRESS.md`; xóa khỏi "Lưu ý cho phase sau" những điểm đã làm.
- [ ] **Bước 3: Kiểm tra từ trạng thái sạch:** `npm ci`, `npm run lint`, `npm run typecheck`, `npm run check:functions`, `npm run build -w @smart-clinic/web`, `npm run db:reset`, `npm run db:test`, `npm run test:e2e`, `cd apps/mobile && npx expo-doctor`. Tất cả phải đạt.
- [ ] **Bước 4: Quét bí mật:** `sb_secret_`, `service_role`, `eyJ` trong tệp git theo dõi và `apps/web/.next/static`: không có khóa thật.
- [ ] **Bước 5:** đi hết các màn hình chỉ bằng bàn phím, ở chế độ sáng và tối; ghi kết quả vào báo cáo.
- [ ] **Bước 6:** commit `docs: cap nhat tai lieu sau phase 3`. Không gộp vào `main`, không push; báo kết quả để người dùng quyết định.

## Rủi ro và câu hỏi mở
- **Thành viên tự rời hồ sơ:** đặc tả chỉ cho chủ hồ sơ thu hồi. Người đã chấp nhận không tự rời được. Không làm trong phase này; nên chốt trước khi triển khai.
- **Họ tên, ngày sinh do người đăng ký trước nhập:** chủ email nhận tài khoản có sẵn thông tin đó và phải tự sửa hồ sơ. Không có dữ liệu sức khỏe bị lộ.
- **Quên mật khẩu trên tài khoản chưa xác nhận:** Auth xác nhận email luôn (đã thử), nên chủ email đi đường này không được hỏi đồng ý lần hai. Dòng đồng ý lúc đăng ký vẫn có.
- **Người đã đồng ý bản `/privacy` cũ** không được hỏi lại (giới hạn có từ Phase 2). Hiện chưa có người dùng thật.
- **Khoảng hở rất ngắn** giữa lúc xác nhận email và đặt mật khẩu mới (hai lệnh liền nhau): token truy cập lấy được đúng lúc đó còn sống tới khi hết hạn, dù phiên đã bị hủy.
- **shadcn `eject`** đưa khoảng 640 dòng CSS vào `globals.css`. Đổi lại không phụ thuộc gói CLI lúc chạy.
- **Thời gian phản hồi** của đăng ký và quên mật khẩu có thể khác nhau giữa email có và không có tài khoản; chưa đo, để phần triển khai (mục 18.5).

## Cách kiểm chứng
Task 9 bước 3 đến 5. Phase đạt khi mọi lệnh thoát 0 và mọi mục ở "Trọng tâm rà soát" có test đạt.
