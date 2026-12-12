# db/ (cơ sở dữ liệu)

> Trạng thái: **khung rỗng**, chưa có code. Tech stack chưa chốt (xem `docs/90-decisions-pending.md`). Nội dung dưới đây là giả định suy ra từ mô tả dự án, sẽ chỉnh khi có đặc tả.

| Thư mục | Nội dung |
|---|---|
| `migrations/` | Migration theo thứ tự, không sửa migration đã áp dụng |
| `seeds/` | Dữ liệu **giả lập** cho phát triển và kiểm thử. Tuyệt đối không dữ liệu bệnh nhân thật |
| `schema-docs/` | Sơ đồ ERD và mô tả bảng |

Mỗi module sở hữu bảng của mình; module khác không truy vấn trực tiếp bảng đó.
