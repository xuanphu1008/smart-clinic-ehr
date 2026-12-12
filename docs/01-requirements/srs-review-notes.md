# Rà soát SRS v1.0

Nguồn: `docs/sources/tai-lieu-dac-ta-yeu-cau-he-thong.md`, đối chiếu `docs/sources/de-cuong-kltn.md`. Ngày: 2026-12-12. Trạng thái: **chờ người dùng quyết từng điểm**.

| # | Vấn đề | Vị trí trong SRS | Hướng xử lý đề xuất (chưa chốt) |
|---|---|---|---|
| 1 | Logic nghiệp vụ chưa có chỗ rõ ràng: Supabase làm backend (RLS, SQL, Edge Functions) nhưng mục 7 đòi tách tầng Domain/Application/Infrastructure | Mục 2.3, mục 7 | **Đã xử lý** bằng ADR-0002; SRS 1.1 mục 7 đã sửa |
| 2 | Kiểm tra tương tác thuốc nằm trong dịch vụ AI, nhưng FR-03.4 bắt buộc kiểm tra trước khi lưu đơn và mục 7 yêu cầu kê đơn vẫn chạy khi AI ngừng. Việc kiểm tra thực chất là tra bảng, không cần mô hình AI | AI-04, FR-03.4, mục 6.3, mục 7 | **Đã xử lý**: ADR-0002, SRS 1.2 (AI-04, API 6.3) |
| 3 | Gửi ảnh đơn thuốc/xét nghiệm lên Gemini Vision lộ tên, SĐT, CCCD trên ảnh; mục 7 chỉ ẩn danh phần văn bản | AI-01, mục 7 | Che vùng định danh trên ảnh trước khi gửi, hoặc chỉ gửi văn bản đã OCR và đã ẩn danh |
| 4 | Điều khoản Gemini API (hiệu lực 23/03/2026) cấm dùng dịch vụ trong thực hành lâm sàng hoặc để đưa lời khuyên y tế; gói miễn phí được dùng dữ liệu gửi lên để cải thiện sản phẩm và khuyên không gửi thông tin cá nhân | AI-01, AI-03 | **Đã xử lý**: ADR-0003, SRS 1.4 (Free Tier chỉ với dữ liệu giả lập; triển khai thật dùng gói trả phí; AI chỉ tham khảo) |
| 5 | Bệnh nhân dùng cả web (`patient-web`) lẫn app, trong khi đề cương chỉ nói app cho bệnh nhân. Làm cả hai là gấp đôi giao diện | Mục 2.1, mục 3 | **Đã xử lý**: bệnh nhân dùng app và web, web là route group `(patient)` trong một app `apps/web` (SRS 1.2 mục 2, mục 3) |
| 6 | Hai frontend khác ngôn ngữ (TypeScript và Dart) cộng Python cho AI và SQL cho RLS: bốn ngôn ngữ cho một người, không dùng chung được kiểu dữ liệu giữa web và app | Mục 2 | **Đã xử lý** bằng ADR-0001 (TypeScript cho web và app). SRS mục 2.2 phải đổi Flutter thành React Native + Expo |
| 7 | Cấu trúc thư mục trong SRS (`services/ai`, `db/` là Supabase) khác khung repo hiện tại | Mục 2, mục 6 | **Đã xử lý**: tái cấu trúc thư mục, SRS 1.2 dùng `supabase/`, `services/ai/`, `apps/web`, `apps/mobile` |
| 8 | Kích thước vector chưa chốt (`vector(768)` hoặc `vector(1536)`), phụ thuộc mô hình embedding | Mục 5, bảng 17 | **Đã xử lý**: `gemini-embedding-001`, `output_dimensionality=768` (ADR-0003, SRS 1.3) |
| 9 | SRS có bước Điều dưỡng nhập sinh hiệu (FR-03.1) nhưng không có vai trò `nurse` trong bảng phân quyền | FR-03.1, mục 3 | **Đã xử lý**: giữ 4 vai trò, bác sĩ nhập sinh hiệu (FR-03.1), điều dưỡng ở hướng phát triển (SRS 1.3 mục 9) |
| 10 | Căn cứ pháp lý cần nêu: Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP (hiệu lực 01/01/2026), Thông tư 13/2025/TT-BYT về hồ sơ bệnh án điện tử (thay Thông tư 46/2018) | Mục 7 | **Đã xử lý**: SRS 1.4 mục 7 (Luật KBCB 2023 Điều 69, Thông tư 13/2025/TT-BYT, Luật 91/2025/QH15, Nghị định 356/2025/NĐ-CP kể cả Điều 10, Quyết định 586/QĐ-BYT làm bối cảnh), mục 9 (giới hạn CA, BHYT) |
| 11 | Bảng `profile_devices` lưu `fcm_token`, trong khi app dùng `expo-notifications` (có thể dùng mã đẩy của Expo hoặc mã FCM gốc) | Mục 5, bảng 3 | **Đã xử lý**: `expo_push_token` (Unique) và `platform`, gửi qua Expo Push Service (SRS 1.3) |
