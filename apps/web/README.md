# web

> Trạng thái: **khung rỗng, chưa có mã**. Mã nguồn và cấu hình được tạo ở kế hoạch khởi tạo dự án, sau khi phân tích xong luồng nghiệp vụ. Kiến trúc: ADR-0001, ADR-0002 trong `docs/02-architecture/adr/`.

**Vai trò:** Ứng dụng web duy nhất cho cả bốn vai trò.

**Chứa:** giao diện web chia theo route group của Next.js:

| Route group | Vai trò | Nội dung chính |
|---|---|---|
| `(patient)` | Bệnh nhân | Hồ sơ gia đình, đặt lịch, dòng thời gian y tế, đơn thuốc |
| `(reception)` | Lễ tân | Lịch hẹn trong ngày, check-in, điều phối hàng đợi |
| `(doctor)` | Bác sĩ | Khám bệnh, sinh hiệu, chẩn đoán ICD-10, chỉ định, kê đơn |
| `(admin)` | Quản trị viên | Danh mục, tài khoản nhân viên, lịch trực, kho tri thức, thống kê |

Route group chỉ để tổ chức mã; quyền truy cập thật do RLS ở CSDL quyết định, giao diện chỉ ẩn/hiện theo vai trò.

**Không chứa:** quy tắc nghiệp vụ, truy vấn CSDL viết trực tiếp trong component, khóa `service_role`.

Các thư mục `app/(patient)` ... được tạo cùng dự án Next.js ở kế hoạch khởi tạo.
