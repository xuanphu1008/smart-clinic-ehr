# mobile

> Trạng thái: cuốn sổ, đăng ký, đăng nhập và trang trong tối thiểu (lời chào, hồ sơ gia đình, đăng xuất). Chỉ mới thử trên máy ảo Android bằng Expo Go. Kế hoạch: `docs/03-plans/2026-12-23-mobile-so-tay-auth-motion.md`.

**Chạy:** chép `.env.example` thành `.env`, điền khóa publishable lấy từ `supabase status` (không bao giờ đưa khóa secret vào đây). Cần `npm run db:start` và web ở cổng 3000 (mở trang đặt mật khẩu). Nối máy bằng `adb reverse tcp:8081 tcp:8081`, `tcp:54321`, `tcp:3000`, rồi `npx expo start --localhost`.

**Vai trò:** App di động cho bệnh nhân.

**Chứa:** màn hình di động, nhắc lịch uống thuốc (`expo-notifications`), nhận thông báo đẩy, quét ảnh đơn thuốc để gửi OCR.

**Không chứa:** quy tắc nghiệp vụ, truy vấn CSDL trực tiếp trong component.

Lưu ý đã kiểm chứng: thông báo đẩy cần development build (Expo Go trên Android không hỗ trợ từ SDK 53); nhắc giờ chính xác trên Android cần xử lý quyền báo thức chính xác và chế độ Doze. Phụ thuộc có mã native đặt trong chính app này (quy tắc `monorepo-native-deps-in-app` của skill `react-native-skills`).
