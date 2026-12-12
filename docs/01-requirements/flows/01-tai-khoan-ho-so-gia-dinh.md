# Luồng 1: Tài khoản và hồ sơ sức khỏe gia đình (FR-01)

- **Ngày**: 2026-12-12
- **Trạng thái**: **đã chốt** (người dùng duyệt 2026-12-12; sửa 2026-12-13 theo kế hoạch Phase 2: mục 3, UC-01, UC-02, UC-04, UC-05, UC-08)
- **Căn cứ**: SRS 1.4 (FR-01, mục 3, mục 5, mục 7), ADR-0001, ADR-0002
- **Thiết kế dữ liệu đi kèm**: `../../02-architecture/database-design.md`

## 1. Tác nhân
| Tác nhân | Vai trò hệ thống | Kênh |
|---|---|---|
| Chủ tài khoản bệnh nhân | `patient` | App di động, web `(patient)` |
| Người thân có tài khoản riêng (ví dụ mẹ) | `patient`, là thành viên được liên kết của đúng một hoặc vài hồ sơ | App di động |
| Thành viên không có tài khoản (con nhỏ) | không có | không |
| Lễ tân | `receptionist` | Web `(reception)` |
| Bác sĩ | `doctor` | Web `(doctor)` |
| Quản trị viên | `admin` | Web `(admin)` |
| Bác sĩ tuyến ngoài | không đăng nhập, xem qua liên kết chia sẻ | Trình duyệt |

## 2. Quy tắc chung
- Đăng ký và đăng nhập bằng **email và mật khẩu** (Supabase Auth); SĐT chỉ là thông tin liên hệ, không dùng OTP.
- **Mỗi tài khoản đúng một vai trò.** Vai trò nằm ở `users.role`, đưa vào JWT dưới dạng claim `user_role` bằng Custom Access Token Hook. Giao diện đọc claim để điều hướng; quyền thật do RLS kiểm tra.
- Bệnh nhân tự đăng ký luôn là `patient`. Tài khoản nhân viên do quản trị viên tạo.
- Dữ liệu sức khỏe gắn với hồ sơ (`family_profiles.id`), không gắn với tài khoản.
- Không xóa cứng hồ sơ đã có dữ liệu y tế (xóa mềm). Không ai sửa hoặc xóa dữ liệu chuyên môn bác sĩ đã ký.
- Tệp (ảnh đơn thuốc, kết quả, PDF) nằm trong bucket riêng tư, chỉ truy cập bằng Signed URL hết hạn sau 15 phút.
- Lưu sự đồng ý xử lý dữ liệu sức khỏe khi đăng ký (`user_consents`, theo Nghị định 356/2025/NĐ-CP).
- Mọi lần đọc và thay đổi dữ liệu y tế ghi vào `audit_logs`.

## 3. Quyền với một hồ sơ
| Quyền | Chủ hồ sơ | Thành viên liên kết | Bác sĩ đang điều trị | Lễ tân |
|---|---|---|---|---|
| Xem thông tin hành chính | có | có | có | có |
| Sửa thông tin hành chính | có | không | không | có (hồ sơ vãng lai) |
| Xem nhóm máu, chiều cao, cân nặng, dị ứng, bệnh nền, bệnh án, xét nghiệm, đơn thuốc | có | có | có | không |
| Ghi nhóm máu, chiều cao, cân nặng **tự khai** | có | không | không | không |
| Thêm, sửa dị ứng và bệnh nền **tự khai** | có | không | có | không |
| Sửa dữ liệu bác sĩ đã ký | không | không | không | không |
| Xác nhận "Đã uống" / "Bỏ qua" | có | có | không | không |
| Nhận thông báo | có | có | không | không |
| Tạo, thu hồi liên kết chia sẻ; mời, thu hồi thành viên | có | không | không | không |

"Bác sĩ đang điều trị": có lịch hẹn của hồ sơ với chính bác sĩ đó ở trạng thái `CONFIRMED`, `CHECKED_IN`, `IN_CONSULTATION`, `TESTING`, hoặc đã `COMPLETED` chưa quá 24 giờ. Ngoài khoảng đó bác sĩ chỉ xem các ca khám do chính mình thực hiện.

## 4. Các ca sử dụng

### UC-01 Đăng ký tài khoản bệnh nhân (FR-01.1)
1. Nhập email, mật khẩu, họ tên, ngày sinh, giới tính (SĐT tùy chọn); đánh dấu đồng ý chính sách xử lý dữ liệu.
2. Supabase Auth tạo người dùng, gửi email xác nhận.
3. Trigger tạo dòng `users` (vai trò `patient`), hồ sơ `self`, và bản ghi `user_consents`, trong cùng một giao dịch. Lỗi bất kỳ bước nào thì đăng ký thất bại.

Mật khẩu từ 8 ký tự, không quá 72 byte.

Ngoại lệ:
- Email đã có tài khoản: web hiện cùng thông báo như đăng ký mới ("Kiểm tra hộp thư để xác nhận email."), không tạo thêm tài khoản và không báo trùng, để người lạ không dò được email nào có tài khoản qua trang đăng ký (gọi thẳng API của Auth thì vẫn dò được, `../../90-decisions-pending.md` mục 18.5).
- Chưa xác nhận email thì không đăng nhập được. Liên kết xác nhận có hiệu lực 1 giờ và dùng được một lần.
- Người khác đăng ký trước bằng email không phải của họ: chưa có cách xử lý, xem `../../90-decisions-pending.md` mục 15.

### UC-02 Đăng nhập và điều hướng (FR-01.1)
Web điều hướng theo `user_role` vào `(patient)`, `(reception)`, `(doctor)`, `(admin)`. App di động chỉ cho `patient`. Tài khoản `is_active = false` bị chặn bởi RLS; web hiện "Tài khoản đã bị khóa. Vui lòng liên hệ phòng khám." và xóa phiên, kể cả khi bị khóa giữa phiên. Tài khoản bị đổi vai trò giữa phiên cũng thấy thông báo này cho tới khi đăng nhập lại.

### UC-03 Quản trị viên tạo tài khoản nhân viên
Quản trị viên nhập email, họ tên, vai trò (`receptionist` hoặc `doctor`); bác sĩ kèm chuyên khoa, học vị, số chứng chỉ hành nghề, phòng. Edge Function (khóa `service_role`, chỉ khi người gọi là `admin`) mời qua email và tạo dòng `doctors`. Email đã có tài khoản thì từ chối (mỗi tài khoản một vai trò).

### UC-04 Quản lý hồ sơ thành viên (FR-01.2)
1. Chủ tài khoản thêm hồ sơ: họ tên, ngày sinh, giới tính, quan hệ, số BHYT, SĐT. Nhóm máu, chiều cao, cân nặng khai riêng, lưu ở bảng `profile_health_info`.
2. Thêm dị ứng (chọn hoạt chất trong danh mục hoặc nhập mô tả) và bệnh nền (chọn mã ICD-10 hoặc nhập mô tả); các mục này ghi nguồn "tự khai".
3. Xóa hồ sơ là xóa mềm; không xóa được hồ sơ `self`.

Ràng buộc: mỗi tài khoản đúng một hồ sơ `self` còn hiệu lực.

### UC-05 Liên kết người thân có tài khoản riêng (FR-01.2, FR-04.2)
1. Chủ hồ sơ nhập email tài khoản `patient` của người thân, chọn hồ sơ cần liên kết.
2. Hệ thống tạo lời mời (`profile_members`, trạng thái `INVITED`) và báo cho người thân.
3. Người thân chấp nhận thì trạng thái chuyển `ACTIVE`; từ đó người thân thấy hồ sơ này trong app (cạnh hồ sơ `self` của chính họ), nhận thông báo và xác nhận uống thuốc của hồ sơ này.
4. Chủ hồ sơ thu hồi bất cứ lúc nào (`REVOKED`); thiết bị của người thân ngừng nhận thông báo của hồ sơ đó ngay.

Ngoại lệ: email không có tài khoản và email của nhân viên cùng trả một lỗi `MEMBER_EMAIL_NOT_FOUND`, để không lộ email nhân viên (vẫn biết được email nào có tài khoản bệnh nhân); mời trùng; người thân từ chối.

### UC-06 Chuyển hồ sơ đang xem (FR-01.2)
Giao diện giữ hồ sơ đang chọn; mọi truy vấn kèm `profile_id`; RLS chỉ trả dữ liệu hồ sơ người dùng có quyền.

### UC-07 Dòng thời gian y tế (FR-01.3)
Hàm `get_medical_timeline(profile_id)` kiểm tra quyền, ghi `audit_logs`, trả sự kiện theo thời gian: lượt khám đã ký, kết quả xét nghiệm, đơn thuốc, tài liệu số hóa.

### UC-08 Chia sẻ hồ sơ an toàn (FR-01.4)
1. Chủ hồ sơ chọn thời hạn 30 phút hoặc 24 giờ. Hệ thống sinh mã ngẫu nhiên, chỉ lưu bản băm, trả liên kết và mã QR.
2. Người xem mở liên kết; Edge Function kiểm tra mã còn hạn, chưa thu hồi, giới hạn số lần thử; trả bản tóm tắt (họ tên, năm sinh, nhóm máu, dị ứng, bệnh nền, thuốc đang dùng); ghi `audit_logs`. "Thuốc đang dùng" thêm ở phase kê đơn, hiện bản tóm tắt chưa có phần này.
3. Chủ hồ sơ thu hồi bất cứ lúc nào. Liên kết cũng không dùng được khi chủ hồ sơ bị khóa hoặc không còn là bệnh nhân, hoặc khi hồ sơ bị xóa mềm.
4. Đủ 10 lần dùng mã sai trong 15 phút từ một địa chỉ thì địa chỉ đó bị chặn cho tới khi các lần sai đủ cũ, kể cả khi nhập mã đúng.

### UC-09 Lễ tân tạo hồ sơ vãng lai
Lễ tân tạo hồ sơ với `owner_user_id` để trống, có SĐT. Khi bệnh nhân đã có tài khoản và đến khám lần sau, lễ tân xác nhận trực tiếp rồi gắn hồ sơ vào tài khoản (không tự gắn theo SĐT).

### UC-10 Đăng ký thiết bị nhận thông báo (FR-04.2)
Sau khi người dùng cho phép thông báo, app lấy `expo_push_token` bằng `getExpoPushTokenAsync()` và gắn với các hồ sơ người dùng có quyền nhận (chủ hoặc thành viên `ACTIVE`). Token báo không hợp lệ khi gửi thì `is_active = false`.

## 5. Kiểm thử bắt buộc (pgTAP)
- Người dùng A không đọc, sửa, xóa được hồ sơ và dữ liệu y tế của người dùng B qua mọi bảng và mọi hàm.
- Thành viên liên kết chỉ thấy đúng hồ sơ được liên kết; sau khi thu hồi thì không thấy gì.
- Bệnh nhân không tự đổi `users.role`; mỗi tài khoản đúng một hồ sơ `self`.
- Lễ tân không đọc được nhóm máu, chiều cao, cân nặng, dị ứng, bệnh nền, bệnh án, đơn thuốc, `symptoms_note`.
- Bác sĩ đọc được EHR khi có lịch ở các trạng thái cho phép, không đọc được sau 24 giờ kể từ `COMPLETED` (trừ ca của chính mình).
- Quản trị viên không đọc được dữ liệu lâm sàng.
- Dữ liệu bác sĩ đã ký không sửa được.
- Liên kết chia sẻ hết hạn hoặc thu hồi không trả dữ liệu; còn hạn chỉ trả bản tóm tắt.
- Tạo 3 hồ sơ, chuyển hồ sơ, dữ liệu trả về đúng hồ sơ.

## 6. Quyết định đã chốt (2026-12-12)
| # | Câu hỏi | Quyết định |
|---|---|---|
| 1 | Người thân có điện thoại riêng | Tài khoản riêng, chủ hồ sơ liên kết vào đúng hồ sơ của họ qua `profile_members`; người thân xem, nhận thông báo, xác nhận uống thuốc của hồ sơ đó |
| 2 | Hồ sơ vãng lai | `owner_user_id` để trống, có SĐT; lễ tân xác nhận trực tiếp khi gắn vào tài khoản |
| 3 | Bác sĩ xem EHR | Lịch ở `CONFIRMED`, `CHECKED_IN`, `IN_CONSULTATION`, `TESTING`, hoặc trong 24 giờ sau `COMPLETED`; ngoài ra chỉ ca của mình |
| 4 | Quản trị viên và dữ liệu lâm sàng | Không xem; thống kê qua hàm tổng hợp |
| 5 | Đăng ký bằng SĐT | Không; email và mật khẩu |
| 6 | Nhân viên đồng thời là bệnh nhân | Mỗi tài khoản một vai trò |
| 7 | Lễ tân và `symptoms_note` | Không thấy |
| 8 | Bảng bổ sung | Nhận 9 bảng: `profile_members`, `profile_allergies`, `profile_conditions`, `profile_share_links`, `audit_logs`, `user_consents`, `doctor_schedule_exceptions`, `icd10_codes`, `lab_test_catalog` |
| | Mặc định khác | Bucket riêng tư, Signed URL 15 phút; bệnh nhân chỉ sửa thông tin hành chính và mục tự khai, không sửa dữ liệu bác sĩ đã ký; chủ hồ sơ thu hồi liên kết chia sẻ bất cứ lúc nào |
