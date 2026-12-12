# TÀI LIỆU ĐẶC TẢ YÊU CẦU HỆ THỐNG (SRS / PRD)

<!-- Chuyển từ docs/sources/originals/ (tệp .txt đã mất định dạng Markdown từ mục 6). Nội dung giữ nguyên, chỉ khôi phục tiêu đề, khối mã và danh sách. -->

**Tên đề tài:** Xây dựng hệ thống đặt khám thông minh và quản lý hồ sơ sức khỏe điện tử đa nền tảng tích hợp trí tuệ nhân tạo  
**Đơn vị thực hiện:** Khoa Công nghệ Thông tin - Trường Đại học Tài nguyên và Môi trường Hà Nội (HUNRE)  
**Thời gian thực hiện:** Tháng 11/2026 – Tháng 02/2027  
**Phiên bản tài liệu:** 1.2 (2026-12-12, đang rà soát, chưa chốt)

> **Lịch sử thay đổi**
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
   - **Hàm PostgreSQL gọi qua RPC (ADR-0002):** chứa nghiệp vụ lõi trên dữ liệu: đặt lịch chống trùng slot, chuyển trạng thái hàng đợi, lưu đơn thuốc và tự động sinh `medication_logs`, kiểm tra an toàn đơn thuốc (trùng hoạt chất, `drug_interactions`, dị ứng/bệnh nền). Web và app gọi chung các hàm này.
   - **Supabase Edge Functions:** tác vụ gọi ra ngoài cần cron hoặc webhook (ví dụ gửi thông báo đẩy). Không xử lý HTTP trong PL/pgSQL.
4. **Dịch vụ Trí tuệ nhân tạo (`services/ai/` - Python Microservice):**
   - Công nghệ: **Python 3.10+, FastAPI, Pydantic v2**, Uvicorn.
   - Đóng vai trò dịch vụ độc lập xử lý các tác vụ AI nặng, giao tiếp với Backend/Frontend qua REST API chuẩn hóa JSON và xác thực bằng JWT của Supabase.
   - Không ghi thẳng vào bảng nghiệp vụ và không chứa kiểm tra cứng; kết quả AI là gợi ý, người dùng xác nhận rồi mới ghi qua hàm CSDL.

---

## 3. PHÂN VAI NGƯỜI DÙNG VÀ MA TRẬN PHÂN QUYỀN (RBAC)

| Vai trò (`role`) | Nền tảng sử dụng | Phạm vi quyền hạn dữ liệu (RLS Policy) |
| :--- | :--- | :--- |
| **Bệnh nhân (`patient`)** | Mobile App (React Native/Expo) & Web (`apps/web`, route group `(patient)`) | Chỉ được xem, tạo và cập nhật dữ liệu của chính mình và các hồ sơ thành viên gia đình thuộc quyền quản lý (`owner_user_id = auth.uid()`). Không được sửa dữ liệu chuyên môn do bác sĩ đã ký duyệt. |
| **Lễ tân (`receptionist`)** | Web (`apps/web`, route group `(reception)`) | Xem danh sách lịch hẹn trong ngày, check-in bệnh nhân, điều phối hàng đợi theo phòng khám, tạo hồ sơ bệnh nhân vãng lai. Không được xem chi tiết bệnh án nhạy cảm hoặc kê đơn. |
| **Bác sĩ (`doctor`)** | Web (`apps/web`, route group `(doctor)`) | Xem danh sách bệnh nhân được phân công khám, xem lịch sử EHR của bệnh nhân đang trong phiên khám, nhập sinh hiệu, chẩn đoán ICD-10, chỉ định xét nghiệm và kê đơn thuốc. |
| **Quản trị viên (`admin`)** | Web (`apps/web`, route group `(admin)`) | Quản lý danh mục chuyên khoa, tài khoản nhân viên, lịch trực bác sĩ, danh mục thuốc/hoạt chất/tương tác thuốc, danh mục dịch vụ xét nghiệm và xem báo cáo thống kê tổng hợp. |

---

## 4. ĐẶC TẢ YÊU CẦU CHỨC NĂNG CHI TIẾT

### 4.1. Phân hệ Quản lý Tài khoản và Hồ sơ Sức khỏe Gia đình (`FR-01`)
- **FR-01.1 Đăng ký & Xác thực:** Đăng ký tài khoản bằng email/số điện thoại, phân luồng giao diện tự động theo vai trò.
- **FR-01.2 Quản lý đa hồ sơ thành viên (Multi-profile EHR):** Một tài khoản chính có thể tạo nhiều hồ sơ phụ (bản thân, con nhỏ, cha mẹ lớn tuổi) với đầy đủ thông tin hành chính, nhóm máu, chiều cao, cân nặng, tiền sử dị ứng thuốc/thức ăn và bệnh lý nền mạn tính.
- **FR-01.3 Dòng thời gian y tế tập trung (Medical Timeline):** Hiển thị toàn bộ lịch sử khám bệnh, kết quả xét nghiệm, đơn thuốc và tài liệu số hóa của từng thành viên theo trình tự thời gian.
- **FR-01.4 Chia sẻ hồ sơ an toàn:** Tạo mã QR hoặc liên kết chia sẻ tạm thời (có thời hạn 30 phút hoặc 24 giờ) để bác sĩ tuyến ngoài xem nhanh tóm tắt tiền sử dị ứng và đơn thuốc đang dùng.
- **Tiêu chí hoàn thành (`Done When`):**
  - Tài khoản `patient` tạo được ít nhất 3 hồ sơ thành viên khác nhau; chuyển đổi qua lại giữa các hồ sơ cập nhật đúng dữ liệu tương ứng.
  - Kiểm thử RLS xác nhận người dùng A không thể truy vấn được dữ liệu hồ sơ của người dùng B qua API.

### 4.2. Phân hệ Đặt lịch khám thông minh và Điều phối hàng đợi (`FR-02`)
- **FR-02.1 Đặt lịch khám đa kênh:** Bệnh nhân chọn hồ sơ thành viên cần khám, chọn chuyên khoa (hoặc nhận gợi ý từ AI phân luồng triệu chứng), chọn bác sĩ, ngày khám và khung giờ còn trống.
- **FR-02.2 Chống trùng lịch (Concurrency Control):** Ràng buộc ở tầng cơ sở dữ liệu đảm bảo một khung giờ của một bác sĩ không vượt quá số lượng tiếp nhận tối đa.
- **FR-02.3 Check-in & Hàng đợi thời gian thực:** Sinh mã QR cho mỗi phiếu đặt khám. Khi bệnh nhân đến phòng khám, lễ tân quét mã check-in; hệ thống cấp số thứ tự và đẩy cập nhật trạng thái (`WAITING` -> `IN_CONSULTATION` -> `TESTING` -> `COMPLETED`) lên màn hình phòng chờ và ứng dụng di động qua Supabase Realtime.
- **Tiêu chí hoàn thành (`Done When`):**
  - Hai yêu cầu đặt cùng một slot cuối cùng đồng thời chỉ có 1 yêu cầu thành công, yêu cầu còn lại nhận thông báo chọn giờ khác.
  - Lễ tân bấm chuyển trạng thái khám trên Web, ứng dụng di động (React Native/Expo) của bệnh nhân nhận thông báo và cập nhật số thứ tự trong vòng dưới 2 giây.

### 4.3. Phân hệ Khám bệnh lâm sàng và Kê đơn điện tử (`FR-03`)
- **FR-03.1 Tiếp nhận & Ghi nhận sinh hiệu:** Bác sĩ hoặc điều dưỡng nhập chỉ số sinh hiệu (mạch, huyết áp tâm thu/tâm trương, nhiệt độ, nhịp thở, SpO2, cân nặng) và tự động tính BMI.
- **FR-03.2 Khám lâm sàng & Chẩn đoán ICD-10:** Ghi nhận triệu chứng cơ năng, thực thể, tìm kiếm và gắn mã bệnh chuẩn ICD-10 (chẩn đoán chính và bệnh kèm theo).
- **FR-03.3 Chỉ định & Cập nhật cận lâm sàng:** Bác sĩ tạo phiếu chỉ định xét nghiệm/chẩn đoán hình ảnh; nhập kết quả các chỉ số định lượng (kèm ngưỡng tham chiếu bình thường) hoặc tải lên file PDF/ảnh kết quả.
- **FR-03.4 Kê đơn thuốc điện tử chuẩn hóa:** Tìm kiếm thuốc từ danh mục (hiển thị tên thương mại, hoạt chất gốc, hàm lượng, đường dùng), nhập liều dùng, số lần/ngày, thời điểm uống (trước/sau ăn) và số ngày dùng. Tự động kích hoạt kiểm tra tương tác thuốc trước khi lưu đơn.
- **FR-03.5 Xuất phiếu khám & Đơn thuốc:** Xuất file PDF chuẩn mẫu y tế có kèm mã QR tra cứu đơn thuốc.
- **Tiêu chí hoàn thành (`Done When`):**
  - Bác sĩ hoàn tất một ca khám từ lúc gọi số đến khi ký duyệt đơn thuốc; toàn bộ dữ liệu bệnh án, kết quả xét nghiệm và đơn thuốc tự động đồng bộ vào Hồ sơ sức khỏe điện tử của bệnh nhân.

### 4.4. Phân hệ Nhắc lịch uống thuốc thông minh đa thiết bị (`FR-04`)
- **FR-04.1 Tự động lập lịch từ đơn thuốc:** Ngay khi đơn thuốc điện tử được duyệt (hoặc sau khi bệnh nhân xác nhận đơn thuốc giấy quét bằng OCR), hệ thống tự động phân rã từng loại thuốc thành các mốc giờ uống trong ngày (Sáng, Trưa, Chiều, Tối).
- **FR-04.2 Phân phối thông báo theo từng thành viên gia đình:** Mỗi hồ sơ thành viên trong gia đình có thể liên kết với một hoặc nhiều mã thiết bị (`device_tokens`). Ví dụ: lịch uống thuốc của mẹ gửi thông báo trực tiếp tới điện thoại của mẹ đồng thời đồng bộ trạng thái về tài khoản quản lý của con.
- **FR-04.3 Theo dõi tuân thủ (Adherence Tracking):** Người dùng bấm xác nhận "Đã uống" hoặc "Bỏ qua" ngay trên thông báo; hệ thống tính tỷ lệ tuân thủ dùng thuốc theo tuần/tháng để bác sĩ tham khảo ở lần tái khám sau.
- **Tiêu chí hoàn thành (`Done When`):**
  - Tạo đơn thuốc có 3 loại thuốc với khung giờ khác nhau, ứng dụng di động (React Native/Expo) tự động lên lịch thông báo cục bộ và nhận Push Notification đúng giờ theo từng hồ sơ thành viên.

### 4.5. Phân hệ Quản trị hệ thống phòng khám (`FR-05`)
- **FR-05.1 Quản lý danh mục y tế:** Thêm/sửa/ẩn chuyên khoa, phòng khám, bác sĩ, dịch vụ cận lâm sàng và bảng giá tham khảo.
- **FR-05.2 Quản lý lịch làm việc bác sĩ:** Thiết lập ca làm việc theo thứ trong tuần, thời lượng mỗi lượt khám (15/20/30 phút) và ngày nghỉ đột xuất.
- **FR-05.3 Quản lý kho tri thức Dược & AI:** Cập nhật danh mục thuốc, hoạt chất gốc, quy tắc tương tác thuốc và nạp tài liệu hướng dẫn y khoa vào kho vector `pgvector`.
- **FR-05.4 Bảng điều khiển thống kê:** Biểu đồ lượt đặt khám theo ngày/tuần, tỷ lệ hủy lịch, phân bố bệnh nhân theo chuyên khoa và tần suất cảnh báo tương tác thuốc.
- **Tiêu chí hoàn thành (`Done When`):**
  - Admin tạo lịch trực mới cho bác sĩ, khung giờ tương ứng lập tức hiển thị khả dụng trên giao diện đặt khám của bệnh nhân.

### 4.6. Phân hệ Trí tuệ nhân tạo (`FR-06` - Service `services/ai/`)

#### AI-01: Hybrid OCR và Trích xuất dữ liệu y tế có cấu trúc
- **Đầu vào:** Ảnh chụp hoặc file PDF đơn thuốc giấy, phiếu kết quả xét nghiệm, thẻ BHYT/CCCD.
- **Quy trình xử lý:** Tiền xử lý ảnh (cân chỉnh góc nghiêng, khử nhiễu, tăng tương phản) -> Trích xuất văn bản tiếng Việt bằng PaddleOCR / VietOCR -> Gửi văn bản và ảnh qua Gemini Vision API với **Structured Outputs (Pydantic schema)** để bóc tách thành các trường dữ liệu chuẩn (tên thuốc, hoạt chất, liều lượng, tên chỉ số xét nghiệm, giá trị, đơn vị, ngưỡng tham chiếu).
- **Cơ chế an toàn (Human-in-the-loop):** Hiển thị kết quả bóc tách song song với ảnh gốc kèm điểm tin cậy (`confidence_score`) để người dùng kiểm tra, chỉnh sửa nếu mờ nhòe trước khi ghi chính thức vào CSDL.

#### AI-02: Phân luồng triệu chứng và Tìm kiếm ngữ nghĩa (Semantic Search)
- **Đầu vào:** Mô tả triệu chứng tự nhiên của bệnh nhân bằng tiếng Việt (văn bản).
- **Quy trình xử lý:**
  1. **Lớp lọc cấp cứu (Red-Flag Rule Engine):** Kiểm tra ngay các từ khóa/tổ hợp triệu chứng nguy kịch (đau thắt ngực lan tay trái, khó thở dữ dội, yếu liệt nửa người, nói ngọng đột ngột, xuất huyết ồ ạt...). Nếu khớp, dừng gợi ý đặt khám thường và hiển thị cảnh báo yêu cầu gọi cấp cứu 115 ngay lập tức.
  2. **Tìm kiếm ngữ nghĩa (`pgvector`):** Chuyển mô tả triệu chứng thành vector embedding, truy vấn độ tương đồng cosine trên bảng `knowledge_embeddings` để đề xuất 1–3 chuyên khoa phù hợp nhất, giải thích lý do gợi ý và liệt kê bác sĩ đang có lịch trống gần nhất.

#### AI-03: Trợ lý giải thích hồ sơ và Tư vấn sức khỏe theo ngữ cảnh (Context-Aware RAG Copilot)
- **Đầu vào:** Câu hỏi của bệnh nhân hoặc yêu cầu "Giải thích kết quả khám/xét nghiệm này" gắn với `profile_id` cụ thể.
- **Quy trình xử lý:** Truy xuất ngữ cảnh thực tế từ CSDL của hồ sơ đó (các chỉ số xét nghiệm bất thường ngoài ngưỡng tham chiếu, chẩn đoán gần nhất, đơn thuốc đang dùng, tiền sử dị ứng/bệnh nền) kết hợp tri thức y khoa chuẩn từ `pgvector` để tổng hợp câu trả lời dễ hiểu bằng tiếng Việt phổ thông.
- **Guardrails bắt buộc:**
  - Tuyệt đối không đưa ra chẩn đoán bệnh khẳng định thay bác sĩ.
  - Tuyệt đối không tự ý kê đơn thuốc hoặc hướng dẫn tăng/giảm/ngừng liều thuốc đang điều trị.
  - Mọi phản hồi đều đính kèm khuyến cáo tham vấn ý kiến bác sĩ chuyên khoa.

#### AI-04: Kiểm tra an toàn kê đơn và diễn giải tương tác thuốc
Phân tách theo ADR-0002: phần **kiểm tra cứng** nằm trong CSDL và không phụ thuộc dịch vụ AI; dịch vụ AI chỉ **bổ trợ**.

**A. Kiểm tra cứng (hàm PostgreSQL gọi qua RPC):**
- **Đầu vào:** Danh sách thuốc trong đơn đang kê + thuốc bệnh nhân đang dùng từ các đơn còn hiệu lực + tiền sử dị ứng và bệnh nền của `profile_id`.
- **Quy trình xử lý:**
  1. Ánh xạ từng `drug_id` về **Hoạt chất gốc** qua bảng `drug_ingredients`.
  2. Kiểm tra **Trùng lặp hoạt chất** (hai thuốc khác tên thương mại nhưng chứa cùng một hoạt chất).
  3. Tra bảng **Tương tác thuốc – thuốc (`drug_interactions`)** theo từng cặp hoạt chất, phân loại 3 mức độ: `HIGH` (Chống chỉ định / Nguy hiểm), `MODERATE` (Thận trọng / Theo dõi), `LOW` (Nhẹ).
  4. Kiểm tra xung đột **Thuốc – Tiền sử dị ứng / Bệnh nền** (ví dụ: kê nhóm NSAID cho bệnh nhân có tiền sử loét dạ dày hoặc dị ứng Aspirin).
- **Đầu ra:** Danh sách cảnh báo có cấu trúc (loại, mức độ, cặp thuốc/hoạt chất, cơ chế và xử trí lấy từ danh mục). Hàm lưu đơn thuốc chạy lại bước kiểm tra này trong cùng transaction và **từ chối lưu** nếu có cảnh báo `HIGH` mà chưa có lý do ghi đè (`override_warning_reason`).

**B. Bổ trợ bằng AI (dịch vụ FastAPI, API 6.3):**
1. **Chuẩn hóa tên thuốc tự do** từ OCR (`drug_name_raw`) về `drug_id` trong danh mục, kèm điểm tin cậy. Người dùng xác nhận trước khi ghi (human-in-the-loop); thuốc chưa khớp danh mục vẫn được lưu với `drug_id` rỗng và được đánh dấu là chưa kiểm tra được.
2. **Diễn giải cảnh báo** do hàm CSDL trả về bằng ngôn ngữ tự nhiên theo ngữ cảnh bệnh nhân. AI không được thêm, bớt hay đổi mức độ cảnh báo, và tuân thủ guardrails của AI-03.

- **Hiển thị:** Cảnh báo hiện ngay trên màn hình kê đơn của bác sĩ (bắt buộc nhập lý do ghi đè nếu mức độ `HIGH`) và trên ứng dụng bệnh nhân khi tự quét thêm đơn thuốc mua ngoài. Khi dịch vụ AI ngừng, cảnh báo cứng vẫn hiển thị đầy đủ, chỉ thiếu phần diễn giải.

---

## 5. THIẾT KẾ CƠ SỞ DỮ LIỆU CỐT LÕI (CHUẨN 3NF)

Toàn bộ các bảng dưới đây được quản lý bằng SQL Migrations trong `supabase/migrations/` và bật **Row Level Security (RLS)** bắt buộc:

1. `users`: `id` (PK, liên kết `auth.users`), `email`, `phone`, `full_name`, `role` (`patient`, `receptionist`, `doctor`, `admin`), `avatar_url`, `created_at`.
2. `family_profiles`: `id` (PK), `owner_user_id` (FK -> `users.id`), `full_name`, `date_of_birth`, `gender`, `relationship` (`self`, `child`, `parent`, `spouse`, `other`), `blood_type`, `allergies` (JSONB/Text[]), `chronic_conditions` (Text[]), `insurance_number`, `created_at`.
3. `profile_devices`: `id` (PK), `profile_id` (FK -> `family_profiles.id`), `device_name`, `fcm_token`, `is_active`, `updated_at`.
4. `specialties`: `id` (PK), `code`, `name`, `description`, `is_active`.
5. `doctors`: `id` (PK), `user_id` (FK -> `users.id`), `specialty_id` (FK -> `specialties.id`), `degree`, `license_number`, `experience_years`, `room_number`, `consultation_fee`, `bio`.
6. `doctor_schedules`: `id` (PK), `doctor_id` (FK -> `doctors.id`), `day_of_week` (0–6), `start_time`, `end_time`, `slot_duration_minutes`, `max_patients_per_slot`, `is_active`.
7. `appointments`: `id` (PK), `booking_code` (Unique), `profile_id` (FK -> `family_profiles.id`), `doctor_id` (FK -> `doctors.id`), `appointment_date`, `slot_start_time`, `slot_end_time`, `symptoms_note`, `queue_number`, `status` (`PENDING`, `CONFIRMED`, `CHECKED_IN`, `IN_CONSULTATION`, `TESTING`, `COMPLETED`, `CANCELLED`), `created_at`.
8. `medical_records`: `id` (PK), `appointment_id` (FK -> `appointments.id`, Unique), `profile_id` (FK -> `family_profiles.id`), `doctor_id` (FK -> `doctors.id`), `vital_signs` (JSONB: huyết áp, nhịp tim, nhiệt độ, SpO2, cân nặng, chiều cao), `clinical_notes`, `icd10_code`, `diagnosis_text`, `doctor_advice`, `re_exam_date`, `created_at`.
9. `lab_orders_and_results`: `id` (PK), `medical_record_id` (FK -> `medical_records.id`), `profile_id` (FK -> `family_profiles.id`), `test_name`, `status` (`ORDERED`, `COMPLETED`), `metrics` (JSONB: danh sách chỉ số, giá trị, đơn vị, khoảng tham chiếu, cờ bất thường), `attachment_url`, `source_type` (`CLINIC_SYSTEM`, `OCR_UPLOAD`), `created_at`.
10. `active_ingredients`: `id` (PK), `name` (Unique, chuẩn hóa tên quốc tế INN), `atc_code`, `description`.
11. `drugs`: `id` (PK), `brand_name`, `dosage_form`, `strength`, `unit`, `default_usage_instruction`, `is_active`.
12. `drug_ingredients`: `drug_id` (FK -> `drugs.id`), `ingredient_id` (FK -> `active_ingredients.id`), `strength_amount` (Khóa chính phức hợp `(drug_id, ingredient_id)` — tách chuẩn 3NF để xử lý thuốc đa thành phần).
13. `drug_interactions`: `id` (PK), `ingredient_a_id` (FK -> `active_ingredients.id`), `ingredient_b_id` (FK -> `active_ingredients.id`), `severity` (`HIGH`, `MODERATE`, `LOW`), `mechanism`, `clinical_management` (Ràng buộc `ingredient_a_id < ingredient_b_id`).
14. `prescriptions`: `id` (PK), `medical_record_id` (FK -> `medical_records.id`, Nullable nếu là đơn thuốc OCR bên ngoài), `profile_id` (FK -> `family_profiles.id`), `doctor_id` (FK -> `doctors.id`, Nullable), `source_type` (`E_PRESCRIPTION`, `OCR_EXTERNAL`), `override_warning_reason`, `start_date`, `created_at`.
15. `prescription_items`: `id` (PK), `prescription_id` (FK -> `prescriptions.id`), `drug_id` (FK -> `drugs.id`, Nullable), `drug_name_raw`, `dosage_per_time`, `frequency_per_day`, `time_slots` (Text[] ví dụ `["08:00", "20:00"]`), `meal_relation` (`BEFORE_MEAL`, `AFTER_MEAL`, `ANY`), `duration_days`, `total_quantity`, `notes`.
16. `medication_logs`: `id` (PK), `prescription_item_id` (FK -> `prescription_items.id`), `profile_id` (FK -> `family_profiles.id`), `scheduled_at`, `taken_at`, `status` (`PENDING`, `TAKEN`, `SKIPPED`).
17. `knowledge_embeddings`: `id` (PK), `category` (`SPECIALTY_GUIDE`, `LAB_REFERENCE`, `NUTRITION_CARE`), `title`, `content`, `metadata` (JSONB), `embedding` (`vector(768)` hoặc `vector(1536)` kèm chỉ mục HNSW).

---

## 6. HỢP ĐỒNG GIAO TIẾP API DỊCH VỤ AI (`services/ai` - FastAPI)

Tất cả endpoint của FastAPI yêu cầu header `Authorization: Bearer <supabase_jwt>` và trả về JSON theo cấu trúc chuẩn:

### 6.1. `POST /api/v1/ai/ocr/extract`
- **Mục đích:** Bóc tách dữ liệu từ ảnh đơn thuốc hoặc phiếu xét nghiệm.
- **Request (`multipart/form-data` hoặc JSON):** `document_type` (`PRESCRIPTION` | `LAB_RESULT`), `image_url` hoặc file upload.
- **Response (`200 OK`):**

```json
{
  "document_type": "PRESCRIPTION",
  "confidence_score": 0.94,
  "requires_manual_review": false,
  "extracted_data": {
    "diagnosis": "Viêm họng cấp",
    "items": [
      {
        "drug_name_raw": "Augmentin 625mg",
        "matched_drug_id": "uuid-drug-01",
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

### 6.2. `POST /api/v1/ai/triage/recommend`
- **Mục đích:** Kiểm tra dấu hiệu cấp cứu và gợi ý chuyên khoa từ triệu chứng.
- **Request:**

```json
{
  "profile_id": "uuid-profile-01",
  "symptoms_text": "Đau âm ỉ vùng thượng vị sau khi ăn khoảng 1 tiếng, kèm ợ chua 3 ngày nay"
}
```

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
      "reasoning": "Triệu chứng đau vùng thượng vị liên quan bữa ăn và ợ chua phù hợp với nhóm bệnh lý dạ dày - thực quản."
    }
  ]
}
```

### 6.3. Thuốc: chuẩn hóa tên và diễn giải cảnh báo
Kiểm tra cứng (trùng hoạt chất, tương tác, dị ứng/bệnh nền) **không** nằm ở dịch vụ AI mà ở hàm CSDL gọi qua RPC (AI-04 phần A, ADR-0002). Tên hàm và cấu trúc dữ liệu dưới đây là phác thảo, chốt khi thiết kế chi tiết.

#### 6.3.1. `POST /api/v1/ai/drugs/normalize`
- **Mục đích:** Chuẩn hóa tên thuốc tự do (từ OCR hoặc người dùng nhập) về thuốc trong danh mục.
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
        { "drug_id": "uuid-drug-01", "brand_name": "Augmentin", "strength": "625mg", "confidence": 0.93 }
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
- **Mục đích:** Giải thích chỉ số xét nghiệm và tư vấn chăm sóc dựa trên hồ sơ thực tế.
- **Request:**

```json
{
  "profile_id": "uuid-profile-01",
  "question": "Chỉ số HbA1c và Glucose lúc đói trong phiếu xét nghiệm hôm nay của tôi có ý nghĩa gì?",
  "context_record_id": "uuid-record-01"
}
```

- **Response (200 OK):**

```json
{
  "answer": "Dựa trên phiếu xét nghiệm ngày 12/12/2026 của bạn, chỉ số Glucose lúc đói là 7.4 mmol/L (ngưỡng tham chiếu: 3.9 - 6.1 mmol/L) và HbA1c là 6.8% (ngưỡng bình thường dưới 5.7%). Các chỉ số này cao hơn mức tiêu chuẩn, phản ánh đường huyết trung bình trong 2-3 tháng qua đang tăng...",
  "cited_metrics": ["Glucose: 7.4 mmol/L", "HbA1c: 6.8%"],
  "lifestyle_tips": ["Hạn chế tinh bột hấp thu nhanh và đồ uống có đường", "Duy trì đi bộ 30 phút mỗi ngày sau ăn"],
  "disclaimer": "Thông tin trên chỉ mang tính chất giải thích tham khảo dựa trên hồ sơ của bạn, không thay thế chẩn đoán y khoa. Vui lòng trao đổi trực tiếp với bác sĩ điều trị để được tư vấn phác đồ phù hợp."
}
```

## 7. YÊU CẦU PHI CHỨC NĂNG (NON-FUNCTIONAL REQUIREMENTS)

### Hiệu năng (Performance)
- Thời gian phản hồi các API CRUD thông thường (đặt lịch, tải danh sách bệnh án) dưới 500ms (90th percentile).
- Thời gian kiểm tra tương tác thuốc dưới 800ms; thời gian xử lý OCR và RAG Copilot dưới 6 giây (có trạng thái loading rõ ràng trên giao diện).

### Bảo mật và Quyền riêng tư dữ liệu y tế (Security)
- Bắt buộc bật RLS trên 100% các bảng chứa dữ liệu bệnh nhân trong PostgreSQL; tuyệt đối không lộ SUPABASE_SERVICE_ROLE_KEY xuống phía client.
- File ảnh đơn thuốc và kết quả xét nghiệm lưu trong Private Bucket trên Supabase Storage, chỉ truy cập thông qua Signed URL có thời hạn ngắn (dưới 15 phút).
- Ẩn danh hóa định danh cá nhân (Họ tên, SĐT, số CCCD) trước khi gửi văn bản sang mô hình LLM bên ngoài.

### Độ tin cậy và Khả năng chịu lỗi (Reliability & Graceful Degradation)
- Nếu dịch vụ AI (services/ai) tạm thời quá tải hoặc hết hạn mức API, các luồng nghiệp vụ cốt lõi (đặt khám thủ công, khám bệnh, kê đơn, nhắc lịch uống thuốc) vẫn hoạt động bình thường không bị gián đoạn.

### Quy chuẩn mã nguồn và Khả năng bảo trì
- Phân tách trách nhiệm theo ADR-0002:
  - **Nghiệp vụ lõi trên dữ liệu** (đặt lịch chống trùng slot, chuyển trạng thái hàng đợi, lưu đơn thuốc và tự động sinh `medication_logs`, kiểm tra tương tác thuốc theo danh mục) nằm trong **hàm PostgreSQL gọi qua RPC**, kèm ràng buộc toàn vẹn và RLS. Web và app gọi chung các hàm này, không tự cài đặt lại quy tắc.
  - **Tác vụ gọi ra ngoài** (gửi thông báo đẩy, xuất PDF, gọi dịch vụ AI FastAPI) nằm ở tầng ứng dụng, hoặc ở Supabase Edge Functions khi cần cron hoặc webhook. Không xử lý HTTP trong PL/pgSQL.
  - **Phía web và app**: không viết truy vấn CSDL trực tiếp trong component giao diện; mọi truy cập dữ liệu đi qua lớp truy cập dữ liệu dùng chung.
- Kiểm thử bắt buộc: kiểm thử pgTAP cho các hàm CSDL (chống trùng lịch, kiểm tra tương tác thuốc, sinh lịch uống thuốc, chuyển trạng thái) và cho chính sách RLS; unit test cho logic TypeScript dùng chung.

## 8. LỘ TRÌNH PHÁT TRIỂN (5 GIAI ĐOẠN)
1. **Giai đoạn 1 — Khởi tạo hạ tầng & Cơ sở dữ liệu:** Thiết lập Monorepo, tạo toàn bộ SQL migrations, chính sách RLS, dữ liệu mẫu (seed) danh mục chuyên khoa, bác sĩ, thuốc, hoạt chất và cặp tương tác thuốc chuẩn.
2. **Giai đoạn 2 — Luồng đặt khám & Cổng Lễ tân:** Hoàn thiện chức năng đăng nhập, quản lý hồ sơ gia đình, đặt lịch khám chống trùng slot và bảng điều phối hàng đợi Realtime trên Next.js.
3. **Giai đoạn 3 — Luồng khám bệnh & Kê đơn Bác sĩ:** Xây dựng giao diện khám lâm sàng, nhập sinh hiệu, chỉ định cận lâm sàng, kê đơn điện tử và xuất phiếu PDF có mã QR.
4. **Giai đoạn 4 — Tích hợp 4 module AI (services/ai):** Xây dựng FastAPI microservice cho Hybrid OCR, Semantic Search phân luồng triệu chứng, Context-Aware RAG Copilot, chuẩn hóa tên thuốc và diễn giải cảnh báo tương tác (phần kiểm tra cứng đã có trong hàm CSDL từ giai đoạn 3); nối API vào Web và Mobile.
5. **Giai đoạn 5 — Hoàn thiện Mobile App React Native/Expo, Kiểm thử & Triển khai:** Hoàn thiện ứng dụng di động bệnh nhân, tính năng nhắc lịch uống thuốc đa thiết bị, chạy kiểm thử toàn diện (E2E + RLS Security Test) và triển khai lên Cloud trước ngày 18/02/2027.
