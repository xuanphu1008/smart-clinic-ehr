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

## Bổ sung 2026-12-12: gửi thông báo đẩy qua hàng đợi (luồng 2, câu 7)
**Bối cảnh.** Đổi trạng thái lịch hẹn phải kéo theo thông báo đẩy cho bệnh nhân, nhưng nguyên tắc trên không cho gọi HTTP trong PL/pgSQL. Gọi Edge Function từ tầng ứng dụng sau khi hàm thành công thì mất thông báo nếu lời gọi lỗi.

**Quyết định.**
1. Trigger trên bảng nghiệp vụ ghi một dòng vào `notification_outbox` **trong cùng giao dịch** với thay đổi. Payload không chứa nội dung lâm sàng.
2. Edge Function `process-notification-outbox` đọc các dòng chưa gửi, gửi qua Expo Push Service tới token của hồ sơ (chủ và thành viên `ACTIVE`), đánh dấu đã gửi, tăng số lần thử khi lỗi, vô hiệu token báo không còn đăng ký. Xử lý phải chịu được gọi lặp (idempotent).
3. `pg_cron` gọi Edge Function này mỗi phút bằng `pg_net`. Đây là ngoại lệ duy nhất cho phép Postgres phát lệnh HTTP, và chỉ để **kích hoạt** Edge Function; lệnh gọi không chứa nghiệp vụ, không mang dữ liệu.
4. **Xác thực lời gọi bằng `cron_secret` riêng**, không dùng khóa quản trị của dự án:
   - `cron_secret` là chuỗi ngẫu nhiên lưu trong Supabase Vault, job `pg_cron` đọc từ Vault lúc chạy và gửi qua header `x-cron-secret`.
   - Edge Function tắt `verify_jwt` và tự so khớp header với `cron_secret` (lấy từ biến bí mật của Edge Function) bằng phép so sánh thời gian hằng; sai thì trả 401.
   - Quyền ghi CSDL bên trong function dùng khóa bí mật của dự án đặt trong biến môi trường của Edge Function; khóa này không bao giờ đi qua `pg_net`.

**Lý do chọn `cron_secret` thay cho secret key có đặt tên của Supabase.** Theo tài liệu Supabase, khóa gửi qua `pg_net` nằm tạm ở dạng đã giải mã trong hàng đợi yêu cầu (`net.http_request_queue`), và mọi vai trò đăng nhập được vào CSDL đều đọc được khi yêu cầu đang chờ. Secret key của dự án (kể cả khóa có đặt tên) mang quyền vượt RLS, lộ là mất toàn quyền với CSDL. `cron_secret` lộ thì kẻ xấu chỉ gọi được một hàm vốn chỉ xử lý hàng đợi và chịu được gọi lặp.

**Hệ quả.** Thông báo đẩy có độ trễ tối đa khoảng một phút cộng thời gian của Expo Push Service; cập nhật dưới 2 giây khi app đang mở do Broadcast đảm nhận (luồng 2 mục 6). Đổi `cron_secret` định kỳ bằng cách cập nhật đồng thời Vault và biến bí mật của Edge Function.

