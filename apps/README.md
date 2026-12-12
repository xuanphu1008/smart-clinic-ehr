# apps/ (ứng dụng người dùng cuối)

> Trạng thái: **khung rỗng**, chưa có code. Tech stack chưa chốt (xem `docs/90-decisions-pending.md`). Nội dung dưới đây là giả định suy ra từ mô tả dự án, sẽ chỉnh khi có đặc tả.

Mỗi thư mục con là một ứng dụng độc lập, build và deploy riêng. Ứng dụng chỉ gọi backend qua `contracts/` (API), dùng chung code qua `packages/`. Không import trực tiếp từ `backend/`.

| Thư mục | Người dùng | Nền tảng (giả định) |
|---|---|---|
| `patient-web/` | Bệnh nhân | Web |
| `patient-mobile/` | Bệnh nhân | Di động |
| `staff-portal/` | Bác sĩ, điều dưỡng, lễ tân | Web |
| `admin-console/` | Quản trị phòng khám | Web |

Thêm ứng dụng mới: tạo `apps/<tên>/` kèm `README.md` theo mẫu các app khác, ghi vào bảng trên và vào `docs/02-architecture/repository-structure.md`.
