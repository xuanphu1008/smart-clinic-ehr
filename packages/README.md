# packages/ (mã TypeScript dùng chung)

> Trạng thái: **đã khởi tạo** (Phase 1): `shared/` có kiểu dữ liệu sinh từ schema, `config/` có cấu hình TypeScript chung. Kiến trúc: ADR-0001, ADR-0002 trong `docs/02-architecture/adr/`.

| Thư mục | Vai trò |
|---|---|
| `shared/` | Kiểu dữ liệu sinh từ schema Supabase, schema kiểm tra dữ liệu, lớp truy cập dữ liệu gọi RPC |
| `config/` | Cấu hình TypeScript, lint dùng chung |

Hướng phụ thuộc: `apps/*` được dùng `packages/*`; `packages/*` không dùng `apps/*`. Không đặt giao diện vào đây.
