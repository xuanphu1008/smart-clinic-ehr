# Luồng 3: Phiên khám, sinh hiệu, chẩn đoán ICD-10, chỉ định và kê đơn (FR-03, AI-04 phần A)

- **Ngày**: 2026-12-12
- **Trạng thái**: **đã chốt** (người dùng duyệt 2026-12-12, theo mặc định cả 12 câu, kèm 2 ghi chú); cập nhật 2026-12-25 theo kế hoạch Phase 6 và mục 24, 31, 32 của `../../90-decisions-pending.md`. Mục 8 và 9 xây ở Phase 6C (2026-12-26)
- **Căn cứ**: SRS 1.6 (FR-03.1 đến FR-03.5, AI-04 phần A, mục 5, mục 7), ADR-0002, luồng 1 và 2 đã chốt
- **Ngoài phạm vi luồng này**: OCR và các tính năng AI (luồng AI), chi tiết sinh và gửi nhắc uống thuốc (luồng 4)
- **Tiêu chí SRS**: bác sĩ hoàn tất một ca từ lúc gọi số đến khi ký đơn; bệnh án, kết quả xét nghiệm, đơn thuốc tự vào hồ sơ sức khỏe điện tử của bệnh nhân.

## 1. Tác nhân
| Tác nhân | Việc làm |
|---|---|
| Bác sĩ của lịch hẹn | Mở phiên, xem EHR, nhập sinh hiệu, khám, chẩn đoán, chỉ định, nhập kết quả, kê đơn, ký |
| Lễ tân | Gọi bệnh nhân quay lại phòng khi có kết quả (`TESTING` sang `IN_CONSULTATION`) |
| Bệnh nhân (chủ, thành viên) | Xem bệnh án, kết quả, đơn thuốc sau khi bác sĩ ký; tải PDF |

Chỉ bác sĩ của lịch hẹn được ghi vào bệnh án của lịch đó, nên không có hai bác sĩ sửa cùng lúc.

## 2. Mở phiên khám
1. Bác sĩ gọi bệnh nhân (`call_patient`, luồng 2): lịch chuyển `IN_CONSULTATION`.
2. Cùng giao dịch đó tạo bệnh án nháp `medical_records` (một bệnh án cho một lịch hẹn) nếu chưa có.
3. Màn hình khám tải tóm tắt EHR qua hàm `get_patient_ehr(profile_id)` (kiểm tra `is_treating_doctor`, ghi `audit_logs`): dị ứng, bệnh nền, thuốc đang dùng, các lần khám gần nhất, kết quả xét nghiệm bất thường gần nhất.

## 3. Sinh hiệu (FR-03.1)
- Bác sĩ nhập: mạch, huyết áp tâm thu và tâm trương, nhiệt độ, nhịp thở, SpO2, cân nặng, chiều cao. Lưu vào `vital_signs` (jsonb, khóa cố định) qua hàm `save_vital_signs`. Không trường nào bắt buộc.
- Hàm chặn giá trị ngoài **ngưỡng hợp lệ** (bắt lỗi gõ nhầm, không phải ngưỡng lâm sàng): mạch 20–250 lần/phút; huyết áp tâm thu 50–300, tâm trương 20–200 mmHg, tâm thu lớn hơn tâm trương; nhiệt độ 30–45 °C; nhịp thở 5–80 lần/phút; SpO2 50–100 %; cân nặng 0,5–300 kg; chiều cao 30–250 cm.
- BMI = cân nặng (kg) / chiều cao (m)²; tính khi đọc, chỉ khi có cả hai, không lưu.

## 4. Khám và chẩn đoán (FR-03.2)
- Ghi triệu chứng cơ năng (bệnh nhân kể) và triệu chứng thực thể (bác sĩ khám) thành hai trường riêng.
- Chẩn đoán chính: một mã ICD-10, phải có `allow_primary_diagnosis = true` (theo cột 24 danh mục của Thông tư 06/2026/TT-BYT). Bệnh kèm theo: nhiều mã. Kèm chẩn đoán dạng chữ.
- Tìm mã: theo tiền tố mã hoặc tên tiếng Việt không dấu (chỉ mục tìm kiếm gần đúng trên `icd10_codes`). Nguồn danh mục: mục 11, quyết định 1.
- Lời dặn, ngày tái khám (không trước ngày khám).
- Bác sĩ ghi thêm dị ứng, bệnh nền vào hồ sơ (nguồn `DOCTOR`); mục ghi nhầm do chính bác sĩ đó xóa mềm được khi còn đang điều trị.

## 5. Chỉ định và kết quả cận lâm sàng (FR-03.3)
1. Bác sĩ chọn dịch vụ trong `lab_test_catalog`; hàm `order_lab_tests` tạo các dòng `lab_orders_and_results` ở `ORDERED` và chuyển lịch sang `TESTING` (luồng 2). Chưa có chỉ định đang chờ thì không chuyển sang `TESTING` được (`NO_PENDING_LAB_ORDER`).
2. Có kết quả: bác sĩ ghi các chỉ số định lượng vào `metrics` theo cấu trúc cố định (mục 12), hoặc tải PDF/ảnh lên Storage (`<profile_id>/labs/...`). Cờ bất thường tính tự động khi giá trị là số và có khoảng tham chiếu.
3. Lễ tân hoặc bác sĩ gọi bệnh nhân quay lại (`TESTING` sang `IN_CONSULTATION`).
4. Bác sĩ hủy (`CANCELLED`) được chỉ định đang ở `ORDERED`, kèm lý do bắt buộc, khi bệnh nhân không thực hiện tại phòng khám; chỉ định đã hủy không chặn việc ký.

## 6. Kê đơn điện tử (FR-03.4)
1. Tìm thuốc trong danh mục: tên thương mại, hoạt chất, hàm lượng, dạng bào chế, đường dùng. Chỉ kê được thuốc có trong danh mục; thuốc mới do quản trị viên thêm trước.
2. Mỗi dòng thuốc: liều mỗi lần (`dose_quantity` và `dose_unit`), số lần mỗi ngày, khung giờ (gợi ý: 1 lần 08:00; 2 lần 08:00, 20:00; 3 lần 08:00, 13:00, 20:00; 4 lần 07:00, 11:00, 17:00, 21:00; 5 lần 06:00, 10:00, 14:00, 18:00, 22:00; 6 lần thêm 02:00; sửa được), liên quan bữa ăn, số ngày dùng, tổng số lượng (tính sẵn = liều × số lần × số ngày, làm tròn lên, sửa được), ghi chú.
3. Mỗi lần thêm, sửa, xóa dòng thuốc, giao diện gọi `check_prescription_safety(appointment_id, drug_ids)` để hiện cảnh báo ngay (chỉ đọc, không ghi).
4. Giới hạn: 20 thuốc mỗi đơn, 1–6 lần mỗi ngày, 1–180 ngày, không lặp cùng một thuốc. Đơn thuốc không bắt buộc; lưu danh sách rỗng thì xóa đơn nháp.

### Kiểm tra an toàn (AI-04 phần A, hàm CSDL)
Phạm vi thuốc đem ra kiểm tra = thuốc trong đơn đang kê + thuốc của các **đơn còn hiệu lực** của hồ sơ (đơn ở trạng thái hiệu lực, ngày kết thúc chưa qua, gồm cả đơn ngoài do bệnh nhân quét và đã xác nhận).
| Bước | Cách kiểm tra | Kết quả |
|---|---|---|
| 1 | Ánh xạ mỗi thuốc sang các hoạt chất qua `drug_ingredients` | |
| 2 | Hai thuốc khác nhau có chung hoạt chất | cảnh báo trùng hoạt chất, mức `MODERATE` |
| 3 | Mỗi cặp hoạt chất tra `drug_interactions` | cảnh báo `HIGH`, `MODERATE`, `LOW` kèm cơ chế, xử trí |
| 4 | Hoạt chất khớp `profile_allergies.ingredient_id` | cảnh báo dị ứng, mức `HIGH` |
| 4a | Hoạt chất cùng nhóm ATC (4 ký tự đầu) với hoạt chất dị ứng | cảnh báo dị ứng cùng nhóm, mức `MODERATE` |
| 4b | Dị ứng hoặc bệnh nền chỉ có mô tả chữ | thông báo "chưa đối chiếu được", không chặn |
| 5 | Hoạt chất (hoặc nhóm ATC) khớp quy tắc với bệnh nền (`profile_conditions.icd10_code`) hoặc chẩn đoán của ca đang khám | cảnh báo theo mức của quy tắc trong `drug_condition_rules` |

Chỉ cảnh báo khi có ít nhất một thuốc của đơn đang kê; hai thuốc cũ tương tác nhau thì không báo. Dị ứng chéo khác nhóm ATC (ví dụ aspirin với ibuprofen) không phát hiện được.

Kết quả gồm danh sách cảnh báo và mức cao nhất. Lưu nháp luôn được; có cảnh báo `HIGH` thì phải nhập lý do ghi đè mới ký được.

## 7. Ký và hoàn tất
Ký là đường duy nhất để hoàn tất ca. Hàm `sign_encounter(appointment_id, override_reason, high_signature)` chạy một giao dịch:
1. Kiểm tra đủ dữ liệu bắt buộc: chẩn đoán chính; không còn chỉ định ở `ORDERED` (mọi chỉ định phải `COMPLETED` hoặc `CANCELLED`).
2. Chạy lại kiểm tra an toàn trên dữ liệu đang lưu (không tin kết quả giao diện gửi lên). Có `HIGH` mà thiếu lý do thì từ chối. Cảnh báo `HIGH` khác với lần bác sĩ xem gần nhất (`high_signature`) thì cũng từ chối, để bác sĩ xem lại.
3. Lưu ảnh chụp kết quả kiểm tra vào đơn (`safety_check_result`, `max_warning_severity`) để truy vết và thống kê tần suất cảnh báo (FR-05.4).
4. Đặt `signed_at` cho bệnh án và đơn; đơn chuyển sang hiệu lực, `start_date` là hôm nay, tính `end_date`.
5. Sinh `medication_logs` cho đơn (chi tiết luồng 4).
6. Lịch hẹn chuyển `COMPLETED`, ghi `completed_at`.
7. Ghi `audit_logs` (`SIGN`) và `notification_outbox` báo bệnh nhân có bệnh án mới.

Sau khi ký, mọi dữ liệu của phiên bị khóa sửa. Bệnh án không sửa được (giới hạn phạm vi, SRS mục 9). Trong 24 giờ sau ký, bác sĩ của ca:
- hủy đơn kèm lý do (`cancel_prescription`), hoặc thay bằng đơn mới trong một giao dịch (`replace_prescription`, `replaces_prescription_id`); các lượt nhắc uống chưa tới của đơn cũ chuyển hủy;
- kê đơn mới khi ca không còn đơn hiệu lực, dù đơn cũ đã hủy hay do quên kê (`prescribe_after_signing`); có đơn đã hủy thì đơn mới trỏ về đơn hủy gần nhất;
- ghi thêm dị ứng vào hồ sơ (`record_doctor_allergy`, chốt 2026-12-26), để lần kiểm tra an toàn của đơn mới biết phản ứng vừa xảy ra. Bệnh nền thì không.

Thay đơn và kê đơn sau ký kiểm tra an toàn như khi ký. Trong 24 giờ đó trang của ca vẫn hiện dị ứng (thêm và xóa mục mình ghi được), bệnh nền và thuốc đang dùng (chỉ xem), nên mỗi lần mở ghi thêm một dòng `READ`; quá hạn thì không đọc nữa.

### Kết thúc ca khi chưa ký
- Bệnh nhân bỏ về khi đang khám hoặc chờ xét nghiệm: bác sĩ của ca chuyển lịch sang `CANCELLED` bằng `cancel_appointment`, bắt buộc có lý do. Bệnh án giữ ở dạng nháp, không sửa được nữa; chỉ định đang chờ bị hủy theo.
- Tài khoản bác sĩ của ca bị khóa: quản trị viên hủy ca, bắt buộc có lý do. Quản trị viên không đọc được bệnh án.
- Người bệnh và lễ tân xem được lý do hủy ở cả hai trường hợp; màn hình nhắc điều này trước khi gửi.

## 8. Xuất phiếu khám và đơn thuốc (FR-03.5)
- Tạo PDF ở tầng ứng dụng (route máy chủ của Next.js) từ dữ liệu đã ký, khi người có quyền yêu cầu; không lưu file PDF (tránh bản sao lệch dữ liệu). Mỗi lần xuất ghi `audit_logs` (`EXPORT`).
- Nội dung: thông tin phòng khám, họ tên và năm sinh bệnh nhân, chẩn đoán, danh sách thuốc và cách dùng, lời dặn, ngày tái khám, bác sĩ, thời điểm ký, mã QR. QR chứa mã đơn và mã xác thực ngẫu nhiên (lưu mã gốc, mỗi đơn một mã cố định, để in lại đơn vẫn ra cùng mã QR; quyết định 2026-12-26); trang tra cứu công khai chỉ hiện tình trạng đơn (hợp lệ, đã hủy, hết hạn), ngày kê, tên bác sĩ, danh sách thuốc, chữ cái đầu họ tên và năm sinh; mỗi lần tra cứu ghi `audit_logs`.
- Ghi rõ trên phiếu: không có chữ ký số CA (SRS mục 9).

## 9. Bệnh nhân xem kết quả
Bệnh án, đơn thuốc và kết quả xét nghiệm hiện trên dòng thời gian của hồ sơ sau khi bác sĩ ký phiên khám.
- Web: `/patient/profiles/<hồ sơ>/history` (thuốc đang dùng, các lần khám) và `/patient/appointments/<lịch hẹn>/result` (chi tiết), vào được từ phiếu khám đã hoàn tất. App: tab Sức khỏe và màn kết quả khám, có mã QR; tệp PDF mở trên web.
- Bệnh nhân thấy cả đơn đã hủy và xét nghiệm đã hủy kèm lý do, nên các biểu mẫu của bác sĩ nhắc "Người bệnh xem được lý do này". Không trả kết quả kiểm tra an toàn thuốc và lý do vẫn kê (quyết định 2026-12-26).
- Mỗi lần mở trang kết quả ghi một dòng nhật ký đọc; trang không tự tải lại.

## 10. Kiểm thử bắt buộc
- pgTAP: chỉ bác sĩ của lịch hẹn ghi được bệnh án; bệnh án đã ký không sửa được; ký thiếu chẩn đoán chính bị từ chối; mã ICD-10 không được làm bệnh chính bị từ chối; sinh hiệu ngoài ngưỡng bị từ chối.
- Kiểm tra an toàn: trùng hoạt chất (hai biệt dược cùng hoạt chất); cặp tương tác `HIGH` chặn ký khi thiếu lý do, ký được khi có lý do; dị ứng khớp hoạt chất; dị ứng chỉ có chữ thì không chặn; quy tắc bệnh nền; thuốc của đơn còn hiệu lực được tính, đơn đã hết hạn không tính.
- Ký sinh đúng số dòng `medication_logs`; lịch hẹn chuyển `COMPLETED`.
- Lễ tân và quản trị viên không đọc được bệnh án, đơn thuốc; bệnh nhân không thấy bệnh án nháp.
- Đầu-cuối: một ca từ gọi số đến ký, dữ liệu xuất hiện trên dòng thời gian của bệnh nhân.

## 11. Quyết định đã chốt (2026-12-12)
| # | Nội dung | Quyết định |
|---|---|---|
| 1 | Danh mục ICD-10 | Nguồn: phụ lục Thông tư 06/2026/TT-BYT. Trích được bảng có cấu trúc thì nạp đầy đủ kèm cờ cột 24 (`allow_primary_diagnosis`); khó bóc tách tự động thì nạp khoảng 300 mã ngoại trú phổ biến, **có cả một số mã bị cấm làm bệnh chính** để kiểm thử. Khóa luận sửa trích dẫn sang Thông tư 06/2026/TT-BYT |
| 2 | Danh mục thuốc | Tự xây khoảng 100 thuốc thông dụng từ danh mục số đăng ký Cục Quản lý Dược công bố, gắn INN và ATC; tương tác lấy từ DDInter (CC BY-NC-SA 4.0, ghi nguồn) |
| 3 | Quy tắc thuốc và bệnh nền | Bảng `drug_condition_rules` (bảng bổ sung thứ 11) |
| 4 | Người nhập kết quả xét nghiệm | Bác sĩ |
| 5 | Ký khi còn chỉ định chờ | Không; bác sĩ nhập kết quả hoặc hủy chỉ định (`CANCELLED`, lý do bắt buộc) khi bệnh nhân không thực hiện tại phòng khám |
| 6 | Bệnh nhân thấy kết quả | Sau khi bác sĩ ký phiên khám |
| 7 | Sửa sau khi ký | Bệnh án không sửa; đơn thuốc hủy và kê thay thế trong 24 giờ; ca không còn đơn hiệu lực thì kê được đơn mới cũng trong 24 giờ (bổ sung 2026-12-25) |
| 8 | QR trên phiếu | Mã đơn + mã xác thực (lưu mã gốc, đổi 2026-12-26); trang tra cứu chỉ hiện thông tin tối thiểu, ghi nhật ký |
| 9 | Liều dùng | `dose_quantity` + `dose_unit`; giữ `dosage_per_time` cho đơn OCR |
| 10 | Khung giờ gợi ý | Theo số lần mỗi ngày (mục 6), sửa được |
| 11 | Ngưỡng hợp lệ sinh hiệu | Như mục 3; không trường nào bắt buộc |
| 12 | Thuốc ngoài danh mục | Không kê được trong đơn điện tử |

## 12. Thay đổi dữ liệu
Đã ghi vào `../../02-architecture/database-design.md` (mục 3.8, 3.9, 3.11, 3.14, 3.15, 4.8, 4.11).
