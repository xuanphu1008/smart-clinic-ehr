# scheduling

> Trạng thái: **khung rỗng**, chưa có code. Tech stack chưa chốt (xem `docs/90-decisions-pending.md`). Nội dung dưới đây là giả định suy ra từ mô tả dự án, sẽ chỉnh khi có đặc tả.

**Vai trò:** Đặt khám thông minh: lịch trống, đặt, đổi, hủy lịch.

**Chứa:** lịch làm việc, slot, lịch hẹn, quy tắc xếp lịch

**Không chứa:** dữ liệu của module khác (gọi qua `api/` hoặc sự kiện)

**Bố cục:** `api/`, `domain/`, `application/`, `infrastructure/`, `tests/` (xem `../README.md`).
