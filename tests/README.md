# tests/ (kiểm thử xuyên ứng dụng)

> Trạng thái: `e2e/` có kiểm thử Playwright cho đăng ký, đăng nhập web và liên kết chia sẻ (Phase 2). Kiến trúc: ADR-0001, ADR-0002 trong `docs/02-architecture/adr/`.

Kiểm thử của từng phần nằm cạnh phần đó: hàm CSDL và RLS ở `supabase/tests/`, unit test TypeScript cạnh mã trong `packages/` và `apps/` (chưa có), kiểm thử Python trong `services/ai/` (chưa có).

| Thư mục | Nội dung |
|---|---|
| `e2e/` | Luồng đầu-cuối qua web, Edge Function và CSDL. Đặt lịch, check-in, khám, kê đơn, nhắc thuốc thêm khi có chức năng |

Cách chạy và phạm vi kiểm thử ghi ở `docs/05-testing/README.md`.
