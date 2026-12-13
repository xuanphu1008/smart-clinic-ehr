# apps/ (ứng dụng người dùng cuối)

> Trạng thái: `web/` có đăng ký, đăng nhập, cổng bệnh nhân (hồ sơ gia đình, dữ liệu sức khỏe, thành viên, liên kết chia sẻ kèm mã QR), trang `/share` và chặn sai cổng theo vai trò (Phase 3, chưa gộp vào `main`); ba cổng còn lại là trang giữ chỗ; `mobile/` mới là khung chạy được (Phase 1), chưa có nghiệp vụ. Kiến trúc: ADR-0001, ADR-0002 trong `docs/02-architecture/adr/`.

| Thư mục | Công nghệ | Người dùng |
|---|---|---|
| `web/` | Next.js (App Router, TypeScript) | Bệnh nhân, lễ tân, bác sĩ, quản trị viên (chia theo route group) |
| `mobile/` | React Native + Expo (TypeScript) | Bệnh nhân |

Ứng dụng không tự cài đặt quy tắc nghiệp vụ: mọi thay đổi dữ liệu gọi hàm CSDL (RPC) qua `packages/shared` (ADR-0002). Hai app không dùng chung giao diện.
