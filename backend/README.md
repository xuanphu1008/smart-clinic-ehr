# backend/ (modular monolith)

> Trạng thái: **khung rỗng**, chưa có code. Tech stack chưa chốt (xem `docs/90-decisions-pending.md`). Nội dung dưới đây là giả định suy ra từ mô tả dự án, sẽ chỉnh khi có đặc tả.

Một khối backend chia thành các **module theo nghiệp vụ** (bounded context). Bắt đầu bằng modular monolith để đơn giản; ranh giới module rõ ràng giúp tách thành dịch vụ riêng sau này nếu cần.

| Thư mục | Vai trò |
|---|---|
| `gateway/` | Điểm vào: định tuyến, xác thực request, giới hạn tốc độ |
| `modules/` | Các module nghiệp vụ (xem `modules/README.md`) |
| `shared/` | Mã kỹ thuật dùng chung giữa module (logging, lỗi, cấu hình). Không chứa nghiệp vụ |

Quy tắc phụ thuộc: xem `docs/02-architecture/repository-structure.md`.
