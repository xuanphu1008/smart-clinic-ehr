# shared

> Trạng thái: **khung rỗng, chưa có mã**. Mã nguồn và cấu hình được tạo ở kế hoạch khởi tạo dự án, sau khi phân tích xong luồng nghiệp vụ. Kiến trúc: ADR-0001, ADR-0002 trong `docs/02-architecture/adr/`.

**Vai trò:** Phần dùng chung giữa web và app.

**Chứa:** kiểu dữ liệu sinh tự động từ schema Supabase; schema kiểm tra dữ liệu nhập; hàm gọi RPC và truy vấn đọc (lớp truy cập dữ liệu).

**Không chứa:** giao diện, mã phụ thuộc DOM hay native, quy tắc nghiệp vụ (nằm trong hàm CSDL), khóa bí mật.
