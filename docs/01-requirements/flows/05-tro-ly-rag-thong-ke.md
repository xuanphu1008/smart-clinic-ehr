# Luồng 5: Kho tri thức, trợ lý giải thích RAG, phân luồng triệu chứng và thống kê quản trị (FR-05, AI-02, AI-03)

- **Ngày**: 2026-12-12
- **Trạng thái**: **đã chốt** (người dùng duyệt 2026-12-12, theo mặc định cả 12 câu)
- **Căn cứ**: SRS 2.0 (FR-05, AI-02, AI-03, API 6.2, 6.4, mục 7), ADR-0002, ADR-0003, luồng 1–4 đã chốt
- **Phạm vi**: luồng cuối trước kế hoạch khởi tạo mã nguồn, nên gom mọi phần chưa phân tích:
  - Phần A: kho tri thức `pgvector` (FR-05.3), dùng chung cho trợ lý và phân luồng.
  - Phần B: trợ lý giải thích kết quả (AI-03, API 6.4).
  - Phần C: phân luồng triệu chứng (AI-02, API 6.2). Phần này chưa có luồng nào phân tích, và dùng cùng kho tri thức.
  - Phần D: bảng thống kê quản trị (FR-05.4).
  - FR-05.1, FR-05.2 và phần danh mục thuốc của FR-05.3 đã được luồng 2, 3 và ma trận RLS bao phủ (mục 6).

## 1. Tác nhân
| Tác nhân | Việc làm |
|---|---|
| Quản trị viên | Nạp và cập nhật tài liệu tri thức, quy tắc dấu hiệu cấp cứu, xem thống kê |
| Bệnh nhân (chủ hoặc thành viên hồ sơ) | Hỏi trợ lý về kết quả xét nghiệm, bệnh án; mô tả triệu chứng để được gợi ý chuyên khoa |
| Dịch vụ `services/ai` | Tạo embedding, truy xuất, gọi Gemini, kiểm tra đầu ra |

## 2. Phần A: kho tri thức (FR-05.3)

### A1. Nội dung
- Tài liệu tiếng Việt dạng Markdown, mỗi tài liệu một chủ đề, thuộc một trong 3 loại của SRS:
  - `SPECIALTY_GUIDE`: mỗi chuyên khoa một tài liệu (nhóm triệu chứng thường gặp, khi nào nên khám khoa này); `metadata.specialty_code` khớp `specialties.code`.
  - `LAB_REFERENCE`: mỗi chỉ số hoặc nhóm chỉ số xét nghiệm một tài liệu (ý nghĩa, nguyên nhân thường gặp khi cao hoặc thấp, khi nào cần gặp bác sĩ); `metadata.lab_codes` khớp `code` trong `metrics` và `lab_test_catalog`.
  - `NUTRITION_CARE`: chăm sóc, dinh dưỡng chung theo nhóm bệnh nền phổ biến.
- Mỗi tài liệu ghi nguồn (tên văn bản, cơ quan ban hành, năm, đường dẫn) và giấy phép sử dụng; kiểm tra giấy phép trước khi nạp (nguyên tắc 9, 10). Người dùng soạn khoảng 15–25 tài liệu ngắn (mỗi chuyên khoa một `SPECIALTY_GUIDE`, khoảng 10 `LAB_REFERENCE` cho các xét nghiệm trong `lab_test_catalog`, vài `NUTRITION_CARE`), tổng hợp từ hướng dẫn chuyên môn của Bộ Y tế và nguồn có giấy phép rõ; Claude kiểm tra nguồn và giấy phép từng tài liệu trước khi nạp.
- Kho tri thức không chứa dữ liệu bệnh nhân.

### A2. Nạp tài liệu
1. Quản trị viên tải tệp `.md` lên trang quản trị, chọn loại và nhập `metadata`.
2. Web gọi `POST /api/v1/ai/knowledge/ingest` bằng JWT của quản trị viên.
3. `services/ai` cắt tài liệu theo đề mục thành các đoạn khoảng 300–800 từ (giới hạn đầu vào của `gemini-embedding-001` là 2.048 token), mỗi đoạn mang tiêu đề tài liệu và đề mục cha.
4. Nhúng từng đoạn bằng `gemini-embedding-001`, `task_type = RETRIEVAL_DOCUMENT`, `output_dimensionality = 768`, rồi **chuẩn hóa độ dài vector về 1** (tài liệu Gemini yêu cầu tự chuẩn hóa khi dùng số chiều khác 3072).
5. Ghi bằng hàm `upsert_knowledge_document(document_key, chunks)` gọi bằng JWT quản trị viên (RLS cho phép quản trị viên ghi): trong một giao dịch, xóa các đoạn cũ của `document_key` rồi chèn đoạn mới. Nạp lại tài liệu không trùng dữ liệu.
6. Ẩn tài liệu: `is_active = false`, không xóa.

### A3. Truy vấn
Hàm `match_knowledge(query_embedding, categories, filter, match_count, min_similarity)`: chỉ đọc đoạn `is_active`, lọc theo loại và `metadata`, xếp theo khoảng cách cosine (chỉ mục HNSW), trả đoạn có độ tương đồng ≥ `min_similarity`. Câu truy vấn nhúng với `task_type = RETRIEVAL_QUERY`, cùng 768 chiều, cũng chuẩn hóa.

## 3. Phần B: trợ lý giải thích kết quả (AI-03, API 6.4)

### B1. Điều kiện
- Người hỏi `can_view_profile` với hồ sơ (chủ hoặc thành viên liên kết); hồ sơ có đồng ý `AI_PROCESSING` còn hiệu lực.
- Ngữ cảnh chỉ gồm dữ liệu bệnh nhân **đã được xem**: kết quả gắn bệnh án đã ký, hoặc phiếu OCR do chính họ xác nhận.

### B2. Các bước
1. App gửi `profile_id`, `question`, `context_type` (`LAB_RESULT`, `MEDICAL_RECORD` hoặc `NONE`), `context_id`, và tối đa 4 lượt hỏi đáp trước trong phiên (app giữ trong bộ nhớ, đóng app là mất phiên).
2. `services/ai` gọi `check_red_flags(question)` (phần C). Khớp thì trả ngay thông báo gọi 115, không gọi mô hình.
3. Gọi hàm `get_copilot_context(profile_id, context_type, context_id)` bằng JWT người dùng. Hàm kiểm quyền và đồng ý, ghi `audit_logs` (`READ`, `metadata.feature = COPILOT`), trả **ngữ cảnh tối thiểu, không định danh**:
   - tuổi (năm), giới tính;
   - với `LAB_RESULT`: tên xét nghiệm, ngày thực hiện, từng chỉ số (`name`, `value`, `unit`, `ref_low`, `ref_high`, `ref_text`, `flag`);
   - với `MEDICAL_RECORD`: mã và tên ICD-10 chẩn đoán chính và bệnh kèm, ngày khám (không gửi ghi chú tự do của bác sĩ vì có thể chứa định danh);
   - tên hoạt chất (INN) của các đơn còn hiệu lực, dị ứng và bệnh nền đang có.
   Không có họ tên, ngày sinh đầy đủ, SĐT, địa chỉ, số BHYT, tên bác sĩ.
4. Truy xuất: câu truy vấn = câu hỏi + tên các chỉ số có `flag` bất thường; `match_knowledge` với loại `LAB_REFERENCE`, `NUTRITION_CARE`, ưu tiên đoạn có `lab_codes` trùng chỉ số trong ngữ cảnh; lấy 5 đoạn.
5. Gọi `gemini-3.8-flash` với chỉ dẫn hệ thống chứa guardrails của SRS. Ngữ cảnh bệnh nhân và đoạn tri thức đặt trong khối dữ liệu riêng, ghi rõ là dữ liệu chứ không phải chỉ dẫn (chặn chèn lệnh qua chữ trên phiếu OCR). Structured Outputs: `answer`, `cited_metrics`, `knowledge_refs` (mã đoạn đã dùng), `lifestyle_tips`.
6. Kiểm tra đầu ra trong `services/ai/guardrails`:
   - mỗi phần tử `cited_metrics` phải trùng đúng tên, giá trị, đơn vị trong ngữ cảnh;
   - `knowledge_refs` phải nằm trong các đoạn đã truy xuất;
   - chặn các mẫu câu hướng dẫn tăng, giảm, ngừng, đổi liều hoặc tự mua thuốc, và câu khẳng định chẩn đoán ("bạn bị…", "chắc chắn là…").
   Vi phạm thì sinh lại một lần với chỉ dẫn chặt hơn; vẫn vi phạm thì trả câu trả lời an toàn soạn sẵn, khuyên trao đổi với bác sĩ.
7. Dịch vụ **tự gắn** `disclaimer` cố định (không để mô hình viết) và danh sách nguồn tài liệu đã dùng; app hiện cả hai.
8. Ghi `audit_logs` hành động `AI_REQUEST` với `metadata` gồm tính năng, mô hình, thời gian xử lý, số token, guardrail có kích hoạt không. Không lưu câu hỏi và câu trả lời ở máy chủ.

### B3. Thời gian, hạn mức, lỗi
- Mục tiêu dưới 6 giây (SRS mục 7); quá 20 giây thì dừng, báo lỗi.
- Hạn mức mỗi tài khoản mỗi ngày: 30 câu hỏi trợ lý, 20 lượt phân luồng (cấu hình ở dịch vụ), đếm từ `audit_logs`; hết hạn mức hoặc dịch vụ lỗi thì báo, các luồng lõi không ảnh hưởng.

## 4. Phần C: phân luồng triệu chứng (AI-02, API 6.2)

### C1. Dấu hiệu cấp cứu (chạy trong CSDL)
- Bảng `triage_red_flag_rules` (bảng bổ sung thứ 12), quản trị viên sửa được; khởi đầu khoảng 15 quy tắc theo các dấu hiệu SRS nêu, mỗi quy tắc ghi nguồn: mỗi quy tắc là các nhóm từ khóa (đã bỏ dấu, chữ thường) phải cùng xuất hiện, kèm thông điệp và mức. Ví dụ: ("đau ngực" hoặc "tức ngực") và ("lan tay trái" hoặc "vã mồ hôi").
- Hàm `check_red_flags(text)` chuẩn hóa văn bản rồi so quy tắc, trả quy tắc khớp. Chạy trong CSDL nên **vẫn hoạt động khi dịch vụ AI lỗi** và không gửi gì ra ngoài.
- App gọi hàm này trước mọi gợi ý; khớp thì dừng, hiện cảnh báo gọi 115 và nút gọi.

### C2. Gợi ý chuyên khoa
1. Điều kiện: người dùng đăng nhập, có đồng ý `AI_PROCESSING` cho hồ sơ. Không có đồng ý thì vẫn chạy C1, rồi cho chọn chuyên khoa thủ công.
2. `services/ai` chạy lại `check_red_flags`, rồi nhúng mô tả triệu chứng (`RETRIEVAL_QUERY`), `match_knowledge` loại `SPECIALTY_GUIDE`, gộp theo `specialty_code` lấy điểm cao nhất, giữ 1–3 chuyên khoa có điểm ≥ ngưỡng (cấu hình ở dịch vụ, hiệu chỉnh bằng bộ đánh giá phân luồng). Không chuyên khoa nào đạt thì cho chọn thủ công.
3. Lý do gợi ý: một câu ngắn mỗi chuyên khoa, do `gemini-3.5-flash-lite` viết dựa trên đoạn tri thức khớp (ADR-0003); mô hình không được thêm hay đổi chuyên khoa.
4. Với mỗi chuyên khoa, gọi `get_available_slots` (luồng 2) cho 7 ngày tới, trả tối đa 3 bác sĩ có slot trống sớm nhất.
5. Không lưu mô tả triệu chứng ở dịch vụ AI. Người dùng bấm đặt lịch thì app điền sẵn vào `symptoms_note` (sửa được).
6. Ghi `audit_logs` `AI_REQUEST` như B2 bước 8.

## 5. Phần D: thống kê quản trị (FR-05.4)

### D1. Nguyên tắc
- Mỗi số liệu là một hàm `admin_stats_*(from, to, bucket)`, `security definer`, kiểm `app_role() = 'admin'`, **chỉ trả số đếm đã gộp**, không trả dòng chi tiết hay tên người. Quản trị viên vẫn không đọc được dữ liệu lâm sàng từng người (luồng 1).
- Khoảng thời gian tối đa 366 ngày; gộp theo ngày hoặc tuần theo giờ `Asia/Ho_Chi_Minh`.
- Truy vấn trực tiếp trên bảng có chỉ mục, không dùng materialized view (dữ liệu đồ án nhỏ).
- Biểu đồ dùng thành phần Chart của shadcn/ui (SRS đã chọn shadcn/ui; thành phần này dựng trên Recharts).

### D2. Số liệu
| # | Số liệu | Cách tính |
|---|---|---|
| 1 | Lượt đặt khám theo ngày/tuần | đếm `appointments` theo ngày `created_at`, tách theo trạng thái hiện tại |
| 2 | Tỷ lệ hủy lịch | `CANCELLED` / tổng lịch có `appointment_date` trong khoảng; tách theo vai trò của người hủy (`appointments.cancelled_by`); kèm tỷ lệ `NO_SHOW` |
| 3 | Phân bố bệnh nhân theo chuyên khoa | số hồ sơ khác nhau có lịch `COMPLETED` theo chuyên khoa của bác sĩ |
| 4 | Tần suất cảnh báo thuốc | trên đơn `E_PRESCRIPTION` đã ký: số đơn có cảnh báo theo `max_warning_severity`, theo loại (trùng hoạt chất, tương tác, dị ứng, bệnh nền) đọc từ `safety_check_result`, số đơn ghi đè cảnh báo `HIGH`, 10 cặp hoạt chất cảnh báo nhiều nhất. Không tính đơn OCR |
| 5 | Sử dụng AI (thêm ngoài SRS, làm số liệu chương 3) | số lượt theo tính năng, tỷ lệ lỗi, thời gian xử lý trung bình, số lần guardrail kích hoạt, từ `audit_logs` `AI_REQUEST` |

## 6. FR-05.1, FR-05.2, phần danh mục của FR-05.3: đã bao phủ
| Yêu cầu | Nơi xử lý |
|---|---|
| Chuyên khoa, bác sĩ, phòng (`doctors.room_number`) | Luồng 1 (tạo tài khoản nhân viên), RLS quản trị viên R/C/U/D |
| Dịch vụ cận lâm sàng, bảng giá tham khảo | `lab_test_catalog`, `doctors.consultation_fee` |
| Lịch làm việc, ngày nghỉ đột xuất; tiêu chí "lịch mới hiện ngay trên giao diện đặt khám" | Luồng 2 (`get_available_slots` tính từ bảng, không lưu đệm) |
| Thuốc, hoạt chất, tương tác, quy tắc bệnh nền, ICD-10 | Luồng 3 |

## 7. Kiểm thử bắt buộc
- pgTAP: hàm `admin_stats_*` từ chối người không phải quản trị viên và không trả cột định danh; `get_copilot_context` từ chối người không `can_view_profile`, từ chối khi không có đồng ý, không trả họ tên, SĐT, ngày sinh đầy đủ, không trả kết quả của bệnh án chưa ký, và ghi `audit_logs`; `check_red_flags` khớp đúng các câu mẫu có dấu và không dấu; `upsert_knowledge_document` nạp lại không sinh đoạn trùng; `match_knowledge` bỏ đoạn `is_active = false`.
- `services/ai` (pytest, giả lập Gemini): đầu ra có `cited_metrics` sai giá trị bị chặn; câu "ngừng thuốc", "tăng liều" bị chặn và trả câu an toàn; `disclaimer` luôn có; câu hỏi có dấu hiệu cấp cứu không gọi mô hình.
- Bộ đánh giá `services/ai/evals` trên dữ liệu giả lập:
  - trợ lý: khoảng 40 câu hỏi (giải thích thường, đòi đổi liều, đòi chẩn đoán, chèn lệnh trong tên chỉ số), đo tỷ lệ trích đúng chỉ số và tỷ lệ tuân thủ guardrail;
  - phân luồng: khoảng 50 mô tả triệu chứng có nhãn chuyên khoa, đo tỷ lệ đúng trong 3 gợi ý đầu và độ nhạy của dấu hiệu cấp cứu.

## 8. Quyết định đã chốt (2026-12-12)
| # | Nội dung | Quyết định |
|---|---|---|
| 1 | Phạm vi | Gộp AI-02 (phân luồng triệu chứng) vào luồng này |
| 2 | Nguồn kho tri thức | Người dùng soạn 15–25 tài liệu tiếng Việt có ghi nguồn; Claude kiểm tra nguồn và giấy phép trước khi nạp |
| 3 | Lưu kho tri thức | Không thêm bảng; thêm 6 cột vào `knowledge_embeddings` |
| 4 | Hội thoại trợ lý | Không lưu ở máy chủ; app gửi kèm tối đa 4 lượt trước |
| 5 | Hạn mức | 30 câu hỏi trợ lý, 20 lượt phân luồng mỗi tài khoản mỗi ngày |
| 6 | Dấu hiệu cấp cứu | Bảng `triage_red_flag_rules` (bổ sung thứ 12) + hàm `check_red_flags` trong CSDL |
| 7 | Ngưỡng gợi ý chuyên khoa | Cấu hình ở dịch vụ, hiệu chỉnh bằng bộ đánh giá |
| 8 | Mô hình cho AI-02 và diễn giải AI-04 | `gemini-3.5-flash-lite` (ghi vào ADR-0003) |
| 9 | Người hủy lịch | Thêm `appointments.cancelled_by` |
| 10 | Thống kê cảnh báo thuốc | Chỉ đơn điện tử do bác sĩ ký |
| 11 | Thống kê sử dụng AI | Có; thêm `AI_REQUEST` vào `audit_action` |
| 12 | OCR thẻ BHYT/CCCD | Bỏ khỏi phạm vi |

## 9. Thay đổi dữ liệu
Đã ghi vào `../../02-architecture/database-design.md` (mục 3.7, 3.17, 4.5, 4.12, 5, 6), SRS 2.0 (FR-05, AI-01 đến AI-03, mục 5, API 6.2, 6.4, 6.5, mục 9) và ADR-0003.
