# supabase/ (CSDL, phân quyền, nghiệp vụ lõi)

> Trạng thái (Phase 2): `config.jsonc`, 7 migration, Edge Function `view-shared-profile`, mẫu thư xác nhận email, 11 tệp pgTAP (673 test) chạy bằng `npm run db:test`. Cách chạy kiểm thử: `docs/05-testing/README.md`. Kiến trúc: ADR-0001, ADR-0002 trong `docs/02-architecture/adr/`.

Theo bố cục của Supabase CLI. Tệp cấu hình `config.jsonc` do `supabase init` sinh ra.

Migration hiện có: `identity_core` (enum, bảng `users`, `family_profiles`, `profile_members`, `user_consents`, `audit_logs`, `profile_devices`, trigger đăng ký, hàm ghi nhật ký); `auth_hook_and_rls` (hook claim `user_role`, hàm trợ giúp phân quyền, trong đó `app_role()` chỉ trả vai trò khi claim khớp `public.users` và tài khoản còn hoạt động; trigger chặn sửa cột; hàm `withdraw_consent` (đóng mọi đồng ý còn mở cùng mục đích và hồ sơ) và `soft_delete_profile` (kèm tắt thiết bị, thu hồi lời mời và thành viên của hồ sơ); quyền và chính sách RLS cho 5 bảng, trừ `profile_members`); `profile_members` (hàm mời, trả lời lời mời, thu hồi thành viên; quyền đọc và chính sách RLS cho `profile_members`).

Thêm ở Phase 2: `catalog` (bảng `active_ingredients` với 34 hoạt chất, bảng `icd10_codes` còn rỗng, hàm `search_icd10_codes`); `access_audit` (nhật ký khi `role` hoặc `is_active` đổi, gộp lỗi của `invite_profile_member`); `profile_health` (bảng `profile_health_info`, `profile_allergies`, `profile_conditions` và các hàm đọc, ghi; bỏ cột `family_profiles.blood_type`); `profile_share_links` (hàm tạo, thu hồi, xem liên kết chia sẻ). Chi tiết ở `docs/02-architecture/database-design.md`.

| Thư mục/tệp | Nội dung |
|---|---|
| `migrations/` | Bảng, ràng buộc toàn vẹn, hàm nghiệp vụ gọi qua RPC, chính sách RLS. Mỗi tệp là một migration có dấu thời gian, không sửa migration đã áp dụng |
| `functions/` | Edge Functions. Hiện có `view-shared-profile`; gửi thông báo đẩy, việc theo lịch (cron), webhook ở phase sau |
| `templates/` | Mẫu thư của Supabase Auth: `confirmation.html` (xác nhận email) |
| `tests/` | Kiểm thử pgTAP cho hàm CSDL và RLS, chạy bằng `supabase test db` |
| `seed.sql` | Dữ liệu **giả lập** (chưa tạo, thuộc phase sau). Tuyệt đối không dữ liệu bệnh nhân thật |

Nghiệp vụ lõi đặt ở hàm CSDL (ADR-0002): đặt lịch chống trùng slot, chuyển trạng thái hàng đợi, lưu đơn thuốc và sinh `medication_logs`, kiểm tra an toàn đơn thuốc theo danh mục. **Không xử lý HTTP trong PL/pgSQL.** RLS bật trên mọi bảng chứa dữ liệu bệnh nhân. Mọi truy cập dữ liệu y tế phải có nhật ký.

## Edge Function `view-shared-profile`

Người có liên kết chia sẻ xem bản tóm tắt hồ sơ (UC-08). `POST /functions/v1/view-shared-profile`, header `apikey` là khóa publishable, body `{"token":"<43 ký tự>"}`. `verify_jwt = false` trong `config.jsonc` vì người xem không có tài khoản; function tự kiểm `apikey`.

| HTTP | Body |
|---|---|
| 200 | `{"expires_at":"…","profile":{…}}` |
| 400 | `{"error":"INVALID_REQUEST"}` |
| 401 | `{"error":"UNAUTHORIZED"}` |
| 404 | `{"error":"SHARE_LINK_INVALID"}` |
| 405 | `{"error":"METHOD_NOT_ALLOWED"}` |
| 429 | `{"error":"SHARE_RATE_LIMITED"}` |
| 500 | `{"error":"INTERNAL_ERROR"}` |

- CSDL chỉ nhận SHA-256 của mã và HMAC-SHA256 của địa chỉ IP, khóa HMAC là khóa `default` trong `SUPABASE_SECRET_KEYS` (Supabase tự cấp, cả trên máy). Thiếu khóa thì trả 500. Đổi khóa bí mật thì bộ đếm số lần sai bắt đầu lại.
- Địa chỉ lấy ở vị trí **cuối** của `x-forwarded-for`, là phần cổng cục bộ tự thêm; các phần trước do người gọi gửi nên giả được.
- **Trước khi triển khai**, gọi function từ hai mạng khác nhau, mỗi mạng một lần có và một lần không kèm `x-forwarded-for` giả, rồi so `ip_hash` trong `audit_logs`: thêm header giả thì `ip_hash` không được đổi, đổi mạng thì phải đổi. Nếu nền tảng tự thêm một chặng của nó vào cuối thì mọi người xem dùng chung một bộ đếm, 10 lần sai của một người sẽ chặn tất cả.
- Mọi origin được gọi (`Access-Control-Allow-Origin: *`): function không dùng cookie, ai có mã thì xem được. Mọi phản hồi có `Cache-Control: no-store`.
- Log chỉ có mã lỗi, không có mã chia sẻ, địa chỉ hay nội dung hồ sơ.
- Thêm function hoặc sửa mục `functions` trong `config.jsonc` thì chạy lại `npm run db:stop && npm run db:start`.
- `npm run typecheck` không xét mã Deno. Kiểm kiểu riêng bằng `npm run check:functions` (Deno 2.1.4, đúng bản edge runtime cục bộ dùng).
