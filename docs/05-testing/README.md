# Kiểm thử

Cập nhật 2026-12-13 (Phase 2). Trang này chỉ ghi những gì đã có trong kho.

## Có gì
| Loại | Nơi | Số lượng | Lệnh |
|---|---|---|---|
| pgTAP: bảng, hàm CSDL, RLS | `supabase/tests/` | 11 tệp, 683 test | `npm run db:test` |
| Đầu-cuối (Playwright) | `tests/e2e/` | 3 tệp, 31 test | `npm run test:e2e` |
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
| `auth.spec.ts` | 11 | Mỗi vai trò vào đúng cổng, sai mật khẩu, tài khoản bị khóa trước và giữa phiên, đăng xuất |
| `register.spec.ts` | 13 | Đăng ký, đồng ý chính sách, xác nhận email, email trùng, giới hạn mật khẩu và họ tên |
| `share.spec.ts` | 7 | Edge Function `view-shared-profile`: xem, thu hồi, body sai, CORS, giới hạn số lần thử |

## Edge Function
`npm run check:functions` kiểm kiểu bằng Deno 2.1.4 (tải qua `npx`, lần đầu cần mạng). `npm run typecheck` không xét mã Deno. Hành vi của function được kiểm trong `share.spec.ts`. Trước khi triển khai còn một phép kiểm tay từ hai mạng khác nhau, ghi ở `../../supabase/README.md`.

## Trước khi báo xong một phase
`npm ci`, `npm run lint`, `npm run typecheck`, `npm run check:functions`, `npm run build -w @smart-clinic/web`, `npm run db:reset`, `npm run db:test`, `npm run test:e2e`, `cd apps/mobile && npx expo-doctor`. Kết quả ghi ở `../04-progress/PROGRESS.md`.
