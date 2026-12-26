# Thiết kế cơ sở dữ liệu và chính sách RLS

- **Ngày**: 2026-12-12
- **Trạng thái**: **đã chốt** (luồng 1–5, 2026-12-12; sửa 2026-12-13 theo kế hoạch Phase 2 `../03-plans/2026-12-12-phase-2-suc-khoe-chia-se-dang-nhap.md`, Phase 3 `../03-plans/2026-12-13-phase-3-giao-dien-ho-so-suc-khoe.md` (mục 2, 3.2, 4.1 đến 4.4) và Phase 4 `../03-plans/2026-12-13-phase-4-lich-hen-du-lieu.md` (mục 2, 4.2, 4.14 mới, mục 5); sửa 2026-12-24 theo kế hoạch `../03-plans/2026-12-24-cai-dat-va-che-do-toi.md` Bước 6 (4.15 mới, mục 5)). Thay đổi sau này phải qua kế hoạch được duyệt và migration mới
- **Căn cứ**: SRS 2.7 mục 5, ADR-0002 (kể cả phần bổ sung), ADR-0003, `../01-requirements/flows/01-tai-khoan-ho-so-gia-dinh.md`, `../01-requirements/flows/02-dat-lich-hang-doi.md`, `../01-requirements/flows/03-kham-benh-ke-don.md`, `../01-requirements/flows/04-ocr-nhac-thuoc.md`, `../01-requirements/flows/05-tro-ly-rag-thong-ke.md`

## 1. Quy ước chung
- Khóa chính `uuid` sinh bằng `gen_random_uuid()` (trừ `audit_logs` dùng `bigint` tự tăng, `icd10_codes` dùng mã làm khóa); thời gian `timestamptz` mặc định `now()`; tiền `numeric(12,0)` (VNĐ); múi giờ nghiệp vụ `Asia/Ho_Chi_Minh`.
- Enum Postgres: `app_role`, `gender`, `relationship`, `blood_type`, `member_status`, `record_source`, `allergy_severity`, `appointment_status`, `lab_status`, `lab_source`, `severity`, `prescription_source`, `meal_relation`, `medication_status`, `knowledge_category`, `device_platform`, `audit_action`, `consent_purpose`, `notification_kind`, `account_deletion_status`.
- Mọi bảng bật RLS; không có chính sách nghĩa là không ai truy cập được.
- Ghi dữ liệu nghiệp vụ lõi qua hàm RPC (ADR-0002). Hàm `security definer` đặt `search_path = ''` và tự kiểm tra quyền.
- Dữ liệu sức khỏe tự khai (4.2, 4.3, 4.13) cũng chỉ **đọc** qua hàm, để mỗi lần đọc có một dòng trong `audit_logs` (`READ`, hoặc `SHARE_VIEW` khi xem qua liên kết chia sẻ). Ba bảng này bật RLS, không có chính sách và không cấp quyền trực tiếp cho client.
- Trong chính sách dùng `(select auth.uid())` để Postgres chỉ tính một lần mỗi câu lệnh.
- Tệp lưu dạng đường dẫn Storage (`*_path`); bucket riêng tư `medical-files`, đường dẫn bắt đầu bằng `profile_id`; Signed URL hết hạn tối đa 15 phút (tệp xét nghiệm: 60 giây).
- Xóa mềm bằng `deleted_at` cho hồ sơ và mục tự khai.

## 2. Hàm trợ giúp phân quyền (`security definer`, `stable`)
| Hàm | Đúng khi |
|---|---|
| `app_role()` | trả vai trò từ claim `user_role` khi claim khớp `users.role` và tài khoản `is_active`; ngược lại trả null (chốt 2026-12-12) |
| `current_doctor_id()` | trả `doctors.id` của người đang đăng nhập khi `app_role()` là `doctor`, ngược lại null. Không xét `doctors.is_active` (2026-12-26, mục 35): cờ đó chỉ chặn đặt lịch mới, muốn cắt quyền thì khóa tài khoản |
| `is_profile_owner(p)` | người dùng là `owner_user_id` của hồ sơ chưa xóa mềm |
| `is_profile_member(p)` | người dùng là `patient`, có dòng `profile_members` trạng thái `ACTIVE` với hồ sơ chưa xóa mềm, và chủ hồ sơ còn `is_active` và vẫn là `patient` (chốt 2026-12-12; điều kiện về chủ hồ sơ thêm 2026-12-13 theo Phase 3, mở khóa thì quyền tự trở lại) |
| `can_view_profile(p)` | `is_profile_owner(p)` hoặc `is_profile_member(p)` |
| `is_treating_doctor(p)` | bác sĩ đang đăng nhập có lịch với hồ sơ ở `CONFIRMED`, `CHECKED_IN`, `IN_CONSULTATION`, `TESTING`, hoặc `COMPLETED` chưa quá 24 giờ |

Hàm `is_treating_doctor` có từ Phase 4 nhưng `family_profiles_select` (RLS) chỉ thêm nhánh gọi nó ở **Phase 5B** (phát hiện khi thực thi kế hoạch ngày khám: bác sĩ đọc `get_profile_health` được nhưng đọc thẳng `family_profiles` để lấy họ tên thì 0 dòng) — migration `appointments_doctor_profile_read`.

## 3. Bảng của SRS (17)

### 3.1 `users`
`id` (PK, FK `auth.users`, xóa theo), `email` (not null), `phone`, `full_name` (not null), `role` (`app_role`, not null, mặc định `patient`), `avatar_path`, `is_active` (mặc định true), `created_at`, `updated_at`. Tạo bằng trigger khi đăng ký; trigger chặn sửa `role`, `is_active`, `email` trừ `admin`. Trigger `users_audit_access` ghi `audit_logs` loại `STATUS_CHANGE` khi `role` hoặc `is_active` đổi, `metadata` có giá trị cũ và mới của cả hai cột.

### 3.2 `family_profiles`
| Cột | Kiểu | Ràng buộc |
|---|---|---|
| `id` | uuid | PK |
| `owner_user_id` | uuid | FK `users`; trống với hồ sơ vãng lai |
| `full_name` | text | not null, không quá 200 ký tự (`FULL_NAME_TOO_LONG`), chỉ kiểm khi thêm mới hoặc khi tên đổi: hồ sơ đã có tên dài hơn vẫn sửa các ô khác và xóa được |
| `date_of_birth` | date | not null, không ở tương lai |
| `gender` | `gender` | not null |
| `relationship` | `relationship` | not null |
| `insurance_number` | text | |
| `phone` | text | |
| `created_by` | uuid | FK `users` |
| `linked_at` | timestamptz | lúc lễ tân gắn hồ sơ vãng lai vào tài khoản; chỉ `link_walk_in_profile`, `unlink_walk_in_profile` ghi |
| `replaced_profile_id` | uuid | FK `family_profiles`; hồ sơ "Bản thân" trống đã bị hồ sơ vãng lai thay, để lúc gỡ khôi phục đúng hồ sơ đó. Chỉ hai hàm trên ghi |
| `original_details` | jsonb | họ tên, ngày sinh, giới tính, SĐT, số BHYT của hồ sơ vãng lai lúc gắn, để lúc gỡ trả lại đúng. Chỉ hai hàm trên ghi |
| `deleted_at` | timestamptz | xóa mềm |
| `created_at`, `updated_at` | timestamptz | |

Hồ sơ đã xóa mềm không nhận thêm lịch hẹn, chỉ số sức khỏe, dị ứng, bệnh nền, người được mời hay liên kết chia sẻ (trigger, khóa dòng hồ sơ rồi mới kiểm); riêng dị ứng và bệnh nền do bác sĩ ghi thì vẫn nhận. Check: `owner_user_id` hoặc `phone` phải có. Chỉ mục duy nhất một phần: mỗi `owner_user_id` một hồ sơ `self` khi `deleted_at` trống. Cột `allergies`, `chronic_conditions` của SRS chuyển sang `profile_allergies`, `profile_conditions`; `blood_type` chuyển sang `profile_health_info` (4.13), nên lễ tân và quản trị viên không đọc được nhóm máu. Sửa `full_name` của hồ sơ `self` thì trigger `family_profiles_sync_self_name` cập nhật luôn `users.full_name`. Trigger của `users` cũng từ chối `full_name` dài quá 200 ký tự khi giá trị đổi (trigger của `family_profiles` kiểm khi thêm mới hoặc đổi tên, được định nghĩa lại ở `health_input_rules`), vì `list_my_invitations` hiện giá trị này cho người được mời.

### 3.3 `profile_devices`
`id`, `profile_id` (FK), `device_name`, `expo_push_token`, `platform` (`device_platform`), `is_active`, `registered_by` (FK `users`), `updated_at`. Unique (`profile_id`, `expo_push_token`) để một máy nhận thông báo của nhiều hồ sơ. `registered_by` quyết định máy nào nhắc từng liều (luồng 4 mục 4): hồ sơ có thành viên liên kết `ACTIVE` thì máy do thành viên đăng ký nhắc liều, máy do chủ hồ sơ đăng ký nhận cảnh báo quên uống; hồ sơ không có thành viên thì máy của chủ hồ sơ nhắc liều. Hàm `get_reminder_schedule(expo_push_token, from, to)` trả các liều máy gọi phải nhắc.

### 3.4 `specialties`
`id`, `code` (unique), `name` (not null), `description`, `is_active`.

### 3.5 `doctors`
`id`, `user_id` (FK, unique), `specialty_id` (FK), `degree`, `license_number` (unique), `experience_years` (≥ 0), `room_number`, `consultation_fee` (≥ 0), `bio`, `is_active` (đang nhận lịch: false thì không đặt lịch mới được, bác sĩ vẫn làm nốt lịch đang có).

View `doctors_directory` (thêm Phase 5A): ghép `doctors` với `users.full_name` và `specialties.code`/`name`, không có `license_number`. Tạo với `security_invoker = false` vì bệnh nhân không đọc được `users` của người khác qua RLS; hàng rào duy nhất là `where (select private.app_role()) is not null` (mọi vai trò đã đăng nhập). Dùng cho giao diện chọn bác sĩ khi đặt lịch và trang quản trị bác sĩ; trang quản trị sửa thông tin (cần `license_number`) đọc thẳng bảng `doctors` (đã có quyền `select` đầy đủ cho `authenticated` từ Phase 4) thay vì qua view.

### 3.6 `doctor_schedules`
`id`, `doctor_id`, `day_of_week` (0–6), `start_time`, `end_time` (> `start_time`, và `end_time − start_time` chia hết cho `slot_duration_minutes`), `slot_duration_minutes` (15, 20, 30), `max_patients_per_slot` (≥ 1), `is_active`, `updated_at`. Ca của cùng bác sĩ cùng thứ không được chồng giờ (kiểm tra trong hàm quản trị). Sửa ca không được làm lịch `CONFIRMED` trong tương lai rơi ra ngoài ca, không giảm `max_patients_per_slot` dưới số đã đặt. `deactivate_doctor_schedule` tắt ca (`is_active = false`) khi ca không còn lịch `CONFIRMED` từ hôm nay trở đi (`SCHEDULE_HAS_BOOKINGS`), dùng chung khóa lịch bác sĩ với đặt lịch; ca đã tắt không sửa được.

### 3.7 `appointments`
| Cột | Kiểu | Ràng buộc |
|---|---|---|
| `id` | uuid | PK |
| `booking_code` | text | unique, ngẫu nhiên, không chứa thông tin cá nhân |
| `profile_id`, `doctor_id` | uuid | FK, not null |
| `appointment_date` | date | not null |
| `slot_start_time`, `slot_end_time` | time | not null, end > start |
| `symptoms_note` | text | lễ tân không thấy; bác sĩ chỉ đọc qua `get_encounter`; hàm chuyển trạng thái trả về với cột này để trống; tối đa 500 ký tự (trigger `appointments_guard_note`, thêm Phase 5A) |
| `queue_number` | int | cấp khi check-in; unique (`doctor_id`, `appointment_date`, `queue_number`) |
| `status` | `appointment_status` | `PENDING` (dự phòng), `CONFIRMED`, `CHECKED_IN`, `IN_CONSULTATION`, `TESTING`, `COMPLETED`, `CANCELLED`, `NO_SHOW` |
| `booked_by` | uuid | FK `users` |
| `checked_in_at`, `called_at`, `completed_at`, `cancelled_at` | timestamptz | mốc thời gian theo trạng thái |
| `cancel_reason` | text | bắt buộc khi `CANCELLED` |
| `cancelled_by` | uuid | FK `users`; ghi trong `cancel_appointment` và khi hủy hàng loạt do nghỉ đột xuất; bắt buộc khi `CANCELLED` (thống kê hủy theo vai trò) |
| `created_at`, `updated_at` | timestamptz | |

Chỉ mục: (`doctor_id`, `appointment_date`, `slot_start_time`) cho lịch hiệu lực; (`profile_id`, `appointment_date`). "Hiệu lực" là mọi trạng thái trừ `CANCELLED`, `NO_SHOW`.

Hàm: `get_available_slots`, `book_appointment` (khóa tư vấn theo slot), `cancel_appointment`, `check_in` (khóa tư vấn theo bác sĩ và ngày), `call_patient`, `send_to_testing`, `mark_no_shows` (việc `pg_cron` cuối ngày). Hoàn tất ca chỉ qua `sign_encounter`; trong 24 giờ sau ký, ca không còn đơn hiệu lực thì kê được bằng `prescribe_after_signing`. Mọi chuyển trạng thái đi qua một hàm kiểm tra bảng chuyển hợp lệ (luồng 2 mục 4). Hằng số nghiệp vụ: hủy trước 2 giờ, đặt trước tối đa 30 ngày. `book_appointment` kiểm `DOCTOR_INACTIVE` bằng cả `doctors.is_active` và tài khoản (`users.is_active`) của bác sĩ (sửa Phase 5A, phát hiện khi rà soát cuối phase — trước đó chỉ kiểm `doctors.is_active`, nên khóa tài khoản bác sĩ không chặn được lịch mới); `get_available_slots` vẫn chỉ để hiển thị, không kiểm điều kiện này (kiểm tra cuối cùng luôn nằm trong `book_appointment`, theo luồng 2 mục 2).

View `appointments_for_reception`: mọi cột trừ `symptoms_note`, kèm họ tên hồ sơ và bác sĩ; dùng cho lễ tân và quản trị viên. Tạo với `security_invoker = false` (chạy bằng quyền chủ view, bỏ qua RLS của `appointments`), vì lễ tân không có policy đọc `appointments` theo hồ sơ hay theo bác sĩ; hàng rào truy cập duy nhất của view là mệnh đề `where (select private.app_role()) in ('receptionist','admin')` ngay trong định nghĩa view.

View `appointments_for_doctor` (2026-12-26): lịch của chính bác sĩ, chỉ các cột hàng đợi cần, không có `symptoms_note`. Bác sĩ không còn policy đọc thẳng `appointments`. View một bảng với `security_invoker = false` thì ghi xuyên được, nên thu hết quyền rồi chỉ cấp `select`.

Realtime: trigger phát Broadcast rút gọn lên kênh riêng tư `appointment:<id>` và `queue:<doctor_id>:<ngày>` (không tên, không `symptoms_note`); chính sách trên `realtime.messages` cho phép kênh `appointment:` với người xem được hồ sơ, kênh `queue:` với lễ tân và bác sĩ đó. **Chưa xây** (quyết định 2026-12-22): web dùng tải lại định kỳ, Realtime để ở phase di động; xem `../01-requirements/flows/02-dat-lich-hang-doi.md` và `../90-decisions-pending.md`.

### 3.8 `medical_records`
| Cột | Kiểu | Ràng buộc |
|---|---|---|
| `id` | uuid | PK |
| `appointment_id` | uuid | FK, unique |
| `profile_id`, `doctor_id` | uuid | FK, not null |
| `vital_signs` | jsonb | khóa cố định `pulse`, `systolic`, `diastolic`, `temperature`, `respiratory_rate`, `spo2`, `weight_kg`, `height_cm`; kiểm tra ngưỡng hợp lệ trong `save_vital_signs` |
| `subjective_symptoms` | text | triệu chứng cơ năng (thay `clinical_notes` của SRS) |
| `objective_findings` | text | triệu chứng thực thể |
| `icd10_code` | text | FK `icd10_codes`; khi ký phải có và `allow_primary_diagnosis = true` |
| `secondary_icd10_codes` | text[] | mỗi phần tử phải tồn tại trong `icd10_codes` (kiểm tra trong hàm) |
| `diagnosis_text`, `doctor_advice` | text | |
| `re_exam_date` | date | không trước ngày khám |
| `signed_at` | timestamptz | trống là nháp; có giá trị thì trigger chặn mọi UPDATE, DELETE |
| `created_at`, `updated_at` | timestamptz | |

BMI tính khi đọc (cân nặng / chiều cao²), không lưu. Hàm đã có (Phase 6A, bước A1): `get_encounter` (ghi `READ`), `save_vital_signs`, `save_diagnosis`, `record_doctor_allergy`, `record_doctor_condition`, `delete_doctor_health_entry`; mọi hàm ghi đi qua `private.lock_open_encounter`, riêng `record_doctor_allergy` nhận thêm ca đã ký chưa quá 24 giờ (Phase 6C, mục 36). `call_patient` tạo bệnh án nháp. Bác sĩ hủy được ca đang khám bằng `cancel_appointment`, kèm lý do. `sign_encounter(appointment_id, override_reason, high_signature)` khóa lịch hẹn, bệnh án, rồi khóa tư vấn theo hồ sơ trước khi kiểm an toàn. `get_patient_ehr(profile_id)` (một dòng `READ` mỗi lần gọi) trả dữ liệu sức khỏe, thuốc đang dùng, 5 lần khám đã ký gần nhất, chỉ số bất thường mới nhất; không có gì của bệnh án nháp.

Đầu ra cho bệnh nhân (Phase 6C, migration `patient_results`), chỉ chủ hồ sơ và thành viên `ACTIVE` gọi được, bác sĩ, lễ tân, quản trị viên đều bị từ chối: `get_visit_result(appointment_id)` trả chi tiết một ca đã ký, đơn hiện hành kèm mã QR, đơn đã hủy kèm lý do; `get_medical_timeline(profile_id)` trả thuốc đang dùng và các ca đã ký, mới nhất trước. Mỗi lần gọi một dòng `READ`. Người không có quyền, ca chưa ký và mã không có thật nhận cùng một lỗi. Hai hàm này và `get_encounter` dùng chung `private.build_visit_detail`, chỉ chứa phần bệnh nhân được xem; `get_encounter` tự ghép ba trường chỉ dành cho bác sĩ (`override_warning_reason`, `max_warning_severity`, `safety_check_result`), nên trường mới của bác sĩ phải thêm ở `get_encounter`. `private.build_current_medications` là nguồn "thuốc đang dùng" chung cho `get_patient_ehr`, dòng thời gian và liên kết chia sẻ.

### 3.9 `lab_orders_and_results`
SRS và: `medical_record_id` cho phép trống (kết quả bệnh nhân tự tải lên), `attachment_path` thay `attachment_url`, `ordered_by`, `performed_at`, `lab_test_id` (FK `lab_test_catalog`, trống với nguồn OCR), `cancelled_reason`, `source_files` (text[], đường dẫn ảnh gốc của phiếu OCR), `ocr_metadata` (jsonb: mô hình, độ tin cậy trung bình, số trường người dùng sửa, thời gian xử lý; không lưu văn bản thô của mô hình). Phiếu OCR tạo qua `confirm_ocr_lab_result`. `status` (`lab_status`): `ORDERED`, `COMPLETED`, `CANCELLED` (thêm `CANCELLED` so với SRS; lý do bắt buộc). `metrics`: mảng phần tử `{code, name, value, unit, ref_low, ref_high, ref_text, flag}`; `flag` tính tự động khi `value` là số và có khoảng tham chiếu. Hàm: `order_lab_tests` (chuyển ca sang `TESTING`), `record_lab_result` (nhập lại được tới khi ký, ghi đè trọn bộ), `cancel_lab_order`. Tệp nằm ở bucket riêng tư `medical-files` (PDF, JPG, PNG, tối đa 10 MB), đường dẫn `<profile_id>/labs/<mã chỉ định>/<tên tệp>`; bác sĩ của ca đọc được; chủ hồ sơ và thành viên đọc được khi bệnh án đã ký, xét nghiệm đã có kết quả và đúng tệp đang gắn với kết quả đó (tệp cũ bị thay thì không). Bệnh nhân chỉ thấy kết quả gắn với bệnh án đã ký.

### 3.10–3.13 Danh mục thuốc
- `active_ingredients`: `id`, `name` (unique, INN), `atc_code`, `description`. Đã nạp 34 hoạt chất hay gây dị ứng trong migration `catalog`; thêm 19 hoạt chất ở Phase 6A (`clavulanic acid` không có mã ATC riêng nên để trống).
- `drugs`: `id`, `brand_name`, `dosage_form`, `strength`, `unit`, `route` (đường dùng), `default_usage_instruction`, `registration_number`, `is_active`. Nguồn: tự xây khoảng 100 thuốc thông dụng từ danh mục số đăng ký Cục Quản lý Dược công bố. Chỉ mục GiST `gist_trgm_ops` trên biểu thức chữ thường, bỏ dấu của `brand_name || ' ' || strength` (bọc `unaccent` trong một hàm `immutable` để dùng được trong chỉ mục). Hàm `match_drug_candidates(raw, limit)` trả tối đa `limit` ứng viên kèm điểm `similarity`, xếp theo `<->`; ngưỡng chấp nhận nằm ở dịch vụ AI (luồng 4 A2 bước 9). Đã nạp 32 thuốc, `registration_number` để trống vì chưa đối chiếu. Hàm `search_drugs(query, limit)` tìm theo tên hoặc hoạt chất, không dấu. Chỉ mục GiST và `match_drug_candidates` làm ở phase OCR.
- `drug_ingredients`: PK (`drug_id`, `ingredient_id`), `strength_amount`.
- `drug_interactions`: `id`, `ingredient_a_id`, `ingredient_b_id` (check a < b, unique cặp), `severity`, `mechanism`, `clinical_management`, `source` (DDInter, giấy phép CC BY-NC-SA 4.0, ghi nguồn).

### 3.14 `prescriptions`
SRS và: `prescription_code` (unique, in trên phiếu), `verify_token` (mã gốc của QR tra cứu, 32 byte ngẫu nhiên dạng base64url, sinh lúc tạo dòng, không đổi sau khi phát hành), `status` (`DRAFT`, `ACTIVE`, `COMPLETED`, `CANCELLED`), `signed_at`, `end_date` (= `start_date` + số ngày dùng dài nhất − 1), `safety_check_result` (jsonb, ảnh chụp kết quả kiểm tra lúc ký), `max_warning_severity`, `override_warning_reason` (bắt buộc khi có `HIGH`), `cancelled_reason`, `replaces_prescription_id` (FK chính bảng, đơn thay thế trong 24 giờ), `created_by`, `source_files` (text[], ảnh gốc đơn OCR), `ocr_metadata` (jsonb, như mục 3.9). "Đơn còn hiệu lực" = `status = 'ACTIVE'` và `end_date` ≥ hôm nay. Hàm: `check_prescription_safety(appointment_id, drug_ids)` (chỉ đọc, không ghi nhật ký), `save_prescription_draft`, `sign_encounter`, `cancel_prescription`, `replace_prescription`, `prescribe_after_signing` (ba hàm sau trong 24 giờ kể từ lúc ký bệnh án; hàm cuối chỉ chạy khi ca không còn đơn hiệu lực). Kết quả an toàn có `high_signature`, dấu vết của các cảnh báo `HIGH` bác sĩ đã xem; ký hoặc thay đơn với dấu vết cũ thì `SAFETY_WARNINGS_CHANGED`. Chẩn đoán của ca đang khám được đối chiếu như bệnh nền. `export_prescription(prescription_id)` trả nội dung để dựng PDF cho chủ hồ sơ, thành viên và bác sĩ đã ký đơn (không giới hạn thời gian), ghi `EXPORT`; đơn nháp hoặc của người khác thì `PRESCRIPTION_NOT_FOUND`, đơn đã hủy thì `PRESCRIPTION_NOT_ACTIVE`. `lookup_prescription(code, token, ip_hash)` chỉ `service_role` gọi, qua Edge Function `verify-prescription`: trả tình trạng (`VALID`, `CANCELLED`, `EXPIRED` khi `end_date` đã qua), ngày kê, tên bác sĩ, chữ cái đầu họ tên, năm sinh, tên thuốc và số lượng; ghi `SHARE_VIEW`, không ghi mã QR vào nhật ký. Đơn nháp, hồ sơ đã xóa, chủ hồ sơ bị khóa và mã sai đều trả `INVALID`. Mã QR chỉ ra ngoài qua `get_visit_result` và `export_prescription`. Chưa tạo `confirm_ocr_prescription` (đơn `OCR_EXTERNAL`, trạng thái `ACTIVE`, tham số bật nhắc và ngày bắt đầu).

### 3.15 `prescription_items`
SRS và: `dose_quantity` (numeric > 0), `dose_unit` (text), `time_slots` kiểu `time[]` (số phần tử = `frequency_per_day`), `frequency_per_day` > 0, `duration_days` > 0, `total_quantity` (tính sẵn, sửa được). `drug_id` bắt buộc với đơn `E_PRESCRIPTION`; `dosage_per_time` (chữ) giữ cho đơn OCR.

### 3.16 `medication_logs`
| Cột | Kiểu | Ràng buộc |
|---|---|---|
| `id` | uuid | PK |
| `prescription_item_id` | uuid | FK, not null |
| `profile_id` | uuid | FK, not null |
| `scheduled_at` | timestamptz | not null; unique (`prescription_item_id`, `scheduled_at`) |
| `status` | `medication_status` | `PENDING`, `TAKEN`, `SKIPPED`, `MISSED`, `CANCELLED` (thêm `MISSED`, `CANCELLED` so với SRS) |
| `taken_at` | timestamptz | có khi `TAKEN` |
| `confirmed_by` | uuid | FK `users`, người bấm xác nhận |
| `status_changed_at` | timestamptz | |

Chỉ mục (`profile_id`, `scheduled_at`) và chỉ mục một phần trên `scheduled_at` với `status = 'PENDING'` cho việc định kỳ.

Hàm:
- `generate_medication_logs(prescription_id)`: gọi trong `sign_encounter` và `confirm_ocr_prescription`; mỗi dòng thuốc × mỗi ngày × mỗi giờ trong `time_slots` một dòng, theo giờ `Asia/Ho_Chi_Minh`. Mốc đã qua của ngày đầu dời sang cuối đợt, nên số liều luôn bằng số thuốc cấp; ngày kết thúc tính ở `private.item_end_date` (từ Phase 7).
- `cancel_prescription`: các dòng `PENDING` có `scheduled_at` sau hiện tại chuyển `CANCELLED`, ghi `notification_outbox` loại `PRESCRIPTION_CHANGED`.
- `confirm_medication(log_ids, status)`: **lũy đẳng**. Một câu `UPDATE ... WHERE` chỉ đổi dòng `PENDING` → `TAKEN`/`SKIPPED`, hoặc `MISSED` → `TAKEN` khi chưa quá 12 giờ sau `scheduled_at`; dòng khác giữ nguyên. Trả trạng thái hiện tại của mọi dòng được hỏi, không báo lỗi khi gọi lặp. Người gọi phải `can_view_profile`.
- `mark_missed_doses()`: `pg_cron` mỗi 15 phút; `PENDING` quá 60 phút sau `scheduled_at` → `MISSED`; mỗi cặp (hồ sơ, `scheduled_at`) vừa chuyển ghi một dòng `notification_outbox` loại `MEDICATION_MISSED` cho chủ hồ sơ khi hồ sơ có thành viên liên kết.
- `get_adherence(profile_id, from, to, bucket)`: `TAKEN / (TAKEN + SKIPPED + MISSED)` theo tuần hoặc tháng, không tính `CANCELLED` và liều chưa tới; người gọi là `can_view_profile` hoặc `is_treating_doctor` (bác sĩ chỉ xem được 30 ngày gần nhất).
- `get_reminder_schedule(profile_ids)`: các mốc uống sắp tới để app hẹn thông báo, chỉ có hồ sơ, giờ và mã liều; `get_medication_day(profile_id, date)`: liều của một ngày kèm tên thuốc. Cả hai chỉ cho `can_view_profile` và ghi nhật ký `READ`.
- Quản trị viên không đọc được dòng `MEDICATION_MISSED` của `notification_outbox`; nhật ký xác nhận chỉ ghi số liều.

Trạng thái mới phát Broadcast trên kênh riêng tư `profile:<profile_id>` (chỉ người `can_view_profile` đăng ký được); payload chỉ gồm `id`, `status`, `scheduled_at`.

### 3.17 `knowledge_embeddings`
| Cột | Kiểu | Ràng buộc |
|---|---|---|
| `id` | uuid | PK |
| `category` | `knowledge_category` | `SPECIALTY_GUIDE`, `LAB_REFERENCE`, `NUTRITION_CARE` |
| `document_key` | text | not null; mã tài liệu nguồn |
| `chunk_index` | int | not null; unique (`document_key`, `chunk_index`) |
| `title` | text | tiêu đề tài liệu và đề mục cha |
| `content` | text | not null |
| `metadata` | jsonb | `specialty_code` (khớp `specialties.code`), `lab_codes` (mảng, khớp `code` trong `metrics`) |
| `source` | text | not null; tên văn bản, cơ quan, năm, đường dẫn, giấy phép |
| `content_hash` | text | băm nội dung đoạn, bỏ qua nhúng lại khi không đổi |
| `embedding` | `vector(768)` | `gemini-embedding-001`, `RETRIEVAL_DOCUMENT`, đã chuẩn hóa độ dài 1 |
| `is_active` | boolean | mặc định true |
| `created_at`, `updated_at` | timestamptz | |

Chỉ mục HNSW `vector_cosine_ops` trên `embedding`; chỉ mục GIN trên `metadata`. Không chứa dữ liệu bệnh nhân.

Hàm:
- `upsert_knowledge_document(document_key, category, title, source, metadata, chunks)`: chỉ quản trị viên; trong một giao dịch xóa đoạn cũ của `document_key` rồi chèn đoạn mới.
- `set_knowledge_document_active(document_key, is_active)`: chỉ quản trị viên.
- `match_knowledge(query_embedding, categories, metadata_filter, match_count, min_similarity)`: `security definer`, chỉ đọc đoạn `is_active`, trả `id`, `document_key`, `title`, `content`, `source`, `similarity`. Người dùng đăng nhập gọi được.

## 4. Bảng bổ sung (15: 12 bảng đã duyệt 2026-12-12, `profile_health_info` đã duyệt 2026-12-13 theo Phase 2, `staff_invitations` thêm theo Phase 4, `account_deletion_requests` thêm 2026-12-24)

### 4.1 `profile_members`
| Cột | Kiểu | Ràng buộc |
|---|---|---|
| `id` | uuid | PK |
| `profile_id` | uuid | FK `family_profiles`, not null |
| `user_id` | uuid | FK `users`, not null, phải là `patient` |
| `status` | `member_status` (`INVITED`, `ACTIVE`, `REVOKED`, `DECLINED`) | not null |
| `invited_by` | uuid | FK `users` (chủ hồ sơ) |
| `invited_at`, `accepted_at`, `revoked_at` | timestamptz | |

Duy nhất một phần (`profile_id`, `user_id`) khi `status` là `INVITED` hoặc `ACTIVE`. Không mời chính chủ hồ sơ. Mời, chấp nhận, từ chối, thu hồi qua hàm. `invite_profile_member` chỉ nhận tài khoản `patient` đã xác nhận email (`auth.users.email_confirmed_at`); ngược lại trả `MEMBER_EMAIL_NOT_FOUND`. Hai hàm đọc, vì RLS không cho đọc tên người khác:
- `list_profile_members(profile_id)`: chỉ chủ hồ sơ, ngược lại `NOT_PROFILE_OWNER`. Trả lời mời (`INVITED`) và thành viên (`ACTIVE`) kèm email lấy từ `auth.users`, cùng nguồn với hàm mời; họ tên chỉ hiện sau khi thành viên chấp nhận.
- `list_my_invitations()`: lời mời `INVITED` của người gọi, kèm tên hồ sơ và tên chủ hồ sơ; không trả hồ sơ đã xóa mềm hay chủ hồ sơ bị khóa.

### 4.2 `profile_allergies`
`id`, `profile_id`, `ingredient_id` (FK `active_ingredients`, có thể trống), `allergen_text` (not null, không để trắng, không quá 200 ký tự), `reaction` (không quá 500 ký tự), `severity` (`allergy_severity`: `MILD`, `MODERATE`, `SEVERE`; có thể trống), `source` (`record_source`: `SELF_REPORTED`, `DOCTOR`), `recorded_by`, `created_at`, `deleted_at`. Kiểm tra cứng của AI-04 chỉ dùng được dòng có `ingredient_id`; dòng chỉ có mô tả được hiển thị kèm cảnh báo "chưa đối chiếu được".

Đọc và ghi chỉ qua hàm:
- `get_profile_health(profile_id)`: người gọi phải `can_view_profile`, ngược lại lỗi `PROFILE_NOT_FOUND`. Trả một jsonb gồm nhóm máu, chiều cao, cân nặng, dị ứng, bệnh nền (mục chưa xóa mềm); mỗi lần gọi ghi một dòng `READ` (`entity = 'profile_health'`). Dùng chung cho 4.3 và 4.13.
- `save_profile_allergy` (thêm, hoặc sửa khi có `p_id`): chỉ chủ hồ sơ, ngược lại `NOT_PROFILE_OWNER`. Để trống mô tả thì lấy tên hoạt chất. Mục tạo ra luôn có nguồn `SELF_REPORTED`.
- `delete_profile_allergy`: xóa mềm; người không phải chủ hồ sơ nhận `RECORD_NOT_FOUND`, để mã mục không cho biết mục có tồn tại.
- Sửa hoặc xóa mục nguồn `DOCTOR` bị từ chối với `RECORD_LOCKED`. Mọi lần ghi có dòng `CREATE`, `UPDATE` hoặc `DELETE` trong `audit_logs`. Mô tả hoặc phản ứng quá dài bị từ chối với `TEXT_TOO_LONG`; hàm kiểm trước khi ghi, vì ràng buộc của bảng sẽ ghi cả dòng dữ liệu vào log máy chủ khi từ chối.

`get_profile_health` (hàm đọc dùng chung cho 4.2, 4.3, 4.13 ở trên) mở thêm cho bác sĩ đang điều trị (`is_treating_doctor`) từ Phase 4, vì cần bảng `appointments`. Bác sĩ ghi mục nguồn `DOCTOR` bằng `record_doctor_allergy`, `record_doctor_condition` trong ca đang khám (dị ứng thì cả trong 24 giờ sau ký), và xóa mềm mục do chính mình ghi bằng `delete_doctor_health_entry` khi còn đang điều trị (Phase 6A).

### 4.3 `profile_conditions`
`id`, `profile_id`, `icd10_code` (FK `icd10_codes`, có thể trống), `condition_text` (not null, không để trắng), `onset_date`, `source`, `recorded_by`, `created_at`, `deleted_at`.

Đọc qua `get_profile_health`; ghi qua `save_profile_condition`, `delete_profile_condition`, cùng quy tắc quyền, khóa mục của bác sĩ và nhật ký như 4.2. Mã ICD-10 phải tồn tại và `is_active` (khi sửa thì được giữ mã cũ dù đã ngừng dùng); để trống mô tả thì lấy tên bệnh của mã; `onset_date` không ở tương lai (`ONSET_DATE_IN_FUTURE`) và từ 01/01/1900 (`ONSET_DATE_TOO_EARLY`); `condition_text` không quá 200 ký tự (`TEXT_TOO_LONG`). Tên bệnh trong danh mục ICD-10 dài hơn 200 ký tự sẽ bị từ chối khi bệnh nhân lưu lại mục đó.

### 4.4 `profile_share_links`
`id`, `profile_id`, `token_hash` (unique, SHA-256 dạng hex), `expires_at` (không quá 24 giờ sau `created_at`), `created_by`, `created_at`, `revoked_at`, `view_count`, `last_viewed_at`. Mã gốc không lưu.

- Chủ hồ sơ đọc thẳng danh sách liên kết của hồ sơ mình qua RLS, trừ cột `token_hash` không được cấp quyền đọc. Không ai ghi thẳng vào bảng.
- `create_share_link(profile_id, duration_minutes)`: chỉ chủ hồ sơ; thời hạn 30 hoặc 1440 phút. Mã là 32 byte ngẫu nhiên dạng base64url (43 ký tự), chỉ trả về một lần. Ghi `SHARE_CREATE`.
- `revoke_share_link(link_id)`: chỉ chủ hồ sơ; gọi lại không lỗi. Ghi `SHARE_REVOKE`.
- `view_shared_profile(token_hash, ip_hash)`: chỉ `service_role` gọi được, qua Edge Function `view-shared-profile` (`../../supabase/README.md`). Trả `status` là `OK`, `INVALID` hoặc `RATE_LIMITED`. `OK` kèm họ tên, năm sinh, nhóm máu, dị ứng, bệnh nền, thuốc đang dùng (tên, liều, giờ uống, ngày hết; thêm ở migration `patient_results`); không có chiều cao, cân nặng, tên bác sĩ hay mã nội bộ. Mỗi dị ứng kèm `ingredient_name` (tên hoạt chất, thêm ở migration `20261213092023_shared_profile_ingredient_name`) để bác sĩ tuyến ngoài đọc được hoạt chất khi mô tả khác tên đó.
- Điều kiện kiểm ở mỗi lần xem: liên kết chưa thu hồi, còn hạn; hồ sơ chưa xóa mềm; chủ hồ sơ còn `is_active` và vẫn là `patient`. Thiếu một điều kiện thì trả `INVALID`, không nói rõ lý do.
- Liên kết có thật nhưng đã hết hạn, đã thu hồi, hoặc thuộc hồ sơ không còn xem được thì không tính vào số lần sai: dòng `SHARE_VIEW` `DENIED` của nó mang `entity_id` là liên kết đó. Chỉ mã không có thật (`entity_id` trống) mới tính. Mỗi lần mở liên kết chết ghi một dòng, chưa có giới hạn riêng (`../90-decisions-pending.md` mục 18.7).
- Giới hạn thử: đủ 10 lần `INVALID` trong 15 phút từ một `ip_hash` thì trả `RATE_LIMITED`, kể cả với mã đúng. Số lần sai đếm từ các dòng `SHARE_VIEW` có `metadata.result = 'DENIED'` và `entity_id` trống; lần bị chặn không ghi thêm dòng.
- Giới hạn này dựa vào mức cô lập **READ COMMITTED** (mặc định của PostgREST). Hàm lấy khóa tư vấn theo `ip_hash` rồi mới đếm; ở READ COMMITTED câu đếm thấy các dòng giao dịch trước vừa ghi. Ở REPEATABLE READ trở lên, ảnh chụp dữ liệu có từ trước khi chờ khóa, nên các lượt gọi đồng thời có thể vượt 10.

### 4.5 `audit_logs`
`id` (bigint tự tăng), `occurred_at`, `actor_user_id` (trống khi người xem qua liên kết chia sẻ), `actor_role`, `action` (`audit_action`: `READ`, `CREATE`, `UPDATE`, `DELETE`, `SIGN`, `STATUS_CHANGE`, `SHARE_CREATE`, `SHARE_VIEW`, `SHARE_REVOKE`, `MEMBER_CHANGE`, `EXPORT`, `AI_REQUEST`), `entity`, `entity_id`, `profile_id`, `metadata` (jsonb, không chứa nội dung lâm sàng). Chỉ ghi qua hàm và trigger; không ai sửa hoặc xóa. Dữ liệu lâm sàng được đọc qua hàm để ghi `READ` (Postgres không có trigger cho lệnh đọc). `AI_REQUEST` ghi qua hàm `log_ai_request` do `services/ai` gọi bằng JWT người dùng sau mỗi lượt gọi mô hình; `metadata` gồm tính năng (`OCR`, `NORMALIZE`, `COPILOT`, `TRIAGE`, `EXPLAIN_WARNINGS`), mô hình, thời gian xử lý, số token, lỗi, guardrail có kích hoạt không; không chứa câu hỏi, câu trả lời hay văn bản OCR. Hạn mức mỗi ngày đếm từ các dòng này (chỉ mục (`actor_user_id`, `action`, `occurred_at`)). `SHARE_VIEW` có `metadata` gồm `result` (`OK`, `DENIED`) và `ip_hash` (HMAC của địa chỉ, không lưu địa chỉ gốc).

### 4.6 `user_consents`
`id`, `user_id`, `profile_id` (trống khi đồng ý cho chính mình; có giá trị khi chủ tài khoản đồng ý thay cho hồ sơ con nhỏ), `purpose` (`consent_purpose`: `HEALTH_DATA_PROCESSING`, `AI_PROCESSING`), `policy_version`, `consented_at`, `withdrawn_at`. Rút lại đồng ý `AI_PROCESSING` thì tính năng AI tắt với hồ sơ đó. Rút lại `HEALTH_DATA_PROCESSING` hiện chỉ ghi `withdrawn_at`, chưa dừng xử lý gì (`../90-decisions-pending.md` mục 16).

### 4.7 `doctor_schedule_exceptions`
`id`, `doctor_id`, `exception_date`, `start_time`, `end_time` (cả hai trống là nghỉ cả ngày; nếu có thì end > start), `reason` (not null), `created_by`, `created_at`. Thêm qua hàm: nếu còn lịch `CONFIRMED` trong khoảng nghỉ thì từ chối, trừ khi quản trị viên truyền xác nhận hủy hàng loạt; khi đó các lịch chuyển `CANCELLED` kèm lý do và ghi `notification_outbox`.

### 4.8 `icd10_codes`
`code` (PK), `name_vi`, `name_en`, `chapter`, `allow_primary_diagnosis` (boolean, theo cột 24), `is_active` (false khi cột 26 có đánh dấu: Thông tư không cho dùng mã đó vì đã có mã 4 hoặc 5 ký tự cụ thể hơn). Nguồn: phụ lục Thông tư 06/2026/TT-BYT. Nạp đầy đủ nếu trích được bảng có cấu trúc; nếu không, khoảng 300 mã ngoại trú phổ biến, có cả một số mã `allow_primary_diagnosis = false` để kiểm thử. Chỉ mục tìm kiếm gần đúng trên `name_vi` không dấu (`unaccent`, `pg_trgm`) và theo tiền tố `code`.

**Migration chưa nạp mã nào**: chưa có tệp phụ lục (`../90-decisions-pending.md` mục 14). Trên máy có 34 mã tạm từ `supabase/seed.sql`; nơi khác bảng rỗng nên chưa ký được bệnh án.

`search_icd10_codes(query, limit)`: tìm theo tiền tố mã hoặc một phần tên, không phân biệt dấu và hoa thường; chỉ trả mã `is_active`, tối đa 50 dòng; chuỗi trống không trả gì. Hàm là `security definer` và tự kiểm `app_role()` khác null, khác với chữ `security invoker` trong kế hoạch Phase 2. Lý do: khi chạy với quyền người gọi, điều kiện RLS làm Postgres không dùng được chỉ mục trigram. Đo với khoảng 15.000 dòng giả lập: 84–600 ms khi qua RLS, 9–13 ms sau khi đổi. Bảng chỉ chứa danh mục công khai nên không lộ thêm dữ liệu.

### 4.9 `lab_test_catalog`
`id`, `code` (unique), `name`, `specimen`, `metrics_template` (jsonb, mảng không rỗng `{code, name, unit, ref_low, ref_high}`, thay `unit` và `reference_range` vì một dịch vụ có nhiều chỉ số), `price`, `is_active`. Đã nạp 12 dịch vụ, giá giả lập (Phase 6A). Chi tiết ở luồng 3 và 5.

### 4.10 `notification_outbox` (thêm theo luồng 2, ADR-0002 phần bổ sung)
| Cột | Kiểu | Ràng buộc |
|---|---|---|
| `id` | uuid | PK |
| `profile_id` | uuid | FK `family_profiles` |
| `kind` | `notification_kind` | ví dụ `APPOINTMENT_STATUS`, `APPOINTMENT_CANCELLED_BY_CLINIC`, `QUEUE_CALLED`, `MEDICATION_MISSED`, `PRESCRIPTION_CHANGED` |
| `payload` | jsonb | chỉ mã lịch, trạng thái, số thứ tự, giờ, mã hồ sơ; không nội dung lâm sàng (thông báo quên uống không ghi tên thuốc) |
| `created_at` | timestamptz | |
| `sent_at` | timestamptz | trống là chưa gửi |
| `attempts` | int | mặc định 0 |
| `last_error` | text | |

Chỉ ghi bằng trigger; chỉ Edge Function `process-notification-outbox` (khóa bí mật trong môi trường function) đọc và cập nhật. Không người dùng nào truy cập trực tiếp. Dòng gửi lỗi quá 5 lần thì ngừng thử và giữ lại để quản trị viên xem.

### 4.11 `drug_condition_rules` (thêm theo luồng 3)
| Cột | Kiểu | Ràng buộc |
|---|---|---|
| `id` | uuid | PK |
| `ingredient_id` | uuid | FK `active_ingredients`, có thể trống |
| `atc_prefix` | text | có thể trống; đúng một trong `ingredient_id`, `atc_prefix` có giá trị |
| `icd10_prefix` | text | not null (ví dụ `K25` cho loét dạ dày) |
| `severity` | `severity` | not null |
| `note` | text | cơ chế, khuyến nghị |
| `source` | text | ví dụ DDInter (tương tác thuốc với bệnh) |

Khớp khi hoạt chất trùng `ingredient_id` hoặc `atc_code` của hoạt chất bắt đầu bằng `atc_prefix`, và mã bệnh nền bắt đầu bằng `icd10_prefix`. Đọc: mọi người dùng đăng nhập; ghi: quản trị viên.

### 4.12 `triage_red_flag_rules` (thêm theo luồng 5)
| Cột | Kiểu | Ràng buộc |
|---|---|---|
| `id` | uuid | PK |
| `keyword_groups` | jsonb | mảng các nhóm; mỗi nhóm là mảng từ khóa đã bỏ dấu, chữ thường; quy tắc khớp khi mọi nhóm có ít nhất một từ xuất hiện |
| `message` | text | not null; thông điệp hiện cho người dùng (gọi 115) |
| `level` | text | `EMERGENCY` |
| `source` | text | not null |
| `is_active` | boolean | mặc định true |
| `created_at`, `updated_at` | timestamptz | |

Hàm `check_red_flags(text)`: `security definer`, `stable`; chuẩn hóa văn bản (chữ thường, bỏ dấu, gộp khoảng trắng), trả các quy tắc khớp. Không gọi ra ngoài, nên chạy được khi dịch vụ AI lỗi. Khởi đầu khoảng 15 quy tắc trong `seed.sql`.

### 4.13 `profile_health_info` (thêm theo kế hoạch Phase 2)
| Cột | Kiểu | Ràng buộc |
|---|---|---|
| `profile_id` | uuid | PK, FK `family_profiles`; mỗi hồ sơ tối đa một dòng |
| `blood_type` | `blood_type` | not null, mặc định `UNKNOWN` |
| `height_cm` | numeric(4,1) | 30–250, có thể trống |
| `weight_kg` | numeric(4,1) | 0,5–300, có thể trống |
| `updated_by` | uuid | FK `users` |
| `updated_at` | timestamptz | not null |

Tách khỏi `family_profiles` để lễ tân và quản trị viên không đọc được nhóm máu, và để có chỗ lưu chiều cao, cân nặng theo FR-01.2. Đọc qua `get_profile_health` (4.2; hồ sơ chưa có dòng thì nhóm máu là `UNKNOWN`). Ghi qua `save_profile_health_info`: chỉ chủ hồ sơ, ghi đè cả ba giá trị, có dòng `CREATE` hoặc `UPDATE` trong `audit_logs`. Lỗi: `NOT_PROFILE_OWNER`; `BLOOD_TYPE_REQUIRED` khi nhóm máu là null; `MEASURE_OUT_OF_RANGE` khi chiều cao hoặc cân nặng, sau khi làm tròn một chữ số thập phân như lúc lưu, nằm ngoài khoảng ở bảng trên. Hàm kiểm trước khi ghi, vì khi ràng buộc của bảng từ chối thì Postgres ghi cả dòng dữ liệu vào log máy chủ; ràng buộc của bảng vẫn giữ làm lớp chặn cuối.

### 4.14 `staff_invitations` (thêm theo Phase 4, đóng `../90-decisions-pending.md` mục 7)
`id`, `email` (not null), `role` (`app_role`, chỉ `receptionist`, `doctor`, `admin`), `full_name` (not null), `invited_by` (FK `users`), `created_at`, `expires_at` (mặc định 7 ngày sau `created_at`), `consumed_at`, `consumed_user_id` (FK `users`). Chỉ mục duy nhất một phần trên `lower(email)` khi `consumed_at` trống, nên mỗi email chỉ có một lời mời còn hiệu lực.

Lý do: tạo tài khoản nhân viên qua Auth admin API trước đây thất bại với `CONSENT_REQUIRED`, vì Auth chèn `auth.users` trước khi áp `app_metadata` nên trigger đăng ký thấy người dùng chưa có vai trò và coi là bệnh nhân. Từ Phase 4, `invite_staff(email, role, full_name)` (chỉ quản trị viên, ghi `CREATE` vào `audit_logs`) tạo một dòng chờ; `revoke_staff_invitation(id)` xóa lời mời chưa dùng (chỉ quản trị viên, ghi `DELETE`). `private.handle_new_user()` tra bảng này theo email trước khi gán vai trò: còn lời mời chưa hết hạn và chưa dùng thì gán `role`, `full_name` của lời mời rồi đánh dấu `consumed_at`, `consumed_user_id`; không có lời mời thì theo đường cũ (`app_metadata.app_role` hoặc mặc định `patient`). Chỉ quản trị viên đọc được bảng (policy `staff_invitations_select_admin`); không ai ghi thẳng, chỉ qua hai hàm trên.

### 4.15 `account_deletion_requests` (thêm theo kế hoạch Cài đặt, Bước 6)
`id`, `user_id` (FK `users`), `status` (`PENDING`, `CANCELLED`, `COMPLETED`, mặc định `PENDING`), `requested_at`, `resolved_at`, `resolved_by` (FK `users`). `resolved_at` và `resolved_by` chỉ trống khi còn `PENDING`. Chỉ mục duy nhất một phần trên `user_id` khi `PENDING`, nên mỗi người chỉ có một yêu cầu đang chờ, kể cả khi gửi hai lần cùng lúc.

| Hàm | Ai gọi | Việc làm |
|---|---|---|
| `request_account_deletion()` | bệnh nhân | tạo yêu cầu `PENDING`; đã có thì `DELETION_ALREADY_REQUESTED` |
| `cancel_account_deletion()` | bệnh nhân | rút yêu cầu đang chờ của mình; không có thì `DELETION_REQUEST_NOT_FOUND` |
| `complete_account_deletion(p_request_id)` | quản trị viên | hoàn tất trong một giao dịch, các bước dưới đây |

Hoàn tất: từ chối bằng `DELETION_VISIT_IN_PROGRESS` nếu một hồ sơ của người đó có lịch `CHECKED_IN`, `IN_CONSULTATION` hoặc `TESTING`; hủy mọi lịch `CONFIRMED` từ hôm nay trở đi qua `private.transition_appointment` với lý do "Bệnh nhân yêu cầu xóa tài khoản"; thu hồi `profile_members` ở cả hai chiều (người xem hồ sơ của họ, và quyền của họ ở hồ sơ người khác); thu hồi `profile_share_links` còn hạn; tắt `profile_devices`; đặt `users.is_active = false`; đánh dấu `COMPLETED`. Khóa tài khoản làm `app_role()` trả null nên phiên đang mở cũng mất quyền ngay. **Không xóa, không ẩn danh dữ liệu**; phần đó chưa chốt, ở `../90-decisions-pending.md` mục 13. Cả ba hàm ghi `audit_logs`.

## 5. Ma trận RLS
Ký hiệu: R đọc, C tạo, U sửa, D xóa; "qua hàm" là chỉ ghi bằng RPC; với `profile_health_info`, `profile_allergies`, `profile_conditions`, `medical_records`, `lab_orders_and_results`, `prescriptions`, `prescription_items`, `medication_logs` thì đọc cũng chỉ bằng RPC, để mỗi lần đọc có nhật ký; các bảng này bật RLS, không có chính sách và không cấp quyền trực tiếp. "Hồ sơ xem được" là `can_view_profile`. Ma trận là thiết kế đầy đủ. Từ Phase 4, `is_treating_doctor` đã có trong mã (mục 2, 3.7) và dòng `profile_health_info` dưới đây đúng với mã (`get_profile_health` dùng hàm này). Dòng `family_profiles` cũng đúng với mã từ **Phase 5B**: `family_profiles_select` thêm nhánh `is_treating_doctor(id)` (migration `appointments_doctor_profile_read`, phát hiện khi thực thi kế hoạch Phase 5B rằng nhánh này còn thiếu dù hàm đã có từ Phase 4). Từ **Phase 6** cột bác sĩ của `profile_allergies`/`profile_conditions`, `medical_records`, `lab_orders_and_results`, `prescriptions`/`prescription_items` đã có mã: đọc qua `get_encounter`, `get_patient_ehr`. Phần của bệnh nhân có mã từ **Phase 6C** (`get_visit_result`, `get_medical_timeline`, `export_prescription`), `medication_logs` từ **Phase 7** (mục 3.16). Chưa có mã: phần OCR.

| Bảng | patient (chủ hoặc thành viên) | receptionist | doctor | admin |
|---|---|---|---|---|
| `users` | R/U dòng của mình (trừ `role`, `is_active`, `email`) | R dòng của mình, họ tên người đặt lịch; không tự sửa | R dòng của mình; không tự sửa | R/U tất cả |
| `staff_invitations` | không | không | không | R; C/thu hồi qua hàm |
| `account_deletion_requests` | R dòng của mình; gửi, rút lại qua hàm | không | không | R; hoàn tất qua hàm |
| `family_profiles` | R hồ sơ xem được; chủ: C/U hành chính, D mềm | R/C/U hành chính (hồ sơ vãng lai); gắn vào tài khoản và gỡ qua hàm; không thấy dữ liệu sức khỏe vì nằm ở bảng khác | R hồ sơ `is_treating_doctor` | R hành chính (không có dữ liệu sức khỏe) |
| `profile_members` | chủ: R/C/U qua hàm; thành viên: R dòng của mình, chấp nhận/từ chối qua hàm | không | không | không |
| `profile_health_info` | R hồ sơ xem được, chủ: C/U; đều qua hàm | không | R `is_treating_doctor`, qua hàm | không |
| `profile_allergies`, `profile_conditions` | R hồ sơ xem được, chủ: C/U/D mềm mục `SELF_REPORTED`; đều qua hàm | không | R/C `is_treating_doctor`, nguồn `DOCTOR`, qua hàm | không |
| `profile_devices` | R/C/U/D thiết bị do mình đăng ký, cho hồ sơ xem được | không | không | không |
| `profile_share_links` | chủ: R (trừ `token_hash`); C/thu hồi qua hàm. Người có liên kết xem bản tóm tắt qua Edge Function | không | không | không |
| `specialties`, `doctors`, `doctor_schedules`, `doctor_schedule_exceptions` | R | R | R; U `bio` của mình | R/C/U/D |
| `appointments` | R của hồ sơ xem được; chủ hồ sơ đặt, hủy (trước 2 giờ) qua hàm | R tất cả trừ `symptoms_note` (qua view); đổi trạng thái qua hàm | R lịch của mình trừ `symptoms_note` (qua view); đổi trạng thái qua hàm | R (không có `symptoms_note`); hủy ca đang khám dở của bác sĩ bị khóa tài khoản, qua hàm |
| `medical_records` | R đã ký, của hồ sơ xem được | không | R `is_treating_doctor` hoặc do mình lập; C/U qua hàm, khóa sau `signed_at` | không |
| `lab_orders_and_results` | R hồ sơ xem được; chủ: C nguồn `OCR_UPLOAD` qua hàm | không | R `is_treating_doctor`; C/U qua hàm | không |
| `prescriptions`, `prescription_items` | R hồ sơ xem được; chủ: C `OCR_EXTERNAL` qua hàm | không | R `is_treating_doctor`; C qua hàm lưu đơn | không |
| `medication_logs` | R hồ sơ xem được; đổi trạng thái qua `confirm_medication` (chủ và thành viên) | không | R `is_treating_doctor` | không |
| `active_ingredients`, `drugs`, `drug_ingredients`, `drug_interactions`, `drug_condition_rules`, `icd10_codes`, `lab_test_catalog` | R | R | R | R/C/U/D |
| `knowledge_embeddings` | chỉ qua `match_knowledge` | không | chỉ qua `match_knowledge` | R; ghi qua `upsert_knowledge_document`, `set_knowledge_document_active` |
| `triage_red_flag_rules` | chỉ qua `check_red_flags` | chỉ qua `check_red_flags` | chỉ qua `check_red_flags` | R/C/U/D |
| `audit_logs` | không | không | không | R |
| `notification_outbox` | không | không | không | R (theo dõi lỗi gửi) |
| `user_consents` | R/C dòng của mình; rút lại qua hàm | không | không | R |

Storage `medical-files`: đọc theo `private.can_read_medical_file` (bác sĩ của ca; chủ hồ sơ và thành viên khi đã ký, xem mục 3.9); ghi qua hàm hoặc Edge Function. Từ 2026-12-26 phải gọi `open_lab_file(mã chỉ định)` trước: hàm ghi một dòng `READ` loại `lab_file` rồi trả đường dẫn, và Storage chỉ cho đúng người gọi đọc đúng tệp đó trong 1 phút sau dòng nhật ký. Đường dẫn ký do ứng dụng tạo hết hạn sau 60 giây. Giới hạn đã biết: Storage chỉ kiểm quyền lúc tạo đường dẫn, nên người có quyền tự gọi API có thể xin đường dẫn hạn dài và dùng lại mà không thêm dòng nhật ký (mục 49 của `../90-decisions-pending.md`).

## 6. Hàm cho trợ lý và thống kê (luồng 5)
- `get_copilot_context(profile_id, context_type, context_id)`: `security definer`; kiểm `can_view_profile` và đồng ý `AI_PROCESSING`; `LAB_RESULT` chỉ nhận kết quả gắn bệnh án đã ký hoặc phiếu OCR; trả ngữ cảnh tối thiểu không định danh (tuổi, giới, chỉ số, mã và tên ICD-10, hoạt chất đơn còn hiệu lực, dị ứng, bệnh nền); ghi `audit_logs` `READ` với `metadata.feature = COPILOT`.
- `admin_stats_bookings`, `admin_stats_cancellations`, `admin_stats_specialty_distribution`, `admin_stats_drug_warnings`, `admin_stats_ai_usage`, cùng tham số (`from`, `to`, `bucket` ngày hoặc tuần): `security definer`, kiểm `app_role() = 'admin'`, khoảng tối đa 366 ngày, gộp theo giờ `Asia/Ho_Chi_Minh`, chỉ trả số đếm đã gộp. Cách tính: luồng 5 mục 5.
