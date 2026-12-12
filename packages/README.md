# packages/ (thư viện dùng chung phía client)

> Trạng thái: **khung rỗng**, chưa có code. Tech stack chưa chốt (xem `docs/90-decisions-pending.md`). Nội dung dưới đây là giả định suy ra từ mô tả dự án, sẽ chỉnh khi có đặc tả.

| Thư mục | Vai trò |
|---|---|
| `shared-types/` | Kiểu dữ liệu sinh từ `contracts/`, dùng chung cho các app |
| `ui-kit/` | Thành phần giao diện và design token dùng chung |
| `config/` | Cấu hình dùng chung (lint, format, tsconfig hoặc tương đương) |
| `utils/` | Hàm tiện ích thuần, không phụ thuộc app |

Hướng phụ thuộc: `apps/` được phép import `packages/`; `packages/` không import `apps/` hay `backend/`.
