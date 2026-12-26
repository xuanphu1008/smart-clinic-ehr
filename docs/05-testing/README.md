# Kiểm thử

Cập nhật 2026-12-26 (Phase 7). Trang này chỉ ghi những gì đã có trong kho.

## Có gì
| Loại | Nơi | Số lượng | Lệnh |
|---|---|---|---|
| pgTAP: bảng, hàm CSDL, RLS | `supabase/tests/` | 36 tệp, 2183 test | `npm run db:test` |
| Đồng thời (Postgres thật): đặt lịch, ký đơn xung đột | `scripts/concurrent-booking.mjs`, `scripts/concurrent-signing.mjs` | 9 kịch bản | `npm run test:concurrency` |
| Đầu-cuối (Playwright) | `tests/e2e/` | 16 tệp, 224 test | `npm run test:e2e` |
| Hàm thuần của app di động | `apps/mobile/src/**/*.test.ts` | 12 tệp, 54 test | `npm test -w @smart-clinic/mobile` |
| Kiểm kiểu Edge Function (Deno) | `supabase/functions/` | 2 function | `npm run check:functions` |
| Kiểm kiểu TypeScript | toàn kho | | `npm run typecheck` |
| Màu web khớp màu app | `scripts/check-theme.mjs` | 38 biến, hai nền | `npm run check:theme` |
| Lint | chỉ `apps/web`; app di động chưa có cấu hình lint | | `npm run lint` |

Đếm lại: `grep "select plan(" supabase/tests/*.sql` và `npm run test:e2e -- --list`.

Chưa có: unit test cho `packages/shared`, kiểm thử giao diện app di động, kiểm thử `services/ai`, CI.

## Chuẩn bị
- `npm ci`.
- Docker đang chạy, rồi `npm run db:start`.
- Lần đầu chạy Playwright: `npx playwright install chromium`.

## pgTAP
```
npm run db:reset
npm run db:test
```
`db:reset` xóa dữ liệu cục bộ và chạy lại mọi migration. Mỗi tệp test chạy trong một giao dịch rồi hoàn tác, nên `db:test` không để lại dữ liệu.

`db:reset` nạp thêm `supabase/seed.sql` (34 mã ICD-10 tạm, chỉ trên máy). Tệp `08`, `10`, `11` xóa bảng mã trong giao dịch thử nên không phụ thuộc các mã này.

**Đã chạy `test:e2e` thì phải `db:reset` trước khi `db:test`.** Kiểm thử đầu-cuối để lại tài khoản trong CSDL, còn nhiều test pgTAP đếm tổng số dòng nên sẽ hỏng. Thứ tự gọn nhất: `db:reset`, `db:test`, `test:e2e`.

`npm run test:concurrency` (`scripts/concurrent-booking.mjs`, thêm ở Phase 4) mở nhiều kết nối Postgres thật, gọi `book_appointment` đồng thời vào cùng một slot `max_patients_per_slot = 1`, kiểm đúng một lượt đặt thành công và các lượt còn lại nhận `SLOT_FULL`. Cùng điều kiện với `db:test`: cần Supabase cục bộ đang chạy. Chạy ngay sau `db:test` (trước khi dữ liệu kiểm thử khác được tạo thêm). `scripts/concurrent-signing.mjs` (Phase 6A) cho hai bác sĩ ký cùng lúc hai đơn tương tác `HIGH` cho một hồ sơ: đúng một ca ký được, ca kia nhận `OVERRIDE_REASON_REQUIRED`; rồi gọi `prescribe_after_signing` hai lần cùng lúc cho một ca đã ký: một đơn được ký, lần kia nhận `PRESCRIPTION_ALREADY_ISSUED`.

| Tệp | Phạm vi |
|---|---|
| `01`–`05` | Đăng ký, claim vai trò, RLS của `users`, `family_profiles`, đồng ý, nhật ký, thiết bị |
| `06`, `07` | Thành viên hồ sơ; tài khoản bị khóa hoặc đổi vai trò khi token cũ còn hạn |
| `08` | Danh mục hoạt chất, ICD-10, tìm không dấu |
| `09` | Nhật ký đổi vai trò và khóa tài khoản |
| `10` | Nhóm máu, chiều cao, cân nặng, dị ứng, bệnh nền |
| `11` | Liên kết chia sẻ |
| `12` | Quy tắc thành viên (chỉ mời tài khoản đã xác nhận email, `list_profile_members`, `list_my_invitations`, chủ bị khóa thì thành viên mất quyền, đồng bộ tên hồ sơ `self`, giới hạn độ dài) |
| `13` | `staff_invitations`, `invite_staff`, `revoke_staff_invitation`, gán vai trò nhân viên qua `handle_new_user` |
| `14` | `specialties`, `doctors`, quyền bác sĩ chỉ sửa `bio` của mình, quyền ghi đầy đủ của quản trị viên |
| `15` | `doctor_schedules`, `doctor_schedule_exceptions`, `appointments`, `notification_outbox`, `is_treating_doctor`, view `appointments_for_reception` |
| `16` | RPC lịch hẹn: `get_available_slots`, `book_appointment`, máy trạng thái (`check_in`, `call_patient`, `send_to_testing` đòi có chỉ định đang chờ, `cancel_appointment`, `mark_no_shows`), quản trị ca làm việc và ngày nghỉ |
| `17` | View `doctors_directory` (không có `license_number`), trigger `appointments_guard_note` giới hạn `symptoms_note` 500 ký tự qua `book_appointment` |
| `18` | `book_appointment` từ chối `DOCTOR_INACTIVE` khi tài khoản bác sĩ bị khóa (`users.is_active = false`) dù `doctors.is_active` còn true; mở khóa thì đặt lại được |
| `19` | `family_profiles_select` thêm nhánh `is_treating_doctor(id)`: bác sĩ đang điều trị đọc được tên hồ sơ, bác sĩ khác không đọc được, vẫn không ghi được |
| `20` | `account_deletion_requests`: quyền đọc, gửi trùng, rút lại; `complete_account_deletion` khóa tài khoản, thu hồi thành viên hai chiều, liên kết, thiết bị, hủy lịch sắp tới; bị chặn khi có lần khám chưa xong và khi đó không đổi gì; số dòng nhật ký |
| `21` | `medical_records`: tạo nháp khi gọi vào khám, ngưỡng sinh hiệu ở hai biên, chẩn đoán, dị ứng và bệnh nền do bác sĩ ghi, bác sĩ kết thúc ca giữa chừng, khóa sau ký, từ chối mọi vai trò khác |
| `22` | `lab_test_catalog`, `lab_orders_and_results`: chỉ định, nhập và nhập lại kết quả, cờ thấp hoặc cao do CSDL tính, hủy chỉ định, chính sách tệp của bucket `medical-files` |
| `23` | Danh mục thuốc, tương tác, quy tắc bệnh nền: số dòng đã nạp, nguồn của từng cặp, ràng buộc, `search_drugs`, chỉ quản trị viên ghi được |
| `24` | Đơn thuốc nháp và kiểm tra an toàn: trùng hoạt chất, tương tác ba mức, dị ứng, dị ứng cùng nhóm, bệnh nền, đơn còn hiệu lực, giới hạn của từng dòng thuốc, khóa sau ký, thời gian kiểm dưới 800 ms |
| `25` | `sign_encounter`, `cancel_prescription`, `replace_prescription`, `prescribe_after_signing`, `get_patient_ehr`: điều kiện ký, lý do và dấu vết cảnh báo mức cao, `medication_logs`, hạn 24 giờ, nhật ký |
| `26` | Nhân viên bị khóa hoặc bị đổi vai trò mất quyền ngay dù phiên còn hạn; quản trị viên hủy ca của bác sĩ bị khóa |
| `27` | Bác sĩ tắt nhận lịch vẫn gọi khám, mở, ký được ca đang có, nhưng không nhận lịch mới; ghi dị ứng trong 24 giờ sau ký: ai được ghi, mốc hết hạn, nhật ký, kiểm tra an toàn thấy ngay; tài khoản bị khóa thì mất hết |
| `28` | `get_visit_result`, `get_medical_timeline`, `export_prescription`, tệp xét nghiệm: từng vai trò được và không được đọc, ca chưa ký, đúng tập trường, không lộ lý do vẫn kê và kết quả kiểm tra an toàn, đơn hủy và đơn thay, mã QR không đổi được, số dòng nhật ký |
| `29` | `lookup_prescription`: hợp lệ, đã hủy, hết hạn, mã sai, đơn nháp, hồ sơ đã xóa, chủ bị khóa; giới hạn 10 lần sai chung với liên kết chia sẻ; mã QR không vào nhật ký |
| `30` | Nhắc uống thuốc: sinh liều, lịch nhắc theo máy, xác nhận, tỷ lệ uống, quyền của từng vai trò |
| `31` | Đặt lịch chen ngang với đổi ca, thêm ngày nghỉ, đặt trùng |
| `32` | Mở tệp xét nghiệm có nhật ký; quản trị viên khóa tài khoản nhân viên |
| `33` | Ghi chú triệu chứng: bác sĩ, lễ tân không đọc được ngoài `get_encounter`; view `appointments_for_doctor` |
| `34` | `deactivate_doctor_schedule`: còn lịch, hết lịch, sai vai trò, sửa ca đã tắt |
| `35` | `link_walk_in_profile`, `unlink_walk_in_profile`: hồ sơ trống và không trống, lệch ngày sinh, tài khoản không hợp lệ, trả lại thông tin gốc khi gỡ |
| `36` | Hồ sơ đã xóa mềm không nhận dữ liệu mới; dị ứng, bệnh nền do bác sĩ ghi vẫn nhận |

## Playwright
```
npm run test:e2e
npm run test:e2e -- share.spec.ts
```
- Cần Supabase cục bộ đang chạy và cổng 3000 còn trống: lệnh tự build rồi chạy web ở `http://localhost:3000`.
- Không cần tạo `.env.local`: địa chỉ và khóa đọc từ `supabase status`. Kiểm thử từ chối chạy nếu Supabase không nằm trên máy này.
- Mọi ca `share.spec.ts` hỏng cùng lúc (mã 503) thì xem `docker ps -a`: container `supabase_edge_runtime_smart-clinic-ehr` có thể đã tắt. Bật lại bằng `docker start supabase_edge_runtime_smart-clinic-ehr`.
- Trong shell mà Next báo lỗi EXDEV khi ghi cấu hình telemetry, lệnh build chạy riêng cần `NEXT_TELEMETRY_DISABLED=1`; `test:e2e` đã tự đặt.

| Tệp | Test | Phạm vi |
|---|---|---|
| `auth.spec.ts` | 15 | Mỗi vai trò vào đúng cổng, sai mật khẩu, tài khoản bị khóa trước và giữa phiên, đăng xuất, mã phần tử không trùng |
| `register.spec.ts` | 22 | Đăng ký không mật khẩu, trang xác nhận có nút bấm, đồng ý hai lần, liên kết dùng một lần, quên mật khẩu, `/privacy`, tiêu điểm về ô sai hoặc thông báo khi gửi lỗi bằng bàn phím |
| `profiles.spec.ts` | 23 | Danh sách, thêm, sửa, xóa hồ sơ; gõ thẳng đường dẫn của hồ sơ người khác; khóa giữa phiên; biểu mẫu mở lại luôn sạch |
| `health.spec.ts` | 21 | Chỉ số, dị ứng, bệnh nền: số kiểu Việt Nam, giới hạn, "Chưa khai báo", khóa biểu mẫu khi đang lưu, chỉ mở hồ sơ mới ghi nhật ký đọc |
| `members.spec.ts` | 12 | Mời, chấp nhận, từ chối, thu hồi thành viên; gọi thẳng hành động; chủ bị khóa |
| `share.spec.ts` | 34 | Edge Function `view-shared-profile` (xem, thu hồi, body sai, CORS, giới hạn số lần thử) và `verify-prescription` (hợp lệ, đã hủy, body sai, khóa sai, giới hạn số lần thử); liên kết chia sẻ có thuốc đang dùng; tạo và thu hồi liên kết, mã QR; trang `/share`; đồng hồ thiết bị lệch; mã không lọt lên máy chủ web |
| `admin-account-requests.spec.ts` | 4 | Hoàn tất yêu cầu xóa thì khóa tài khoản và bệnh nhân không đăng nhập được, bị chặn khi có lần khám chưa xong, yêu cầu được rút trong lúc trang đang mở, lễ tân gõ thẳng đường dẫn |
| `admin-staff.spec.ts` | 4 | Mời nhân viên, đăng ký đúng email vào đúng cổng, mời trùng bị từ chối, thu hồi rồi mời lại, lễ tân gõ thẳng đường dẫn quản trị |
| `admin-doctors.spec.ts` | 2 | Tạo hồ sơ bác sĩ từ tài khoản đã mời, sửa phòng, tắt nhận lịch, số chứng chỉ trùng bị từ chối |
| `admin-schedule.spec.ts` | 6 | Thêm ca làm việc, ca chồng giờ, ca không chia hết khung giờ (lỗi chung, không vào trang lỗi), giảm số bệnh nhân mỗi khung giờ dưới số đã đặt, ngày nghỉ đụng lịch đã đặt phải xác nhận mới hủy; tắt ca còn lịch bị từ chối, hết lịch thì tắt được |
| `appointments.spec.ts` | 8 | Bệnh nhân xem danh sách và phiếu khám, hủy khi còn hơn/trong vòng 2 giờ, gõ thẳng đường dẫn phiếu của hồ sơ người khác; đặt lịch đầu-cuối, đặt trùng bác sĩ trong ngày, slot vừa hết chỗ, ghi chú quá dài |
| `reception.spec.ts` | 14 | Check-in bằng mã: đúng có số thứ tự, mã sai, mã của ngày khác, check-in hai lần; hủy tại quầy kèm lý do; đặt hộ cho hồ sơ sẵn có; tạo hồ sơ vãng lai rồi đặt (kiểm `owner_user_id` rỗng); bệnh nhân gõ thẳng `/reception` bị đẩy về cổng của mình; xem và hủy lịch của ngày khác; gắn hồ sơ vãng lai vào tài khoản, bệnh nhân thấy kết quả cũ, gỡ ra thì mất quyền xem |
| `doctor-queue.spec.ts` | 8 | Bác sĩ chỉ thấy bệnh nhân của mình; đi hết máy trạng thái gọi vào khám → xét nghiệm (bị chặn khi chưa có chỉ định) → gọi lại; chưa có hồ sơ bác sĩ thì thấy câu nhắc; màn hình phòng chờ hiện số đang gọi, không hiện tên bệnh nhân; hàng đợi không hiện ghi chú triệu chứng, trang khám thì có |
| `encounter.spec.ts` | 23 | Trang khám: dị ứng nặng đứng đầu, số dòng nhật ký đọc, sinh hiệu sai ngưỡng giữ chữ đã gõ, tìm mã bệnh bằng bàn phím và mã cấm làm bệnh chính, bác sĩ ghi và xóa dị ứng, bệnh nền mà không mất chữ đang gõ, ca chưa ký của ngày trước, bác sĩ khác gõ thẳng đường dẫn; xét nghiệm: chỉ định, cờ cao thấp, tệp đúng 10 MB và quá 10 MB, bác sĩ khác không mở được tệp, hủy có lý do; kê đơn: giờ gợi ý, tổng số lượng, lưu nháp, cảnh báo hiện lại khi đổi thuốc, chẩn đoán, dị ứng, mất mạng thì không báo an toàn, thuốc của đơn khác, thuốc đã ngừng dùng; ký: còn thiếu hay chưa lưu thì chưa ký được, cảnh báo mức cao phải có lý do, cảnh báo đổi thì hiện lại; bỏ về; kê, thay, hủy, kê lại đơn sau ký; kê đơn sau ký vẫn thấy dị ứng, bệnh nền, thuốc đang dùng; ghi thêm dị ứng sau ký thì đơn đang kê được kiểm tra lại ngay; bác sĩ tắt nhận lịch vẫn ký được ca đang có; quá 24 giờ chỉ xem; quản trị viên hủy ca của bác sĩ bị khóa; mất kết nối lúc lưu hay lúc ký thì giữ chữ đã gõ; rời trang khi còn phần chưa lưu thì hỏi trước |
| `patient-results.spec.ts` | 9 | Bệnh nhân đi từ phiếu khám tới kết quả, mở tệp xét nghiệm, đọc chữ và mã QR trong PDF thật (gồm ký tự μ, →, β; dùng `unpdf` và `jsqr`, chỉ cho test); dòng thời gian ở 375; `/share` hiện thuốc kèm câu có thể chưa đủ; đơn bị hủy thì không mở được PDF và `/verify` báo đã hủy; mã QR không tới máy chủ web; người khác, lễ tân, người chưa đăng nhập gõ thẳng đường dẫn; bác sĩ mở PDF; mã sai dạng. Qua API thật: bác sĩ ký xong thì bệnh nhân đọc được kết quả, dòng thời gian, đơn thuốc, tải được tệp xét nghiệm; người ngoài, lễ tân, quản trị viên không đọc được |
| `portal.spec.ts` | 16 | Đi lại trong các cổng; nền sáng, tối theo máy; không cuộn ngang ở 375; tải lại định kỳ không đóng hộp hủy, không mất chữ đang gõ; hai bác sĩ trùng tên; trang gia đình hiện lịch gần nhất và không ghi nhật ký đọc; phiếu khám ở 375×812; đặt lịch: thiếu giờ, giờ hoặc ngày vừa hết chỗ, bác sĩ vừa báo nghỉ, chỉ dùng bàn phím |

Đặt lịch trong kịch bản dùng `chooseSlot` (`support/actions.ts`) để chọn ngày và giờ, rồi mới bấm "Đặt lịch".

Máy tải nặng thì bước đăng nhập dễ quá giờ khi chạy song song: `npm run test:e2e -- --workers=2` (hoặc `1`).

Các tệp dùng chung tài khoản nhân viên cố định (`staff('admin')`, `staff('receptionist')`). Mật khẩu của các tài khoản này sinh ngẫu nhiên một lần cho mỗi lượt chạy (`STAFF_TEST_PASSWORD`, đặt trong `playwright.config.ts`), nên nhiều worker gọi cùng lúc không làm hỏng đăng nhập của nhau. Trước 2026-12-26 mỗi lần gọi đặt lại một mật khẩu mới, là nguyên nhân các lần chập chờn ở bước đăng nhập nhân viên.

Chạy lại `admin-doctors.spec.ts` mà chưa `db:reset` thì hỏng ở số chứng chỉ trùng, vì số này cố định trong test.

Trang đã mở không đóng khi quyền bị thu hồi: trang liên kết chia sẻ chỉ mất nội dung khi hết hạn (đếm từ thời gian còn lại do máy chủ gửi), khi rời trang, hoặc ở lần tải kế tiếp; trang hồ sơ của thành viên bị thu hồi đổi ở lần tải kế tiếp. Trang chứa dữ liệu cá nhân bị làm trống khi rời trang (`pagehide`) và tự tải lại khi Back khôi phục. Các test kiểm phần hết hạn, rời trang và Back. Việc trang đã mở vẫn còn sau khi bị thu hồi được ghi lại từ mã, không có test riêng.

Ghi chú vận hành: edge runtime cục bộ không nạp lại function đã sửa. Sửa `supabase/functions/` xong thì chạy `npm run db:reset` hoặc khởi động lại container `supabase_edge_runtime_*` trước khi chạy test function.

`createDoctorAccount` (`support/local-stack.ts`, thêm Phase 5B) tạo tài khoản bác sĩ đăng nhập được bằng cách chèn thẳng vào `auth.users` (một câu lệnh, kèm `raw_app_meta_data.app_role`) rồi đặt mật khẩu qua `PUT /auth/v1/admin/users/{id}`. **Không dùng `POST /auth/v1/admin/users` với `app_metadata`** cho vai trò khác `patient`: GoTrue tạo dòng trước rồi mới ghi `app_metadata` sau, nên trigger `handle_new_user()` thấy `raw_app_meta_data` rỗng lúc insert, rơi vào nhánh mặc định `patient` và báo `CONSENT_REQUIRED`.

## Mobile
`npm test -w @smart-clinic/mobile` chạy `node --test` cho máy trạng thái đăng nhập, các bước đăng ký, bộ lưu phiên chia khúc, chia lịch sắp tới và đã qua, gom khung giờ theo buổi và giờ sớm nhất, thứ tự dị ứng, màu của từng người, tương phản của hai bảng màu, thời điểm khóa ứng dụng, các mốc nhắc lịch khám, định dạng ngày và tiền (không cần Docker). Tệp có test chỉ được `import type` từ `@smart-clinic/shared`, vì Node không phân giải được các import không đuôi trong gói đó.

Giao diện chưa có test tự động, kiểm tay trên máy ảo hoặc điện thoại:
- Đăng nhập sai và đúng, mở lại app còn phiên, đăng xuất, nút Back.
- Đặt lịch: thành công, nhấn đúp, khung giờ vừa hết chỗ, trùng bác sĩ trong ngày, bác sĩ không có giờ trống.
- Phiếu khám: QR khớp mã phiếu, check-in khi phiếu đang mở thì hiện số thứ tự, hủy lịch, hủy khi còn dưới 2 giờ.
- Hồ sơ chỉ xem không đặt và không hủy được. Đổi người thì dị ứng đổi theo, mỗi lần mở chỉ thêm một dòng nhật ký đọc.
- Bấm Quay lại sau khi báo hết chỗ thì màn xem lại vẫn còn lời báo.
- Mất mạng rồi "Thử lại", nền sáng và tối, cỡ chữ hệ thống 1.3 và 2.0 (cả khi bàn phím mở), giảm chuyển động.
- Khóa ứng dụng: bật và tắt đều hỏi mã, quay lại trước và sau thời gian đã chọn, hủy hộp mã khóa, máy không đặt khóa màn hình, đang mở bảng hủy lịch, đăng xuất từ màn khóa.
- Nhắc lịch khám: từ chối rồi cho phép quyền, hủy lịch và đăng xuất thì lời nhắc mất, xem các mốc đã đặt bằng `adb shell dumpsys alarm`.
- Xóa tài khoản: gửi khi chưa tích, gửi, rút lại; quản trị viên hoàn tất trên web trong khi app đang mở thì app về màn chào và báo tài khoản đã bị khóa.
- Chỉ kiểm được trên bản cài thật (development build), vì Expo Go 58.0.7 trên Android tự dừng khi bấm vào thông báo và báo lỗi khi tạo kênh thông báo: bấm thông báo mở đúng phiếu, kênh "Nhắc lịch khám". Đường mở phiếu mới được thử bằng sự kiện bấm giả lập.
- Khi rời một trang có để trống màn hình trước khi trượt không (đang gặp trong Expo Go, cần xem trên bản cài thật).

## Edge Function
`npm run check:functions` kiểm kiểu bằng Deno 2.1.4 (tải qua `npx`, lần đầu cần mạng). `npm run typecheck` không xét mã Deno. Hành vi của function được kiểm trong `share.spec.ts`. Trước khi triển khai còn một phép kiểm tay từ hai mạng khác nhau, ghi ở `../../supabase/README.md`.

## Trước khi báo xong một phase
`npm ci`, `npm run lint`, `npm run typecheck`, `npm run check:theme`, `npm run check:functions`, `npm run build -w @smart-clinic/web`, `npm run db:reset`, `npm run db:test`, `npm run test:concurrency`, `npm run db:reset`, `npm run test:e2e`, `npm test -w @smart-clinic/mobile`, `cd apps/mobile && npx expo-doctor`. Kết quả ghi ở `../04-progress/PROGRESS.md`.
