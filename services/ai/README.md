# services/ai

> Trạng thái: **khung rỗng, chưa có mã**. Mã nguồn và cấu hình được tạo ở kế hoạch khởi tạo dự án, sau khi phân tích xong luồng nghiệp vụ. Kiến trúc: ADR-0001, ADR-0002 trong `docs/02-architecture/adr/`.

**Vai trò:** Dịch vụ AI viết bằng Python + FastAPI: OCR đơn thuốc và phiếu xét nghiệm, phân luồng triệu chứng, trợ lý giải thích hồ sơ, chuẩn hóa tên thuốc tự do và diễn giải cảnh báo tương tác thuốc.

**Chứa:** mã dịch vụ (tạo ở kế hoạch khởi tạo), `prompts/`, `guardrails/`, `evals/`.

**Không chứa:** kiểm tra an toàn đơn thuốc dạng cứng (nằm trong hàm CSDL, ADR-0002), ghi thẳng vào bảng nghiệp vụ, khóa API.

Nguyên tắc:
- Xác thực mọi request bằng JWT của Supabase.
- Che thông tin định danh (họ tên, SĐT, CCCD) trên văn bản và ảnh trước khi gửi ra mô hình bên ngoài.
- Kết quả AI chỉ là gợi ý; người dùng xác nhận trước khi ghi vào CSDL (human-in-the-loop).
- Khi dịch vụ này ngừng, đặt khám, khám bệnh, kê đơn và nhắc thuốc vẫn chạy.
