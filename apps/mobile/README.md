# mobile

> Trạng thái (2026-12-26): đăng ký, đăng nhập, Trang chủ, Lịch khám, phiếu khám có QR, đặt và hủy lịch, Sức khỏe (chỉ xem: dị ứng, thuốc đang dùng, kết quả khám, đơn thuốc có QR), lịch uống thuốc và nhắc trên máy, Gia đình. Chỉ mới thử trên máy ảo Android bằng Expo Go. Kế hoạch: `docs/03-plans/2026-12-24-ngon-ngu-thiet-ke-va-app-benh-nhan.md`. Màu, chữ và quy tắc tương phản: `docs/02-architecture/adr/0004-ngon-ngu-thiet-ke.md`.

| Thư mục | Chứa |
|---|---|
| `src/auth/` | Màn chào, đăng nhập, đăng ký, lưu phiên |
| `src/nav/` | Bốn tab và các màn mở chồng |
| `src/home/`, `src/visits/`, `src/booking/`, `src/health/` | Trang chủ, lịch và phiếu khám, đặt lịch, sức khỏe |
| `src/doses/` | Lịch uống thuốc, hàng đợi câu trả lời khi mất mạng |
| `src/profiles/` | Hồ sơ gia đình, người đang chọn |
| `src/ui/`, `src/theme.ts` | Thành phần dùng chung, màu, font |
| `src/lib/` | Client Supabase, định dạng, tải dữ liệu |

**Chạy:** chép `.env.example` thành `.env`, điền khóa publishable lấy từ `supabase status` (không bao giờ đưa khóa secret vào đây). Cần `npm run db:start` và web ở cổng 3000 (mở trang quên mật khẩu, thêm hồ sơ, sửa thông tin sức khỏe). Nối máy bằng `adb reverse tcp:8081 tcp:8081`, `tcp:54321`, `tcp:3000`, rồi `npx expo start --localhost`.

**Vai trò:** App di động cho bệnh nhân.

**Chứa:** màn hình di động. Để ở phase sau: nhận thông báo đẩy, quét ảnh đơn thuốc để gửi OCR.

**Không chứa:** quy tắc nghiệp vụ, truy vấn CSDL trực tiếp trong component.

Lưu ý đã kiểm chứng: thông báo đẩy cần development build (Expo Go trên Android không hỗ trợ từ SDK 53); nhắc giờ chính xác trên Android cần xử lý quyền báo thức chính xác và chế độ Doze. Phụ thuộc có mã native đặt trong chính app này (quy tắc `monorepo-native-deps-in-app` của skill `react-native-skills`).

Thử nút trên thông báo: Expo Go tự dừng khi bấm, phải dùng bản dựng riêng (`npx expo prebuild -p android` rồi `gradlew app:assembleDebug`, thư mục `android/` không đưa vào git). Trên Windows, nếu `ninja` báo lỗi `mkdir` thì đường dẫn quá dài: đặt `externalNativeBuild { cmake { buildStagingDirectory = file("D:/x") } }` trong `android/app/build.gradle`.
