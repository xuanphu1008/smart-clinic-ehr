# infra/ (hạ tầng)

> Trạng thái: **khung rỗng**, chưa có code. Tech stack chưa chốt (xem `docs/90-decisions-pending.md`). Nội dung dưới đây là giả định suy ra từ mô tả dự án, sẽ chỉnh khi có đặc tả.

| Thư mục | Nội dung |
|---|---|
| `docker/` | Dockerfile, compose cho môi trường phát triển |
| `ci/` | Pipeline CI/CD |
| `environments/` | Cấu hình theo môi trường (dev, staging, prod) dưới dạng **mẫu** `.env.example`, không chứa bí mật |
