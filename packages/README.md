# packages/ (mã TypeScript dùng chung)

> Trạng thái: **khung rỗng, chưa có mã**. Mã nguồn và cấu hình được tạo ở kế hoạch khởi tạo dự án, sau khi phân tích xong luồng nghiệp vụ. Kiến trúc: ADR-0001, ADR-0002 trong `docs/02-architecture/adr/`.

| Thư mục | Vai trò |
|---|---|
| `shared/` | Kiểu dữ liệu sinh từ schema Supabase, schema kiểm tra dữ liệu, lớp truy cập dữ liệu gọi RPC |
| `config/` | Cấu hình TypeScript, lint dùng chung |

Hướng phụ thuộc: `apps/*` được dùng `packages/*`; `packages/*` không dùng `apps/*`. Không đặt giao diện vào đây.
