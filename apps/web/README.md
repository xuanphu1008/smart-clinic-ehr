# web

> Trạng thái (Phase 3): cổng bệnh nhân có danh sách hồ sơ, dữ liệu sức khỏe, thành viên, lời mời và liên kết chia sẻ kèm mã QR; trang `/share` cho bác sĩ tuyến ngoài; đặt mật khẩu sau khi xác nhận email, quên mật khẩu, trang lỗi. Ba cổng còn lại vẫn là trang giữ chỗ. Kiến trúc: ADR-0001, ADR-0002 trong `docs/02-architecture/adr/`.

**Vai trò:** Ứng dụng web duy nhất cho cả bốn vai trò.

**Chứa:** giao diện web chia theo route group của Next.js:

| Route group | Vai trò | Nội dung chính |
|---|---|---|
| `(patient)` | Bệnh nhân | Hồ sơ gia đình, đặt lịch, dòng thời gian y tế, đơn thuốc |
| `(reception)` | Lễ tân | Lịch hẹn trong ngày, check-in, điều phối hàng đợi |
| `(doctor)` | Bác sĩ | Khám bệnh, sinh hiệu, chẩn đoán ICD-10, chỉ định, kê đơn |
| `(admin)` | Quản trị viên | Danh mục, tài khoản nhân viên, lịch trực, kho tri thức, thống kê |

Route group chỉ để tổ chức mã; quyền truy cập thật do RLS ở CSDL quyết định, giao diện chỉ ẩn/hiện theo vai trò. Quy tắc bắt buộc cho trang trong cổng: `docs/02-architecture/repository-structure.md`, mục "Trang trong các cổng".

| Đường dẫn | Việc |
|---|---|
| `/` | Trang đầu |
| `/register`, `/login` | Đăng ký bệnh nhân, đăng nhập (nhóm `(auth)`) |
| `/auth/confirm` | Trang đặt mật khẩu từ liên kết trong thư (xác nhận email, đặt lại mật khẩu) |
| `/forgot-password` | Yêu cầu thư đặt lại mật khẩu |
| `/privacy` | Chính sách dữ liệu. Sửa nội dung thì tăng `POLICY_VERSION`, xem `docs/06-compliance/README.md` |
| `/patient`, `/reception`, `/doctor`, `/admin` | Bốn cổng; layout dùng `RoleGate` để đưa người sai vai trò về cổng của họ |
| `/patient/profiles/...` | Thêm, xem, sửa hồ sơ; chỉ số, dị ứng, bệnh nền; `sharing`: thành viên và liên kết chia sẻ |
| `/share` | Trang công khai xem bản tóm tắt qua liên kết; mã nằm sau dấu `#`, trình duyệt gọi thẳng Edge Function |

`src/proxy.ts` làm mới phiên bằng cookie. Chạy `npm run dev -w @smart-clinic/web` cần `apps/web/.env.local` theo mẫu `.env.example`.

**Không chứa:** quy tắc nghiệp vụ, truy vấn CSDL viết trực tiếp trong component, khóa `service_role`.

Các route group nằm trong `src/app/`. `src/components/ui/` là các thành phần shadcn/ui đã chép vào kho (`components.json`), không có gói `shadcn` lúc chạy.
