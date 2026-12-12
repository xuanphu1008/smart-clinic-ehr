# notification

> Trạng thái: **khung rỗng**, chưa có code. Tech stack chưa chốt (xem `docs/90-decisions-pending.md`). Nội dung dưới đây là giả định suy ra từ mô tả dự án, sẽ chỉnh khi có đặc tả.

**Vai trò:** Gửi nhắc lịch và thông báo (email, SMS, đẩy).

**Chứa:** mẫu thông báo, hàng đợi gửi, trạng thái gửi

**Không chứa:** dữ liệu của module khác (gọi qua `api/` hoặc sự kiện)

**Bố cục:** `api/`, `domain/`, `application/`, `infrastructure/`, `tests/` (xem `../README.md`).
