# mobile

> Trạng thái: **đã khởi tạo** (Phase 1): dự án Expo, `expo-doctor` đạt 20/20, chưa có màn hình nghiệp vụ. Kiến trúc: ADR-0001, ADR-0002 trong `docs/02-architecture/adr/`.

**Vai trò:** App di động cho bệnh nhân.

**Chứa:** màn hình di động, nhắc lịch uống thuốc (`expo-notifications`), nhận thông báo đẩy, quét ảnh đơn thuốc để gửi OCR.

**Không chứa:** quy tắc nghiệp vụ, truy vấn CSDL trực tiếp trong component.

Lưu ý đã kiểm chứng: thông báo đẩy cần development build (Expo Go trên Android không hỗ trợ từ SDK 53); nhắc giờ chính xác trên Android cần xử lý quyền báo thức chính xác và chế độ Doze. Phụ thuộc có mã native đặt trong chính app này (quy tắc `monorepo-native-deps-in-app` của skill `react-native-skills`).
