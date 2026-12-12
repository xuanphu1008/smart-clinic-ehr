# ADR-0003: Nhà cung cấp mô hình AI và mô hình embedding

- **Ngày**: 2026-12-12
- **Trạng thái**: đã chấp nhận (gói dịch vụ chốt ngày 2026-12-12; bổ sung mô hình cho AI-02 và AI-04 phần B theo luồng 5)

## Bối cảnh
SRS cần mô hình cho OCR đa phương thức (AI-01), phân luồng triệu chứng bằng tìm kiếm ngữ nghĩa (AI-02), trợ lý RAG (AI-03), chuẩn hóa tên thuốc và diễn giải cảnh báo (AI-04 phần B). Cột `knowledge_embeddings.embedding` trước đây để ngỏ 768 hoặc 1536 chiều. Người dùng quyết định ngày 2026-12-12.

## Các lựa chọn đã xét
Người dùng chọn trực tiếp Google Gemini API. Không so sánh nhà cung cấp khác trong ADR này.

## Quyết định
- Nhà cung cấp: **Google Gemini API**.
- `gemini-3.8-flash`: OCR đa phương thức (AI-01) và trợ lý RAG (AI-03).
- `gemini-3.5-flash-lite`: chuẩn hóa tên thuốc tự do khi so khớp `pg_trgm` dưới ngưỡng (AI-04 phần B), viết lý do gợi ý chuyên khoa (AI-02), diễn giải cảnh báo thuốc do hàm CSDL trả về (AI-04 phần B). Đều là câu ngắn, cần nhanh và rẻ; mô hình không được thêm, bớt hay đổi kết quả do CSDL trả về.
- Không dùng dòng 2.5.
- Embedding: `gemini-embedding-001` với `output_dimensionality=768`, khớp cột `vector(768)` và chỉ mục HNSW của pgvector (khoảng cách cosine). Mọi tài liệu và câu truy vấn đều nhúng với cùng tham số; đổi số chiều sau này phải nhúng lại toàn bộ kho tri thức. Tài liệu nhúng với `task_type = RETRIEVAL_DOCUMENT`, câu truy vấn với `RETRIEVAL_QUERY`; vector được chuẩn hóa độ dài 1 trước khi lưu và trước khi truy vấn, vì tài liệu Gemini yêu cầu tự chuẩn hóa khi dùng số chiều khác 3072. Mỗi đoạn không quá giới hạn đầu vào 2.048 token.

Đã kiểm chứng ngày 2026-12-12 trên trang danh sách mô hình của Gemini API: `gemini-3.8-flash` và `gemini-3.5-flash-lite` đang ở trạng thái ổn định (Stable). Google khuyến nghị 3072, 1536 hoặc 768 chiều cho `gemini-embedding-001`.

## Điều kiện sử dụng
Người dùng chọn gói miễn phí (Google AI Studio Free Tier). Điều khoản bổ sung của Gemini API (hiệu lực 23/03/2026) ghi:
- Với dịch vụ không trả phí, Google dùng nội dung gửi lên và phản hồi để cải thiện sản phẩm, người duyệt có thể đọc; điều khoản dặn không gửi thông tin nhạy cảm, bí mật hoặc cá nhân lên dịch vụ không trả phí.
- Không được dùng dịch vụ trong thực hành lâm sàng hoặc để đưa ra lời khuyên y tế.

Người dùng chốt:
- Trong phát triển và demo đồ án chỉ dùng Free Tier với **100% dữ liệu giả lập**; không gửi dữ liệu người thật.
- Triển khai thực tế bắt buộc dùng gói trả phí (Gemini API trả phí hoặc Vertex AI). Với gói trả phí của Gemini API, Google không dùng dữ liệu để cải thiện sản phẩm nhưng vẫn lưu nhật ký trong thời gian giới hạn để phát hiện vi phạm; điều khoản của Vertex AI cần kiểm tra lại khi triển khai.
- Điều khoản cấm dùng trong thực hành lâm sàng áp dụng cho mọi gói: AI-03 và phần diễn giải của AI-04 chỉ là giải thích tham khảo, luôn kèm khuyến cáo tham vấn bác sĩ.

## Hệ quả
- `services/ai` gọi Gemini qua SDK chính thức; khóa API chỉ nằm ở máy chủ của dịch vụ, không xuống web/app.
- Kết quả phụ thuộc phiên bản mô hình: khi Google ngừng một mô hình, phải đổi mã mô hình và chạy lại bộ đánh giá trong `services/ai/evals/`.
- Mọi lượt gọi mô hình ghi `audit_logs` hành động `AI_REQUEST` (không chứa nội dung), dùng cho hạn mức mỗi ngày và thống kê sử dụng AI.
- Tên mô hình và ngưỡng (so khớp thuốc, gợi ý chuyên khoa, độ tin cậy OCR) nằm ở cấu hình `services/ai`, không viết cứng trong mã.
