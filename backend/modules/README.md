# backend/modules/ (module nghiệp vụ)

> Trạng thái: **khung rỗng**, chưa có code. Tech stack chưa chốt (xem `docs/90-decisions-pending.md`). Nội dung dưới đây là giả định suy ra từ mô tả dự án, sẽ chỉnh khi có đặc tả.

| Module | Vai trò |
|---|---|
| `identity-access/` | Đăng nhập, vai trò, phân quyền (bệnh nhân, bác sĩ, điều dưỡng, lễ tân, quản trị). |
| `patient/` | Thông tin hành chính của bệnh nhân. |
| `provider-directory/` | Danh bạ bác sĩ, chuyên khoa, phòng khám, dịch vụ khám. |
| `scheduling/` | Đặt khám thông minh: lịch trống, đặt, đổi, hủy lịch. |
| `ehr/` | Hồ sơ sức khỏe điện tử: lượt khám, chẩn đoán, đơn thuốc, kết quả xét nghiệm. |
| `notification/` | Gửi nhắc lịch và thông báo (email, SMS, đẩy). |
| `audit/` | Nhật ký truy cập và thay đổi dữ liệu y tế, chỉ ghi thêm. |

Không thêm module (ví dụ thanh toán, bảo hiểm) khi chưa có trong đặc tả. Khi cần: viết kế hoạch ở `docs/03-plans/`, ghi ADR, rồi tạo thư mục theo mẫu bên dưới.

## Bố cục bên trong mỗi module
| Thư mục | Nội dung |
|---|---|
| `api/` | Giao diện công khai của module (controller/handler, DTO). Khớp với `contracts/` |
| `domain/` | Thực thể, quy tắc nghiệp vụ thuần, không phụ thuộc framework |
| `application/` | Use case điều phối domain |
| `infrastructure/` | CSDL, gọi dịch vụ ngoài, triển khai cổng (port) |
| `tests/` | Kiểm thử đơn vị và tích hợp của riêng module |
