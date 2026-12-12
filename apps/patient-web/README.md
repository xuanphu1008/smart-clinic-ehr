# patient-web

> Trạng thái: **khung rỗng**, chưa có code. Tech stack chưa chốt (xem `docs/90-decisions-pending.md`). Nội dung dưới đây là giả định suy ra từ mô tả dự án, sẽ chỉnh khi có đặc tả.

**Vai trò:** Cổng web cho bệnh nhân: đặt lịch, xem hồ sơ sức khỏe của chính mình, nhận thông báo.

**Chứa:** màn hình, route, state phía bệnh nhân

**Không chứa:** logic nghiệp vụ dùng chung (đưa vào `packages/`), quyền truy cập dữ liệu (thuộc backend)

**Bố cục bên trong (dự kiến, chốt khi có stack):** `src/` mã nguồn, `tests/` kiểm thử riêng của app, `public/` hoặc `assets/` tài nguyên tĩnh.
