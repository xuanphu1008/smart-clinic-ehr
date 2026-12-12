# supabase/ (CSDL, phân quyền, nghiệp vụ lõi)

> Trạng thái: **khung rỗng, chưa có mã**. Mã nguồn và cấu hình được tạo ở kế hoạch khởi tạo dự án, sau khi phân tích xong luồng nghiệp vụ. Kiến trúc: ADR-0001, ADR-0002 trong `docs/02-architecture/adr/`.

Theo bố cục của Supabase CLI. Tệp cấu hình của CLI được tạo bằng `supabase init` ở kế hoạch khởi tạo.

| Thư mục/tệp | Nội dung |
|---|---|
| `migrations/` | Bảng, ràng buộc toàn vẹn, hàm nghiệp vụ gọi qua RPC, chính sách RLS. Mỗi tệp là một migration có dấu thời gian, không sửa migration đã áp dụng |
| `functions/` | Edge Functions: gửi thông báo đẩy, việc theo lịch (cron), webhook |
| `tests/` | Kiểm thử pgTAP cho hàm CSDL và RLS, chạy bằng `supabase test db` |
| `seed.sql` | Dữ liệu **giả lập** (tạo ở kế hoạch khởi tạo). Tuyệt đối không dữ liệu bệnh nhân thật |

Nghiệp vụ lõi đặt ở hàm CSDL (ADR-0002): đặt lịch chống trùng slot, chuyển trạng thái hàng đợi, lưu đơn thuốc và sinh `medication_logs`, kiểm tra an toàn đơn thuốc theo danh mục. **Không xử lý HTTP trong PL/pgSQL.** RLS bật trên mọi bảng chứa dữ liệu bệnh nhân. Mọi truy cập dữ liệu y tế phải có nhật ký.

Các thư mục con chỉ chứa `.gitkeep` để không làm Supabase CLI hiểu nhầm tệp khác là migration hay function.
