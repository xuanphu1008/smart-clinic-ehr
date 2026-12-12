# Khảo sát thị trường cho tech stack trong SRS

Ngày: 2026-12-12. Trạng thái: **đã dùng để chốt stack, xem `adr/0001-tech-stack.md`**. Số liệu lấy từ nguồn công khai, cần kiểm tra lại khi chốt.

| Thành phần | Tình trạng thị trường | Rủi ro với dự án này |
|---|---|---|
| Next.js (web) | Bản 16.x, cập nhật đều; từ 07/2026 có lịch phát hành bản vá bảo mật định kỳ, nhiều lỗi mức Critical trong năm 2026. React là framework frontend phổ biến thứ 2 (khảo sát Stack Overflow 2025) | Phải theo dõi bản vá bảo mật; App Router và Cache Components có độ khó học |
| Flutter (mobile) | Khoảng 46% thị phần framework đa nền tảng đầu 2026, React Native khoảng 35% | Thêm ngôn ngữ Dart; không chia sẻ code với web TypeScript |
| Supabase (Postgres, Auth, Realtime, Storage, pgvector) | Gọi vốn Series F 500 triệu USD (06/2026), định giá 10,5 tỷ USD; PostgreSQL là CSDL dùng nhiều nhất và được yêu thích nhất | `supabase_flutter` v3 ra 11/2026 có thay đổi phá vỡ, tài liệu cũ dùng v2. Logic dồn vào SQL/RLS khó kiểm thử theo tầng |
| FastAPI (dịch vụ AI) | Framework Python dùng nhiều nhất theo khảo sát JetBrains/PSF 2025 (38%, tăng từ 29%) | Thêm ngôn ngữ Python và một dịch vụ phải triển khai riêng |
| PaddleOCR (OCR) | PaddleOCR 3.x, Apache 2.0; mô hình `latin_PP-OCRv5_mobile_rec` có hỗ trợ tiếng Việt | API 3.x không tương thích 2.x; chưa có số đo riêng cho đơn thuốc tiếng Việt viết tay |
| Gemini API (trích xuất có cấu trúc) | Hỗ trợ Structured Outputs với JSON Schema, Pydantic | Điều khoản cấm dùng trong thực hành lâm sàng/tư vấn y tế; gói miễn phí dùng dữ liệu để cải thiện sản phẩm |
| Cơ sở dữ liệu tương tác thuốc | DDInter 2.0: khoảng 302 nghìn cặp tương tác, 2.310 thuốc, kèm tương tác thuốc–bệnh và trùng lặp điều trị; giấy phép CC BY-NC-SA 4.0 | Dùng được cho khóa luận phi thương mại, phải ghi nguồn; tên hoạt chất tiếng Anh, cần ánh xạ sang danh mục thuốc Việt Nam |
| Embedding tiếng Việt | Có bộ đánh giá VN-MTEB (EACL 2026) để chọn mô hình | Chưa chọn mô hình, kéo theo kích thước vector chưa chốt |

## Số liệu Việt Nam
- ITviec, điểm tin tuyển dụng IT Quý 3-2025: số tin tuyển dụng yêu cầu Python, SQL, JavaScript, ReactJS và tiếng Anh tăng hai chữ số; Java, PHP, .NET biến động ít hơn. Nguồn: itviec.com/blog/thi-truong-tuyen-dung-it-viet-nam-quy-3-2025-thay-doi-yeu-cau-ky-nang/
- Chưa tìm được số liệu Việt Nam đáng tin, có phương pháp rõ, so sánh trực tiếp Flutter và React Native (tỷ lệ tin tuyển dụng hoặc số lập trình viên). Các bài so sánh tìm được chỉ mang tính nhận định.
- Báo cáo có thể bổ sung khi người dùng tải được bản đầy đủ: ITviec "Lương & Thị trường tuyển dụng IT 2025-2026", TopDev "Vietnam IT Market Report", TopCV báo cáo thị trường 2025-2026.

## Rủi ro đã kiểm chứng của phương án React Native (Expo) cho app bệnh nhân
Nguồn: tài liệu Expo và Android Developers. Ba điểm do Gemini nêu, đã đối chiếu.
1. Từ Expo SDK 53, thông báo đẩy từ máy chủ không chạy trong Expo Go trên Android; phải dùng development build (`npx expo run:android` hoặc EAS Build). Thông báo cục bộ vẫn chạy trong Expo Go.
2. Nhắc giờ uống thuốc chính xác trên Android: từ Android 12 cần quyền `SCHEDULE_EXACT_ALARM`, từ Android 14 quyền này mặc định bị từ chối; chế độ Doze có thể làm trễ thông báo. **Rủi ro này có với cả Flutter**, không riêng Expo.
3. Next.js (HTML) và React Native (component gốc) không dùng chung được giao diện; chỉ dùng chung kiểu dữ liệu, quy tắc kiểm tra và lớp gọi API.

## Câu hỏi mở cho buổi thảo luận
- Mức thành thạo của người dùng với TypeScript/React, Dart/Flutter, Python.
- Giữ hai frontend khác ngôn ngữ hay gom lại.
- Logic nghiệp vụ đặt ở đâu (SQL/RLS, Edge Functions, hay một backend riêng).
- Nhà cung cấp mô hình AI và cách xử lý dữ liệu nhạy cảm.
