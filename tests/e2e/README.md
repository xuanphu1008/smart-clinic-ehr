# e2e

> Trạng thái: 3 tệp, 30 test (Phase 2), chạy bằng `npm run test:e2e`. Điều kiện chạy: `docs/05-testing/README.md`. Kiến trúc: ADR-0001, ADR-0002 trong `docs/02-architecture/adr/`.

**Vai trò:** Kiểm thử đầu-cuối.

**Chứa:** kịch bản người dùng qua nhiều phần của hệ thống.

**Không chứa:** unit test, kiểm thử pgTAP.

| Tệp | Nội dung |
|---|---|
| `auth.spec.ts`, `register.spec.ts`, `share.spec.ts` | Các kịch bản |
| `support/local-stack.ts` | Đọc địa chỉ và khóa từ `supabase status`, tạo tài khoản thử, đọc thư trong Mailpit. Từ chối chạy nếu Supabase không nằm trên máy này |
| `fixtures/` | SQL tạo ba tài khoản nhân viên thử và làm cũ các lần thử mã sai |

Mật khẩu của các tài khoản dùng để đăng nhập sinh ngẫu nhiên mỗi lần chạy, không ghi vào kho.
