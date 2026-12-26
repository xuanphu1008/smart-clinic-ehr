# Luồng 4: Số hóa giấy tờ bằng OCR và nhắc uống thuốc đa thiết bị (AI-01, AI-04 phần B, FR-04)

- **Ngày**: 2026-12-12
- **Trạng thái**: **đã chốt** (người dùng duyệt 2026-12-12, theo mặc định cả 12 câu, kèm 2 ghi chú kỹ thuật); mục 3 đến 8 cập nhật 2026-12-26 theo kế hoạch Phase 7, người dùng duyệt cùng ngày. Phần A (OCR) chưa xây
- **Căn cứ**: SRS 1.7 (AI-01, AI-04 phần B, FR-04, API 6.1, 6.3.1, mục 7), ADR-0002, ADR-0003, luồng 1–3 đã chốt
- **Phạm vi cận lâm sàng**: chỉ định và kết quả xét nghiệm **tại phòng khám** đã chốt ở luồng 3. Luồng này chỉ xử lý **phiếu kết quả từ nơi khác** do bệnh nhân tự quét.

## 1. Tác nhân
| Tác nhân | Việc làm |
|---|---|
| Chủ hồ sơ | Quét đơn thuốc và phiếu xét nghiệm, rà và xác nhận kết quả, bật nhắc thuốc |
| Thành viên liên kết (ví dụ mẹ) | Nhận nhắc liều, xác nhận "Đã uống" / "Bỏ qua" (theo luồng 1) |
| Dịch vụ `services/ai` | Tiền xử lý ảnh, OCR, che định danh, trích xuất có cấu trúc, chuẩn hóa tên thuốc |
| Việc định kỳ `pg_cron` | Đánh dấu liều bị quên, ghi thông báo vào hàng đợi |

## 2. Phần A: số hóa giấy tờ bằng OCR

### A1. Điều kiện
- Người quét là chủ hồ sơ.
- Hồ sơ có sự đồng ý `AI_PROCESSING` còn hiệu lực (`user_consents`); không có thì tắt nút quét, vẫn cho nhập tay.
- Phát triển và demo chỉ dùng ảnh giả lập (ADR-0003).

### A2. Các bước
1. Chọn hồ sơ, loại giấy (`PRESCRIPTION` hoặc `LAB_RESULT`), chụp hoặc chọn tối đa 3 ảnh, hoặc 1 PDF không quá 5 trang.
2. App nén ảnh rồi tải **bản gốc** lên Storage riêng tư, đường dẫn `<profile_id>/ocr/<mã lần quét>/`.
3. App gọi `POST /api/v1/ai/ocr/extract` với đường dẫn tệp, loại giấy, `profile_id` và JWT người dùng.
4. `services/ai` xác thực JWT, gọi hàm CSDL bằng chính JWT đó để kiểm tra quyền với hồ sơ và sự đồng ý, rồi tải tệp từ Storage bằng JWT đó (chính sách Storage được áp dụng; dịch vụ AI không dùng khóa quản trị).
5. Tiền xử lý ảnh: chỉnh nghiêng, khử nhiễu, tăng tương phản.
6. **PaddleOCR chạy cục bộ** (mô hình chữ Latin của PP-OCRv5, có tiếng Việt) để phát hiện và đọc các dòng chữ. Không dùng VietOCR.
7. **Che thông tin định danh trước khi gửi ra ngoài**: tìm các dòng có họ tên, SĐT, số CCCD, địa chỉ, số BHYT (theo nhãn như "Họ tên", "Địa chỉ" và mẫu chữ số), tô đen vùng tương ứng trên ảnh và xóa khỏi văn bản. Cùng lúc so họ tên đọc được với họ tên hồ sơ đang chọn (ngay trong dịch vụ, không gửi đi); khác nhau thì bật cờ `name_mismatch`.
8. Gửi **ảnh đã che và văn bản đã che** tới `gemini-3.8-flash` với Structured Outputs theo schema Pydantic; nhận các trường dữ liệu và độ tin cậy từng trường.
9. **Chuẩn hóa tên thuốc** (API 6.3.1), hai bậc:
    - Bậc 1, trong PostgreSQL: hàm `match_drug_candidates(raw, limit)` chuẩn hóa chuỗi (chữ thường, bỏ dấu), so khớp với `brand_name` + `strength` của `drugs` bằng `pg_trgm` (điểm `similarity` từ 0 đến 1; chỉ mục GiST `gist_trgm_ops` để xếp theo khoảng cách `<->`), trả tối đa 10 ứng viên kèm điểm. Điểm cao nhất ≥ **ngưỡng chấp nhận** (mặc định 0,6, lưu ở cấu hình dịch vụ AI, hiệu chỉnh trên bộ đánh giá) thì nhận ứng viên đó, `match_method = TRGM`.
    - Bậc 2, chỉ khi điểm cao nhất dưới ngưỡng: gửi tên thô (đã che định danh) và danh sách ứng viên cho `gemini-3.5-flash-lite`; mô hình chỉ được chọn một `drug_id` **trong danh sách ứng viên** hoặc trả "không khớp" (Structured Outputs), dịch vụ kiểm lại `drug_id` có trong danh sách, `match_method = LLM`.
    - Không khớp ở cả hai bậc: để trống `drug_id`, giữ `drug_name_raw`, đánh dấu cần rà.
10. Trả về: các trường, độ tin cậy, `requires_manual_review` (có trường độ tin cậy dưới 0,8, hoặc thuốc chưa khớp, hoặc thuốc khớp bằng `LLM`), `name_mismatch`.
11. App hiện ảnh gốc cạnh biểu mẫu đã điền sẵn; người dùng sửa và **xác nhận** (bắt buộc với mọi kết quả, kể cả độ tin cậy cao).
12. Xác nhận:
    - Đơn thuốc: hàm `confirm_ocr_prescription` tạo đơn `OCR_EXTERNAL` ở trạng thái hiệu lực, các dòng thuốc, chạy `check_prescription_safety` (gồm cả đơn còn hiệu lực khác), lưu ảnh chụp kết quả kiểm tra, trả cảnh báo cho người dùng: hiện đầy đủ, không chặn lưu, kèm khuyến cáo hỏi bác sĩ hoặc dược sĩ; hỏi có bật nhắc thuốc không (mặc định bật, ngày bắt đầu mặc định hôm nay), bật thì sinh `medication_logs`.
    - Phiếu xét nghiệm: hàm `confirm_ocr_lab_result` tạo dòng `lab_orders_and_results` nguồn `OCR_UPLOAD`, `COMPLETED`, không gắn bệnh án, có `metrics` và `attachment_path`.
13. Ghi `audit_logs`; dòng thời gian của hồ sơ hiện mục "tài liệu số hóa".

### A3. Khi dịch vụ AI lỗi hoặc hết hạn mức
App mở cùng biểu mẫu để **nhập tay**; ảnh gốc vẫn lưu. Các luồng lõi không phụ thuộc AI (SRS mục 7).

### A4. Thời gian
Mục tiêu OCR dưới 6 giây (SRS mục 7), app hiện trạng thái đang xử lý. Quá 20 giây thì dừng chờ, báo lỗi, đề nghị nhập tay.

## 3. Phần B: sinh lịch uống thuốc
Khi một đơn chuyển sang hiệu lực (bác sĩ ký ở luồng 3, hoặc bệnh nhân xác nhận đơn OCR có bật nhắc), hàm CSDL sinh `medication_logs`:
- Mỗi dòng thuốc × mỗi ngày từ `start_date` đến `start_date + duration_days − 1` × mỗi giờ trong `time_slots` = một dòng `PENDING`, `scheduled_at` tính theo giờ `Asia/Ho_Chi_Minh`.
- Mốc đã qua của ngày đầu dời sang cuối đợt, ngày kết thúc lùi theo, nên số lượt nhắc bằng số thuốc đã cấp (mục 33 của `../../90-decisions-pending.md`, đổi 2026-12-26; trước đó bỏ hẳn các mốc này).
- Đơn bị hủy (luồng 3, đơn thay thế trong 24 giờ): các dòng `PENDING` chưa tới chuyển `CANCELLED`, ghi `notification_outbox` loại `PRESCRIPTION_CHANGED` để máy lên lịch lại.

## 4. Phần B: thiết bị nào nhận nhắc
**Đang chạy (Phase 7, 2026-12-26):** mỗi hồ sơ có công tắc "Nhắc trên máy này" ở màn hình "Lịch uống thuốc", mặc định tắt, chủ hồ sơ và thành viên đều bật được trên máy của mình. Lý do thay quy tắc tự động bên dưới: mẹ mời bố xem hồ sơ của con thì máy mẹ sẽ ngừng nhắc, và phần bù (báo đẩy khi quên uống) chưa có.

**Thiết kế ban đầu, để lại cho lúc có thông báo đẩy:**
Quy tắc (`profile_devices.registered_by` cho biết máy của ai):
| Hồ sơ | Máy nhận nhắc từng liều | Máy nhận cảnh báo quên uống |
|---|---|---|
| Có thành viên liên kết `ACTIVE` (ví dụ mẹ) | máy của thành viên | máy của chủ hồ sơ |
| Không có thành viên (ví dụ con nhỏ) | máy của chủ hồ sơ | không cần |

Như vậy một liều không bị nhắc trùng trên hai máy, còn người quản lý vẫn biết khi người thân quên uống.

## 5. Phần B: lên lịch thông báo cục bộ trên máy
- Nhắc từng liều dùng **thông báo cục bộ** (chạy cả khi mất mạng). Thông báo đẩy chỉ dùng cho thay đổi đơn và cảnh báo quên uống.
- Gộp các liều của cùng một hồ sơ cùng giờ thành một thông báo (ví dụ "08:00 – Mẹ: 3 thuốc").
- Nội dung thông báo không có tên thuốc, vì hiện trên màn hình khóa và đơn có thể đã đổi mà máy chưa biết.
- **iOS chỉ giữ 64 thông báo chờ mỗi app**, nên lên lịch cuốn chiếu: tối đa 60 thông báo sớm nhất trên mọi hồ sơ của máy, lên lại khi mở app, khi app trở lại màn hình, khi nhận thông báo `PRESCRIPTION_CHANGED` (chưa có, chờ thông báo đẩy), và sau mỗi lần xác nhận. 60 chỗ này dùng chung với nhắc lịch khám.
- **Android**: kênh thông báo mức ưu tiên cao; xin quyền báo thức chính xác (từ Android 14 quyền `SCHEDULE_EXACT_ALARM` mặc định bị từ chối), không được cấp thì app hiện lời nhắc rằng thông báo có thể trễ (đo trên Android 14: tới 1 giờ) kèm nút mở trang cấp quyền.
- Mỗi lần lịch đổi, app hủy hết thông báo đang chờ rồi đặt lại theo danh sách mới; không giữ định danh riêng cho từng thông báo.

## 6. Phần B: xác nhận "Đã uống" / "Bỏ qua" (FR-04.3)
- Thông báo có hai nút (notification category).
- Đợt này nút trên thông báo **mở app rồi ghi nhận** trên cả hai hệ. Ghi ở nền khi app Android đã tắt để sau; iOS không làm được khi app đã tắt (theo tài liệu Expo).
- Chỉ xác nhận được các liều tới hết hôm nay, để không bấm nhầm cả tuần.
- Ghi qua hàm `confirm_medication(log_ids, status)`: đặt `TAKEN` hoặc `SKIPPED`, `taken_at`, `confirmed_by`. Bấm nút trên thông báo lúc mất mạng thì câu trả lời được giữ trên máy theo tài khoản đã bật nhắc, kể cả khi app đang tắt, gửi lại khi vào app lúc có mạng; quá 12 giờ hoặc đổi tài khoản thì bỏ. App đang khóa thì chờ mở khóa mới ghi. Ghi ngay trong app lúc mất mạng thì báo lỗi và để người dùng bấm lại.
- **Lũy đẳng**: phản hồi thông báo của Expo có thể đến hai lần (ví dụ lúc khởi động nguội), và hàng đợi ngoại tuyến có thể gửi lại. Hàm chỉ cập nhật bằng một câu `UPDATE ... WHERE` có điều kiện trạng thái:
  - dòng đang `PENDING` → `TAKEN` hoặc `SKIPPED`;
  - ngoại lệ duy nhất: dòng `MISSED` → `TAKEN` khi chưa quá 12 giờ sau `scheduled_at` (xác nhận muộn, mục 7).
  Dòng đã `TAKEN`, `SKIPPED` hoặc `CANCELLED` không đổi. Lần gọi lặp không báo lỗi mà trả trạng thái hiện tại của từng dòng, nên app gọi lại bao nhiêu lần cũng cho cùng kết quả. Tỷ lệ tuân thủ và Broadcast chỉ dựa trên dòng thực sự đổi trạng thái.
- Máy của chủ hồ sơ thấy trạng thái mới qua Broadcast khi app đang mở (kênh theo hồ sơ, chỉ người xem được hồ sơ đăng ký được).

## 7. Phần B: liều bị quên và cảnh báo
- Việc `pg_cron` mỗi 15 phút (chỉ SQL, hàm `mark_missed_doses`): dòng `PENDING` quá 60 phút sau giờ uống chuyển `MISSED`; với mỗi cặp (hồ sơ, `scheduled_at`) vừa chuyển, ghi một dòng `notification_outbox` loại `MEDICATION_MISSED` cho chủ hồ sơ nếu hồ sơ có thành viên liên kết. Vì `PENDING` → `MISSED` chỉ xảy ra một lần, mỗi mốc giờ của một hồ sơ chỉ báo một lần.
- Xác nhận muộn: cho đổi `MISSED` sang `TAKEN` đến 12 giờ sau giờ uống.

## 8. Phần B: tỷ lệ tuân thủ (FR-04.3)
Hàm `get_adherence(profile_id, from, to)`: `TAKEN / (TAKEN + SKIPPED + MISSED)` theo tuần hoặc tháng, không tính `CANCELLED` và các liều chưa tới. Không liều nào được xác nhận thì ghi "Chưa có liều nào được xác nhận", không hiện 0%. Chủ hồ sơ, thành viên liên kết và bác sĩ đang điều trị (`is_treating_doctor`, để tham khảo khi tái khám) xem được.

Tiêu chí SRS ("tạo đơn 3 thuốc khác khung giờ, app lên lịch cục bộ và nhận thông báo đúng giờ theo từng hồ sơ") được kiểm bằng: ký đơn có 3 thuốc → máy nhận nhắc của đúng hồ sơ lên lịch đúng các mốc; máy của hồ sơ khác không nhận.

## 9. Quyết định đã chốt (2026-12-12)
| # | Nội dung | Quyết định |
|---|---|---|
| 1 | Ai được quét | Chủ hồ sơ |
| 2 | Bộ OCR | PaddleOCR chạy cục bộ để che định danh và gợi ý văn bản; bỏ VietOCR |
| 3 | Chuẩn hóa tên thuốc | `pg_trgm` trong PostgreSQL trước; chỉ khi điểm dưới ngưỡng mới gọi `gemini-3.5-flash-lite`, và mô hình chỉ được chọn trong danh sách ứng viên (A2 bước 9) |
| 4 | Giới hạn mỗi lần quét | 3 ảnh, hoặc 1 PDF tối đa 5 trang |
| 5 | Ngưỡng tin cậy cần rà | 0,8; mọi kết quả vẫn phải người dùng xác nhận |
| 6 | Nhắc thuốc cho đơn OCR | Hỏi khi xác nhận, mặc định bật, ngày bắt đầu mặc định hôm nay |
| 7 | Cảnh báo trên đơn OCR | Hiện đầy đủ, không chặn lưu, khuyến cáo hỏi bác sĩ hoặc dược sĩ |
| 8 | Thiết bị nhận nhắc | Theo bảng mục 4; đổi 2026-12-26: người dùng tự bật theo từng hồ sơ trên từng máy (xem đầu mục 4) |
| 9 | Liều bị quên | 60 phút; xác nhận muộn đến 12 giờ |
| 10 | Cảnh báo quên uống | Gửi chủ hồ sơ khi hồ sơ có thành viên liên kết, mỗi mốc giờ tối đa một lần |
| 11 | Số liệu OCR | Lưu `ocr_metadata`, không lưu văn bản thô của mô hình |
| 12 | Múi giờ | Giờ Việt Nam; không xử lý đổi múi giờ (giới hạn phạm vi) |
| – | `confirm_medication` | Lũy đẳng bằng điều kiện trạng thái (mục 6) |

## 10. Kiểm thử bắt buộc
- pgTAP: gọi `confirm_medication` hai lần liên tiếp với cùng dòng cho cùng kết quả và chỉ một lần đổi trạng thái; `match_drug_candidates` trả ứng viên đúng cho tên viết sai chính tả, không dấu; sinh đúng số dòng `medication_logs` (mốc đã qua của ngày đầu dời sang cuối đợt); hủy đơn chuyển các liều chưa tới sang `CANCELLED`; việc định kỳ chuyển `MISSED` đúng 60 phút và chỉ ghi một thông báo mỗi mốc; xác nhận muộn quá 12 giờ bị từ chối; thành viên liên kết xác nhận được, người ngoài không; tỷ lệ tuân thủ đúng công thức; người không có đồng ý `AI_PROCESSING` không gọi được các hàm OCR.
- `services/ai` (pytest): ảnh mẫu có họ tên, SĐT, CCCD giả được che hết trước khi gọi Gemini (kiểm bằng cách giả lập lời gọi Gemini và soát ảnh, văn bản gửi đi); `name_mismatch` bật khi tên khác; đánh giá độ chính xác trích xuất trên bộ ảnh giả lập (`services/ai/evals`).
- App: lên lịch cuốn chiếu không vượt 60 thông báo; đơn mới làm máy lên lịch lại; nút "Đã uống" trên thông báo ghi được, mất mạng thì gửi lại sau.

## 11. Thay đổi dữ liệu
Đã ghi vào `../../02-architecture/database-design.md` (mục 3.3, 3.9, 3.10–3.13, 3.14, 3.16, 4.10) và SRS 1.7 (FR-04, mục 5, API 6.1, 6.3.1).
