# Kế hoạch: đợt việc nhỏ (mục 43, 44, 45 và gắn hồ sơ vãng lai)

- **Ngày**: 2026-12-26
- **Trạng thái**: đã duyệt (2026-12-26), xong trên nhánh `feat/dot-viec-nho`, chờ người dùng đi thử rồi mới gộp
- **Liên quan**: mục 43, 44, 45, 47 của `docs/90-decisions-pending.md`; luồng 1 (UC-09), luồng 2; `database-design.md` mục 3.6, 3.7 và bảng phân quyền; ADR-0002, ADR-0006

## Mục tiêu

Bốn việc nhỏ, làm xong trước Phase 8:

1. **Mục 43:** lễ tân xem và hủy được lịch của ngày khác.
2. **Mục 44:** quản trị viên tắt được một ca làm việc không còn dùng.
3. **Mục 45:** ghi chú triệu chứng chỉ đọc được trong trang khám, nơi mỗi lần mở đều có nhật ký.
4. **UC-09:** lễ tân gắn hồ sơ vãng lai vào tài khoản của bệnh nhân.

**Đạt khi:**
- Lễ tân chọn ngày mai, hủy một lịch, khung giờ đó trống lại.
- Ca còn lịch sắp tới thì không tắt được; hết lịch thì tắt được và không ai đặt vào ca đó nữa.
- Bác sĩ và lễ tân gọi thẳng API cũng không lấy được ghi chú triệu chứng ngoài `get_encounter`.
- Khách vãng lai có tài khoản, được gắn hồ sơ thì thấy kết quả khám cũ trên web và app; gỡ ra thì mất quyền xem ngay.

## Quyết định

| Điểm | Quyết định | Ai chốt |
|---|---|---|
| Xem ngày khác | Ô chọn ngày ở `/reception` | Người dùng |
| Tắt ca | Chỉ khi không còn lịch sắp tới | Người dùng |
| Ghi chú triệu chứng | Bỏ khỏi hàng đợi, chặn ở CSDL | Người dùng |
| Tài khoản đã có hồ sơ "Bản thân" | Hồ sơ đó còn trống thì hồ sơ vãng lai thay vào; đã có dữ liệu thì hồ sơ vãng lai nằm riêng, quan hệ "Khác". Không gộp dữ liệu | Người dùng |
| Gắn nhầm | Lễ tân gỡ được trong 24 giờ | Người dùng |
| Ca đã tắt | Ẩn khỏi danh sách, không có nút bật lại. Cần dùng lại thì thêm ca mới | Đề xuất, chờ duyệt |
| Cách tìm tài khoản để gắn | Tìm theo họ tên hoặc số điện thoại như ô tìm hồ sơ hiện có. Lễ tân không phải biết email | Đề xuất, chờ duyệt |
| Gắn cho chính người đó | Ngày sinh và giới tính của hai hồ sơ phải khớp, sai thì từ chối | Đề xuất, chờ duyệt |

## Ngoài phạm vi

- Gộp dữ liệu của hai hồ sơ. Bệnh án và đơn đã ký bị khóa, không chuyển sang hồ sơ khác được.
- Dời lịch sang giờ khác; lễ tân vẫn hủy rồi đặt lại.
- Bật lại ca đã tắt.
- Bệnh nhân tự yêu cầu gắn hồ sơ, hoặc tự gắn theo số điện thoại.
- Báo cho bệnh nhân bằng email hay thông báo đẩy khi hồ sơ được gắn.

## Thiết kế

### 1. Ghi chú triệu chứng (mục 45)

Hiện bác sĩ đọc thẳng bảng `appointments`, nên chỉ ẩn trên màn hình là chưa đủ. Không thu quyền cột được, vì bệnh nhân dùng chung vai trò CSDL `authenticated` và vẫn cần đọc ghi chú của mình.

- Thêm view `appointments_for_doctor`, cùng kiểu với `appointments_for_reception`: chỉ lịch của chính bác sĩ, không có `symptoms_note`. Bỏ policy `appointments_select_doctor`. `fetchDoctorQueue` chuyển sang đọc view.
- **Chỗ lộ thêm, thấy khi đọc mã:** `check_in`, `call_patient`, `send_to_testing`, `cancel_appointment` trả về nguyên dòng lịch hẹn, có cả ghi chú. Lễ tân không được đọc ghi chú nhưng máy họ vẫn nhận nó. Cả bốn hàm đều lấy kết quả từ `private.transition_appointment`, nên chỉ cần xóa ghi chú khỏi giá trị trả về ở đó; dữ liệu trong bảng không đổi.
- Hàng đợi của bác sĩ bỏ hai chỗ hiện triệu chứng. Trang khám giữ nguyên.
- `/privacy` mục 5 bỏ câu ngoại lệ về ghi chú triệu chứng. `POLICY_VERSION` lên `2026-12.6`, một lần cho cả đợt (gồm câu về gắn hồ sơ ở phần 4), kèm các kiểm thử đang ghi phiên bản cũ.
- **Hệ quả:** bác sĩ không còn biết triệu chứng trước khi gọi người bệnh vào.

### 2. Ô chọn ngày ở `/reception` (mục 43)

- Đường dẫn `/reception?date=2026-12-28`. Không có hoặc sai định dạng thì là hôm nay. Có nút về "Hôm nay". Không cần hàm CSDL mới: `fetchReceptionAppointments` đã nhận ngày, `cancel_appointment` đã cho lễ tân hủy lịch ngày khác.
- Ngày khác hôm nay: có nút "Hủy lịch", không có nút "Gọi vào khám", không có mục "Đã check-in từ ngày trước"; dòng "người chờ" đổi thành số lịch. Ô check-in giữ nguyên và ghi rõ chỉ dùng cho lịch hôm nay.
- Xem được cả ngày đã qua. Lịch đã xác nhận mà người bệnh không đến thì hệ thống tự chuyển "Không đến" mỗi đêm.
- Màn hình phòng chờ không đổi.

### 3. Tắt ca làm việc (mục 44)

- Hàm mới `deactivate_doctor_schedule(p_id)`, chỉ quản trị viên. Khóa lịch của bác sĩ bằng `private.lock_doctor_calendar` như `save_doctor_schedule`, để không ai đặt chen vào lúc đang tắt. Còn lịch `CONFIRMED` từ hôm nay trở đi trong ca thì báo `SCHEDULE_HAS_BOOKINGS`. Ghi nhật ký `UPDATE`.
- `save_doctor_schedule` từ chối sửa ca đã tắt. Hiện nó sửa được mà không báo gì.
- Nút "Tắt ca" cạnh nút "Sửa", có hộp hỏi lại (`ConfirmDialog`). Danh sách chỉ hiện ca đang dùng.
- Câu báo lỗi nêu cách làm tiếp: nhờ lễ tân hủy các lịch còn lại, hoặc chờ khám xong.

### 4. Gắn hồ sơ vãng lai (UC-09)

**Dữ liệu:** thêm cột `family_profiles.linked_at`, người dùng không sửa trực tiếp được. Hai hàm, chỉ lễ tân gọi được:

| Hàm | Kiểm tra | Việc |
|---|---|---|
| `link_walk_in_profile(p_profile_id, p_self_profile_id, p_relationship)` | Hồ sơ chưa có chủ, chưa xóa. Hồ sơ đích là "Bản thân" của tài khoản bệnh nhân đang hoạt động, đã xác nhận email. Quan hệ "Bản thân" thì ngày sinh và giới tính phải khớp | Đặt chủ hồ sơ, quan hệ, `linked_at`. Trả về quan hệ thật sự đã gắn |
| `unlink_walk_in_profile(p_profile_id)` | `linked_at` chưa quá 24 giờ | Trả về hồ sơ vãng lai, thu hồi người được mời xem, liên kết chia sẻ và thiết bị nhận thông báo |

- **Hồ sơ "Bản thân" còn trống** nghĩa là chưa có lịch hẹn nào (kể cả đã hủy), chỉ số sức khỏe, dị ứng, bệnh nền, người được mời hay liên kết chia sẻ. Khi đó hồ sơ trống bị xóa mềm, hồ sơ vãng lai thành "Bản thân", tên tài khoản theo tên hồ sơ vãng lai. Hàm khóa dòng hồ sơ rồi mới kiểm, để bệnh nhân không thêm được dữ liệu vào đúng lúc đó.
- **Không còn trống** thì gắn với quan hệ "Khác" và màn hình báo rõ cho lễ tân: tài khoản này giờ có hai hồ sơ của cùng một người.
- **Gỡ ra:** hồ sơ "Bản thân" cũ và tên tài khoản được khôi phục. Hồ sơ bị người được gắn nhầm xóa thì cũng khôi phục. Họ tên, ngày sinh, giới tính, SĐT, số BHYT trở lại như lúc gắn (sửa sau rà soát: bản đầu chỉ hỏi lại số điện thoại, nên thông tin của người bị gắn nhầm nằm lại trong bệnh án người khác).

**Giao diện:**
- Ở `/reception/book`, kết quả tìm ghi nhãn "Vãng lai" cho hồ sơ chưa có chủ. Chọn hồ sơ đó thì có liên kết "Gắn vào tài khoản".
- Trang mới `/reception/link?profile=…`: tìm tài khoản, chọn quan hệ, rồi xem hai hồ sơ cạnh nhau (họ tên, ngày sinh, giới tính, số điện thoại) kèm lời nhắc đối chiếu giấy tờ, và mới bấm gắn.
- Cuối `/reception/book` có mục "Vừa gắn trong 24 giờ" kèm nút "Gỡ ra".
- Web và app của bệnh nhân không cần màn hình mới, hồ sơ được gắn tự hiện trong danh sách.

### Phân quyền, mã hóa, nhật ký

- Mọi hàm mới: `security definer`, `search_path = ''`, so vai trò bằng `is distinct from`, chỉ cấp quyền gọi cho `authenticated`.
- Gắn hồ sơ là mở toàn bộ bệnh án đã ký cho một người mới. Vì vậy gắn và gỡ đều ghi `MEMBER_CHANGE` kèm mã tài khoản, không ghi tên hay số điện thoại vào nhật ký.
- Lễ tân vẫn không đọc được dữ liệu sức khỏe. Từ câu trả lời "đã có dữ liệu", họ biết hồ sơ kia không trống, không biết có gì trong đó.
- `/privacy` mục 3 thêm: lễ tân gắn được hồ sơ khám trước đây vào tài khoản sau khi đối chiếu trực tiếp.
- Mã hóa đường truyền và ổ đĩa dựa vào nền tảng như phần còn lại.

## Các bước

Làm trên nhánh `feat/dot-viec-nho`. Mỗi bước viết kiểm thử trước, xem nó hỏng đúng lý do, rồi mới viết mã. Xong mỗi bước thì commit và cập nhật `PROGRESS.md`.

1. **Mục 45.** Migration `appointment_note_privacy`; `packages/shared/src/appointments.ts`; trang hàng đợi bác sĩ; `/privacy` và `POLICY_VERSION` (viết luôn cả câu của phần 4).
   Kiểm: test mới `33_appointment_note_privacy_test.sql` (bác sĩ đọc bảng ra 0 dòng, view không có cột ghi chú, bốn hàm trả ghi chú rỗng, bệnh nhân vẫn đọc được); sửa test 15, 26, 27 sang view; `doctor-queue.spec.ts`.
2. **Mục 43.** `reception/page.tsx` và ô chọn ngày.
   Kiểm: `reception.spec.ts` thêm: xem ngày mai, hủy, đặt lại được giờ đó; ngày khác không có nút gọi khám; ngày sai định dạng thì về hôm nay.
3. **Mục 44.** Migration `deactivate_doctor_schedule`; hàm trong `packages/shared`; nút ở trang ca làm việc.
   Kiểm: test mới `34_deactivate_schedule_test.sql` (còn lịch, hết lịch, lịch đã hủy, sai vai trò, đặt vào ca đã tắt, sửa ca đã tắt); `admin-schedule.spec.ts`; `scripts/concurrent-booking.mjs` thêm ca đặt lịch cùng lúc với tắt ca.
4. **UC-09.** Migration `walk_in_link`; `packages/shared/src/profiles.ts`; trang `/reception/link` và mục "Vừa gắn trong 24 giờ".
   Kiểm: test mới `35_walk_in_link_test.sql` (hồ sơ trống, có dữ liệu, lệch ngày sinh, tài khoản nhân viên, bị khóa hoặc chưa xác nhận email, hồ sơ đã có chủ, bốn vai trò, trước và sau khi gắn rồi gỡ, quá 24 giờ, số điện thoại bị xóa); `reception.spec.ts` đi trọn: tạo vãng lai, khám và ký, đăng ký tài khoản, gắn, bệnh nhân thấy kết quả, gỡ, không thấy nữa.
5. **Kiểm cuối và tài liệu.** Chạy toàn bộ kiểm tra từ CSDL sạch. Cập nhật luồng 1 (UC-09) và luồng 2, `database-design.md`, `docs/06-compliance/README.md`, `docs/05-testing/README.md`, `CLAUDE.md`, và SRS 2.8 (lễ tân xem lịch theo ngày, gắn hồ sơ vãng lai). Rà soát toàn nhánh bằng Opus.
   **Duyệt:** người dùng đi thử, rồi mới gộp vào `main`.

Không thêm thư viện nào.

## Rủi ro và câu hỏi mở

- **Ca đông có thể không bao giờ tắt được.** Bệnh nhân đặt trước tới 30 ngày, nên trong lúc chờ hết lịch vẫn có lịch mới vào. Cách làm: tắt "Đang nhận lịch" của bác sĩ, xử lý hết lịch cũ, tắt ca, rồi bật nhận lịch lại. Trong lúc đó các ca khác của bác sĩ cũng ngừng nhận.
- **Hai hồ sơ của cùng một người** vẫn xảy ra khi hồ sơ "Bản thân" đã có dữ liệu. Dị ứng ghi ở hồ sơ này không hiện khi khám bằng hồ sơ kia, và kiểm tra an toàn thuốc cũng không thấy. Lễ tân được nhắc ngay lúc gắn, hệ thống không chặn.
- **Người được gắn nhầm đã xem thì không lấy lại được.** Gỡ ra chỉ chặn từ lúc đó. Dị ứng hoặc lịch hẹn người đó kịp thêm vẫn nằm trong hồ sơ. Nhắc uống thuốc đã hẹn trên máy họ còn kêu tới khi mở lại app.
- **`db:reset` xóa dữ liệu đi thử** và bốn tài khoản mẫu trên máy. Duyệt kế hoạch là đồng ý cho xóa; dữ liệu mẫu được tạo lại sau khi kiểm xong.

## Cách kiểm chứng

```
npm run lint
npm run typecheck
npm run check:theme
npm run check:functions
npm run build -w @smart-clinic/web
npm run db:reset && npm run db:test
npm run test:concurrency
npm run db:reset && npm run test:e2e
npm test -w @smart-clinic/mobile
```

Đi thử bằng tay: lễ tân hủy một lịch ngày mai; quản trị viên tắt một ca còn lịch rồi một ca hết lịch; bác sĩ gọi khám và thấy triệu chứng trong trang khám; gắn một hồ sơ vãng lai đã có kết quả khám, xem trên web và app, rồi gỡ ra.
