# Kế hoạch: Phase 7, nhắc uống thuốc

- **Ngày**: 2026-12-26
- **Trạng thái**: Claude tự duyệt trong thời gian người dùng giao toàn quyền (sáng 26/12); người dùng đồng ý các quyết định và duyệt gộp cùng ngày; xong, đã gộp vào `main` (commit gộp `859306a`)
- **Liên quan**: FR-04.1 đến FR-04.3; luồng 4 mục 3 đến 8; `database-design.md` mục 3.3, 3.16, 4.10; ADR-0002, 0005; mục 25, 33, 37, 41 của `docs/90-decisions-pending.md`

## Bối cảnh

Ký đơn đã sinh sẵn từng liều vào `medication_logs` (Phase 6), hủy đơn đã chuyển liều chưa tới sang `CANCELLED`. Chưa có gì đọc các dòng đó: app không nhắc, không ai xác nhận được, liều quên không được đánh dấu, bác sĩ chưa thấy tỷ lệ tuân thủ. Phần quét đơn giấy (OCR) của luồng 4 để phase khác.

## Mục tiêu

Ký đơn xong, máy của đúng người nhắc đúng giờ; bấm "Đã uống" hoặc "Bỏ qua" ngay trên thông báo hoặc trong app; liều quá 60 phút thành "Quên"; bác sĩ thấy tỷ lệ tuân thủ khi tái khám.

**Đạt khi:** ký đơn 3 thuốc khác giờ, máy đã bật nhắc hồ sơ đó lên lịch đúng các mốc, máy khác thì không; bấm nút trên thông báo thì liều đổi trạng thái; bấm hai lần không đổi thêm gì; người ngoài, lễ tân, quản trị viên không đọc được liều nào.

## Quyết định (Claude tự chốt khi được giao toàn quyền, người dùng đã đồng ý 2026-12-26)

| # | Điểm | Quyết định | Vì sao |
|---|---|---|---|
| D1 | Mục 33, liều bị bỏ vì ký sau giờ uống | Dời sang cuối đợt, ngày kết thúc lùi theo (phương án a) | Số lượt nhắc bằng số thuốc đã cấp; đơn 1 ngày ký buổi chiều vẫn có lượt nhắc |
| D2 | Máy nào nhắc | Mỗi hồ sơ có một công tắc "Nhắc trên máy này", người dùng tự bật. Hồ sơ đã có người thân liên kết thì app ghi rõ điều đó để tránh nhắc trùng | Quy tắc tự động ở luồng 4 mục 4 bỏ sót: mẹ mời bố xem hồ sơ của con thì máy mẹ ngừng nhắc; mời vợ xem hồ sơ của mình thì máy mình ngừng nhắc mình. Phần bù của quy tắc đó (báo đẩy khi quên uống) lại chưa có |
| D3 | Mặc định | Tắt | Như FR-02.4: chỉ xin quyền thông báo khi người dùng bật |
| D4 | Nội dung thông báo | Giờ, tên gọi và số thuốc; không có tên thuốc | Hiện trên màn hình khóa. Đơn đã đổi mà máy chưa kịp biết thì người dùng vẫn phải mở app để xem thuốc hiện tại |
| D5 | Xác nhận trước giờ | Chỉ các liều tới hết hôm nay | Tránh bấm nhầm cả tuần, vì đã xác nhận thì không đổi lại được (luồng 4 mục 6) |
| D6 | Tỷ lệ tuân thủ khi không ai xác nhận | Ghi "Chưa có liều nào được xác nhận", không hiện 0% | Người không dùng app có mọi liều thành `MISSED`; 0% sẽ làm bác sĩ hiểu sai |
| D7 | Mục 37 và 41 | Làm theo phương án (a) đã đề xuất | Việc còn dang dở, phương án đã ghi sẵn |

## Ngoài phạm vi

- **Cần bản cài riêng (development build), không chạy trong Expo Go**: thông báo đẩy (cần tài khoản Expo và Firebase của người dùng), ghi nhận nút bấm khi app Android đã tắt mà không mở app. Đợt này nút trên thông báo mở app rồi ghi, trên cả hai hệ. `notification_outbox` vẫn được ghi, chưa có nơi gửi.
- Cập nhật tức thì bằng Broadcast (mục 25). Màn hình thuốc tải lại khi mở và khi app trở lại.
- Quét đơn giấy, nhập tay đơn ngoài. Xác nhận liều trên web.

## Thiết kế

### Dữ liệu
Hàm `security definer`, `search_path = ''`, so vai trò bằng `is distinct from`, chỉ cấp quyền gọi cho `authenticated`. Bảng vẫn không cấp quyền trực tiếp.

| Hàm | Ai gọi được | Việc |
|---|---|---|
| `get_reminder_schedule(profile[])` | Chủ hồ sơ, thành viên | Các mốc sắp tới (tối đa 60) của những hồ sơ đã bật nhắc trên máy: `profile_id`, giờ, mã các liều. Không có tên thuốc |
| `get_medication_day(profile, ngày)` | Chủ hồ sơ, thành viên | Các liều trong ngày: thuốc, liều, giờ, trạng thái, được xác nhận hay không |
| `confirm_medication(mã liều[], trạng thái)` | Chủ hồ sơ, thành viên | Lũy đẳng, một câu `UPDATE` có điều kiện; trả trạng thái hiện tại |
| `get_adherence(profile, từ, đến, 'week' hoặc 'month')` | Chủ hồ sơ, thành viên, bác sĩ đang điều trị | Số liều uống, bỏ qua, quên theo kỳ |
| `private.mark_missed_doses()` | Chỉ `pg_cron`, mỗi 15 phút | `PENDING` quá 60 phút thành `MISSED`, một dòng `MEDICATION_MISSED` mỗi mốc |

- `mark_no_shows()` có từ Phase 4 nhưng chưa được lên lịch chạy; lên lịch cùng lúc vì đợt này mới bật `pg_cron`.
- D1 đặt trong `private.item_end_date`, dùng chung cho sinh liều, `end_date` của đơn và "thuốc đang dùng".

### Phân quyền, mã hóa, nhật ký
- Đọc liều và tỷ lệ tuân thủ ghi `READ`; xác nhận ghi `STATUS_CHANGE` một dòng mỗi hồ sơ, chỉ khi có dòng thật sự đổi, chỉ có số liều. Quản trị viên không đọc được dòng `MEDICATION_MISSED`. Payload của `notification_outbox` chỉ có mã hồ sơ và giờ.
- Trên máy: câu trả lời chờ gửi nằm trong kho mã hóa (`expo-secure-store`); thông báo đã hẹn do hệ thống thông báo giữ, chỉ có giờ, tên gọi, số thuốc và các mã. Không lưu tên thuốc. Đăng xuất thì xóa cả hai.
- Mã hóa đường truyền và ổ đĩa dựa vào nền tảng như phần còn lại.

### App
- Màn hình mới "Lịch uống thuốc" theo hồ sơ: công tắc "Nhắc trên máy này", chọn ngày, các mốc giờ, nút "Đã uống", "Bỏ qua" (hỏi lại vì không đổi lại được), tỷ lệ 7 ngày. Vào từ tab Sức khỏe, từ thẻ "Liều kế tiếp" ở Trang chủ và từ thông báo.
- **Quyền báo giờ chính xác (Android), thêm khi thử trên máy ảo**: không có quyền này thì Android 14 cho phép trễ tới 1 giờ. Khai báo `SCHEDULE_EXACT_ALARM`; màn hình thuốc báo và có nút mở trang cấp quyền, cấp xong thì lên lịch lại.
- Thông báo lịch khám và nhắc thuốc chung một danh sách, tối đa 60, sớm nhất trước.
- Mất mạng lúc bấm nút: giữ trong hàng đợi trên máy, gửi lại khi app mở lại.

### Web
- Tóm tắt hồ sơ trong trang khám: thêm tỷ lệ tuân thủ 30 ngày.
- `/admin/staff`: danh sách nhân viên, khóa và mở khóa (mục 37). Không cần hàm mới: quản trị viên đã sửa được `users.is_active` và trigger đã ghi nhật ký; trigger `guard_user_columns` thêm luật không tự khóa hay đổi vai trò của mình.
- Tệp xét nghiệm (mục 41): `open_lab_file(mã chỉ định)` ghi nhật ký rồi mới mở quyền đọc tệp cho đúng người gọi trong thời gian ngắn; Storage từ chối khi chưa qua hàm này.
- `/privacy` bỏ câu "nhắc thuốc chưa hoạt động", tăng `POLICY_VERSION`.

## Các bước

Mỗi bước viết kiểm thử trước, xem nó hỏng đúng lý do, rồi viết mã.

- **P1. Dữ liệu**: migration `medication_reminders`, pgTAP `30_medication_reminders_test.sql`, sửa số liều mong đợi ở các tệp cũ theo D1.
- **P2. `packages/shared`**: `medications.ts`, sinh lại kiểu dữ liệu, câu báo lỗi.
- **P3. App**: lịch nhắc, hàng đợi, màn hình; `node --test` cho phần tính toán; xem trên máy ảo.
- **P4. Web**: tuân thủ cho bác sĩ, mục 37, mục 41, `/privacy`; Playwright.
- **P5. Sửa các điểm lệch** từ đợt đối chiếu toàn dự án.
- **P6. Kiểm cuối** từ CSDL sạch, rà soát toàn nhánh bằng Opus, cập nhật tài liệu. **Không gộp, không đẩy**: người dùng đi thử và duyệt.

## Rủi ro

- **Đơn bị hủy khi app đang đóng**: chưa có thông báo đẩy nên lịch nhắc cũ còn trên máy tới khi mở app. Vì vậy thông báo không nêu tên thuốc (D4), và bấm "Đã uống" cho liều đã hủy thì app báo đơn đã đổi.
- **Mỗi máy chỉ giữ 60 mốc**: hồ sơ uống nhiều lần một ngày mà lâu không mở app thì hết nhắc. Mỗi lần mở app hoặc bấm xác nhận sẽ nạp tiếp.
- **Giờ ghi nhận khi mất mạng** là lúc máy chủ nhận, không phải lúc bấm; quá 60 phút thì "Bỏ qua" không còn ghi được, quá 12 giờ thì "Đã uống" cũng vậy.

## Cách kiểm chứng

Như mục "Chạy kiểm tra" của `CLAUDE.md`, thêm: ký đơn 3 thuốc khác giờ rồi xem lịch thông báo trên máy ảo Android; bấm nút trên thông báo; đăng nhập người khác để thấy không bị nhắc.
