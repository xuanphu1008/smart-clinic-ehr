# ADR-0001: Tech stack của hệ thống

- **Ngày**: 2026-12-12
- **Trạng thái**: đã chấp nhận

## Bối cảnh
SRS v1.0 đề xuất Next.js (web), Flutter (app bệnh nhân), Supabase (dữ liệu, xác thực, realtime, lưu trữ, pgvector) và FastAPI (dịch vụ AI). Người dùng làm một mình, đã làm vài dự án nhỏ, chưa thành thạo hẳn ngôn ngữ nào và sẵn sàng học thêm. Nguyên tắc dự án: dùng cái có sẵn trước, không để dự án phình to. Khảo sát thị trường ở `../tech-stack-review.md`.

## Các lựa chọn đã xét
Cả ba đều dùng Supabase cho dữ liệu và Python/FastAPI cho dịch vụ AI (OCR bằng PaddleOCR chạy trên Python).
1. **A. Theo SRS: Next.js + Flutter.** Ưu: Flutter mạnh, khớp SRS. Nhược: bốn ngôn ngữ (TypeScript, Dart, Python, SQL); web và app không dùng chung kiểu dữ liệu và logic, mỗi thay đổi phải sửa hai nơi.
2. **B. Next.js + React Native (Expo).** Ưu: ba ngôn ngữ (TypeScript, Python, SQL); web và app dùng chung kiểu dữ liệu, quy tắc kiểm tra, lớp gọi Supabase; nhiều thư viện có sẵn cho cổng quản trị. Nhược: phải sửa SRS mục 2.2; không dùng chung giao diện giữa web và app.
3. **C. Flutter cho cả web và app.** Ưu: một ngôn ngữ giao diện. Nhược: cổng nhân viên/quản trị nhiều bảng, form, biểu đồ, hệ sinh thái thư viện làm sẵn kém hơn React.

## Quyết định
Chọn **B**:
- Web (cổng nhân viên, cổng quản trị): **Next.js (App Router, TypeScript)**.
- App bệnh nhân: **React Native với Expo (TypeScript)**.
- Dữ liệu, xác thực, realtime, lưu trữ, tìm kiếm vector: **Supabase (PostgreSQL + pgvector)**.
- Dịch vụ AI: **Python + FastAPI**.

Lý do: với một người mới làm quen, gánh nặng lớn nhất là học và duy trì hai bộ giao diện khác ngôn ngữ. B bớt một ngôn ngữ và cho phép viết logic dùng chung một lần. B và A chung phần web, Supabase và AI nên nếu đổi ý chỉ phải thay phần app.

Phiên bản cụ thể của từng thư viện chốt khi viết kế hoạch giai đoạn đầu, tra tài liệu hiện hành tại thời điểm đó.

## Hệ quả
- Dùng chung giữa web và app: kiểu dữ liệu (sinh từ schema Supabase), quy tắc kiểm tra dữ liệu, lớp gọi API. Giao diện viết riêng cho mỗi bên.
- App cần **development build** (`npx expo run:android` hoặc EAS Build) để dùng thông báo đẩy; Expo Go trên Android không nhận thông báo đẩy từ SDK 53.
- Nhắc giờ uống thuốc trên Android phải xử lý quyền báo thức chính xác (`SCHEDULE_EXACT_ALARM`, mặc định bị từ chối từ Android 14) và chế độ Doze. Phân tích trong luồng nhắc thuốc.
- Next.js có lịch vá bảo mật định kỳ: phải theo dõi và cập nhật.
- Việc phải làm tiếp: sửa SRS mục 2.2; chỉnh cấu trúc thư mục theo stack; cài skill React/Next.js/React Native; quyết nơi đặt logic nghiệp vụ (ADR riêng).
- Còn mở, không thuộc ADR này: bệnh nhân có cần cổng web hay chỉ app (`../../01-requirements/srs-review-notes.md` mục 5); nhà cung cấp mô hình AI; mô hình embedding.
