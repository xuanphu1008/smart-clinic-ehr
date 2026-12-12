# tests/ (kiểm thử xuyên ứng dụng)

> Trạng thái: **khung rỗng, chưa có mã**. Mã nguồn và cấu hình được tạo ở kế hoạch khởi tạo dự án, sau khi phân tích xong luồng nghiệp vụ. Kiến trúc: ADR-0001, ADR-0002 trong `docs/02-architecture/adr/`.

Kiểm thử của từng phần nằm cạnh phần đó: hàm CSDL và RLS ở `supabase/tests/`, unit test TypeScript cạnh mã trong `packages/` và `apps/`, kiểm thử Python trong `services/ai/`.

| Thư mục | Nội dung |
|---|---|
| `e2e/` | Luồng đầu-cuối qua web, app và CSDL (đặt lịch, check-in, khám, kê đơn, nhắc thuốc) |

Chiến lược và kết quả ghi ở `docs/05-testing/`.
