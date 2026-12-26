# TÀI LIỆU ĐẶC TẢ YÊU CẦU HỆ THỐNG (SRS / PRD)

<!-- Chuyển từ docs/sources/originals/ (tệp .txt đã mất định dạng Markdown từ mục 6). Nội dung giữ nguyên, chỉ khôi phục tiêu đề, khối mã và danh sách. -->

**Tên đề tài:** Xây dựng hệ thống đặt khám thông minh và quản lý hồ sơ sức khỏe điện tử đa nền tảng tích hợp trí tuệ nhân tạo  
**Đơn vị thực hiện:** Khoa Công nghệ Thông tin - Trường Đại học Tài nguyên và Môi trường Hà Nội (HUNRE)  
**Thời gian thực hiện:** Tháng 11/2026 – Tháng 02/2027  
**Phiên bản tài liệu:** 2.8 (2026-12-26, người dùng đã duyệt; thay đổi sau này phải qua kế hoạch được duyệt và ghi lịch sử)

> **Lịch sử thay đổi**
> - 2.8 (2026-12-26): theo kế hoạch đợt việc nhỏ đã duyệt và quyết định mục 43, 44, 45, 47: lễ tân xem và hủy lịch của ngày bất kỳ, gắn hồ sơ vãng lai vào tài khoản bệnh nhân (FR-01.2) và gỡ được trong 24 giờ; ghi chú triệu chứng chỉ đọc trong trang khám.
> - 2.7 (2026-12-26): theo kế hoạch Phase 7, Claude soạn khi được giao toàn quyền, người dùng duyệt cùng ngày: FR-04.1 dời mốc đã qua sang cuối đợt; FR-04.2 nhắc theo công tắc từng hồ sơ trên từng máy, phần thông báo đẩy để sau; FR-04.3 nút trên thông báo mở ứng dụng rồi ghi; FR-05.1 thêm khóa tài khoản nhân viên.
> - 2.6 (2026-12-26): theo kế hoạch Phase 6C đã duyệt và quyết định mục 28, 35, 36: FR-01.3 ghi rõ dòng thời gian gom theo lượt khám đã ký và phần bệnh nhân không thấy; FR-01.4 thêm trường của "thuốc đang dùng"; FR-03.5 ghi mã QR cố định theo đơn, ba tình trạng đơn, tệp PDF lấy trên web còn app xem đơn và mã QR.
> - 2.5 (2026-12-25): theo kế hoạch Phase 6 đã duyệt và quyết định mục 24, 31, 32: ký bệnh án là đường hoàn tất ca duy nhất; bệnh nhân bỏ về giữa chừng; bác sĩ ghi dị ứng, bệnh nền; kê đơn trong 24 giờ sau ký khi ca không còn đơn hiệu lực; quản trị viên hủy ca dở của bác sĩ bị khóa tài khoản. AI-04 phần A: cảnh báo `HIGH` thiếu lý do thì chặn **ký**, không chặn lưu nháp (sửa cho khớp luồng 3); thêm cảnh báo dị ứng cùng nhóm ATC và ghi rõ mức của trùng hoạt chất.
> - 2.4 (2026-12-24): theo kế hoạch Cài đặt và chế độ tối đã duyệt (Bước 6): thêm FR-01.6 (yêu cầu xóa tài khoản) và bảng số 31 `account_deletion_requests`.
> - 2.3 (2026-12-24): theo kế hoạch Cài đặt và chế độ tối đã duyệt: thêm FR-01.5 (cài đặt và bảo vệ ứng dụng di động) và FR-02.4 (nhắc lịch khám trên máy).
> - 2.2 (2026-12-13): theo kế hoạch Phase 3 đã duyệt (quyết định M14): FR-01.1 ghi đăng ký bằng email (bỏ "số điện thoại").
> - 2.1 (2026-12-13): theo kế hoạch Phase 2 đã duyệt (quyết định L1): mục 5 chuyển `blood_type` khỏi `family_profiles` sang bảng mới số 30 `profile_health_info`, kèm chiều cao, cân nặng mà FR-01.2 yêu cầu.
> - 2.0 (2026-12-12): **chốt SRS** sau khi chốt luồng 5: kho tri thức (FR-05.3, API 6.5), trợ lý RAG (AI-03, API 6.4), phân luồng triệu chứng (AI-02, API 6.2), thống kê quản trị (FR-05.4); `gemini-3.5-flash-lite` cho lý do phân luồng và diễn giải cảnh báo; bỏ OCR thẻ BHYT/CCCD khỏi AI-01; thêm bảng `triage_red_flag_rules`.
> - 1.7 (2026-12-12): chốt luồng 4: OCR che định danh bằng PaddleOCR trước khi gửi Gemini, bỏ VietOCR; chuẩn hóa tên thuốc bằng `pg_trgm` trước, mô hình chỉ khi dưới ngưỡng; trạng thái liều `MISSED`, `CANCELLED`; xác nhận liều lũy đẳng; quy tắc thiết bị nhận nhắc; sửa API 6.1 và 6.3.1.
> - 1.6 (2026-12-12): chốt luồng 3: nguồn ICD-10 (Thông tư 06/2026/TT-BYT), danh mục thuốc tự xây, bác sĩ nhập kết quả, hủy chỉ định chờ, khóa sau ký, đơn thay thế trong 24 giờ, QR tra cứu tối thiểu; thêm bảng `drug_condition_rules`.
> - 1.5 (2026-12-12): chốt luồng 2: trạng thái `NO_SHOW`, đặt xong là `CONFIRMED`, quy tắc đặt, hủy, số thứ tự; sửa `WAITING` thành `CHECKED_IN` ở FR-02.3; thêm bảng `notification_outbox`.
> - 1.4 (2026-12-12): chốt gói dịch vụ Gemini (Free Tier chỉ với dữ liệu giả lập; triển khai thật dùng gói trả phí), căn cứ bảo vệ dữ liệu cá nhân (Luật 91/2025/QH15, Nghị định 356/2025/NĐ-CP), Quyết định 586/QĐ-BYT làm bối cảnh; FR-01.2 thêm liên kết tài khoản người thân; mục 5 thêm 9 bảng bổ sung theo luồng 1 đã chốt.
> - 1.3 (2026-12-12): chốt mô hình AI và embedding (ADR-0003); FR-03.1 do bác sĩ nhập sinh hiệu, vai trò điều dưỡng chuyển sang hướng phát triển; bảng `profile_devices` dùng `expo_push_token` và `platform`; cột vector cố định 768 chiều; thêm căn cứ pháp lý vào mục 7 và mục 9 mới (giới hạn phạm vi, hướng phát triển). Gói dịch vụ Gemini và văn bản về bảo vệ dữ liệu cá nhân còn chờ xác nhận.
> - 1.2 (2026-12-12): đồng bộ với ADR-0002 và cấu trúc thư mục đã duyệt: mục 2 (một app web `apps/web` với route group cho 4 vai trò, `supabase/`, hàm CSDL/RPC, `services/ai`), mục 3 (nền tảng theo route group), AI-04 (kiểm tra cứng trong CSDL, AI chuẩn hóa tên thuốc và diễn giải), API 6.3, đường dẫn migration ở mục 5, giai đoạn 4 ở mục 8.
> - 1.1 (2026-12-12): đổi ứng dụng di động sang React Native + Expo theo ADR-0001; sửa mục 2.2 và mục 7 theo ADR-0002 (nơi đặt logic nghiệp vụ); sửa các chỗ còn lại nhắc công nghệ di động cũ cho nhất quán. Bản gốc 1.0 ở `docs/sources/originals/`.
> - 1.0: bản ban đầu.

---

## 1. TỔNG QUAN VÀ PHẠM VI DỰ ÁN

### 1.1. Mục tiêu hệ thống
Hệ thống giải quyết bài toán phân mảnh dữ liệu y tế cá nhân và quá tải khâu tiếp đón tại phòng khám đa khoa/chuyên khoa thông qua hai trụ cột:
1. **Số hóa quy trình khám chữa bệnh khép kín:** Kết nối liền mạch từ khâu đặt lịch trực tuyến, tiếp đón, khám lâm sàng, chỉ định cận lâm sàng, kê đơn điện tử đến theo dõi tuân thủ dùng thuốc sau khám.
2. **Hồ sơ sức khỏe điện tử (EHR) gia đình tích hợp AI:** Cho phép một tài khoản quản lý tập trung hồ sơ y tế của nhiều thành viên trong gia đình, hỗ trợ số hóa tài liệu giấy bằng OCR, phân luồng triệu chứng, giải thích chỉ số xét nghiệm theo ngữ cảnh cá nhân và cảnh báo tương tác thuốc tự động.

### 1.2. Các mốc tiến độ bắt buộc
- **Mốc 1 (Trước 23/01/2027):** Hoàn thiện bản chạy thử nghiệm (MVP) đầy đủ luồng nghiệp vụ lõi (Đặt khám -> Tiếp đón -> Khám bệnh & Kê đơn -> Hồ sơ EHR -> 4 module AI cơ bản) phục vụ duyệt tiến độ.
- **Mốc 2 (Trước 18/02/2027):** Hoàn thiện toàn bộ tính năng nâng cao (Hồ sơ gia đình đa thiết bị, kiểm thử tự động, tối ưu độ trễ AI), triển khai lên môi trường Cloud và đóng gói báo cáo khóa luận.

---

## 2. KIẾN TRÚC TỔNG THỂ VÀ CÔNG NGHỆ (TECH STACK)

Hệ thống tổ chức theo mô hình **Monorepo**, tách biệt rõ ràng giữa tầng giao diện người dùng, tầng dữ liệu nghiệp vụ và dịch vụ xử lý trí tuệ nhân tạo:

1. **Ứng dụng Web (`apps/web`):**
   - Công nghệ: **Next.js (App Router, TypeScript)**, Tailwind CSS, Shadcn/UI, TanStack Query.
   - Một ứng dụng web duy nhất `apps/web`, chia giao diện theo route group cho 4 vai trò: `(patient)`, `(reception)`, `(doctor)`, `(admin)`. Quyền truy cập thật do RLS quyết định.
2. **Ứng dụng Di động (`apps/mobile`):**
   - Công nghệ: **React Native + Expo (TypeScript)**, dùng chung với web các kiểu dữ liệu, quy tắc kiểm tra dữ liệu và lớp truy cập dữ liệu gọi hàm CSDL (`packages/`). Giao diện viết riêng cho di động.
   - Thông báo: `expo-notifications` cho thông báo cục bộ (nhắc lịch uống thuốc) và thông báo đẩy theo từng hồ sơ thành viên. Thông báo đẩy cần bản development build (Expo Go trên Android không hỗ trợ từ SDK 53). Nhắc giờ chính xác trên Android cần xử lý quyền báo thức chính xác và chế độ Doze.
3. **Core Backend & Cơ sở dữ liệu (`supabase/` - Supabase):**
   - **PostgreSQL + extension `pgvector`:** Lưu trữ dữ liệu quan hệ chuẩn 3NF và vector embedding phục vụ tìm kiếm ngữ nghĩa (sử dụng chỉ mục HNSW cho độ chính xác truy vấn cao).
   - **Supabase Auth:** Xác thực người dùng qua Email/SĐT, quản lý phiên đăng nhập JWT.
   - **Row Level Security (RLS) & RBAC:** Phân quyền truy cập dữ liệu trực tiếp ở tầng cơ sở dữ liệu theo vai trò và quyền sở hữu hồ sơ.
   - **Supabase Realtime:** Đồng bộ trạng thái hàng đợi khám bệnh, số thứ tự phòng khám và thông báo kết quả xét nghiệm theo thời gian thực.
   - **Supabase Storage:** Lưu trữ có phân quyền hình ảnh đơn thuốc, phiếu xét nghiệm, kết quả chẩn đoán hình ảnh và file PDF xuất ra.
   - **Hàm PostgreSQL gọi qua RPC (ADR-0002):** chứa nghiệp vụ lõi trên dữ liệu: đặt lịch chống trùng slot, chuyển trạng thái hàng đợi, ký đơn thuốc và tự động sinh `medication_logs`, kiểm tra an toàn đơn thuốc (trùng hoạt chất, `drug_interactions`, dị ứng/bệnh nền). Web và app gọi chung các hàm này.
   - **Supabase Edge Functions:** tác vụ gọi ra ngoài cần cron hoặc webhook (ví dụ gửi thông báo đẩy). Không xử lý HTTP trong PL/pgSQL.
4. **Dịch vụ Trí tuệ nhân tạo (`services/ai/` - Python Microservice):**
   - Công nghệ: **Python 3.10+, FastAPI, Pydantic v2**, Uvicorn.
   - Đóng vai trò dịch vụ độc lập xử lý các tác vụ AI nặng, giao tiếp với Backend/Frontend qua REST API chuẩn hóa JSON và xác thực bằng JWT của Supabase.
   - Mô hình (ADR-0003): Google Gemini API, `gemini-3.8-flash` cho OCR đa phương thức (AI-01) và trợ lý RAG (AI-03), `gemini-3.5-flash-lite` cho chuẩn hóa tên thuốc, diễn giải cảnh báo thuốc (AI-04 phần B) và viết lý do gợi ý chuyên khoa (AI-02); embedding `gemini-embedding-001` với `output_dimensionality=768`. Gói dịch vụ: trong phát triển và demo đồ án chỉ dùng Gemini API Free Tier với **100% dữ liệu giả lập**. Triển khai thực tế bắt buộc dùng gói trả phí (Gemini API trả phí hoặc Vertex AI): theo điều khoản Gemini API, gói trả phí không dùng dữ liệu gửi lên để cải thiện sản phẩm nhưng vẫn lưu nhật ký trong thời gian giới hạn để phát hiện vi phạm. Điều khoản cấm dùng dịch vụ trong thực hành lâm sàng hoặc để đưa ra lời khuyên y tế, nên các tính năng AI chỉ mang tính tham khảo.
   - Không ghi thẳng vào bảng nghiệp vụ và không chứa kiểm tra cứng; kết quả AI là gợi ý, người dùng xác nhận rồi mới ghi qua hàm CSDL.

---

## 3. PHÂN VAI NGƯỜI DÙNG VÀ MA TRẬN PHÂN QUYỀN (RBAC)

| Vai trò (`role`) | Nền tảng sử dụng | Phạm vi quyền hạn dữ liệu (RLS Policy) |
| :--- | :--- | :--- |
| **Bệnh nhân (`patient`)** | Mobile App (React Native/Expo) & Web (`apps/web`, route group `(patient)`) | Chỉ được xem, tạo và cập nhật dữ liệu của chính mình và các hồ sơ thành viên gia đình thuộc quyền quản lý (`owner_user_id = auth.uid()`). Không được sửa dữ liệu chuyên môn do bác sĩ đã ký duyệt. |
| **Lễ tân (`receptionist`)** | Web (`apps/web`, route group `(reception)`) | Xem danh sách lịch hẹn theo ngày, check-in bệnh nhân, điều phối hàng đợi theo phòng khám, tạo hồ sơ bệnh nhân vãng lai và gắn hồ sơ đó vào tài khoản của bệnh nhân sau khi đối chiếu trực tiếp. Không được xem chi tiết bệnh án nhạy cảm hoặc kê đơn. |
| **Bác sĩ (`doctor`)** | Web (`apps/web`, route group `(doctor)`) | Xem danh sách bệnh nhân được phân công khám, xem lịch sử EHR của bệnh nhân đang trong phiên khám, nhập sinh hiệu, chẩn đoán ICD-10, ghi dị ứng và bệnh nền, chỉ định xét nghiệm, kê đơn thuốc và ký bệnh án. |
| **Quản trị viên (`admin`)** | Web (`apps/web`, route group `(admin)`) | Quản lý danh mục chuyên khoa, tài khoản nhân viên, lịch trực bác sĩ, danh mục thuốc/hoạt chất/tương tác thuốc, danh mục dịch vụ xét nghiệm và xem báo cáo thống kê tổng hợp. Hủy được ca đang khám dở khi tài khoản bác sĩ của ca đã bị khóa, bắt buộc có lý do. Không xem được bệnh án, kết quả xét nghiệm, đơn thuốc. |

---

## 4. ĐẶC TẢ YÊU CẦU CHỨC NĂNG CHI TIẾT

### 4.1. Phân hệ Quản lý Tài khoản và Hồ sơ Sức khỏe Gia đình (`FR-01`)
- **FR-01.1 Đăng ký & Xác thực:** Đăng ký tài khoản bằng email, phân luồng giao diện tự động theo vai trò.
- **FR-01.2 Quản lý đa hồ sơ thành viên (Multi-profile EHR):** Một tài khoản chính có thể tạo nhiều hồ sơ phụ (bản thân, con nhỏ, cha mẹ lớn tuổi) với đầy đủ thông tin hành chính, nhóm máu, chiều cao, cân nặng, tiền sử dị ứng thuốc/thức ăn và bệnh lý nền mạn tính. Người thân có điện thoại riêng tạo tài khoản riêng và được tài khoản chính liên kết vào đúng hồ sơ của họ; người thân chỉ xem và nhận thông báo của hồ sơ đó. Tài khoản chính thu hồi liên kết bất cứ lúc nào. Người từng khám khi chưa có tài khoản được lễ tân gắn hồ sơ khám đó vào tài khoản sau khi đối chiếu trực tiếp; gắn nhầm thì lễ tân gỡ được trong 24 giờ. Hệ thống không tự gắn theo số điện thoại và không gộp dữ liệu của hai hồ sơ.
- **FR-01.3 Dòng thời gian y tế tập trung (Medical Timeline):** Hiển thị toàn bộ lịch sử khám bệnh, kết quả xét nghiệm, đơn thuốc và tài liệu số hóa của từng thành viên theo trình tự thời gian. Mỗi mục là một lượt khám đã được bác sĩ ký, kèm xét nghiệm và đơn của lượt đó. Chủ hồ sơ và thành viên được mời xem mọi phần của lượt khám, gồm đơn đã hủy kèm lý do, trừ kết quả kiểm tra an toàn thuốc và lý do bác sĩ vẫn kê khi có cảnh báo.
- **FR-01.4 Chia sẻ hồ sơ an toàn:** Tạo mã QR hoặc liên kết chia sẻ tạm thời (có thời hạn 30 phút hoặc 24 giờ) để bác sĩ tuyến ngoài xem nhanh tóm tắt tiền sử dị ứng và đơn thuốc đang dùng (tên, liều, giờ uống, ngày hết).
- **FR-01.5 Cài đặt và bảo vệ ứng dụng di động:** Người dùng chọn nền sáng, tối hoặc theo máy; đổi mật khẩu qua email; đăng xuất khỏi các thiết bị khác; xem và thu hồi quyền xem của từng hồ sơ mình làm chủ. Có thể bật khóa ứng dụng bằng vân tay, khuôn mặt hoặc mã khóa của máy, và ẩn nội dung khi chuyển ứng dụng. Khóa và ẩn nội dung mặc định tắt. Lựa chọn lưu trên máy.
- **FR-01.6 Yêu cầu xóa tài khoản:** Bệnh nhân gửi yêu cầu trong ứng dụng di động sau khi đọc và xác nhận hậu quả, rút lại được khi yêu cầu còn chờ. Quản trị viên hoàn tất yêu cầu trên web: tài khoản bị khóa, mọi quyền xem và liên kết chia sẻ bị thu hồi, lịch khám sắp tới bị hủy. Không hoàn tất được khi đang có lần khám chưa xong. Ở phiên bản này dữ liệu vẫn được giữ, chưa ẩn danh hay xóa hẳn.
- **Tiêu chí hoàn thành (`Done When`):**
  - Tài khoản `patient` tạo được ít nhất 3 hồ sơ thành viên khác nhau; chuyển đổi qua lại giữa các hồ sơ cập nhật đúng dữ liệu tương ứng.
  - Kiểm thử RLS xác nhận người dùng A không thể truy vấn được dữ liệu hồ sơ của người dùng B qua API.

### 4.2. Phân hệ Đặt lịch khám thông minh và Điều phối hàng đợi (`FR-02`)
- **FR-02.1 Đặt lịch khám đa kênh:** Bệnh nhân chọn hồ sơ thành viên cần khám, chọn chuyên khoa (hoặc nhận gợi ý từ AI phân luồng triệu chứng), chọn bác sĩ, ngày khám và khung giờ còn trống.
- **FR-02.2 Chống trùng lịch (Concurrency Control):** Ràng buộc ở tầng cơ sở dữ liệu đảm bảo một khung giờ của một bác sĩ không vượt quá số lượng tiếp nhận tối đa (hàm đặt lịch khóa theo slot trong giao dịch rồi đếm lại). Quy tắc đặt: đặt xong là `CONFIRMED`; đặt trước tối đa 30 ngày; một hồ sơ không có hai lịch hiệu lực cùng bác sĩ trong một ngày, cũng không có hai lịch hiệu lực trùng giờ; chỉ chủ hồ sơ hoặc lễ tân đặt; bệnh nhân tự hủy được đến 2 giờ trước giờ hẹn. Lịch không đến được chuyển `NO_SHOW` cuối ngày.
- **FR-02.3 Check-in & Hàng đợi thời gian thực:** Sinh mã QR cho mỗi phiếu đặt khám. Khi bệnh nhân đến phòng khám, lễ tân quét mã check-in; hệ thống cấp số thứ tự theo thứ tự check-in (riêng từng bác sĩ, từng ngày) và đẩy cập nhật trạng thái (`CHECKED_IN` -> `IN_CONSULTATION` -> `TESTING` -> `COMPLETED`) lên màn hình phòng chờ và ứng dụng di động qua Supabase Realtime. Ca chỉ sang `TESTING` khi có chỉ định đang chờ và chỉ sang `COMPLETED` khi bác sĩ ký bệnh án. Bệnh nhân bỏ về khi đang khám hoặc chờ xét nghiệm thì bác sĩ của ca chuyển sang `CANCELLED`, bắt buộc có lý do.
- **FR-02.4 Nhắc lịch khám:** Ứng dụng di động nhắc trước giờ hẹn 1 ngày và 2 giờ bằng thông báo cục bộ, cho lịch `CONFIRMED` của các hồ sơ mà người dùng làm chủ. Mặc định tắt; chỉ xin quyền thông báo khi người dùng bật. Nội dung thông báo không có tên người, chuyên khoa hay bác sĩ.
- **Tiêu chí hoàn thành (`Done When`):**
  - Hai yêu cầu đặt cùng một slot cuối cùng đồng thời chỉ có 1 yêu cầu thành công, yêu cầu còn lại nhận thông báo chọn giờ khác.
  - Lễ tân bấm chuyển trạng thái khám trên Web, ứng dụng di động (React Native/Expo) của bệnh nhân nhận thông báo và cập nhật số thứ tự trong vòng dưới 2 giây.

### 4.3. Phân hệ Khám bệnh lâm sàng và Kê đơn điện tử (`FR-03`)
- **FR-03.1 Tiếp nhận & Ghi nhận sinh hiệu:** Bác sĩ trực tiếp nhập chỉ số sinh hiệu trong phiên khám (mạch, huyết áp tâm thu/tâm trương, nhiệt độ, nhịp thở, SpO2, cân nặng, chiều cao) và tự động tính BMI.
- **FR-03.2 Khám lâm sàng & Chẩn đoán ICD-10:** Ghi nhận triệu chứng cơ năng, thực thể, tìm kiếm và gắn mã bệnh chuẩn ICD-10 (chẩn đoán chính và bệnh kèm theo). Danh mục theo phụ lục Thông tư 06/2026/TT-BYT; chẩn đoán chính không được dùng mã mà danh mục cấm làm bệnh chính (cột 24). Trong phiên khám, bác sĩ của ca ghi thêm được dị ứng và bệnh nền vào hồ sơ; mục ghi nhầm do chính bác sĩ đó xóa; bác sĩ không sửa mục bệnh nhân tự khai.
- **FR-03.3 Chỉ định & Cập nhật cận lâm sàng:** Bác sĩ tạo phiếu chỉ định xét nghiệm/chẩn đoán hình ảnh; nhập kết quả các chỉ số định lượng (kèm ngưỡng tham chiếu bình thường) hoặc tải lên file PDF/ảnh kết quả (PDF, JPG, PNG, tối đa 10 MB, mỗi chỉ định một tệp). Mỗi dịch vụ xét nghiệm có mẫu chỉ số sẵn, bác sĩ sửa được khoảng tham chiếu. Bác sĩ nhập kết quả (hệ thống không có vai trò kỹ thuật viên); chỉ định chưa thực hiện được hủy kèm lý do. Không ký được phiên khám khi còn chỉ định chưa có kết quả và chưa hủy. Bệnh nhân thấy kết quả sau khi bác sĩ ký.
- **FR-03.4 Kê đơn thuốc điện tử chuẩn hóa:** Tìm kiếm thuốc từ danh mục (hiển thị tên thương mại, hoạt chất gốc, hàm lượng, đường dùng), nhập liều dùng, số lần/ngày, thời điểm uống (trước/sau ăn) và số ngày dùng. Kiểm tra an toàn thuốc chạy lại sau mỗi thay đổi của đơn và một lần nữa khi ký (gồm cả thuốc của các đơn còn hiệu lực). Chỉ kê được thuốc trong danh mục. Đơn thuốc không bắt buộc với mọi ca. Trong 24 giờ sau khi ký bệnh án, bác sĩ của ca hủy hoặc thay được đơn (kèm lý do), và kê được đơn mới khi ca không còn đơn hiệu lực; sau 24 giờ thì không đổi được nữa.
- **FR-03.5 Xuất phiếu khám & Đơn thuốc:** Xuất file PDF chuẩn mẫu y tế có kèm mã QR tra cứu đơn thuốc. Mỗi đơn có một mã QR cố định, in lại vẫn ra cùng mã; đơn đã hủy không xuất được. Tệp PDF lấy trên web; app di động xem đơn và mã QR. Trang tra cứu công khai chỉ hiện tình trạng đơn (còn hiệu lực, đã hủy, hết hạn), ngày kê, bác sĩ, danh sách thuốc kèm số lượng, chữ cái đầu họ tên và năm sinh; mã không tra được thì chỉ báo không tra cứu được, không kết luận là đơn giả.
- **Tiêu chí hoàn thành (`Done When`):**
  - Bác sĩ hoàn tất một ca khám từ lúc gọi số đến khi ký duyệt đơn thuốc; toàn bộ dữ liệu bệnh án, kết quả xét nghiệm và đơn thuốc tự động đồng bộ vào Hồ sơ sức khỏe điện tử của bệnh nhân.

### 4.4. Phân hệ Nhắc lịch uống thuốc thông minh đa thiết bị (`FR-04`)
- **FR-04.1 Tự động lập lịch từ đơn thuốc:** Ngay khi đơn thuốc điện tử được duyệt (hoặc sau khi bệnh nhân xác nhận đơn thuốc giấy quét bằng OCR và bật nhắc), hệ thống tự động phân rã từng loại thuốc thành các mốc giờ uống trong ngày (Sáng, Trưa, Chiều, Tối), theo giờ Việt Nam. Mốc đã qua lúc ký dời sang cuối đợt để số lượt nhắc bằng số thuốc đã cấp. Đơn bị hủy thì các liều chưa tới chuyển trạng thái hủy và thiết bị lên lịch lại.
- **FR-04.2 Phân phối thông báo theo từng thành viên gia đình:** Mỗi hồ sơ thành viên trong gia đình có thể liên kết với một hoặc nhiều thiết bị (bảng `profile_devices`, mỗi thiết bị một `expo_push_token` lấy bằng `getExpoPushTokenAsync()`, gửi qua Expo Push Service). Ví dụ: lịch uống thuốc của mẹ gửi thông báo trực tiếp tới điện thoại của mẹ đồng thời đồng bộ trạng thái về tài khoản quản lý của con. Hồ sơ có thành viên liên kết thì máy của thành viên nhắc từng liều, máy của chủ hồ sơ nhận cảnh báo khi một liều quá 60 phút chưa xác nhận; hồ sơ không có thành viên thì máy của chủ hồ sơ nhắc. Nhắc từng liều bằng thông báo cục bộ, lên lịch cuốn chiếu tối đa 60 thông báo mỗi máy (iOS giới hạn 64 thông báo chờ mỗi app). **Đợt đầu (Phase 7):** người dùng tự bật nhắc cho từng hồ sơ trên từng máy, mặc định tắt; thông báo hiện giờ, tên gọi và số thuốc, không hiện tên thuốc; thông báo đẩy và cảnh báo quên uống cho chủ hồ sơ làm sau.
- **FR-04.3 Theo dõi tuân thủ (Adherence Tracking):** Người dùng bấm xác nhận "Đã uống" hoặc "Bỏ qua" ngay trên thông báo; hệ thống tính tỷ lệ tuân thủ dùng thuốc theo tuần/tháng để bác sĩ tham khảo ở lần tái khám sau. Liều không xác nhận sau 60 phút tính là quên (`MISSED`), được xác nhận muộn trong 12 giờ. Xác nhận là thao tác lũy đẳng: gửi lặp không làm đổi kết quả. Nút trên thông báo mở ứng dụng rồi ghi nhận; ghi ở nền khi ứng dụng Android đã tắt làm sau. Chỉ xác nhận được các liều tới hết ngày hôm nay.
- **Tiêu chí hoàn thành (`Done When`):**
  - Tạo đơn thuốc có 3 loại thuốc với khung giờ khác nhau, ứng dụng di động (React Native/Expo) tự động lên lịch thông báo cục bộ và nhận Push Notification đúng giờ theo từng hồ sơ thành viên.

### 4.5. Phân hệ Quản trị hệ thống phòng khám (`FR-05`)
- **FR-05.1 Quản lý danh mục y tế:** Thêm/sửa/ẩn chuyên khoa, phòng khám, bác sĩ, dịch vụ cận lâm sàng và bảng giá tham khảo. Quản trị viên mời, khóa và mở khóa tài khoản nhân viên; khóa thì phiên đang mở mất quyền ngay; không tự khóa mình.
- **FR-05.2 Quản lý lịch làm việc bác sĩ:** Thiết lập ca làm việc theo thứ trong tuần, thời lượng mỗi lượt khám (15/20/30 phút) và ngày nghỉ đột xuất.
- **FR-05.3 Quản lý kho tri thức Dược & AI:** Cập nhật danh mục thuốc, hoạt chất gốc, quy tắc tương tác thuốc và nạp tài liệu hướng dẫn y khoa vào kho vector `pgvector` (API 6.5; mỗi tài liệu ghi nguồn và giấy phép, nạp lại thay toàn bộ đoạn cũ, ẩn được mà không xóa). Quản lý quy tắc dấu hiệu cấp cứu của AI-02.
- **FR-05.4 Bảng điều khiển thống kê:** Biểu đồ lượt đặt khám theo ngày/tuần, tỷ lệ hủy lịch (tách theo vai trò người hủy, kèm tỷ lệ vắng mặt), phân bố bệnh nhân theo chuyên khoa và tần suất cảnh báo tương tác thuốc (chỉ đơn điện tử do bác sĩ ký), thêm thống kê sử dụng AI. Hàm thống kê chỉ trả số đếm đã gộp, không trả dữ liệu từng bệnh nhân; biểu đồ dùng thành phần Chart của Shadcn/UI.
- **Tiêu chí hoàn thành (`Done When`):**
  - Admin tạo lịch trực mới cho bác sĩ, khung giờ tương ứng lập tức hiển thị khả dụng trên giao diện đặt khám của bệnh nhân.

### 4.6. Phân hệ Trí tuệ nhân tạo (`FR-06` - Service `services/ai/`)

#### AI-01: Hybrid OCR và Trích xuất dữ liệu y tế có cấu trúc
- **Đầu vào:** Ảnh chụp hoặc file PDF đơn thuốc giấy, phiếu kết quả xét nghiệm (tối đa 3 ảnh hoặc 1 PDF 5 trang). Thẻ BHYT/CCCD không thuộc phạm vi (mục 9).
- **Quy trình xử lý:** Tiền xử lý ảnh (cân chỉnh góc nghiêng, khử nhiễu, tăng tương phản) -> Trích xuất văn bản tiếng Việt bằng PaddleOCR chạy cục bộ, đồng thời tìm và che vùng định danh (họ tên, SĐT, CCCD, địa chỉ, số BHYT) trên ảnh và văn bản -> Gửi văn bản và ảnh **đã che** qua Gemini API (`gemini-3.8-flash`, đầu vào đa phương thức) với **Structured Outputs (Pydantic schema)** để bóc tách thành các trường dữ liệu chuẩn (tên thuốc, hoạt chất, liều lượng, tên chỉ số xét nghiệm, giá trị, đơn vị, ngưỡng tham chiếu).
- **Cơ chế an toàn (Human-in-the-loop):** Hiển thị kết quả bóc tách song song với ảnh gốc kèm điểm tin cậy (`confidence_score`) để người dùng kiểm tra, chỉnh sửa nếu mờ nhòe trước khi ghi chính thức vào CSDL.

#### AI-02: Phân luồng triệu chứng và Tìm kiếm ngữ nghĩa (Semantic Search)
- **Đầu vào:** Mô tả triệu chứng tự nhiên của bệnh nhân bằng tiếng Việt (văn bản).
- **Quy trình xử lý:**
  1. **Lớp lọc cấp cứu (Red-Flag Rule Engine):** Kiểm tra ngay các từ khóa/tổ hợp triệu chứng nguy kịch (đau thắt ngực lan tay trái, khó thở dữ dội, yếu liệt nửa người, nói ngọng đột ngột, xuất huyết ồ ạt...). Nếu khớp, dừng gợi ý đặt khám thường và hiển thị cảnh báo yêu cầu gọi cấp cứu 115 ngay lập tức.
  2. **Tìm kiếm ngữ nghĩa (`pgvector`):** Chuyển mô tả triệu chứng thành vector embedding, truy vấn độ tương đồng cosine trên bảng `knowledge_embeddings` để đề xuất 1–3 chuyên khoa phù hợp nhất, giải thích lý do gợi ý và liệt kê bác sĩ đang có lịch trống gần nhất.
- **Ràng buộc:** quy tắc cấp cứu lưu ở bảng `triage_red_flag_rules` và chạy bằng hàm CSDL `check_red_flags`, nên vẫn hoạt động khi dịch vụ AI lỗi và không gửi gì ra ngoài. Gợi ý chuyên khoa cần đồng ý `AI_PROCESSING`; không lưu mô tả triệu chứng ở dịch vụ AI (khi đặt lịch, app điền sẵn vào `symptoms_note`).

#### AI-03: Trợ lý giải thích hồ sơ và Tư vấn sức khỏe theo ngữ cảnh (Context-Aware RAG Copilot)
- **Đầu vào:** Câu hỏi của bệnh nhân hoặc yêu cầu "Giải thích kết quả khám/xét nghiệm này" gắn với `profile_id` cụ thể.
- **Quy trình xử lý:** Truy xuất ngữ cảnh thực tế từ CSDL của hồ sơ đó (các chỉ số xét nghiệm bất thường ngoài ngưỡng tham chiếu, chẩn đoán gần nhất, đơn thuốc đang dùng, tiền sử dị ứng/bệnh nền) kết hợp tri thức y khoa chuẩn từ `pgvector` để tổng hợp câu trả lời dễ hiểu bằng tiếng Việt phổ thông.
- **Guardrails bắt buộc:**
  - Tuyệt đối không đưa ra chẩn đoán bệnh khẳng định thay bác sĩ.
  - Tuyệt đối không tự ý kê đơn thuốc hoặc hướng dẫn tăng/giảm/ngừng liều thuốc đang điều trị.
  - Mọi phản hồi đều đính kèm khuyến cáo tham vấn ý kiến bác sĩ chuyên khoa.
  - Nội dung chỉ mang tính giải thích tham khảo, không phải lời khuyên y tế.
- **Ràng buộc dữ liệu:** ngữ cảnh gửi mô hình là tối thiểu và không định danh (tuổi, giới, chỉ số, mã ICD-10, hoạt chất đang dùng, dị ứng, bệnh nền; không họ tên, ngày sinh đầy đủ, SĐT, địa chỉ, số BHYT, ghi chú tự do của bác sĩ), chỉ gồm dữ liệu người hỏi đã được xem. Không lưu nội dung hỏi đáp ở máy chủ; mọi lượt gọi mô hình ghi `audit_logs` (`AI_REQUEST`, không chứa nội dung). Đầu ra được kiểm tra: chỉ số trích dẫn phải khớp dữ liệu thật, chặn câu hướng dẫn đổi liều và câu khẳng định chẩn đoán; khuyến cáo do dịch vụ gắn cố định.

#### AI-04: Kiểm tra an toàn kê đơn và diễn giải tương tác thuốc
Phân tách theo ADR-0002: phần **kiểm tra cứng** nằm trong CSDL và không phụ thuộc dịch vụ AI; dịch vụ AI chỉ **bổ trợ**.

**A. Kiểm tra cứng (hàm PostgreSQL gọi qua RPC):**
- **Đầu vào:** Danh sách thuốc trong đơn đang kê + thuốc bệnh nhân đang dùng từ các đơn còn hiệu lực + tiền sử dị ứng và bệnh nền của `profile_id`.
- **Quy trình xử lý:**
  1. Ánh xạ từng `drug_id` về **Hoạt chất gốc** qua bảng `drug_ingredients`.
  2. Kiểm tra **Trùng lặp hoạt chất** (hai thuốc khác tên thương mại nhưng chứa cùng một hoạt chất, hoặc kê lại thuốc của đơn còn hiệu lực): mức `MODERATE`.
  3. Tra bảng **Tương tác thuốc – thuốc (`drug_interactions`)** theo từng cặp hoạt chất, phân loại 3 mức độ: `HIGH` (Chống chỉ định / Nguy hiểm), `MODERATE` (Thận trọng / Theo dõi), `LOW` (Nhẹ).
  4. Kiểm tra xung đột **Thuốc – Tiền sử dị ứng / Bệnh nền** (ví dụ: kê nhóm NSAID cho bệnh nhân có tiền sử loét dạ dày hoặc dị ứng Aspirin). Dị ứng đúng hoạt chất: mức `HIGH`; dị ứng với hoạt chất cùng nhóm ATC (4 ký tự đầu): mức `MODERATE`; bệnh nền và chẩn đoán của ca đang khám: theo mức của quy tắc.
  5. Dị ứng hoặc bệnh nền chỉ ghi bằng chữ, cặp thuốc chưa có dữ liệu tương tác: báo là chưa đối chiếu được, không chặn. Chỉ cảnh báo khi có ít nhất một thuốc của đơn đang kê.
- **Đầu ra:** Danh sách cảnh báo có cấu trúc (loại, mức độ, cặp thuốc/hoạt chất, cơ chế và xử trí lấy từ danh mục). Đơn nháp luôn lưu được. Hàm ký bệnh án, thay đơn và kê đơn sau ký chạy lại bước kiểm tra này trong cùng transaction và **từ chối ký** nếu có cảnh báo `HIGH` mà chưa có lý do ghi đè (`override_warning_reason`), hoặc khi cảnh báo `HIGH` đã khác với lần bác sĩ xem gần nhất.

**B. Bổ trợ bằng AI (dịch vụ FastAPI, API 6.3):**
1. **Chuẩn hóa tên thuốc tự do** từ OCR (`drug_name_raw`) về `drug_id` trong danh mục, kèm điểm tin cậy. Người dùng xác nhận trước khi ghi (human-in-the-loop); thuốc chưa khớp danh mục vẫn được lưu với `drug_id` rỗng và được đánh dấu là chưa kiểm tra được.
2. **Diễn giải cảnh báo** do hàm CSDL trả về bằng ngôn ngữ tự nhiên theo ngữ cảnh bệnh nhân. AI không được thêm, bớt hay đổi mức độ cảnh báo, và tuân thủ guardrails của AI-03.

- **Hiển thị:** Cảnh báo hiện ngay trên màn hình kê đơn của bác sĩ (bắt buộc nhập lý do ghi đè nếu mức độ `HIGH`) và trên ứng dụng bệnh nhân khi tự quét thêm đơn thuốc mua ngoài. Khi dịch vụ AI ngừng, cảnh báo cứng vẫn hiển thị đầy đủ, chỉ thiếu phần diễn giải.

---

## 5. THIẾT KẾ CƠ SỞ DỮ LIỆU CỐT LÕI (CHUẨN 3NF)

Toàn bộ các bảng dưới đây được quản lý bằng SQL Migrations trong `supabase/migrations/` và bật **Row Level Security (RLS)** bắt buộc:

1. `users`: `id` (PK, liên kết `auth.users`), `email`, `phone`, `full_name`, `role` (`patient`, `receptionist`, `doctor`, `admin`), `avatar_url`, `created_at`.
2. `family_profiles`: `id` (PK), `owner_user_id` (FK -> `users.id`), `full_name`, `date_of_birth`, `gender`, `relationship` (`self`, `child`, `parent`, `spouse`, `other`), `allergies` (JSONB/Text[]), `chronic_conditions` (Text[]), `insurance_number`, `created_at`.
3. `profile_devices`: `id` (PK), `profile_id` (FK -> `family_profiles.id`), `device_name`, `expo_push_token` (Unique), `platform` (`ANDROID`, `IOS`), `is_active`, `updated_at`.
4. `specialties`: `id` (PK), `code`, `name`, `description`, `is_active`.
5. `doctors`: `id` (PK), `user_id` (FK -> `users.id`), `specialty_id` (FK -> `specialties.id`), `degree`, `license_number`, `experience_years`, `room_number`, `consultation_fee`, `bio`.
6. `doctor_schedules`: `id` (PK), `doctor_id` (FK -> `doctors.id`), `day_of_week` (0–6), `start_time`, `end_time`, `slot_duration_minutes`, `max_patients_per_slot`, `is_active`.
7. `appointments`: `id` (PK), `booking_code` (Unique), `profile_id` (FK -> `family_profiles.id`), `doctor_id` (FK -> `doctors.id`), `appointment_date`, `slot_start_time`, `slot_end_time`, `symptoms_note`, `queue_number`, `status` (`PENDING` để dành cho thanh toán trước, `CONFIRMED`, `CHECKED_IN`, `IN_CONSULTATION`, `TESTING`, `COMPLETED`, `CANCELLED`, `NO_SHOW`), `created_at`.
8. `medical_records`: `id` (PK), `appointment_id` (FK -> `appointments.id`, Unique), `profile_id` (FK -> `family_profiles.id`), `doctor_id` (FK -> `doctors.id`), `vital_signs` (JSONB: huyết áp, nhịp tim, nhiệt độ, SpO2, cân nặng, chiều cao), `clinical_notes`, `icd10_code`, `diagnosis_text`, `doctor_advice`, `re_exam_date`, `created_at`.
9. `lab_orders_and_results`: `id` (PK), `medical_record_id` (FK -> `medical_records.id`), `profile_id` (FK -> `family_profiles.id`), `test_name`, `status` (`ORDERED`, `COMPLETED`), `metrics` (JSONB: danh sách chỉ số, giá trị, đơn vị, khoảng tham chiếu, cờ bất thường), `attachment_url`, `source_type` (`CLINIC_SYSTEM`, `OCR_UPLOAD`), `created_at`.
10. `active_ingredients`: `id` (PK), `name` (Unique, chuẩn hóa tên quốc tế INN), `atc_code`, `description`.
11. `drugs`: `id` (PK), `brand_name`, `dosage_form`, `strength`, `unit`, `default_usage_instruction`, `is_active`.
12. `drug_ingredients`: `drug_id` (FK -> `drugs.id`), `ingredient_id` (FK -> `active_ingredients.id`), `strength_amount` (Khóa chính phức hợp `(drug_id, ingredient_id)` — tách chuẩn 3NF để xử lý thuốc đa thành phần).
13. `drug_interactions`: `id` (PK), `ingredient_a_id` (FK -> `active_ingredients.id`), `ingredient_b_id` (FK -> `active_ingredients.id`), `severity` (`HIGH`, `MODERATE`, `LOW`), `mechanism`, `clinical_management` (Ràng buộc `ingredient_a_id < ingredient_b_id`).
14. `prescriptions`: `id` (PK), `medical_record_id` (FK -> `medical_records.id`, Nullable nếu là đơn thuốc OCR bên ngoài), `profile_id` (FK -> `family_profiles.id`), `doctor_id` (FK -> `doctors.id`, Nullable), `source_type` (`E_PRESCRIPTION`, `OCR_EXTERNAL`), `override_warning_reason`, `start_date`, `created_at`.
15. `prescription_items`: `id` (PK), `prescription_id` (FK -> `prescriptions.id`), `drug_id` (FK -> `drugs.id`, Nullable), `drug_name_raw`, `dosage_per_time`, `frequency_per_day`, `time_slots` (Text[] ví dụ `["08:00", "20:00"]`), `meal_relation` (`BEFORE_MEAL`, `AFTER_MEAL`, `ANY`), `duration_days`, `total_quantity`, `notes`.
16. `medication_logs`: `id` (PK), `prescription_item_id` (FK -> `prescription_items.id`), `profile_id` (FK -> `family_profiles.id`), `scheduled_at`, `taken_at`, `status` (`PENDING`, `TAKEN`, `SKIPPED`, `MISSED`, `CANCELLED`).
17. `knowledge_embeddings`: `id` (PK), `category` (`SPECIALTY_GUIDE`, `LAB_REFERENCE`, `NUTRITION_CARE`), `document_key`, `chunk_index`, `title`, `content`, `metadata` (JSONB), `source`, `content_hash`, `is_active`, `updated_at`, `embedding` (`vector(768)`, sinh bằng `gemini-embedding-001` với `output_dimensionality=768`, kèm chỉ mục HNSW theo khoảng cách cosine).


**Bảng bổ sung (18–29 đã duyệt 2026-12-12, 30 đã duyệt 2026-12-13, 31 đã duyệt 2026-12-24; chi tiết ở `docs/02-architecture/database-design.md`):**
18. `profile_members`: liên kết tài khoản người thân vào đúng hồ sơ của họ (thay cho việc dùng chung tài khoản).
19. `profile_allergies`: dị ứng có cấu trúc (hoạt chất hoặc mô tả), thay cột `allergies` của `family_profiles`.
20. `profile_conditions`: bệnh nền có cấu trúc (mã ICD-10 hoặc mô tả), thay cột `chronic_conditions`.
21. `profile_share_links`: liên kết chia sẻ tạm thời (FR-01.4), chỉ lưu bản băm của mã.
22. `audit_logs`: nhật ký truy cập và thay đổi dữ liệu y tế, chỉ ghi thêm.
23. `user_consents`: sự đồng ý xử lý dữ liệu sức khỏe, có phiên bản và thời điểm.
24. `doctor_schedule_exceptions`: ngày nghỉ đột xuất của bác sĩ (FR-05.2).
25. `icd10_codes`: danh mục mã ICD-10 (FR-03.2).
26. `lab_test_catalog`: danh mục dịch vụ cận lâm sàng và bảng giá (FR-05.1).
27. `notification_outbox`: hàng đợi gửi thông báo đẩy, ghi cùng giao dịch với thay đổi nghiệp vụ (ADR-0002 phần bổ sung).
28. `drug_condition_rules`: quy tắc thuốc (hoặc nhóm ATC) kỵ với bệnh nền (tiền tố mã ICD-10), phục vụ AI-04 phần A bước 4.
29. `triage_red_flag_rules`: quy tắc nhận dấu hiệu cấp cứu của AI-02 (nhóm từ khóa, thông điệp, nguồn).
30. `profile_health_info`: nhóm máu, chiều cao, cân nặng của hồ sơ (FR-01.2), thay cột `blood_type` của `family_profiles`.
31. `account_deletion_requests`: yêu cầu xóa tài khoản của bệnh nhân và trạng thái xử lý (FR-01.6).

Ngoài ra `appointments` có thêm `cancelled_by`; `audit_logs.action` có thêm `AI_REQUEST`. Chi tiết cột, ràng buộc, chỉ mục, hàm và RLS ở `docs/02-architecture/database-design.md`.
---

## 6. HỢP ĐỒNG GIAO TIẾP API DỊCH VỤ AI (`services/ai` - FastAPI)

Tất cả endpoint của FastAPI yêu cầu header `Authorization: Bearer <supabase_jwt>` và trả về JSON theo cấu trúc chuẩn:

### 6.1. `POST /api/v1/ai/ocr/extract`
- **Mục đích:** Bóc tách dữ liệu từ ảnh đơn thuốc hoặc phiếu xét nghiệm.
- **Điều kiện:** người gọi là chủ hồ sơ; hồ sơ có đồng ý `AI_PROCESSING` còn hiệu lực. Ảnh gốc đã được app tải lên bucket riêng tư `medical-files` dưới `<profile_id>/ocr/`; dịch vụ tải tệp bằng JWT của người dùng.
- **Request (JSON):**

```json
{
  "document_type": "PRESCRIPTION",
  "profile_id": "uuid-profile-01",
  "file_paths": ["uuid-profile-01/ocr/uuid-scan-01/1.jpg"]
}
```

`document_type`: `PRESCRIPTION` | `LAB_RESULT`; `file_paths`: tối đa 3 ảnh hoặc 1 PDF không quá 5 trang.
- **Response (`200 OK`):**

```json
{
  "document_type": "PRESCRIPTION",
  "confidence_score": 0.94,
  "requires_manual_review": false,
  "name_mismatch": false,
  "extracted_data": {
    "diagnosis": "Viêm họng cấp",
    "items": [
      {
        "drug_name_raw": "Augmentin 625mg",
        "matched_drug_id": "uuid-drug-01",
        "match_method": "TRGM",
        "match_score": 0.82,
        "field_confidence": { "drug_name_raw": 0.97, "dosage_per_time": 0.91 },
        "dosage_per_time": "1 viên",
        "frequency_per_day": 2,
        "time_slots": ["08:00", "20:00"],
        "meal_relation": "AFTER_MEAL",
        "duration_days": 5
      }
    ]
  }
}
```

- `requires_manual_review` đúng khi có trường độ tin cậy dưới 0,8, thuốc chưa khớp, hoặc thuốc khớp bằng mô hình (`match_method = LLM`). `name_mismatch` đúng khi họ tên đọc được khác họ tên hồ sơ (so trong dịch vụ, không gửi ra ngoài). Kết quả chỉ được ghi vào CSDL khi người dùng xác nhận qua hàm `confirm_ocr_prescription` hoặc `confirm_ocr_lab_result`.
- Lỗi hoặc quá 20 giây: trả lỗi, app chuyển sang nhập tay.

### 6.2. `POST /api/v1/ai/triage/recommend`
- **Mục đích:** Kiểm tra dấu hiệu cấp cứu và gợi ý chuyên khoa từ triệu chứng (AI-02).
- **Điều kiện:** người dùng đăng nhập, xem được hồ sơ; hồ sơ có đồng ý `AI_PROCESSING`; còn hạn mức ngày (20 lượt mỗi tài khoản). Không có đồng ý thì app chỉ gọi hàm CSDL `check_red_flags` rồi cho chọn chuyên khoa thủ công.
- **Request:**

```json
{
  "profile_id": "uuid-profile-01",
  "symptoms_text": "Đau âm ỉ vùng thượng vị sau khi ăn khoảng 1 tiếng, kèm ợ chua 3 ngày nay"
}
```

- **Xử lý:** gọi `check_red_flags` (khớp thì dừng, không gọi mô hình) -> nhúng câu mô tả (`RETRIEVAL_QUERY`, 768 chiều, chuẩn hóa) -> `match_knowledge` loại `SPECIALTY_GUIDE`, gộp theo `specialty_code`, giữ 1–3 chuyên khoa từ ngưỡng cấu hình trở lên -> `gemini-3.5-flash-lite` viết một câu lý do mỗi chuyên khoa (không được thêm, đổi chuyên khoa) -> `get_available_slots` 7 ngày tới, tối đa 3 bác sĩ có slot sớm nhất. Không lưu mô tả triệu chứng.
- **Response (200 OK):**

```json
{
  "is_emergency": false,
  "emergency_message": null,
  "recommended_specialties": [
    {
      "specialty_id": "uuid-spec-tieu-hoa",
      "specialty_name": "Nội Tiêu hóa",
      "similarity_score": 0.89,
      "reasoning": "Triệu chứng đau vùng thượng vị liên quan bữa ăn và ợ chua phù hợp với nhóm bệnh lý dạ dày - thực quản.",
      "available_doctors": [
        { "doctor_id": "uuid-doctor-01", "full_name": "BS. Nguyễn Văn A", "earliest_slot": "2026-12-14T08:30:00+07:00" }
      ]
    }
  ]
}
```

- Không chuyên khoa nào đạt ngưỡng: `recommended_specialties` rỗng, app cho chọn thủ công. Lỗi: `403`, `429`, `503` như mục 6.4.

### 6.3. Thuốc: chuẩn hóa tên và diễn giải cảnh báo
Kiểm tra cứng (trùng hoạt chất, tương tác, dị ứng/bệnh nền) **không** nằm ở dịch vụ AI mà ở hàm CSDL gọi qua RPC (AI-04 phần A, ADR-0002). Tên hàm và cấu trúc dữ liệu dưới đây là phác thảo, chốt khi thiết kế chi tiết.

#### 6.3.1. `POST /api/v1/ai/drugs/normalize`
- **Mục đích:** Chuẩn hóa tên thuốc tự do (từ OCR hoặc người dùng nhập) về thuốc trong danh mục.
- **Cách làm:** bậc 1 gọi hàm CSDL `match_drug_candidates` (so khớp `pg_trgm`, tối đa 10 ứng viên kèm điểm); điểm cao nhất từ ngưỡng chấp nhận (mặc định 0,6) trở lên thì nhận, `match_method = TRGM`. Dưới ngưỡng mới gọi `gemini-3.5-flash-lite`, mô hình chỉ được chọn trong danh sách ứng viên hoặc trả không khớp, `match_method = LLM`.
- **Request:**

```json
{
  "items": [
    { "drug_name_raw": "Augmentin 625mg" }
  ]
}
```

- **Response (200 OK):**

```json
{
  "items": [
    {
      "drug_name_raw": "Augmentin 625mg",
      "candidates": [
        { "drug_id": "uuid-drug-01", "brand_name": "Augmentin", "strength": "625mg", "match_method": "TRGM", "match_score": 0.82 }
      ],
      "requires_manual_review": false
    }
  ]
}
```

#### 6.3.2. `POST /api/v1/ai/drugs/explain-warnings`
- **Mục đích:** Diễn giải bằng ngôn ngữ tự nhiên các cảnh báo do hàm CSDL kiểm tra an toàn đơn thuốc trả về. Dịch vụ AI gọi hàm CSDL bằng JWT của người dùng để lấy cảnh báo (không nhận cảnh báo do client gửi lên), rồi diễn giải; danh sách và mức độ cảnh báo giữ nguyên.
- **Request:**

```json
{
  "profile_id": "uuid-profile-01",
  "candidate_drug_ids": ["uuid-drug-a", "uuid-drug-b"],
  "include_active_prescriptions": true
}
```

- **Response (200 OK):**

```json
{
  "has_warnings": true,
  "max_severity": "HIGH",
  "duplicate_ingredients": [],
  "drug_interactions": [
    {
      "severity": "HIGH",
      "drug_a": "Warfarin 5mg",
      "drug_b": "Ibuprofen 400mg",
      "ingredient_pair": ["Warfarin", "Ibuprofen"],
      "mechanism": "Tăng nguy cơ xuất huyết tiêu hóa nghiêm trọng do ức chế kết tập tiểu cầu và tổn thương niêm mạc dạ dày.",
      "clinical_management": "Tránh phối hợp đồng thời; cân nhắc thay thế bằng Paracetamol nếu cần giảm đau."
    }
  ],
  "allergy_conflicts": [],
  "explanation": "Đơn có hai thuốc cùng làm tăng nguy cơ chảy máu dạ dày khi dùng chung...",
  "disclaimer": "Thông tin chỉ mang tính giải thích tham khảo, không thay thế ý kiến bác sĩ."
}
```

### 6.4. `POST /api/v1/ai/copilot/chat`
- **Mục đích:** Giải thích chỉ số xét nghiệm, bệnh án và tư vấn chăm sóc dựa trên hồ sơ thực tế (AI-03).
- **Điều kiện:** người gọi xem được hồ sơ (chủ hoặc thành viên liên kết); hồ sơ có đồng ý `AI_PROCESSING`; còn hạn mức ngày (30 câu hỏi mỗi tài khoản).
- **Request:**

```json
{
  "profile_id": "uuid-profile-01",
  "question": "Chỉ số HbA1c và Glucose lúc đói trong phiếu xét nghiệm hôm nay của tôi có ý nghĩa gì?",
  "context_type": "LAB_RESULT",
  "context_id": "uuid-lab-01",
  "history": [
    { "role": "user", "content": "..." },
    { "role": "assistant", "content": "..." }
  ]
}
```

`context_type`: `LAB_RESULT` | `MEDICAL_RECORD` | `NONE`; `history` tối đa 4 lượt, do app giữ, máy chủ không lưu. Ngữ cảnh hồ sơ do dịch vụ lấy qua hàm CSDL `get_copilot_context` bằng JWT người dùng, không nhận từ client.
- **Response (200 OK):**

```json
{
  "is_emergency": false,
  "emergency_message": null,
  "answer": "Phiếu xét nghiệm ngày 12/12/2026 có Glucose lúc đói 7.4 mmol/L (tham chiếu 3.9 - 6.1 mmol/L) và HbA1c 6.8% (bình thường dưới 5.7%), đều cao hơn khoảng tham chiếu...",
  "cited_metrics": [
    { "name": "Glucose lúc đói", "value": 7.4, "unit": "mmol/L" },
    { "name": "HbA1c", "value": 6.8, "unit": "%" }
  ],
  "knowledge_refs": [
    { "document_key": "lab-glucose", "title": "Đường huyết lúc đói", "source": "..." }
  ],
  "lifestyle_tips": ["Hạn chế tinh bột hấp thu nhanh và đồ uống có đường"],
  "guardrail_triggered": false,
  "disclaimer": "Thông tin trên chỉ mang tính chất giải thích tham khảo dựa trên hồ sơ của bạn, không thay thế chẩn đoán y khoa. Vui lòng trao đổi trực tiếp với bác sĩ điều trị để được tư vấn phác đồ phù hợp."
}
```

- `cited_metrics` được dịch vụ kiểm khớp đúng với ngữ cảnh; `knowledge_refs` chỉ gồm đoạn đã truy xuất; `disclaimer` do dịch vụ gắn cố định. Câu trả lời vi phạm guardrail được sinh lại một lần, vẫn vi phạm thì thay bằng câu trả lời an toàn soạn sẵn (`guardrail_triggered = true`).
- Câu hỏi khớp dấu hiệu cấp cứu: `is_emergency = true`, chỉ trả `emergency_message`, không gọi mô hình.
- Lỗi: `403` (không có quyền hoặc chưa đồng ý), `429` (hết hạn mức ngày), `503` (mô hình lỗi hoặc quá 20 giây).

### 6.5. `POST /api/v1/ai/knowledge/ingest`
- **Mục đích:** Nạp hoặc cập nhật một tài liệu vào kho tri thức (FR-05.3). Chỉ quản trị viên.
- **Request:**

```json
{
  "document_key": "lab-glucose",
  "category": "LAB_REFERENCE",
  "title": "Đường huyết lúc đói",
  "source": "Tên văn bản, cơ quan ban hành, năm, đường dẫn, giấy phép",
  "metadata": { "lab_codes": ["GLU"] },
  "markdown": "# Đường huyết lúc đói\n..."
}
```

- **Xử lý:** cắt theo đề mục (mỗi đoạn không quá 2.048 token), nhúng `gemini-embedding-001` (`RETRIEVAL_DOCUMENT`, 768 chiều, chuẩn hóa độ dài 1), ghi qua hàm `upsert_knowledge_document` bằng JWT quản trị viên (thay toàn bộ đoạn cũ của `document_key` trong một giao dịch).
- **Response (200 OK):** `{ "document_key": "lab-glucose", "chunks": 4, "skipped_unchanged": 1 }`

## 7. YÊU CẦU PHI CHỨC NĂNG (NON-FUNCTIONAL REQUIREMENTS)

### Hiệu năng (Performance)
- Thời gian phản hồi các API CRUD thông thường (đặt lịch, tải danh sách bệnh án) dưới 500ms (90th percentile).
- Thời gian kiểm tra tương tác thuốc dưới 800ms; thời gian xử lý OCR và RAG Copilot dưới 6 giây (có trạng thái loading rõ ràng trên giao diện).

### Bảo mật và Quyền riêng tư dữ liệu y tế (Security)
- Bắt buộc bật RLS trên 100% các bảng chứa dữ liệu bệnh nhân trong PostgreSQL; tuyệt đối không lộ SUPABASE_SERVICE_ROLE_KEY xuống phía client.
- File ảnh đơn thuốc và kết quả xét nghiệm lưu trong Private Bucket trên Supabase Storage, chỉ truy cập thông qua Signed URL có thời hạn ngắn (dưới 15 phút).
- Ẩn danh hóa định danh cá nhân (Họ tên, SĐT, số CCCD) trước khi gửi văn bản sang mô hình LLM bên ngoài.

### Căn cứ pháp lý (Legal Basis)
- Luật Khám bệnh, chữa bệnh 2023 (số 15/2023/QH15), Điều 69 về hồ sơ bệnh án: lập, cập nhật, quản lý, khai thác và giữ bí mật hồ sơ bệnh án.
- Thông tư 13/2025/TT-BYT hướng dẫn triển khai hồ sơ bệnh án điện tử (thay thế Thông tư 46/2018/TT-BYT, hiệu lực từ 21/7/2025).
- Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 và Nghị định 356/2025/NĐ-CP (hiệu lực 01/01/2026, thay thế Nghị định 13/2023/NĐ-CP): phân loại dữ liệu cá nhân cơ bản và nhạy cảm (tình trạng sức khỏe là dữ liệu nhạy cảm), lưu trữ sự đồng ý có thể kiểm chứng, và Điều 10 về bảo vệ dữ liệu cá nhân trong hệ thống trí tuệ nhân tạo. Đây là căn cứ cho RLS, Private Bucket với Signed URL dưới 15 phút, ẩn danh hóa trước khi gửi mô hình bên ngoài, bảng `user_consents` và `audit_logs`.
- Quyết định 586/QĐ-BYT (09/3/2026) phê duyệt kế hoạch triển khai hồ sơ bệnh án điện tử toàn quốc năm 2026: dùng làm bối cảnh và tính cấp thiết của đề tài, không dùng làm căn cứ thiết kế cấu trúc bảng.

### Độ tin cậy và Khả năng chịu lỗi (Reliability & Graceful Degradation)
- Nếu dịch vụ AI (services/ai) tạm thời quá tải hoặc hết hạn mức API, các luồng nghiệp vụ cốt lõi (đặt khám thủ công, khám bệnh, kê đơn, nhắc lịch uống thuốc) vẫn hoạt động bình thường không bị gián đoạn.

### Quy chuẩn mã nguồn và Khả năng bảo trì
- Phân tách trách nhiệm theo ADR-0002:
  - **Nghiệp vụ lõi trên dữ liệu** (đặt lịch chống trùng slot, chuyển trạng thái hàng đợi, ký đơn thuốc và tự động sinh `medication_logs`, kiểm tra tương tác thuốc theo danh mục) nằm trong **hàm PostgreSQL gọi qua RPC**, kèm ràng buộc toàn vẹn và RLS. Web và app gọi chung các hàm này, không tự cài đặt lại quy tắc.
  - **Tác vụ gọi ra ngoài** (gửi thông báo đẩy, xuất PDF, gọi dịch vụ AI FastAPI) nằm ở tầng ứng dụng, hoặc ở Supabase Edge Functions khi cần cron hoặc webhook. Không xử lý HTTP trong PL/pgSQL.
  - **Phía web và app**: không viết truy vấn CSDL trực tiếp trong component giao diện; mọi truy cập dữ liệu đi qua lớp truy cập dữ liệu dùng chung.
- Kiểm thử bắt buộc: kiểm thử pgTAP cho các hàm CSDL (chống trùng lịch, kiểm tra tương tác thuốc, sinh lịch uống thuốc, chuyển trạng thái) và cho chính sách RLS; unit test cho logic TypeScript dùng chung.

## 8. LỘ TRÌNH PHÁT TRIỂN (5 GIAI ĐOẠN)
1. **Giai đoạn 1 — Khởi tạo hạ tầng & Cơ sở dữ liệu:** Thiết lập Monorepo, tạo toàn bộ SQL migrations, chính sách RLS, dữ liệu mẫu (seed) danh mục chuyên khoa, bác sĩ, thuốc, hoạt chất và cặp tương tác thuốc chuẩn.
2. **Giai đoạn 2 — Luồng đặt khám & Cổng Lễ tân:** Hoàn thiện chức năng đăng nhập, quản lý hồ sơ gia đình, đặt lịch khám chống trùng slot và bảng điều phối hàng đợi Realtime trên Next.js.
3. **Giai đoạn 3 — Luồng khám bệnh & Kê đơn Bác sĩ:** Xây dựng giao diện khám lâm sàng, nhập sinh hiệu, chỉ định cận lâm sàng, kê đơn điện tử và xuất phiếu PDF có mã QR.
4. **Giai đoạn 4 — Tích hợp 4 module AI (services/ai):** Xây dựng FastAPI microservice cho Hybrid OCR, Semantic Search phân luồng triệu chứng, Context-Aware RAG Copilot, chuẩn hóa tên thuốc và diễn giải cảnh báo tương tác (phần kiểm tra cứng đã có trong hàm CSDL từ giai đoạn 3); nối API vào Web và Mobile.
5. **Giai đoạn 5 — Hoàn thiện Mobile App React Native/Expo, Kiểm thử & Triển khai:** Hoàn thiện ứng dụng di động bệnh nhân, tính năng nhắc lịch uống thuốc đa thiết bị, chạy kiểm thử toàn diện (E2E + RLS Security Test) và triển khai lên Cloud trước ngày 18/02/2027.

## 9. GIỚI HẠN PHẠM VI VÀ HƯỚNG PHÁT TRIỂN

### Giới hạn phạm vi đồ án
- Không tích hợp chữ ký số của tổ chức cung cấp dịch vụ chứng thực (CA). "Ký duyệt" của bác sĩ trong hệ thống là xác nhận nội bộ (ghi người ký và thời điểm), không có giá trị chữ ký số.
- Không kết nối cổng giám định bảo hiểm y tế; `insurance_number` chỉ lưu để tham khảo.
- Bệnh án đã ký không sửa được trong phạm vi đồ án (không có quy trình đính chính bệnh án).
- Danh mục thuốc là tập con khoảng 100 thuốc thông dụng; danh mục ICD-10 có thể là tập con khoảng 300 mã nếu không trích xuất được toàn bộ phụ lục.
- Không số hóa thẻ BHYT/CCCD bằng OCR (giấy tờ định danh); thông tin hành chính nhập tay.
- Trợ lý RAG không lưu lịch sử hội thoại ở máy chủ.
- Giờ uống thuốc tính theo giờ Việt Nam; không xử lý đổi múi giờ khi người dùng ra nước ngoài.
- Chỉ dùng dữ liệu giả lập; không xử lý dữ liệu bệnh nhân thật.

### Hướng phát triển
- Vai trò Điều dưỡng (`nurse`): tiếp nhận, nhập sinh hiệu trước khi bác sĩ khám. Hiện bác sĩ tự nhập sinh hiệu trong phiên khám (FR-03.1).
- Tích hợp chữ ký số CA cho bệnh án và đơn thuốc.
- Liên thông cổng giám định bảo hiểm y tế.
