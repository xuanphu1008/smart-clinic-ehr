# supabase/ (CSDL, phân quyền, nghiệp vụ lõi)

> Trạng thái (Phase 3): `config.jsonc`, 10 migration, Edge Function `view-shared-profile`, mẫu thư xác nhận email và đặt lại mật khẩu, 12 tệp pgTAP (770 test) chạy bằng `npm run db:test`. Cách chạy kiểm thử: `docs/05-testing/README.md`. Kiến trúc: ADR-0001, ADR-0002 trong `docs/02-architecture/adr/`.

Theo bố cục của Supabase CLI. Tệp cấu hình `config.jsonc` do `supabase init` sinh ra.

Migration hiện có: `identity_core` (enum, bảng `users`, `family_profiles`, `profile_members`, `user_consents`, `audit_logs`, `profile_devices`, trigger đăng ký, hàm ghi nhật ký); `auth_hook_and_rls` (hook claim `user_role`, hàm trợ giúp phân quyền, trong đó `app_role()` chỉ trả vai trò khi claim khớp `public.users` và tài khoản còn hoạt động; trigger chặn sửa cột; hàm `withdraw_consent` (đóng mọi đồng ý còn mở cùng mục đích và hồ sơ) và `soft_delete_profile` (kèm tắt thiết bị, thu hồi lời mời và thành viên của hồ sơ); quyền và chính sách RLS cho 5 bảng, trừ `profile_members`); `profile_members` (hàm mời, trả lời lời mời, thu hồi thành viên; quyền đọc và chính sách RLS cho `profile_members`).

Thêm ở Phase 2: `catalog` (bảng `active_ingredients` với 34 hoạt chất, bảng `icd10_codes` còn rỗng, hàm `search_icd10_codes`); `access_audit` (nhật ký khi `role` hoặc `is_active` đổi, gộp lỗi của `invite_profile_member`); `profile_health` (bảng `profile_health_info`, `profile_allergies`, `profile_conditions` và các hàm đọc, ghi; bỏ cột `family_profiles.blood_type`); `profile_share_links` (hàm tạo, thu hồi, xem liên kết chia sẻ). Thêm ở Phase 3: `profile_member_rules` (chỉ mời tài khoản đã xác nhận email, `is_profile_member` đòi chủ hồ sơ còn hoạt động, hai hàm đọc `list_profile_members` và `list_my_invitations`, đồng bộ tên hồ sơ `self` sang `users.full_name`, giới hạn họ tên 200 ký tự, chỉ kiểm khi thêm mới hoặc đổi tên: trigger `guard_family_profile` được định nghĩa lại ở `health_input_rules`, không sửa migration đã đẩy); `health_input_rules` (giới hạn độ dài dị ứng và bệnh nền, mốc ngày khởi phát, liên kết đã hết hạn hoặc thu hồi không tính là lần thử sai); `shared_profile_ingredient_name` (`view_shared_profile` trả thêm tên hoạt chất của từng dị ứng, không có trong kế hoạch Phase 3, thêm khi làm trang `/share`). Chi tiết ở `docs/02-architecture/database-design.md`.

| Thư mục/tệp | Nội dung |
|---|---|
| `migrations/` | Bảng, ràng buộc toàn vẹn, hàm nghiệp vụ gọi qua RPC, chính sách RLS. Mỗi tệp là một migration có dấu thời gian, không sửa migration đã áp dụng |
| `functions/` | Edge Functions. Hiện có `view-shared-profile`, `verify-prescription`, phần chung ở `_shared/public-lookup.ts`; gửi thông báo đẩy, việc theo lịch (cron), webhook ở phase sau |
| `templates/` | Mẫu thư của Supabase Auth: `confirmation.html` (xác nhận email), `recovery.html` (đặt lại mật khẩu) |
| `tests/` | Kiểm thử pgTAP cho hàm CSDL và RLS, chạy bằng `supabase test db` |
| `seed.sql` | Dữ liệu **giả lập**, chỉ nạp trên máy khi `db:reset` (hiện có 34 mã ICD-10 tạm). Tuyệt đối không dữ liệu bệnh nhân thật |

Nghiệp vụ lõi đặt ở hàm CSDL (ADR-0002): đặt lịch chống trùng slot, chuyển trạng thái hàng đợi, lưu đơn thuốc và sinh `medication_logs`, kiểm tra an toàn đơn thuốc theo danh mục. **Không xử lý HTTP trong PL/pgSQL.** RLS bật trên mọi bảng chứa dữ liệu bệnh nhân. Mọi truy cập dữ liệu y tế phải có nhật ký.

## Edge Function `view-shared-profile`

Người có liên kết chia sẻ xem bản tóm tắt hồ sơ (UC-08). `POST /functions/v1/view-shared-profile`, header `apikey` là khóa publishable, body `{"token":"<43 ký tự>"}`. `verify_jwt = false` trong `config.jsonc` vì người xem không có tài khoản; function tự kiểm `apikey`.

| HTTP | Body |
|---|---|
| 200 | `{"expires_at":"…","expires_in_seconds":N,"profile":{…}}` |
| 400 | `{"error":"INVALID_REQUEST"}` |
| 401 | `{"error":"UNAUTHORIZED"}` |
| 404 | `{"error":"SHARE_LINK_INVALID"}` |
| 405 | `{"error":"METHOD_NOT_ALLOWED"}` |
| 429 | `{"error":"SHARE_RATE_LIMITED"}` |
| 500 | `{"error":"INTERNAL_ERROR"}` |

- CSDL chỉ nhận SHA-256 của mã chia sẻ và HMAC-SHA256 của địa chỉ IP, khóa HMAC là khóa `default` trong `SUPABASE_SECRET_KEYS` (Supabase tự cấp, cả trên máy). Thiếu khóa thì trả 500. Đổi khóa bí mật thì bộ đếm số lần sai bắt đầu lại.
- Địa chỉ lấy ở vị trí **cuối** của `x-forwarded-for`, là phần cổng cục bộ tự thêm; các phần trước do người gọi gửi nên giả được.
- **Trước khi triển khai**, gọi function từ hai mạng khác nhau, mỗi mạng một lần có và một lần không kèm `x-forwarded-for` giả, rồi so `ip_hash` trong `audit_logs`: thêm header giả thì `ip_hash` không được đổi, đổi mạng thì phải đổi. Nếu nền tảng tự thêm một chặng của nó vào cuối thì mọi người xem dùng chung một bộ đếm, 10 lần sai của một người sẽ chặn tất cả.
- Mọi origin được gọi (`Access-Control-Allow-Origin: *`): function không dùng cookie, ai có mã thì xem được. Mọi phản hồi có `Cache-Control: no-store`.
- `expires_in_seconds` là thời gian còn lại tính ở máy chủ, không âm; trang `/share` đếm ngược từ giá trị này, không so `expires_at` với đồng hồ thiết bị.
- Mỗi dị ứng trong `profile.allergies` có thêm `ingredient_name` (tên hoạt chất hoặc null).
- Liên kết có thật nhưng hết hạn hoặc đã thu hồi trả 404 như mã sai, nhưng không tính vào 10 lần sai; mỗi lần vẫn ghi một dòng `audit_logs`, chưa có giới hạn riêng (`docs/90-decisions-pending.md` điểm 18.7).
- Log chỉ có mã lỗi, không có mã chia sẻ, địa chỉ hay nội dung hồ sơ.
- Thêm function hoặc sửa mục `functions` trong `config.jsonc` thì chạy lại `npm run db:stop && npm run db:start`.
- `npm run typecheck` không xét mã Deno. Kiểm kiểu riêng bằng `npm run check:functions` (Deno 2.1.4, đúng bản edge runtime cục bộ dùng).

## Edge Function `verify-prescription`

Nhà thuốc quét QR trên đơn để kiểm tra (luồng 3 mục 8). `POST /functions/v1/verify-prescription`, header `apikey` là khóa publishable, body `{"code":"RX…","token":"<43 ký tự>"}`. Đọc yêu cầu, kiểm khóa, băm địa chỉ, tiêu đề phản hồi và bộ đếm lần sai dùng chung với `view-shared-profile`, nên các ghi chú ở mục trên (địa chỉ, khóa HMAC, phép thử trước khi triển khai) áp cho cả hai.

| HTTP | Body |
|---|---|
| 200 | `{"status":"VALID","issued_on":"…","doctor_name":"…","patient_initials":"T.T.A.","birth_year":N,"items":[{"drug_name":"…","total_quantity":N,"unit":"…"}]}`; `status` là `VALID`, `CANCELLED` hoặc `EXPIRED` |
| 404 | `{"error":"PRESCRIPTION_LOOKUP_INVALID"}` |
| 429 | `{"error":"PRESCRIPTION_LOOKUP_RATE_LIMITED"}` |
| 400, 401, 405, 500 | như `view-shared-profile` |

404 dùng chung cho mã sai, đơn nháp, hồ sơ đã xóa và tài khoản bị khóa: chỉ nghĩa là không tra được, không kết luận đơn giả.

## Ghi chú triển khai
- Thứ tự triển khai: migration trước, rồi hai Edge Function, rồi web. Web đòi `view_shared_profile` trả `ingredient_name` và function trả `expires_in_seconds`; web chạy trước thì trang `/share` lỗi.
- Liên kết `/auth/confirm?token_hash=…` mang mã dùng một lần trong chuỗi truy vấn: proxy ngược và máy chủ phải bỏ chuỗi truy vấn của đường dẫn này khỏi log. Next.js đã không ghi log yêu cầu này (`incomingRequests.ignore` trong `apps/web/next.config.ts`).
- `config.jsonc` chỉ áp lên máy cục bộ: mẫu thư `confirmation` và `recovery` ở `templates/` phải đặt lại trong cấu hình Auth của dự án thật (`docs/90-decisions-pending.md` điểm 18.6).
- Sửa Edge Function xong, runtime cục bộ không tự nạp lại: chạy `npm run db:reset` hoặc khởi động lại container `supabase_edge_runtime_*`.
