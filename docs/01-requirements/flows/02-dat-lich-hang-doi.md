# Luồng 2: Đặt lịch khám chống trùng slot và điều phối hàng đợi (FR-02, FR-05.2)

- **Ngày**: 2026-12-12, cập nhật 2026-12-23 (Phase 5A, Phase 5B)
- **Trạng thái**: **đã chốt** (người dùng duyệt 2026-12-12, theo mặc định cả 10 câu)
- **Căn cứ**: SRS 1.5 (FR-02, FR-05.2, mục 5 bảng 6, 7, 24), ADR-0002, luồng 1 đã chốt
- **Tiêu chí của SRS**: hai yêu cầu đặt cùng slot cuối cùng lúc thì chỉ một thành công; lễ tân đổi trạng thái thì app bệnh nhân cập nhật dưới 2 giây.
- **Tiến độ mã**: Phase 4 (2026-12-13) xong tầng dữ liệu (bảng, máy trạng thái, mọi hàm RPC). Phase 5A (2026-12-23) xong giao diện quản trị viên (nhân viên, hồ sơ bác sĩ, ca làm việc, ngày nghỉ) và giao diện bệnh nhân (đặt lịch, xem phiếu, hủy lịch). **Phase 5B (2026-12-23) xong giao diện ngày khám**: lễ tân (`/reception` bảng điều phối và check-in bằng mã, `/reception/book` đặt hộ kèm tạo hồ sơ vãng lai, `/reception/waiting-room` màn hình phòng chờ) và bác sĩ (`/doctor` hàng đợi, gọi vào khám, chuyển xét nghiệm, gọi lại; hoàn tất ca bằng ký bệnh án trong trang khám từ Phase 6B). Cập nhật trực tiếp (Realtime) để ở phase di động.
- **Web cập nhật bằng tải lại định kỳ (polling), không phải Realtime.** Mục 6 dưới đây mô tả thiết kế Broadcast ban đầu; quyết định 2026-12-22 chuyển nó sang **phase di động** (nơi tiêu chí "dưới 2 giây" của SRS thực sự áp dụng, và app di động không vướng mục 18.3 của `90-decisions-pending.md` vì không dùng cookie trình duyệt). **Phase 5B hiện thực bằng component dùng chung `RefreshEvery`** (`apps/web/src/components/refresh-every.tsx`): gọi `router.refresh()` mỗi 5 giây, bỏ qua lượt khi tab bị ẩn (`document.hidden`), dùng ở `/reception`, `/doctor`, `/reception/waiting-room`. Xem `90-decisions-pending.md` mục 25.
- **Máy trạng thái không có cạnh `TESTING` → `COMPLETED` trực tiếp** (đúng bảng ở mục 4): bác sĩ phải gọi lại bệnh nhân (`call_patient`, `TESTING` → `IN_CONSULTATION`) rồi mới ký bệnh án để hoàn tất được. Hàng đợi của bác sĩ không có nút "Hoàn tất".
- **`mark_no_shows` chạy lúc 00:05 mỗi ngày** (giờ Việt Nam) từ Phase 7 (2026-12-26); trước đó hàm có nhưng chưa được đặt lịch chạy.
- **Lịch đã check-in mà không khám trong ngày** không tự đóng. Từ 2026-12-26 cổng lễ tân hiện riêng các lịch này để hủy.
- **Xem lịch ngày khác** (2026-12-26): `/reception?date=YYYY-MM-DD` cho lễ tân xem và hủy lịch của ngày bất kỳ. Gọi khám và check-in vẫn chỉ dành cho lịch hôm nay.
- **Tắt ca làm việc** (2026-12-26): `deactivate_doctor_schedule`, chỉ khi ca không còn lịch `CONFIRMED` từ hôm nay trở đi. Ca đã tắt không hiện nữa và không sửa được; cần dùng lại thì thêm ca mới. Ca đông luôn có lịch mới vào: tạm tắt "Đang nhận lịch" của bác sĩ, xử lý hết lịch cũ rồi tắt ca.
- **Ghi chú triệu chứng** (2026-12-26): bác sĩ chỉ đọc trong trang khám (`get_encounter`, có nhật ký), không thấy ở hàng đợi. Hàng đợi đọc view `appointments_for_doctor`.

## 1. Tác nhân và kênh
| Tác nhân | Việc làm | Kênh |
|---|---|---|
| Bệnh nhân (chủ hoặc thành viên hồ sơ) | Xem slot trống, đặt, hủy, theo dõi số thứ tự | App, web `(patient)` |
| Lễ tân | Đặt hộ (kể cả hồ sơ vãng lai), check-in, gọi số, điều phối | Web `(reception)` |
| Bác sĩ | Xem danh sách chờ, gọi vào khám, chuyển xét nghiệm, hoàn tất | Web `(doctor)` |
| Quản trị viên | Lịch làm việc, ngày nghỉ đột xuất | Web `(admin)` |
| Màn hình phòng chờ | Hiển thị số đang gọi theo phòng | Trang trong `(reception)` mở trên TV, đăng nhập tài khoản lễ tân |

Thành viên liên kết không đặt lịch; chỉ chủ hồ sơ và lễ tân đặt.

## 2. Tính slot trống
Hàm `get_available_slots(doctor_id, from_date, to_date)`:
1. Lấy các ca của `doctor_schedules` (theo thứ, `is_active`) trong khoảng ngày; cắt mỗi ca thành slot dài `slot_duration_minutes`.
2. Bỏ slot rơi vào `doctor_schedule_exceptions` (nghỉ cả ngày hoặc trong khoảng giờ).
3. Bỏ slot đã qua (theo giờ `Asia/Ho_Chi_Minh`) và slot quá 30 ngày kể từ hôm nay.
4. Với mỗi slot, số đã đặt = số lịch không ở `CANCELLED` hoặc `NO_SHOW`; còn trống = `max_patients_per_slot` trừ số đã đặt.

Kết quả chỉ để hiển thị; con số có thể cũ ngay sau khi trả về, nên kiểm tra cuối cùng luôn nằm trong hàm đặt lịch.

Danh sách bác sĩ có slot trống gần nhất theo chuyên khoa (FR-02.1, nối với gợi ý AI-02) dùng cùng hàm này.

## 3. Đặt lịch chống trùng slot
Hàm `book_appointment(profile_id, doctor_id, date, slot_start, symptoms_note)` chạy trong một giao dịch:
1. Kiểm tra quyền: `patient` phải là chủ hồ sơ; `receptionist` đặt được cho mọi hồ sơ (kể cả vãng lai).
2. Kiểm tra slot hợp lệ: khớp ca làm việc, không rơi vào ngày nghỉ, chưa qua, trong cửa sổ đặt trước, bác sĩ còn `is_active`.
3. Kiểm tra quy tắc chống đặt trùng của hồ sơ: không có lịch hiệu lực khác cùng bác sĩ trong ngày, không có lịch hiệu lực khác trùng giờ.
4. **Lấy khóa tư vấn theo giao dịch** (`pg_advisory_xact_lock`) với khóa tính từ (`doctor_id`, `date`, `slot_start`). Hai giao dịch cùng slot phải xếp hàng tại đây; giao dịch khác slot không bị chặn.
5. Đếm lại số lịch đang hiệu lực của slot. Nếu đã bằng `max_patients_per_slot` thì báo lỗi `SLOT_FULL` để giao diện đề nghị chọn giờ khác.
6. Tạo lịch ở trạng thái `CONFIRMED`, sinh `booking_code` ngẫu nhiên (duy nhất, không chứa thông tin cá nhân), ghi `audit_logs`.
7. Trả `booking_code`; mã QR của phiếu chỉ mã hóa `booking_code`.

Lý do dùng khóa: ở mức cô lập mặc định (`READ COMMITTED`), hai giao dịch cùng đếm thấy còn 1 chỗ rồi cùng thêm vào, gây vượt số lượng. Không dùng được ràng buộc unique vì một slot nhận nhiều bệnh nhân. Khóa theo slot là cách đơn giản, xác định, chỉ khóa đúng slot đang tranh chấp.

## 4. Máy trạng thái của lịch hẹn
| Từ | Sang | Ai | Hàm | Ghi chú |
|---|---|---|---|---|
| (mới) | `CONFIRMED` | chủ hồ sơ, lễ tân | `book_appointment` | `PENDING` để dành cho thanh toán trước |
| `CONFIRMED` | `CHECKED_IN` | lễ tân | `check_in(booking_code)` | chỉ đúng ngày hẹn; cấp số thứ tự |
| `CONFIRMED` | `CANCELLED` | chủ hồ sơ (đến 2 giờ trước giờ hẹn), lễ tân | `cancel_appointment` | ghi lý do |
| `CONFIRMED` | `NO_SHOW` | hệ thống cuối ngày | việc định kỳ `pg_cron` (chỉ SQL, không HTTP) | trả slot, thống kê tỷ lệ vắng |
| `CHECKED_IN` | `IN_CONSULTATION` | bác sĩ, lễ tân | `call_patient` | gọi vào phòng |
| `CHECKED_IN` | `CANCELLED` | lễ tân | `cancel_appointment` | bệnh nhân bỏ về |
| `IN_CONSULTATION` | `TESTING` | bác sĩ | `send_to_testing` | phải có chỉ định cận lâm sàng đang chờ (luồng 3) |
| `TESTING` | `IN_CONSULTATION` | bác sĩ, lễ tân | `call_patient` | có kết quả, quay lại phòng |
| `IN_CONSULTATION` | `COMPLETED` | bác sĩ | `sign_encounter` | ký bệnh án là đường hoàn tất duy nhất (luồng 3) |
| `IN_CONSULTATION`, `TESTING` | `CANCELLED` | bác sĩ của ca; quản trị viên khi tài khoản bác sĩ của ca đã bị khóa | `cancel_appointment` | bắt buộc có lý do; hủy luôn chỉ định xét nghiệm đang chờ |

Mọi chuyển trạng thái đi qua một hàm duy nhất kiểm tra bảng chuyển hợp lệ ở trên; chuyển sai báo lỗi `INVALID_TRANSITION`. Mỗi lần chuyển ghi `audit_logs` (`STATUS_CHANGE`) và cập nhật mốc thời gian tương ứng.

## 5. Check-in và số thứ tự
1. Lễ tân nhập `booking_code` (ô nhập mã 8 ký tự, không quét QR bằng camera — quyết định Phase 5A).
2. Hàm `check_in` kiểm tra lịch đúng ngày hôm nay, đang `CONFIRMED`.
3. Lấy khóa tư vấn theo (`doctor_id`, ngày) rồi cấp `queue_number` = số lớn nhất của bác sĩ trong ngày cộng 1 (theo thứ tự check-in). Unique (`doctor_id`, `appointment_date`, `queue_number`) là lớp chặn cuối.
4. Chuyển `CHECKED_IN`, ghi `checked_in_at`.

Đến trễ hoặc đến sớm so với giờ hẹn vẫn check-in được trong ngày; thứ tự gọi theo số thứ tự.

Giao diện (`/reception`, Phase 5B): ô nhập mã ở đầu trang, thành công hiện tên hồ sơ, tên bác sĩ, số thứ tự; `BOOKING_NOT_FOUND` (mã sai), `CHECK_IN_WRONG_DATE` (mã của ngày khác), `INVALID_TRANSITION` (check-in hai lần) hiện câu tiếng Việt tại ô. Bảng điều phối bên dưới liệt kê lịch hôm nay theo view `appointments_for_reception` (không có `symptoms_note`), nhóm theo bác sĩ, kèm nút "Gọi vào khám" và "Hủy".

## 6. Đồng bộ thời gian thực
Theo hướng dẫn của Supabase, dùng **Broadcast** do trigger trên bảng `appointments` phát ra, trên kênh riêng tư (private channel) có chính sách RLS trên `realtime.messages`:
| Kênh | Người nhận | Nội dung |
|---|---|---|
| `appointment:<id>` | người xem được hồ sơ (chủ, thành viên) | trạng thái, số thứ tự, số đang gọi của bác sĩ |
| `queue:<doctor_id>:<ngày>` | lễ tân, bác sĩ đó, màn hình phòng chờ | số thứ tự, trạng thái, phòng; **không có tên, không có `symptoms_note`** |

Payload được rút gọn trong trigger thay vì phát nguyên dòng, để không lộ cột nhạy cảm cho người không có quyền.

Tiêu chí "dưới 2 giây" áp dụng khi app đang mở (đăng ký kênh Broadcast). Khi app ở nền, bệnh nhân nhận **thông báo đẩy** qua Expo Push Service; thời gian của thông báo đẩy phụ thuộc dịch vụ bên ngoài nên không cam kết dưới 2 giây.

## 7. Thông báo đẩy khi đổi trạng thái
Theo ADR-0002 phần bổ sung:
1. Trigger ghi `notification_outbox` cùng giao dịch với việc đổi trạng thái (không chứa nội dung lâm sàng).
2. `pg_cron` mỗi phút dùng `pg_net` gọi Edge Function `process-notification-outbox`, gửi header `x-cron-secret` lấy từ Vault (không dùng khóa quản trị của dự án).
3. Edge Function kiểm tra `x-cron-secret`, gửi qua Expo Push Service tới token của chủ hồ sơ và thành viên `ACTIVE`, đánh dấu đã gửi, vô hiệu token không còn đăng ký.

### 7.1. Nhắc lịch khám trên máy (FR-02.4, bổ sung 2026-12-24)
1. Mặc định tắt. Người dùng bật ở Cài đặt, hoặc ở dòng mời trên phiếu vừa đặt; lúc đó ứng dụng mới xin quyền thông báo. Từ chối quyền thì mục nhắc vẫn tắt và có nút mở cài đặt của máy.
2. Mốc nhắc: 24 giờ và 2 giờ trước giờ hẹn, theo giờ Việt Nam. Mốc đã qua thì bỏ.
3. Chỉ tính lịch `CONFIRMED` của hồ sơ mình làm chủ. Danh sách lịch đổi thì ứng dụng xóa hết lời nhắc cũ và đặt lại. Đăng xuất thì xóa hết.
4. Nội dung chỉ có giờ và ngày. Bấm vào thì mở đúng phiếu, sau khi mở khóa nếu ứng dụng đang khóa.
5. Giới hạn: lịch bị hủy ở nơi khác khi ứng dụng chưa mở lại thì lời nhắc cũ vẫn hiện; phiếu mở ra cho thấy trạng thái mới. Hết khi có thông báo đẩy ở mục 7.
6. Ứng dụng không xin quyền báo thức chính xác, nên Android có thể báo trễ tới 1 giờ.

## 8. Quản trị lịch làm việc (FR-05.2)
- Thêm hoặc sửa ca: hàm kiểm tra không chồng giờ với ca khác của cùng bác sĩ cùng thứ; thời lượng slot 15, 20 hoặc 30 phút.
- Sửa ca khi đã có lịch hẹn trong tương lai thuộc ca đó: không cho giảm `max_patients_per_slot` xuống dưới số đã đặt, không cho đổi giờ làm lịch cũ rơi ra ngoài ca.
- Thêm ngày nghỉ đột xuất khi đã có lịch `CONFIRMED` trong khoảng đó: bị chặn, trừ khi quản trị viên xác nhận hủy hàng loạt; khi đó các lịch chuyển `CANCELLED` kèm lý do, ghi `notification_outbox` để báo bệnh nhân.
- Tiêu chí SRS: admin tạo ca mới thì slot hiện ngay trên giao diện đặt lịch (hàm `get_available_slots` tính trực tiếp từ bảng, không cần bước đồng bộ).

## 9. Quyết định đã chốt (2026-12-12)
| # | Nội dung | Quyết định |
|---|---|---|
| 1 | Trạng thái ban đầu | `CONFIRMED`; `PENDING` để dành cho thanh toán trước |
| 2 | `NO_SHOW` | Có; việc định kỳ cuối ngày |
| 3 | Hạn tự hủy | Đến 2 giờ trước giờ hẹn; sau đó qua lễ tân |
| 4 | Chống đặt trùng của hồ sơ | Không hai lịch hiệu lực cùng bác sĩ trong ngày; không hai lịch hiệu lực trùng giờ |
| 5 | Số thứ tự | Theo thứ tự check-in, riêng từng bác sĩ, từng ngày |
| 6 | Cửa sổ đặt trước | 30 ngày |
| 7 | Thông báo đẩy | `notification_outbox` + `pg_cron` + `pg_net`, xác thực bằng `cron_secret` riêng trong Vault qua header `x-cron-secret` (ADR-0002 phần bổ sung) |
| 8 | Màn hình phòng chờ | Trang trong `(reception)`, tài khoản lễ tân, chỉ số thứ tự và phòng |
| 9 | Thành viên liên kết đặt lịch | Không |
| 10 | Ngày nghỉ đột xuất khi đã có lịch | Chặn, trừ khi quản trị viên xác nhận hủy hàng loạt kèm thông báo |
| 11 | Nhắc lịch khám (2026-12-24) | Thông báo cục bộ trước 1 ngày và 2 giờ, mặc định tắt, không có tên người hay chuyên khoa |

Các hằng số (2 giờ, 30 ngày) đặt trong hàm CSDL, không làm màn hình cấu hình (giữ phạm vi đồ án).

## 10. Kiểm thử bắt buộc
- pgTAP: slot đủ chỗ thì `book_appointment` báo `SLOT_FULL`; slot ngày nghỉ, slot đã qua, slot ngoài ca bị từ chối; chuyển trạng thái sai báo `INVALID_TRANSITION`; bệnh nhân không đặt hộ hồ sơ của người khác; lễ tân không đọc `symptoms_note`; số thứ tự không trùng.
- **Đồng thời**: pgTAP chạy trong một phiên nên không mô phỏng được hai giao dịch song song. Cần một script kiểm thử mở nhiều kết nối cùng đặt slot cuối và khẳng định đúng một lần thành công (đặt trong `tests/` hoặc `scripts/`, chọn công cụ ở kế hoạch khởi tạo).
- Đầu-cuối: lễ tân đổi trạng thái trên web, app bệnh nhân nhận cập nhật qua Broadcast dưới 2 giây.

## 11. Thay đổi dữ liệu
Đã ghi vào `../../02-architecture/database-design.md` (mục 3.6, 3.7, 4.7, 4.10, 5).
