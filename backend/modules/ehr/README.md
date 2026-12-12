# ehr

> Trạng thái: **khung rỗng**, chưa có code. Tech stack chưa chốt (xem `docs/90-decisions-pending.md`). Nội dung dưới đây là giả định suy ra từ mô tả dự án, sẽ chỉnh khi có đặc tả.

**Vai trò:** Hồ sơ sức khỏe điện tử: lượt khám, chẩn đoán, đơn thuốc, kết quả xét nghiệm.

**Chứa:** bệnh án, lượt khám, ghi chú lâm sàng, tài liệu đính kèm

**Không chứa:** dữ liệu của module khác (gọi qua `api/` hoặc sự kiện)

**Bố cục:** `api/`, `domain/`, `application/`, `infrastructure/`, `tests/` (xem `../README.md`).
