# shared

> Trạng thái: **đã khởi tạo**. Kiểu dữ liệu sinh lại bằng `npm run db:types` (cần Supabase cục bộ đang chạy). Kiến trúc: ADR-0001, ADR-0002 trong `docs/02-architecture/adr/`.

**Vai trò:** Phần dùng chung giữa web và app.

**Chứa:** kiểu dữ liệu sinh tự động từ schema Supabase; schema kiểm tra dữ liệu nhập; hàm gọi RPC và truy vấn đọc (lớp truy cập dữ liệu).

Hiện có `src/auth.ts`: `registerSchema`, `passwordSchema`, `emailSchema`, `recordHealthConsent`, `loginSchema`, `POLICY_VERSION`, `HOME_PATH_BY_ROLE`, `fetchCurrentUser`. Chưa có hàm gọi các RPC dữ liệu sức khỏe và chia sẻ.

**Không chứa:** giao diện, mã phụ thuộc DOM hay native, quy tắc nghiệp vụ (nằm trong hàm CSDL), khóa bí mật.
