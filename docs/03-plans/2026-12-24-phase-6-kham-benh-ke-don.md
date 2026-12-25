# Kế hoạch: Phase 6 – Khám bệnh, chỉ định, kê đơn, ký bệnh án (6A tầng dữ liệu, 6B màn hình bác sĩ)

- **Ngày**: 2026-12-24
- **Trạng thái**: đã duyệt (2026-12-24). Duyệt 1 đạt (2026-12-24). **6A xong, Duyệt 2 đạt, đã gộp vào `main`, đã push (2026-12-25)**. 6B trên nhánh `feat/phase-6b-kham-benh-giao-dien`: xong Bước B2 đến B6 (2026-12-25); Duyệt 3 đạt khi người dùng cho làm B3 (2026-12-25). Mục 31, 32 đã chốt (2026-12-25). Duyệt 4: đã rà soát toàn nhánh và sửa xong (2026-12-25), người dùng duyệt gộp. **6B đã gộp vào `main` (2026-12-26), chưa push**
- **Liên quan**: SRS 2.5 (FR-03.1 đến FR-03.4, AI-04 phần A), `docs/01-requirements/flows/03-kham-benh-ke-don.md`, luồng 2 mục 4, luồng 4 mục 3, `docs/02-architecture/database-design.md` mục 3.8 đến 3.16, 4.8, 4.9, 4.11, 5; ADR-0002; `docs/90-decisions-pending.md` mục 14, 24
- **Nhánh khi làm**: `feat/phase-6a-kham-benh-du-lieu`, rồi `feat/phase-6b-kham-benh-giao-dien`, cắt từ `main`

## Context
Hiện bác sĩ gọi được bệnh nhân vào khám và bấm "Hoàn tất", nhưng không ghi được gì: chưa có bệnh án, xét nghiệm hay đơn thuốc. Phase này lấp phần đó, là phần lõi của đồ án.

## Mục tiêu
Bác sĩ đi hết một ca trên web: gọi số, xem tóm tắt sức khỏe, nhập sinh hiệu và chẩn đoán, chỉ định và nhập kết quả xét nghiệm, kê đơn có cảnh báo, rồi ký. Ký xong thì dữ liệu bị khóa, lịch hẹn hoàn tất, lịch uống thuốc được sinh.

**Đạt khi**: mọi kiểm thử bắt buộc ở luồng 3 mục 10 đạt, trừ hai ý thuộc 6C (dòng thời gian của bệnh nhân, PDF).

## Đã chốt với người dùng (2026-12-24)
| # | Quyết định |
|---|---|
| Q1 | Chia ba đợt: **6A** dữ liệu, **6B** màn hình bác sĩ, **6C** đầu ra cho bệnh nhân. Kế hoạch này gồm 6A và 6B; 6C có kế hoạch riêng |
| Q2 | Chưa có tệp ICD-10 thì dùng khoảng 30 mã tạm trong `supabase/seed.sql`, chỉ nạp trên máy |
| Q3 | 6A nạp khoảng 30 thuốc đủ để thử mọi loại cảnh báo; đủ 100 thuốc là bước riêng có duyệt |
| Q4 | Mỗi dịch vụ xét nghiệm có mẫu chỉ số sẵn (đơn vị, khoảng tham chiếu); bác sĩ điền giá trị, sửa được khoảng tham chiếu |
| Q5 | Thêm cảnh báo dị ứng cùng nhóm ATC (4 ký tự đầu), mức `MODERATE`, không chặn ký |
| Q6 | Mục dị ứng, bệnh nền ghi nhầm: chính bác sĩ đã ghi xóa mềm được khi còn là bác sĩ đang điều trị |
| Q7 | Bệnh nhân bỏ về giữa chừng: bác sĩ của lịch chuyển `IN_CONSULTATION`/`TESTING` sang `CANCELLED`, bắt buộc lý do |
| Q8 | Mục 24: bỏ `complete_appointment` và nút "Hoàn tất"; ký là đường hoàn tất duy nhất |

## Đối chiếu đặc tả với mã hiện có
| Đặc tả cần | Mã hiện có | Việc phải làm |
|---|---|---|
| `call_patient` tạo bệnh án nháp | Chỉ đổi trạng thái | Định nghĩa lại hàm |
| Chỉ hoàn tất khi đã ký | `complete_appointment` không kiểm gì | Bỏ, ở cuối 6B để web không gãy giữa hai đợt |
| Chuyển xét nghiệm khi có chỉ định | `send_to_testing` không kiểm gì | Đòi có chỉ định đang chờ, cũng ở cuối 6B |
| Mã bệnh chính, cờ cấm | `icd10_codes`, `search_icd10_codes` đã có, bảng rỗng | Dùng lại; nạp mã tạm |
| Bác sĩ đọc dị ứng, bệnh nền | `get_profile_health` đã mở cho bác sĩ đang điều trị | Dùng lại phần thân |
| Bác sĩ ghi dị ứng, bệnh nền nguồn `DOCTOR` | Chưa có hàm | Thêm hàm ghi và xóa mềm |
| Hoạt chất | 34 dòng, chưa có bảng thuốc | Thêm 4 bảng thuốc và dữ liệu |
| Tải tệp kết quả | Chưa có bucket, chưa có chính sách Storage | Thêm `medical-files` |
| Báo bệnh nhân có bệnh án mới | Trigger `appointments_notify` đã ghi hàng đợi khi sang `COMPLETED` | Dùng luôn, không ghi dòng thứ hai |

**Hai chỗ đặc tả tự lệch nhau, kế hoạch chọn:**
- SRS AI-04 nói *từ chối lưu đơn* khi có cảnh báo `HIGH` thiếu lý do; luồng 3 (chốt sau) nói *không ký được*. Theo luồng 3: lưu nháp được, ký thì chặn. Sửa câu SRS cho khớp.
- Ma trận RLS cho đọc thẳng bệnh án, nhưng mục 4.5 đòi mọi lần đọc dữ liệu lâm sàng có nhật ký. Chọn **chỉ đọc qua hàm**, như dữ liệu sức khỏe từ Phase 2: các bảng lâm sàng bật RLS, không có chính sách, không cấp quyền trực tiếp.

## Quyết định của kế hoạch (duyệt cùng kế hoạch)
| # | Quyết định | Lý do |
|---|---|---|
| K1 | Trùng hoạt chất: mức `MODERATE` | Đặc tả không ghi mức. Kê tiếp thuốc cũ là chuyện thường, chặn ký mỗi lần sẽ làm bác sĩ quen bỏ qua cảnh báo |
| K2 | Chỉ cảnh báo cặp có ít nhất một thuốc của đơn đang kê | Hai thuốc cũ tương tác nhau không phải do đơn này |
| K3 | Bệnh nền chỉ có chữ, không có mã: báo "chưa đối chiếu được", không chặn | Giống dị ứng chỉ có chữ. Hiện mọi bệnh nền đều là chữ vì chưa có ICD-10 |
| K4 | Đơn thuốc không bắt buộc; lưu danh sách rỗng thì xóa đơn nháp | Có ca khám không cần thuốc |
| K5 | Giới hạn: 20 thuốc mỗi đơn, 1–6 lần/ngày, 1–180 ngày; không lặp cùng một thuốc | Bắt lỗi gõ nhầm và chặn số dòng lịch uống |
| K6 | Thay đơn là một hàm `replace_prescription` (hủy, kê mới, kiểm tra, hiệu lực trong một giao dịch) | Tách hai bước thì có lúc bệnh nhân không có đơn nào. Hạn 24 giờ tính từ lúc ký bệnh án |
| K7 | Tệp kết quả: PDF, JPG, PNG, tối đa 10 MB, mỗi chỉ định một tệp | Luồng 3 không ghi giới hạn |
| K8 | Không thêm thư viện nào ở 6A và 6B | Ô tìm mã bệnh và thuốc dựng từ thành phần đã có |

## Ngoài phạm vi
- **6C, kế hoạch riêng**: PDF và mã QR, trang tra cứu đơn, dòng thời gian và màn đơn thuốc, xét nghiệm của bệnh nhân (web, app), "thuốc đang dùng" trong liên kết chia sẻ, sửa `/privacy`. Tới lúc đó bệnh nhân chưa xem được bệnh án.
  - Vướng cần chốt ở 6C: thiết kế chỉ lưu bản băm mã xác thực của QR, nhưng PDF tạo lại mỗi lần xuất nên cần mã gốc. 6A chưa tạo cột này.
- **Phase nhắc thuốc**: xác nhận đã uống, đánh dấu quên, tỷ lệ tuân thủ, gửi thông báo đẩy. 6A chỉ sinh `medication_logs`.
- Đơn OCR, `match_drug_candidates`, diễn giải cảnh báo bằng AI.
- Màn quản trị danh mục thuốc và xét nghiệm: quyền ghi của quản trị viên có sẵn trong RLS, chưa có trang.
- Dị ứng chéo khác nhóm ATC (aspirin với ibuprofen): ghi là giới hạn.

## Ràng buộc khi làm
- Theo "Ràng buộc chung" của kế hoạch Phase 4: không comment, hàm `security definer` với `search_path = ''`, thu quyền rồi cấp lại, lỗi `P0001` với mã viết hoa, không sửa migration cũ, kiểm giá trị trong hàm trước khi ghi.
- Viết pgTAP hỏng trước, rồi migration. Mỗi bước một commit.
- Thứ tự khóa thống nhất: lịch hẹn, bệnh án, rồi khóa tư vấn theo hồ sơ.
- **Thứ tự với kế hoạch giao diện web** (`2026-12-24-dua-ngon-ngu-thiet-ke-sang-web.md`, duyệt cùng ngày ở phiên khác): 6A không chạm màn hình nên làm được ngay. Từ B2 thì chờ kế hoạch đó gộp vào `main`, vì cả hai cùng sửa `(doctor)/doctor/page.tsx` và trang khám cần dùng khung mới. Không làm hai việc cùng lúc trong một thư mục.
- Ở `/doctor` tránh chữ "Bệnh nhân" đứng riêng: `doctor-queue.spec.ts` kiểm chữ này không hiện.

## Các bước – 6A: tầng dữ liệu

### Bước A1. Bệnh án, sinh hiệu, chẩn đoán (xong 2026-12-24)
**Tệp**: migration `medical_records`; `supabase/tests/21_medical_records_test.sql`.
- Bảng `medical_records` theo mục 3.8. Trigger chặn sửa, xóa khi đã có `signed_at`.
- `private.lock_open_encounter(appointment_id)`: khóa dòng, kiểm bác sĩ của lịch (`NOT_TREATING_DOCTOR`), trạng thái `IN_CONSULTATION` hoặc `TESTING` (`ENCOUNTER_NOT_OPEN`), chưa ký (`RECORD_SIGNED`). Mọi hàm ghi của phase gọi hàm này.
- Định nghĩa lại `call_patient` để tạo bệnh án nháp nếu chưa có, kể cả khi lễ tân gọi. Migration tạo nháp cho lịch đang khám dở.
- `save_vital_signs` (khóa cố định, ngưỡng ở luồng 3 mục 3, tâm thu lớn hơn tâm trương), `save_diagnosis` (mã tồn tại, còn dùng, được làm bệnh chính; ngày tái khám không trước ngày khám).
- `record_doctor_allergy`, `record_doctor_condition`, `delete_doctor_health_entry` (Q6).
- `cancel_appointment` thêm nhánh bác sĩ, `transition_appointment` thêm hai cạnh sang `CANCELLED` (Q7).
- `get_encounter(appointment_id)` cho bác sĩ lập bệnh án, ghi `READ`.

**Kiểm**: bác sĩ khác, lễ tân, quản trị viên, bệnh nhân đều không đọc, không ghi được; từng ngưỡng sinh hiệu ở hai biên; mã cấm làm bệnh chính bị từ chối; bỏ về có lý do thì hủy, thiếu lý do thì không; `16_appointments_rpc_test.sql` vẫn đạt.

### Bước A2. Chỉ định và kết quả xét nghiệm (xong 2026-12-24)
**Tệp**: migration `lab_orders`; `supabase/tests/22_lab_orders_test.sql`.
- `lab_test_catalog`: thay `unit`, `reference_range` bằng `metrics_template` (mảng `{code, name, unit, ref_low, ref_high}`). Nạp khoảng 12 dịch vụ thường gặp, giá giả lập.
- `lab_orders_and_results` theo mục 3.9.
- `order_lab_tests` (tạo dòng `ORDERED` và chuyển sang `TESTING` trong một giao dịch), `record_lab_result` (nhập lại được tới khi ký), `cancel_lab_order` (bắt buộc lý do). Cờ thấp, cao do CSDL tính, bỏ qua cờ gửi lên.
- Bác sĩ kết thúc ca giữa chừng thì chỉ định `ORDERED` chuyển `CANCELLED` cùng lý do.
- Bucket riêng tư `medical-files`, đường dẫn `<profile_id>/labs/<mã chỉ định>/`. Bác sĩ của ca được tải lên và đọc. **Chưa mở cho bệnh nhân**: luật "xem được hồ sơ thì đọc được tệp" trong thiết kế sẽ lộ kết quả trước khi ký; 6C mở kèm điều kiện đã ký.

**Kiểm**: cờ khi chỉ có một đầu khoảng tham chiếu, khi giá trị là chữ; bác sĩ khác không tải tệp vào được; đường dẫn sai dạng bị từ chối, không gây lỗi hệ thống.

### Bước A3. Danh mục thuốc và 30 thuốc đầu (xong 2026-12-24)
**Tệp**: migration `drug_catalog`, `drug_catalog_data`; `supabase/tests/23_drug_catalog_test.sql`; sửa số đếm 34 hoạt chất trong `08_catalog_test.sql`.
- `drugs`, `drug_ingredients`, `drug_interactions`, `drug_condition_rules`; RLS theo khuôn `active_ingredients`.
- `search_drugs(query, limit)`: tìm theo tên thương mại hoặc hoạt chất, không dấu, dùng lại `private.normalize_search` và khuôn `search_icd10_codes`.
- Khoảng 30 thuốc, gồm thuốc nhiều hoạt chất, hai biệt dược cùng hoạt chất, cặp tương tác ở cả ba mức, quy tắc với bệnh nền (NSAID với `K25`). Mỗi dòng tương tác ghi nguồn.
- Kiểm tệp CSV của DDInter: có cột cơ chế, xử trí không, và có thiếu cặp thuốc tim mạch, kháng sinh, thần kinh không. Ghi kết quả vào kế hoạch; tải tệp thì hỏi người dùng trước.

**Kiểm**: tìm có dấu, không dấu, theo hoạt chất; thuốc ngừng dùng không hiện; chỉ quản trị viên ghi được.

**Kết quả kiểm DDInter 2.0 (2026-12-24)**
- Trang tải chỉ có tệp của nhóm ATC A, B, D, H, L, P, R, V. Thiếu C (tim mạch), J (kháng sinh), M, N (thần kinh), G, S. Vì vậy không tải tệp nào.
- Trang kiểm tra tương tác trên web có đủ mức độ, cơ chế, xử trí và mã của từng cặp, kể cả các nhóm thiếu ở trên. Đã tra mọi cặp của 32 hoạt chất: 23 Major, 124 Moderate, 30 Minor, 235 Unknown, 84 cặp không có. 177 cặp có mức độ được nạp; đã đối chiếu lại tên, mức độ và mã với trang nguồn, khớp cả 177.
- Cặp "Unknown" hoặc không có thì không nạp. Ở 6B, giao diện phải nói "chưa có dữ liệu", không được hiện là an toàn.
- Quy tắc bệnh nền cũng lấy từ DDInter (phần thuốc với bệnh). Domperidone và gliclazide không có trong DDInter nên không đưa vào.

**Khác kế hoạch**: 32 thuốc thay vì 30; chưa tạo chỉ mục GiST trên tên thuốc vì chỉ `match_drug_candidates` (phase OCR) cần, 32 dòng thì tìm không cần chỉ mục.

> **DỪNG – Duyệt 1** (danh sách: `../01-requirements/danh-muc-thuoc-xet-nghiem.md`): người dùng rà danh sách 30 thuốc, cặp tương tác và 12 dịch vụ xét nghiệm trước khi dựng đơn thuốc lên trên.

### Bước A4. Đơn thuốc nháp và kiểm tra an toàn
**Tệp**: migration `prescriptions`; `supabase/tests/24_prescriptions_test.sql`.
- `prescriptions`, `prescription_items`, `medication_logs` theo mục 3.14 đến 3.16 (chưa có `verify_token_hash`).
- `private.evaluate_prescription_safety`: các bước 1 đến 5 của luồng 3, thêm Q5, K1 đến K3. Trả danh sách cảnh báo có cấu trúc và mức cao nhất.
- `check_prescription_safety` (chỉ đọc, bác sĩ đang điều trị) và `save_prescription_draft` (thay toàn bộ dòng thuốc, tính sẵn tổng số lượng) dùng chung hàm trên.

**Kiểm**: đủ các ca an toàn ở luồng 3 mục 10; dị ứng ampicillin với amoxicillin ra `MODERATE`; đơn hết hạn không tính; thời gian kiểm tra dưới 800 ms (SRS mục 7).

### Bước A5. Ký, hủy đơn, thay đơn, tóm tắt sức khỏe
**Tệp**: migration `sign_encounter`; `supabase/tests/25_sign_encounter_test.sql`; `scripts/concurrent-booking.mjs` hoặc kịch bản cạnh nó; `supabase/seed.sql`; bật `db.seed` trong `supabase/config.jsonc`; `packages/shared/src/database.types.ts` (sinh lại).
- `sign_encounter(appointment_id, override_reason)` theo đúng 7 bước ở luồng 3 mục 7. Khóa theo hồ sơ rồi mới kiểm an toàn, để hai bác sĩ ký cùng lúc cho một bệnh nhân không bỏ sót tương tác. Thuốc đã ngừng dùng thì từ chối.
- `private.generate_medication_logs` theo luồng 4 mục 3.
- `cancel_prescription`, `replace_prescription` (K6); liều chưa tới chuyển `CANCELLED`, ghi hàng đợi loại mới `PRESCRIPTION_CHANGED`.
- `get_patient_ehr(profile_id)`: dữ liệu sức khỏe, thuốc đang dùng, 5 lần khám gần nhất, chỉ số bất thường gần nhất; một dòng `READ` mỗi lần gọi.
- `seed.sql`: khoảng 30 mã ICD-10 tạm. Đầu các tệp pgTAP `08`, `10`, `11` xóa bảng mã trong giao dịch thử, để không phụ thuộc mã nạp sẵn.

**Kiểm**: thiếu chẩn đoán chính, còn chỉ định chờ, có `HIGH` thiếu lý do đều bị từ chối và **không đổi dòng nào**; ký hai lần thì lần sau bị từ chối; đúng số dòng `medication_logs`, bỏ mốc đã qua của ngày đầu; sau ký không hàm nào sửa được; quá 24 giờ không hủy được đơn; hai kết nối thật ký đơn xung đột cùng lúc thì lần sau thấy đơn của lần trước.

**Khác kế hoạch khi làm 6A** (sau rà soát toàn nhánh, 2026-12-25)
- Chẩn đoán chính và kèm của ca đang khám cũng được đối chiếu với thuốc như bệnh nền. Đặc tả chỉ ghi bệnh nền trong hồ sơ, nên ca chẩn đoán loét dạ dày mà kê ibuprofen trước đó không có cảnh báo. Chẩn đoán của lần khám trước không tính.
- `check_prescription_safety` nhận `appointment_id` thay cho `profile_id`, và trả thêm `high_signature`. `sign_encounter`, `replace_prescription` nhận lại giá trị này: danh sách cảnh báo `HIGH` đã đổi kể từ lúc bác sĩ xem thì trả `SAFETY_WARNINGS_CHANGED`. **6B phải gửi giá trị của lần kiểm mới nhất và tải lại cảnh báo khi gặp lỗi này.**
- Thuốc chưa khai hoạt chất ra thông báo `DRUG_WITHOUT_INGREDIENTS`, không im lặng.
- Lần xem cảnh báo (`check_prescription_safety`) không ghi nhật ký `READ`, đúng luồng 3 mục 6 "chỉ đọc, không ghi"; lần mở ca khám trước đó đã có dòng `READ`.
- Thêm migration `locked_staff_guard` (mục 29, 30 cũ của `../90-decisions-pending.md`).
- Giới hạn đã biết: dị ứng aspirin cùng nhóm ATC `N02B` với paracetamol nên có cảnh báo `MODERATE` dù lâm sàng ít ý nghĩa; thuốc đã uống xong vẫn được tính khi đơn của nó còn thuốc khác chưa hết ngày; ca bị hủy giữa chừng giữ nguyên đơn nháp.
- Mục 31, 32 của `../90-decisions-pending.md` phải chốt trước Bước B5.

> **DỪNG – Duyệt 2, hết 6A**: chạy đủ bộ kiểm tra, rà soát toàn nhánh bằng Opus. Web chưa đổi hành vi. Người dùng duyệt gộp.

## Các bước – 6B: màn hình bác sĩ

### Bước B1. Lớp truy cập dữ liệu
**Tệp**: `packages/shared/src/encounters.ts`, `prescriptions.ts` (mới); `errors.ts`, `labels.ts`, `index.ts`.
Hàm bọc RPC, schema zod, câu lỗi tiếng Việt cho mọi mã lỗi mới, nhãn mức cảnh báo và trạng thái. **Kiểm**: `typecheck`; đối chiếu danh sách mã lỗi trong migration với `errors.ts`.

**Khác kế hoạch (2026-12-25)**: mới làm phần Bước B2 dùng tới (`encounters.ts`, mã lỗi của sinh hiệu, chẩn đoán, dị ứng, bệnh nền). Hàm bọc và mã lỗi của xét nghiệm làm cùng B3, của đơn thuốc cùng B4, của ký và thay đơn cùng B5, để không có mã chưa ai gọi.

### Bước B2. Trang khám: tóm tắt, sinh hiệu, chẩn đoán (xong 2026-12-25)
**Tệp**: `apps/web/src/app/(doctor)/doctor/encounters/[appointmentId]/` (trang, action, biểu mẫu); `apps/web/src/components/search-picker.tsx`; `doctor/page.tsx`.
- Một trang cuộn dọc, tóm tắt sức khỏe ở đầu, **dị ứng nổi nhất**. Mỗi phần lưu riêng.
- "Gọi vào khám" xong thì mở trang khám. `/doctor` có thêm mục "Ca chưa ký của ngày trước", vì hàng đợi chỉ hiện hôm nay nên ca quên ký sẽ mất dấu.
- Ô tìm dùng chung cho mã bệnh và thuốc, bấm được bằng bàn phím; mã cấm làm bệnh chính hiện nhưng không chọn được cho ô bệnh chính.
- Trang khám **không** tự tải lại mỗi 5 giây: vừa mất chữ đang gõ, vừa ghi nhật ký đọc liên tục.

**Ghi chú khi làm B2**
- Mỗi lần mở trang khám ghi hai dòng `READ` (bệnh án, tóm tắt hồ sơ). Lưu sinh hiệu, chẩn đoán không ghi thêm; ghi hoặc xóa dị ứng, bệnh nền thì tải lại trang nên ghi thêm hai dòng.
- Bác sĩ ghi thêm và xóa mục mình ghi nhầm (Q6) ngay trên trang khám; bệnh nền chọn theo mã để kê đơn đối chiếu được.
- Tìm mã bệnh đi bằng Server Action (POST), không đưa chữ đang tìm lên đường dẫn.
- Ca đã đóng chỉ hiện câu báo; bản chỉ đọc của ca đã ký làm ở B5. Cho tới B5, "Ca chưa ký của ngày trước" mở và sửa được nhưng chưa có cách kết thúc.
- `tests/e2e/encounter.spec.ts` viết từ bước này, B6 bổ sung phần còn lại.

> **DỪNG – Duyệt 3**: người dùng xem bố cục trang khám trên máy trước khi làm xét nghiệm và kê đơn.

### Bước B3. Chỉ định và kết quả (xong 2026-12-25)
**Tệp**: `encounters/[appointmentId]/lab-*.tsx`, action tương ứng; `apps/web/next.config.ts` (giới hạn dung lượng tải lên).
Chọn dịch vụ, bấm một lần là gửi chỉ định và chuyển xét nghiệm; điền kết quả theo mẫu; tải tệp; hủy có lý do; mở tệp qua liên kết 15 phút.

**Ghi chú khi làm B3**
- Mở tệp đi qua `encounters/[appointmentId]/labs/[orderId]/route.ts`: kiểm quyền bằng `get_encounter` (nên mỗi lần mở ghi một dòng `READ`), rồi mới ký liên kết 15 phút. Liên kết không nằm sẵn trong trang.
- Giới hạn thân yêu cầu ở `next.config.ts` đặt 11 MB (tệp 10 MB cộng phần bao), cho cả Server Action lẫn proxy; proxy vượt giới hạn thì cắt cụt tệp chứ không báo lỗi. Giới hạn này áp dụng cho mọi Server Action.
- Khoảng tham chiếu điền sẵn theo mẫu, sửa được theo từng kết quả. Sửa kết quả giữ nguyên thời điểm có kết quả và tệp đang có, trừ khi bác sĩ gỡ hoặc thay tệp.
- Giá trị là chữ ở chỉ số có khoảng tham chiếu (ví dụ ">400") vẫn lưu được, trang ghi rõ là chưa so được.
- Gỡ hay thay tệp chỉ bỏ đường dẫn trong kết quả; tệp cũ còn trong kho, vì chưa có quyền xóa.

### Bước B4. Kê đơn (xong 2026-12-25)
**Tệp**: `encounters/[appointmentId]/prescription-*.tsx`, action tương ứng.
Thêm, sửa, xóa dòng thuốc; gợi ý giờ uống theo số lần; tổng số lượng tính sẵn, sửa được; cảnh báo hiện lại sau mỗi thay đổi, `HIGH` nổi bật bằng chữ và biểu tượng, không chỉ bằng màu.

**Ghi chú khi làm B4**
- Cảnh báo kiểm lại khi danh sách thuốc đổi, khi ghi hoặc xóa dị ứng, bệnh nền, và khi lưu chẩn đoán (chẩn đoán của ca cũng được đối chiếu với thuốc). Kiểm không được thì nói rõ "không có nghĩa là đơn an toàn" và có nút kiểm lại.
- Liều, số lần, số ngày của thuốc mới để trống, bác sĩ phải nhập. Đặc tả chỉ có giờ gợi ý cho 1 đến 4 lần; 5 và 6 lần kế hoạch này tự chọn: 06, 10, 14, 18, 22 giờ, và thêm 02 giờ cho 6 lần. Người dùng có thể đổi ở `SUGGESTED_TIME_SLOTS`.
- Tổng số lượng tự tính theo liều; sửa tay thì giữ số đã sửa và hiện "Tính sẵn" bên cạnh nếu hai số khác nhau.
- Thuốc trong đơn nháp mà danh mục đã ngừng dùng: ghi rõ, không đem kiểm an toàn, phải bỏ mới lưu được.
- `high_signature` chưa đọc ở giao diện; B5 dùng tới thì thêm. Lưu nháp không ghi thêm dòng `READ`.

### Bước B5. Ký, kết thúc giữa chừng, thay đơn, đóng đường cũ (xong 2026-12-25)
**Tệp**: `encounters/[appointmentId]/sign-*.tsx`; `doctor/queue-actions.tsx`, `doctor/actions.ts`; `packages/shared/src/appointments.ts`; migration `encounter_gate`; `16_appointments_rpc_test.sql`.
- Hộp xác nhận ký nêu rõ "ký rồi không sửa được" và những gì còn thiếu. Có `HIGH` thì có ô lý do ghi đè.
- Nút "Bệnh nhân bỏ về" kèm ô lý do bắt buộc (dùng lại `ConfirmDialog`), chuyển lịch sang đã hủy.
- Trang đã ký chỉ đọc, có nút hủy đơn và thay đơn trong 24 giờ.
- Migration `encounter_gate`: xóa `complete_appointment`, `send_to_testing` đòi có chỉ định đang chờ (`NO_PENDING_LAB_ORDER`). Xóa nút, action, hàm bọc và test cũ cùng lúc.

**Ghi chú khi làm B5**
- `encounter_gate` làm thêm hai việc theo mục 31, 32: hàm `prescribe_after_signing` (cùng khóa và cùng cửa sổ 24 giờ như `replace_prescription`), và cho quản trị viên hủy ca đang khám khi tài khoản bác sĩ của ca đã bị khóa. Mục "Ca khám dở của bác sĩ đã bị khóa" nằm ở `/admin/doctors`, chỉ hiện khi có ca như vậy.
- Ký dùng dữ liệu đã lưu, nên còn biểu mẫu chưa lưu thì nút ký bị khóa và trang nêu tên các nút phải bấm. Hộp ký tự đọc lại bệnh án (thêm một dòng `READ`) và kiểm lại cảnh báo; cảnh báo đổi giữa chừng thì hiện lại để xem, lý do đã gõ vẫn giữ.
- Trang khám có nút "Gọi lại vào khám" khi đang xét nghiệm, vì ca của ngày trước không có nút này ở hàng đợi.
- Hàng đợi vẫn giữ nút "Chuyển xét nghiệm"; chưa có chỉ định đang chờ thì báo lỗi.
- Kê lại sau khi hủy bắt đầu từ đơn trống, không điền sẵn đơn đã hủy.
- Hệ thống mới ghi thông báo vào `notification_outbox`, chưa có phần gửi. Màn hình hủy và thay đơn nhắc bác sĩ báo trực tiếp cho người bệnh; làm xong phần gửi thì sửa câu này.

### Bước B6. Kiểm thử đầu-cuối và tài liệu (xong 2026-12-25)
**Tệp**: `tests/e2e/encounter.spec.ts` (mới), `doctor-queue.spec.ts`; tài liệu dưới đây.
- Kịch bản: ca đủ bước từ gọi số tới ký; cặp `HIGH` thiếu lý do rồi có lý do; xét nghiệm và quay lại; bỏ về giữa chừng; thay đơn; bác sĩ khác gõ thẳng đường dẫn.
- Tài liệu: SRS 2.5, luồng 1 mục 3, luồng 2 mục 4, luồng 3, `database-design.md`, `repository-structure.md`, `05-testing/README.md`, `90-decisions-pending.md` (đóng mục 24, cập nhật 14), `PROGRESS.md`, `CLAUDE.md`.

**Kết quả kiểm từ CSDL sạch (2026-12-25)**: pgTAP 26 tệp, 1771 test; `test:concurrency`; `lint`, `typecheck`, `check:theme`, `check:functions`, build web, test app di động (40), `expo-doctor` (20/20) đều đạt. Playwright 193 test: lượt chạy song song đạt 186, hỏng 3 và bỏ qua 4 vì các tệp cùng đặt lại mật khẩu của tài khoản nhân viên dùng chung; chạy lại ba tệp đó với `--workers=1` trên CSDL sạch thì đạt cả 28.

> **DỪNG – Duyệt 4, hết 6B**: rà soát toàn nhánh bằng Opus, người dùng đi thử một ca trên máy, duyệt gộp. Sau đó lập kế hoạch 6C.

**Kết quả rà soát toàn nhánh (Opus, 2026-12-25, `47de712..ab71ee3`)**: không có lỗi nghiêm trọng; phân quyền, migration và phần ký không thấy lỗi. Có 3 điểm quan trọng, đã tái hiện trên web thật bằng test tạm (đã xóa). Người dùng cho sửa; **đã sửa hết (2026-12-25), trừ N3** chờ chốt ở mục 36.

| # | Điểm | Cách sửa đề xuất |
|---|---|---|
| Q1 | Kê đơn, thay đơn sau khi ký làm trên trang không có dị ứng, bệnh nền, thuốc đang dùng. Người bệnh dị ứng nặng aspirin, kê Brufen: màn hình ghi "Không thấy cảnh báo nào" và không có chữ nào về dị ứng. Khác nhóm ATC là giới hạn đã biết, nhưng ở ca đang khám còn mục dị ứng ở đầu trang | Còn kê hoặc thay được đơn thì đọc `fetchPatientSummary` và hiện ba phần đó ở dạng chỉ xem; thêm một dòng `READ` mỗi lần mở |
| Q2 | Mất kết nối đúng lúc bấm lưu một phần thì cả trang chuyển sang "Có lỗi xảy ra"; bấm "Thử lại" thì mất chữ chưa lưu ở mọi biểu mẫu | Một hàm bọc chung cho các action của trang khám: bắt lỗi gọi, giữ chữ đã gõ, hiện câu báo tại biểu mẫu |
| Q3 | Đang gõ dở mà bấm "← Hàng đợi" rồi "Mở ca khám" thì mất chữ, không hỏi trước. Tải lại hay đóng thẻ cũng không hỏi (đọc mã) | Dùng danh sách chưa lưu sẵn có ở `EncounterStateProvider` để hỏi trước khi rời trang |
| N1 | "Lý do vẫn kê" trong biểu mẫu thay đơn, kê đơn bị xóa khi gửi lỗi (đã tái hiện) hoặc khi đổi thuốc (đọc mã) | Giữ chữ trong state như hộp thoại ký |
| N2 | Lý do "Bệnh nhân bỏ về" và lý do quản trị viên hủy ca hiện cho người bệnh và lễ tân, hai hộp thoại không nói điều đó | Thêm một câu nhắc trong hai hộp thoại |
| N3 | Sau khi ký không ghi thêm được dị ứng | Người dùng chốt, mục 36 ở `../90-decisions-pending.md` |
| N4 | Hộp thoại ký chỉ liệt kê tên thuốc, không có liều, số lần, số ngày | Hiện thêm, dữ liệu đã có sẵn |
| N5 | Thiếu test: Q1 đến Q3; bệnh nhân và lễ tân gọi `prescribe_after_signing`; hàm này khi gọi đồng thời; kê đơn có cảnh báo `HIGH` sau ký trên giao diện. `declareAllergies` trong `encounter.spec.ts` cần có sẵn tài khoản quản trị, nên chạy riêng tệp này trên CSDL sạch thì hỏng | Bổ sung cùng lượt sửa |
| N6 | Tài liệu: đoạn Phase 4 của `CLAUDE.md` còn ghi mục 24 đang mở; luồng 3 mục 6 thiếu giờ gợi ý cho 5 và 6 lần | Sửa chữ |

**Ghi chú khi sửa sau rà soát**
- `keepOnFailure` (`apps/web/src/lib/keep-on-failure.ts`) bọc mọi action của biểu mẫu trong trang khám, của `ConfirmDialog` (dùng chung cả web) và nút ở hàng đợi. Phiên đăng nhập hết hạn thì vẫn chuyển sang trang đăng nhập như cũ, chữ chưa lưu mất.
- Mất kết nối thì không biết máy chủ đã ghi hay chưa. Bấm lại với dị ứng hoặc bệnh nền có thể tạo mục trùng; bác sĩ xóa được mục mình ghi.
- Hỏi trước khi rời trang áp dụng cho liên kết, nút Đăng xuất, tải lại và đóng thẻ. Nút Quay lại của trình duyệt không hỏi; Tiến tới thì chữ còn, nhưng mở lại ca từ hàng đợi thì mất.
- Trang của ca đã ký trong 24 giờ đọc thêm tóm tắt hồ sơ, nên mỗi lần mở ghi hai dòng `READ`.
- Kiểm: pgTAP 1773 test; `test:concurrency` 3 kịch bản; `lint`, `typecheck`, `check:theme`, `check:functions`, build web, 40 test app di động đạt. Playwright 197 test từ CSDL sạch: lượt song song đạt 187, hỏng 3 và bỏ qua 7 ở bước đăng nhập của tài khoản quản trị dùng chung; chạy lại `admin-staff`, `admin-schedule`, `admin-doctors` với `--workers=1` đạt 11/11.

### Hai việc dữ liệu chạy lúc nào cũng được (sau A5)
- **D1. Nạp ICD-10 thật khi có tệp**: làm Task 8 của kế hoạch Phase 2, nạp bằng migration ghi đè theo mã, rồi xóa phần mã tạm và tắt `db.seed`. Màn hình không phải sửa.
- **D2. Đủ khoảng 100 thuốc**: migration dữ liệu mới, người dùng duyệt danh sách trước khi nạp.

## Khi chưa có tệp ICD-10
- Trên máy: làm và thử được trọn phase bằng mã tạm. Cờ cấm làm bệnh chính của mã tạm **chưa đối chiếu với Thông tư**, chỉ để thử phần mềm.
- Trên môi trường thật: `seed.sql` không nạp lên đó, nên **không ký được ca nào cho tới khi xong D1**. Cố ý như vậy, để mã chưa đối chiếu không lọt vào bệnh án.
- Người dùng cần: tải tệp Excel phụ lục Thông tư 06/2026/TT-BYT (bản tìm được nằm ở LuatVietnam, cần tài khoản), lưu CSV UTF-8, báo đường dẫn.

## Rủi ro
| Rủi ro | Cách giảm |
|---|---|
| Dữ liệu tương tác thiếu hoặc sai làm bác sĩ yên tâm nhầm | Màn hình ghi "Không thấy cảnh báo trong danh mục", không ghi "An toàn"; ghi nguồn; Duyệt 1 và D2 |
| DDInter không có cơ chế, xử trí trong tệp tải | Kiểm ở A3; nếu thiếu thì để trống và chỉ hiện mức độ, hoặc soạn tay cho cặp `HIGH` |
| Giấy phép DDInter là CC BY-NC-SA 4.0 | Ghi nguồn; chỉ dùng phi thương mại; ghi vào giới hạn đồ án |
| Mỗi lần lưu làm trang khám đọc lại hồ sơ, sinh thêm nhật ký | Biểu mẫu sinh hiệu, chẩn đoán lưu xong không tải lại cả trang |
| Hai thẻ trình duyệt cùng sửa một ca: lần sau ghi đè | Chấp nhận như mục 21; sau khi ký thì bị khóa |
| Tệp đã tải lên nhưng ghi kết quả lỗi thì thành tệp thừa | Chấp nhận trong đồ án; tệp vẫn riêng tư |
| Tài khoản nhân viên dùng chung làm e2e chập chờn | Test mới tạo bác sĩ riêng bằng `createDoctorAccount` |

## Cách kiểm chứng
Chạy từ trạng thái sạch, cần Docker, ở cuối 6A và cuối 6B:
1. `npm ci`, `npm run db:start`, `npm run lint`, `npm run typecheck`, `npm run check:functions`
2. `npm run build -w @smart-clinic/web`, `npm test -w @smart-clinic/mobile`
3. `npm run db:reset`, `npm run db:test`, `npm run test:concurrency`
4. `npm run db:reset`, `npm run test:e2e`; tệp chập chờn thì chạy lại với `--workers=1`
5. Đi tay một ca trên trình duyệt, chỉ bằng bàn phím một lần; soi `audit_logs` không có nội dung lâm sàng

## Việc ngay sau khi duyệt kế hoạch
Chỉ ghi tài liệu, không viết mã: chép kế hoạch vào `docs/03-plans/`, ghi các điểm đã chốt vào `docs/90-decisions-pending.md` (mục 24 chốt, mục 14 thêm cách làm tạm) và cập nhật `docs/04-progress/PROGRESS.md`. Không commit, không đổi nhánh, không đụng ba mục chưa theo dõi.
