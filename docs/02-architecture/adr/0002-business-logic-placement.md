# ADR-0002: Nơi đặt logic nghiệp vụ

- **Ngày**: 2026-12-12
- **Trạng thái**: đã chấp nhận

## Bối cảnh
Stack đã chốt ở ADR-0001: Next.js, React Native + Expo, Supabase, Python + FastAPI. Web và app cùng ghi vào một CSDL nên quy tắc nghiệp vụ phải được áp dụng giống nhau dù gọi từ đâu. SRS yêu cầu: hai lượt đặt cùng slot cuối chỉ một lượt thành công (FR-02.2); kiểm tra tương tác thuốc trước khi lưu đơn (FR-03.4); kê đơn và nhắc thuốc vẫn chạy khi dịch vụ AI ngừng (mục 7).

## Các lựa chọn đã xét
1. **Hàm PostgreSQL (RPC) + ràng buộc toàn vẹn + RLS.** Ưu: transaction ở CSDL là cách chắc chắn nhất để chống trùng; web và app gọi chung một hàm; là chức năng có sẵn của Supabase, không thêm dịch vụ. Nhược: viết SQL/PL/pgSQL, kiểm thử bằng pgTAP.
2. **Supabase Edge Functions (TypeScript).** Ưu: logic bằng TypeScript. Nhược: thêm môi trường chạy; vẫn cần ràng buộc CSDL để chống trùng thật sự.
3. **Backend riêng (ví dụ API trong Next.js).** Ưu: tách tầng Domain/Application/Infrastructure kiểu truyền thống. Nhược: thêm một khối phải viết và triển khai; app di động phụ thuộc máy chủ web.

## Quyết định
Chọn **1** cho nghiệp vụ lõi trên dữ liệu:
- Đặt lịch chống trùng slot.
- Chuyển trạng thái hàng đợi.
- Lưu đơn thuốc và tự động sinh lịch uống thuốc (`medication_logs`).
- Kiểm tra tương tác thuốc theo danh mục (trùng hoạt chất, cặp tương tác, dị ứng/bệnh nền).

Các quy tắc này nằm trong hàm CSDL gọi qua RPC, cùng ràng buộc toàn vẹn (khóa, unique, check) và RLS cho phân quyền.

**Nguyên tắc phân tách:** tác vụ gọi ra ngoài (gửi thông báo đẩy, xuất PDF, gọi dịch vụ AI FastAPI) đặt ở **tầng ứng dụng**, hoặc ở **Supabase Edge Functions** khi cần cron hoặc webhook. **Không xử lý HTTP trong PL/pgSQL.**

## Hệ quả
- Web và app không tự cài đặt quy tắc nghiệp vụ; chỉ gọi hàm qua một lớp truy cập dữ liệu dùng chung (TypeScript). Component giao diện không truy vấn CSDL trực tiếp.
- Kiểm tra tương tác thuốc không phụ thuộc dịch vụ AI, nên kê đơn vẫn chạy khi AI ngừng. Dịch vụ AI chỉ dùng cho phần cần mô hình (OCR, phân luồng triệu chứng, giải thích hồ sơ).
- Kiểm thử: hàm CSDL và RLS kiểm bằng pgTAP (`supabase test db`, thư mục `supabase/tests`); logic TypeScript dùng chung kiểm bằng unit test.
- SRS mục 7 (yêu cầu tách tầng) được sửa theo ADR này.
- SRS 1.2 đã đồng bộ mục 2, AI-04, API 6.3: hàm CSDL kiểm tra cứng an toàn đơn thuốc; dịch vụ AI chuẩn hóa tên thuốc tự do từ OCR và diễn giải cảnh báo bằng ngôn ngữ tự nhiên, không thêm bớt hay đổi mức độ cảnh báo.
