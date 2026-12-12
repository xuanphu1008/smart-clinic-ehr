# contracts/ (hợp đồng giữa các phần)

> Trạng thái: **khung rỗng**, chưa có code. Tech stack chưa chốt (xem `docs/90-decisions-pending.md`). Nội dung dưới đây là giả định suy ra từ mô tả dự án, sẽ chỉnh khi có đặc tả.

Nguồn sự thật cho giao tiếp giữa app và backend, và giữa các module. Đổi contract trước, rồi mới đổi code hai phía.

| Thư mục | Nội dung |
|---|---|
| `openapi/` | Đặc tả API HTTP, mỗi module một tệp |
| `events/` | Schema sự kiện giữa các module (ví dụ lịch hẹn được tạo) |

Mọi thay đổi phá vỡ tương thích phải tăng phiên bản và ghi ADR.
