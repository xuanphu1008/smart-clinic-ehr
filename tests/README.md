# tests/ (kiểm thử xuyên module)

> Trạng thái: **khung rỗng**, chưa có code. Tech stack chưa chốt (xem `docs/90-decisions-pending.md`). Nội dung dưới đây là giả định suy ra từ mô tả dự án, sẽ chỉnh khi có đặc tả.

Kiểm thử của riêng từng module/app nằm cạnh mã của nó. Thư mục này chỉ chứa kiểm thử đi qua nhiều phần.

| Thư mục | Nội dung |
|---|---|
| `e2e/` | Luồng đầu-cuối (đặt lịch, khám, xem hồ sơ) |
| `load/` | Kiểm thử tải |
| `security/` | Kiểm thử phân quyền, rò rỉ dữ liệu, OWASP |

Chiến lược và kết quả ghi ở `docs/05-testing/`.
