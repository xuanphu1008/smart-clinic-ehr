# supabase/ (CSDL, phân quyền, nghiệp vụ lõi)

> Trạng thái: **đã khởi tạo** (Phase 1): `config.jsonc` và 3 migration `identity_core`, `auth_hook_and_rls`, `profile_members`; 7 tệp pgTAP (396 test) chạy bằng `npm run db:test`. Kiến trúc: ADR-0001, ADR-0002 trong `docs/02-architecture/adr/`.

Theo bố cục của Supabase CLI. Tệp cấu hình `config.jsonc` do `supabase init` sinh ra.

Migration hiện có: `identity_core` (enum, bảng `users`, `family_profiles`, `profile_members`, `user_consents`, `audit_logs`, `profile_devices`, trigger đăng ký, hàm ghi nhật ký); `auth_hook_and_rls` (hook claim `user_role`, hàm trợ giúp phân quyền, trong đó `app_role()` chỉ trả vai trò khi claim khớp `public.users` và tài khoản còn hoạt động; trigger chặn sửa cột; hàm `withdraw_consent` (đóng mọi đồng ý còn mở cùng mục đích và hồ sơ) và `soft_delete_profile` (kèm tắt thiết bị, thu hồi lời mời và thành viên của hồ sơ); quyền và chính sách RLS cho 5 bảng, trừ `profile_members`); `profile_members` (hàm mời, trả lời lời mời, thu hồi thành viên; quyền đọc và chính sách RLS cho `profile_members`).

| Thư mục/tệp | Nội dung |
|---|---|
| `migrations/` | Bảng, ràng buộc toàn vẹn, hàm nghiệp vụ gọi qua RPC, chính sách RLS. Mỗi tệp là một migration có dấu thời gian, không sửa migration đã áp dụng |
| `functions/` | Edge Functions: gửi thông báo đẩy, việc theo lịch (cron), webhook |
| `tests/` | Kiểm thử pgTAP cho hàm CSDL và RLS, chạy bằng `supabase test db` |
| `seed.sql` | Dữ liệu **giả lập** (chưa tạo, thuộc phase sau). Tuyệt đối không dữ liệu bệnh nhân thật |

Nghiệp vụ lõi đặt ở hàm CSDL (ADR-0002): đặt lịch chống trùng slot, chuyển trạng thái hàng đợi, lưu đơn thuốc và sinh `medication_logs`, kiểm tra an toàn đơn thuốc theo danh mục. **Không xử lý HTTP trong PL/pgSQL.** RLS bật trên mọi bảng chứa dữ liệu bệnh nhân. Mọi truy cập dữ liệu y tế phải có nhật ký.

`functions/` chỉ chứa `.gitkeep` để không làm Supabase CLI hiểu nhầm tệp khác là migration hay function.
