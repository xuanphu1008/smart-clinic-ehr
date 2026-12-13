# Kiểm thử

Cập nhật 2026-12-13 (Phase 3). Trang này chỉ ghi những gì đã có trong kho.

## Có gì
| Loại | Nơi | Số lượng | Lệnh |
|---|---|---|---|
| pgTAP: bảng, hàm CSDL, RLS | `supabase/tests/` | 12 tệp, 770 test | `npm run db:test` |
| Đầu-cuối (Playwright) | `tests/e2e/` | 6 tệp, 124 test | `npm run test:e2e` |
| Kiểm kiểu Edge Function (Deno) | `supabase/functions/` | 1 function | `npm run check:functions` |
| Kiểm kiểu và lint TypeScript | toàn kho | | `npm run typecheck`, `npm run lint` |

Đếm lại: `grep "select plan(" supabase/tests/*.sql` và `npm run test:e2e -- --list`.

Chưa có: unit test cho `packages/shared`, kiểm thử app di động, kiểm thử `services/ai`, CI.

## Chuẩn bị
- `npm ci`.
- Docker đang chạy, rồi `npm run db:start`.
- Lần đầu chạy Playwright: `npx playwright install chromium`.

## pgTAP
```
npm run db:reset
npm run db:test
```
`db:reset` xóa dữ liệu cục bộ và chạy lại mọi migration. Mỗi tệp test chạy trong một giao dịch rồi hoàn tác, nên `db:test` không để lại dữ liệu.

**Đã chạy `test:e2e` thì phải `db:reset` trước khi `db:test`.** Kiểm thử đầu-cuối để lại tài khoản trong CSDL, còn nhiều test pgTAP đếm tổng số dòng nên sẽ hỏng. Thứ tự gọn nhất: `db:reset`, `db:test`, `test:e2e`.

| Tệp | Phạm vi |
|---|---|
| `01`–`05` | Đăng ký, claim vai trò, RLS của `users`, `family_profiles`, đồng ý, nhật ký, thiết bị |
| `06`, `07` | Thành viên hồ sơ; tài khoản bị khóa hoặc đổi vai trò khi token cũ còn hạn |
| `08` | Danh mục hoạt chất, ICD-10, tìm không dấu |
| `09` | Nhật ký đổi vai trò và khóa tài khoản |
| `10` | Nhóm máu, chiều cao, cân nặng, dị ứng, bệnh nền |
| `11` | Liên kết chia sẻ |
| `12` | Quy tắc thành viên (chỉ mời tài khoản đã xác nhận email, `list_profile_members`, `list_my_invitations`, chủ bị khóa thì thành viên mất quyền, đồng bộ tên hồ sơ `self`, giới hạn độ dài) |

## Playwright
```
npm run test:e2e
npm run test:e2e -- share.spec.ts
```
- Cần Supabase cục bộ đang chạy và cổng 3000 còn trống: lệnh tự build rồi chạy web ở `http://localhost:3000`.
- Không cần tạo `.env.local`: địa chỉ và khóa đọc từ `supabase status`. Kiểm thử từ chối chạy nếu Supabase không nằm trên máy này.
- Trong shell mà Next báo lỗi EXDEV khi ghi cấu hình telemetry, lệnh build chạy riêng cần `NEXT_TELEMETRY_DISABLED=1`; `test:e2e` đã tự đặt.

| Tệp | Test | Phạm vi |
|---|---|---|
| `auth.spec.ts` | 15 | Mỗi vai trò vào đúng cổng, sai mật khẩu, tài khoản bị khóa trước và giữa phiên, đăng xuất, mã phần tử không trùng |
| `register.spec.ts` | 22 | Đăng ký không mật khẩu, trang xác nhận có nút bấm, đồng ý hai lần, liên kết dùng một lần, quên mật khẩu, `/privacy`, tiêu điểm về ô sai hoặc thông báo khi gửi lỗi bằng bàn phím |
| `profiles.spec.ts` | 23 | Danh sách, thêm, sửa, xóa hồ sơ; gõ thẳng đường dẫn của hồ sơ người khác; khóa giữa phiên; biểu mẫu mở lại luôn sạch |
| `health.spec.ts` | 21 | Chỉ số, dị ứng, bệnh nền: số kiểu Việt Nam, giới hạn, "Chưa khai báo", khóa biểu mẫu khi đang lưu, chỉ mở hồ sơ mới ghi nhật ký đọc |
| `members.spec.ts` | 12 | Mời, chấp nhận, từ chối, thu hồi thành viên; gọi thẳng hành động; chủ bị khóa |
| `share.spec.ts` | 31 | Edge Function `view-shared-profile` (xem, thu hồi, body sai, CORS, giới hạn số lần thử); tạo và thu hồi liên kết, mã QR; trang `/share`; đồng hồ thiết bị lệch; mã không lọt lên máy chủ web |

Trang đã mở không đóng khi quyền bị thu hồi: trang liên kết chia sẻ chỉ mất nội dung khi hết hạn (đếm từ thời gian còn lại do máy chủ gửi), khi rời trang, hoặc ở lần tải kế tiếp; trang hồ sơ của thành viên bị thu hồi đổi ở lần tải kế tiếp. Trang chứa dữ liệu cá nhân bị làm trống khi rời trang (`pagehide`) và tự tải lại khi Back khôi phục. Các test kiểm phần hết hạn, rời trang và Back. Việc trang đã mở vẫn còn sau khi bị thu hồi được ghi lại từ mã, không có test riêng.

Ghi chú vận hành: edge runtime cục bộ không nạp lại function đã sửa. Sửa `supabase/functions/` xong thì chạy `npm run db:reset` hoặc khởi động lại container `supabase_edge_runtime_*` trước khi chạy test function.

## Edge Function
`npm run check:functions` kiểm kiểu bằng Deno 2.1.4 (tải qua `npx`, lần đầu cần mạng). `npm run typecheck` không xét mã Deno. Hành vi của function được kiểm trong `share.spec.ts`. Trước khi triển khai còn một phép kiểm tay từ hai mạng khác nhau, ghi ở `../../supabase/README.md`.

## Trước khi báo xong một phase
`npm ci`, `npm run lint`, `npm run typecheck`, `npm run check:functions`, `npm run build -w @smart-clinic/web`, `npm run db:reset`, `npm run db:test`, `npm run test:e2e`, `cd apps/mobile && npx expo-doctor`. Kết quả ghi ở `../04-progress/PROGRESS.md`.
