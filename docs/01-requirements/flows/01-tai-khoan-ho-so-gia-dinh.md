# Luồng 1: Tài khoản và hồ sơ sức khỏe gia đình (FR-01)

- **Ngày**: 2026-12-12
- **Trạng thái**: **đã chốt** (người dùng duyệt 2026-12-12; sửa 2026-12-13 theo kế hoạch Phase 2: mục 3, UC-01, UC-02, UC-04, UC-05, UC-08; sửa 2026-12-13 theo kế hoạch Phase 3: mục 2, UC-01, UC-02, UC-04, UC-05, UC-06, UC-08; sửa 2026-12-13 theo kế hoạch Phase 4: mục 3, đóng `../../90-decisions-pending.md` mục 20; sửa 2026-12-24 theo kế hoạch `../../03-plans/2026-12-24-cai-dat-va-che-do-toi.md`: UC-11, mục 5)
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
- Lưu sự đồng ý xử lý dữ liệu sức khỏe hai lần: khi đăng ký và khi chủ email xác nhận (`user_consents`, theo Nghị định 356/2025/NĐ-CP).
- Mọi lần đọc và thay đổi dữ liệu y tế ghi vào `audit_logs`.

## 3. Quyền với một hồ sơ
| Quyền | Chủ hồ sơ | Thành viên liên kết | Bác sĩ đang điều trị | Lễ tân |
|---|---|---|---|---|
| Xem thông tin hành chính | có | có | có | có |
| Sửa thông tin hành chính | có | không | không | có (hồ sơ vãng lai) |
| Xem nhóm máu, chiều cao, cân nặng, dị ứng, bệnh nền, bệnh án, xét nghiệm, đơn thuốc | có | có | có | không |
| Ghi nhóm máu, chiều cao, cân nặng **tự khai** | có | không | không | không |
| Thêm, sửa dị ứng và bệnh nền **tự khai** | có | không | không | không |
| Tạo mục dị ứng, bệnh nền nguồn **`DOCTOR`**; xóa mục do chính mình ghi | không | không | có, trong phiên khám đang mở, riêng dị ứng thì cả trong 24 giờ sau ký; xóa được khi còn đang điều trị | không |
| Sửa dữ liệu bác sĩ đã ký | không | không | không | không |
| Xác nhận "Đã uống" / "Bỏ qua" | có | có | không | không |
| Nhận thông báo | có | có | không | không |
| Tạo, thu hồi liên kết chia sẻ; mời, thu hồi thành viên | có | không | không | không |

"Bác sĩ đang điều trị": có lịch hẹn của hồ sơ với chính bác sĩ đó ở trạng thái `CONFIRMED`, `CHECKED_IN`, `IN_CONSULTATION`, `TESTING`, hoặc đã `COMPLETED` chưa quá 24 giờ. Ngoài khoảng đó bác sĩ chỉ xem các ca khám do chính mình thực hiện.

Chốt theo ma trận RLS ở `../../02-architecture/database-design.md` mục 5 (`../../90-decisions-pending.md` mục 20, phương án b): bác sĩ đang điều trị chỉ **đọc** dị ứng và bệnh nền, không sửa hay xóa mục bệnh nhân tự khai; bác sĩ chỉ **tạo** mục nguồn `DOCTOR` của riêng mình. Phase 4 mới mở quyền đọc (`get_profile_health` nhận thêm `is_treating_doctor`); Phase 6 thêm `record_doctor_allergy`, `record_doctor_condition` và `delete_doctor_health_entry` (xóa mềm, chỉ mục do chính bác sĩ đó ghi).

## 4. Các ca sử dụng

### UC-01 Đăng ký tài khoản bệnh nhân (FR-01.1)
1. Nhập email, họ tên, ngày sinh, giới tính (SĐT tùy chọn); đánh dấu đồng ý chính sách xử lý dữ liệu. Biểu mẫu không có ô mật khẩu: máy chủ tự sinh một mật khẩu ngẫu nhiên.
2. Supabase Auth tạo người dùng, gửi email xác nhận.
3. Trigger tạo dòng `users` (vai trò `patient`), hồ sơ `self`, và bản ghi `user_consents`, trong cùng một giao dịch. Lỗi bất kỳ bước nào thì đăng ký thất bại.
4. Liên kết trong thư mở trang `/auth/confirm`. Mở trang không dùng mã; chủ email đặt mật khẩu, đánh dấu đồng ý lần hai rồi bấm nút thì mã mới bị dùng. Đặt mật khẩu xong, mật khẩu ngẫu nhiên của lần đăng ký đầu và mọi phiên cũ mất hiệu lực, hệ thống ghi thêm một dòng `user_consents` và đưa vào cổng bệnh nhân. Trang xác nhận email có câu nhắc: "Sau khi đăng nhập, hãy kiểm tra họ tên và ngày sinh trong hồ sơ. Nếu đã đăng ký nhiều lần, hệ thống giữ thông tin của lần đầu." (không hiện ở loại đặt lại mật khẩu). Lý do: đăng ký lại bằng email chưa xác nhận không ghi đè họ tên và ngày sinh của lần đầu.

Mật khẩu từ 8 ký tự, không quá 72 byte. Lý do bước 4: đã thử trên Auth cục bộ, mật khẩu của người đăng ký trước vẫn dùng được sau khi chủ email xác nhận; đặt mật khẩu ở trang xác nhận làm mật khẩu đó hết hiệu lực. Dòng đồng ý lần hai là bằng chứng của chính chủ email.

Ngoại lệ:
- Email đã có tài khoản: web hiện cùng thông báo như đăng ký mới ("Kiểm tra hộp thư để xác nhận email."), không tạo thêm tài khoản và không báo trùng, để người lạ không dò được email nào có tài khoản qua trang đăng ký (gọi thẳng API của Auth thì vẫn dò được, `../../90-decisions-pending.md` mục 18.5).
- Chưa xác nhận email thì không đăng nhập được. Liên kết xác nhận có hiệu lực 1 giờ và dùng được một lần.
- Người khác đăng ký trước bằng email không phải của họ: không dùng được tài khoản vì không biết mật khẩu, và mật khẩu ngẫu nhiên mất hiệu lực khi chủ email đặt mật khẩu.
- Giới hạn còn lại: nếu Auth không cập nhật được mật khẩu ở cả hai lần thử (một lần theo mật khẩu chủ email chọn, một lần theo mật khẩu ngẫu nhiên), hoặc phản hồi của bước xác nhận bị mất, thì mật khẩu do người đăng ký trước chọn (nếu gọi thẳng API của Auth) vẫn dùng được cho tới khi chủ email đặt lại mật khẩu. Lần xác nhận lỗi để lại đúng một dòng đồng ý, của lúc đăng ký; chủ email vẫn đăng nhập được sau khi đặt lại mật khẩu.

### UC-02 Đăng nhập, quên mật khẩu và điều hướng (FR-01.1)
Quên mật khẩu: trang `/forgot-password` nhận email và luôn hiện cùng một thông báo, dù email có tài khoản hay không (chỉ khi không gọi được Auth mới báo lỗi). Thư dẫn tới cùng trang `/auth/confirm` ở UC-01, loại `recovery`, mọi vai trò dùng được. Đặt mật khẩu mới xong thì các phiên khác bị đăng xuất; lần đặt bị Auth từ chối thì mật khẩu cũ cũng bị thay bằng mật khẩu ngẫu nhiên. Trang đặt mật khẩu chỉ ghi nhận đồng ý với loại xác nhận email, không ghi khi đặt lại mật khẩu.

Web điều hướng theo `user_role` vào `(patient)`, `(reception)`, `(doctor)`, `(admin)`. App di động chỉ cho `patient`. Tài khoản `is_active = false` bị chặn bởi RLS; web hiện "Tài khoản đã bị khóa. Vui lòng liên hệ phòng khám." và xóa phiên, kể cả khi bị khóa giữa phiên. Tài khoản bị đổi vai trò giữa phiên cũng thấy thông báo này cho tới khi đăng nhập lại.

### UC-03 Quản trị viên tạo tài khoản nhân viên
Quản trị viên nhập email, họ tên, vai trò (`receptionist`, `doctor` hoặc `admin`) ở `/admin/staff`. Hàm `invite_staff` lưu lời mời có hạn; **không gửi email**, quản trị viên tự báo cho người được mời. Người đó đăng ký bằng đúng email này thì nhận vai trò đã mời (từ Phase 4, thay cho cách mời bằng Edge Function trong thiết kế đầu). Hồ sơ bác sĩ (chuyên khoa, học vị, số chứng chỉ hành nghề, phòng) tạo ở `/admin/doctors` sau khi có tài khoản. Email đã có tài khoản thì từ chối (mỗi tài khoản một vai trò). Cùng trang này khóa, mở khóa tài khoản nhân viên được (từ 2026-12-26); không tự khóa mình.

### UC-04 Quản lý hồ sơ thành viên (FR-01.2)
1. Chủ tài khoản thêm hồ sơ: họ tên, ngày sinh, giới tính, quan hệ, số BHYT, SĐT. Nhóm máu, chiều cao, cân nặng khai riêng, lưu ở bảng `profile_health_info`. Sửa họ tên của hồ sơ `self` thì `users.full_name` đổi theo, vì tên ở đầu trang và trong lời mời lấy từ đó.
2. Thêm dị ứng (chọn hoạt chất trong danh mục hoặc nhập mô tả) và bệnh nền (chọn mã ICD-10 hoặc nhập mô tả); các mục này ghi nguồn "tự khai".
3. Xóa hồ sơ là xóa mềm; không xóa được hồ sơ `self`.

Ràng buộc: mỗi tài khoản đúng một hồ sơ `self` còn hiệu lực. Giới hạn nhập kiểm trong hàm và trigger (lỗi `P0001`): họ tên 200 ký tự, chất gây dị ứng 200, phản ứng 500, bệnh nền 200; ngày khởi phát bệnh từ 01/01/1900; chiều cao 30 đến 250 cm, cân nặng 0,5 đến 300 kg. Lớp ứng dụng (`packages/shared`) kiểm thêm: số thẻ BHYT 10 đến 15 chữ và số, không bắt buộc; chiều cao và cân nặng tối đa một chữ số thập phân, nhập kiểu Việt Nam "55,5" được. Hồ sơ chưa khai dị ứng hay bệnh nền hiện "Chưa khai báo", không hiện như là không có. Hai thẻ mở cùng một mục rồi cùng lưu: lần lưu sau ghi đè lần trước, không có cảnh báo (`../../90-decisions-pending.md` mục 21).

### UC-05 Liên kết người thân có tài khoản riêng (FR-01.2, FR-04.2)
1. Chủ hồ sơ nhập email tài khoản `patient` của người thân, chọn hồ sơ cần liên kết.
2. Hệ thống tạo lời mời (`profile_members`, trạng thái `INVITED`). Chỉ nhận tài khoản đã xác nhận email. Người thân thấy lời mời ở trang `/patient` (chưa báo bằng email hay thông báo đẩy), kèm tên hồ sơ và tên chủ hồ sơ.
3. Người thân chấp nhận thì trạng thái chuyển `ACTIVE`; từ đó người thân thấy hồ sơ này trong app (cạnh hồ sơ `self` của chính họ), nhận thông báo và xác nhận uống thuốc của hồ sơ này.
4. Chủ hồ sơ thu hồi bất cứ lúc nào (`REVOKED`); thiết bị của người thân ngừng nhận thông báo của hồ sơ đó ngay.
5. Chủ hồ sơ xem danh sách qua `list_profile_members`: chỉ thấy họ tên người được mời sau khi họ chấp nhận, trước đó chỉ thấy email. Người được mời xem lời mời qua `list_my_invitations`.
6. Chủ hồ sơ bị khóa hoặc không còn là bệnh nhân thì thành viên cũng ngừng xem được; mở khóa thì quyền tự trở lại.

Ngoại lệ: email không có tài khoản và email của nhân viên cùng trả một lỗi `MEMBER_EMAIL_NOT_FOUND`, để không lộ email nhân viên (vẫn biết được email nào có tài khoản bệnh nhân); mời trùng; người thân từ chối. Chủ hồ sơ mời lại người đã từ chối hoặc đã bị thu hồi được, không giới hạn số lần; chưa có cách chặn người mời, và thành viên không tự rời hồ sơ được (`../../90-decisions-pending.md` mục 22 và 23). Trang hồ sơ mà thành viên đã mở không đóng khi bị thu hồi: nội dung đổi ở lần tải kế tiếp; nút Back trong ứng dụng có thể hiện lại trang đã tải cho tới lần tải kế tiếp, chỉ khi quay lại từ ngoài ứng dụng thì trang mới tải lại.

### UC-06 Chuyển hồ sơ đang xem (FR-01.2)
Hồ sơ đang xem nằm trong đường dẫn `/patient/profiles/[profileId]`, giao diện không giữ trạng thái chọn hồ sơ; mọi truy vấn kèm `profile_id`; RLS chỉ trả dữ liệu hồ sơ người dùng có quyền. Hồ sơ của người khác, hoặc không có, đều hiện "Không tìm thấy". Chỉ mở một hồ sơ mới ghi nhật ký đọc; mở danh sách `/patient` thì không.

### UC-07 Dòng thời gian y tế (FR-01.3)
Hàm `get_medical_timeline(profile_id)` kiểm tra quyền, ghi `audit_logs`, trả thuốc đang dùng và các lượt khám đã ký, mới nhất trước. Mỗi mục là một lượt khám, tên xét nghiệm và mã đơn nằm bên trong (quyết định 2026-12-26), thay cho ba loại sự kiện rời; trường `kind` để thêm tài liệu số hóa ở phase OCR.

### UC-08 Chia sẻ hồ sơ an toàn (FR-01.4)
1. Chủ hồ sơ chọn thời hạn 30 phút hoặc 24 giờ. Hệ thống sinh mã ngẫu nhiên, chỉ lưu bản băm, trả liên kết và mã QR; mã đặt sau dấu `#` (`/share#<mã>`), nên không vào log máy chủ và header `Referer`. Liên kết và mã QR chỉ hiện một lần, và ẩn khi hết hạn hoặc bị thu hồi.
2. Người xem mở liên kết và bấm nút mới tải dữ liệu, nên bộ xem trước liên kết không làm tăng số lượt xem. Edge Function kiểm tra mã còn hạn, chưa thu hồi, giới hạn số lần thử; trả bản tóm tắt (họ tên, năm sinh, nhóm máu, dị ứng, bệnh nền, thuốc đang dùng); ghi `audit_logs`. "Thuốc đang dùng" gồm tên, liều, giờ uống, ngày hết; trang `/share` hiện ở mục riêng, ghi rõ là từ đơn của phòng khám. Bản tóm tắt ghi rõ thông tin do người bệnh tự khai, nêu cả tên hoạt chất của dị ứng khi khác với mô tả, và hiện "Chưa khai báo" khi chưa có dị ứng hay bệnh nền. Thời gian còn lại đếm từ giá trị máy chủ gửi (`expires_in_seconds`), không so với đồng hồ thiết bị; khi hết thì trang xóa nội dung.
3. Chủ hồ sơ thu hồi bất cứ lúc nào. Liên kết cũng không dùng được khi chủ hồ sơ bị khóa hoặc không còn là bệnh nhân, hoặc khi hồ sơ bị xóa mềm.
4. Chủ hồ sơ xem số lượt mở của từng liên kết và thu hồi trong trang Thành viên và chia sẻ. Trang người xem đã mở không đóng khi liên kết bị thu hồi: nội dung chỉ mất khi hết hạn, khi rời trang, hoặc ở lần tải kế tiếp.
5. Liên kết có thật nhưng đã hết hạn hoặc thu hồi không tính là lần dùng mã sai; nhật ký ghi đó là liên kết nào. Mã không có thật mới tính.
6. Đủ 10 lần dùng mã sai trong 15 phút từ một địa chỉ thì địa chỉ đó bị chặn cho tới khi các lần sai đủ cũ, kể cả khi nhập mã đúng.

### UC-09 Lễ tân tạo hồ sơ vãng lai và gắn vào tài khoản
1. Lễ tân tạo hồ sơ với `owner_user_id` để trống, có SĐT.
2. Khi bệnh nhân đã có tài khoản, lễ tân tìm hồ sơ vãng lai ở `/reception/book`, bấm "Gắn vào tài khoản", tìm tài khoản theo họ tên hoặc SĐT, chọn quan hệ, xem hai hồ sơ cạnh nhau, đối chiếu giấy tờ rồi mới gắn (`link_walk_in_profile`). Không tự gắn theo SĐT.
3. Tài khoản phải là bệnh nhân, đang hoạt động, đã xác nhận email. Gắn với quan hệ "Bản thân" thì ngày sinh và giới tính của hai hồ sơ phải khớp.
4. Tài khoản nào cũng có sẵn hồ sơ "Bản thân". Hồ sơ đó còn trống (chưa có lịch hẹn, chỉ số sức khỏe, dị ứng, bệnh nền, người được mời, liên kết chia sẻ) thì hồ sơ vãng lai thay vào, hồ sơ trống bị xóa mềm. Đã có dữ liệu thì hồ sơ vãng lai nằm riêng với quan hệ "Khác" và lễ tân được báo; không gộp, vì bệnh án và đơn đã ký bị khóa.
5. Gắn xong, chủ tài khoản xem được mọi ca đã ký của hồ sơ đó trên web và app.
6. Gắn nhầm thì lễ tân gỡ được trong 24 giờ ở mục "Vừa gắn trong 24 giờ" (`unlink_walk_in_profile`): hồ sơ trở lại vãng lai với họ tên, ngày sinh, giới tính, SĐT, số BHYT như lúc gắn, người được mời và liên kết chia sẻ bị thu hồi, hồ sơ "Bản thân" cũ được khôi phục. Dữ liệu người đó kịp thêm vẫn nằm trong hồ sơ. Quá 24 giờ thì phải sửa trong CSDL.

### UC-10 Đăng ký thiết bị nhận thông báo (FR-04.2)
Sau khi người dùng cho phép thông báo, app lấy `expo_push_token` bằng `getExpoPushTokenAsync()` và gắn với các hồ sơ người dùng có quyền nhận (chủ hoặc thành viên `ACTIVE`). Token báo không hợp lệ khi gửi thì `is_active = false`.

### UC-11 Yêu cầu xóa tài khoản (FR-01.6)
1. Bệnh nhân mở Cài đặt, Xóa tài khoản trong app. Màn hình nói rõ điều gì sẽ xảy ra và dữ liệu nào còn được giữ. Phải tích xác nhận mới gửi được.
2. Mỗi người chỉ có một yêu cầu đang chờ. Trong lúc chờ, tài khoản dùng bình thường và rút lại được bất cứ lúc nào.
3. Quản trị viên xem danh sách ở `/admin/account-requests` (cũ nhất trước) và hoàn tất từng yêu cầu, có hỏi lại.
4. Hoàn tất trong một giao dịch: hủy lịch đã xác nhận từ hôm nay trở đi của mọi hồ sơ người đó làm chủ, thu hồi người xem và liên kết chia sẻ, bỏ quyền của họ ở hồ sơ người khác, tắt thiết bị nhận thông báo, khóa tài khoản.
5. **Lỗi:** đang có lần khám chưa xong (đã check-in, đang khám, đang xét nghiệm) thì từ chối và không đổi gì; quản trị viên xử lý lần khám đó trước. Yêu cầu đã được rút hoặc đã xử lý thì báo không còn chờ.
6. Người bị khóa đăng nhập lại sẽ thấy "Tài khoản đã bị khóa. Vui lòng liên hệ phòng khám."
7. Dữ liệu chưa bị xóa hay ẩn danh. Cách làm và thời hạn còn chờ chốt ở `../../90-decisions-pending.md` mục 13.

## 5. Kiểm thử bắt buộc (pgTAP)
- Người dùng A không đọc, sửa, xóa được hồ sơ và dữ liệu y tế của người dùng B qua mọi bảng và mọi hàm.
- Thành viên liên kết chỉ thấy đúng hồ sơ được liên kết; sau khi thu hồi thì không thấy gì.
- Bệnh nhân không tự đổi `users.role`; mỗi tài khoản đúng một hồ sơ `self`.
- Lễ tân không đọc được nhóm máu, chiều cao, cân nặng, dị ứng, bệnh nền, bệnh án, đơn thuốc, `symptoms_note`.
- Bác sĩ đọc được EHR khi có lịch ở các trạng thái cho phép, không đọc được sau 24 giờ kể từ `COMPLETED` (trừ ca của chính mình).
- Quản trị viên không đọc được dữ liệu lâm sàng.
- Dữ liệu bác sĩ đã ký không sửa được.
- Liên kết chia sẻ hết hạn hoặc thu hồi không trả dữ liệu; còn hạn chỉ trả bản tóm tắt.
- Yêu cầu xóa tài khoản: chỉ chủ và quản trị viên đọc được; không gửi trùng; chỉ quản trị viên hoàn tất; bị chặn khi có lần khám chưa xong và khi đó không đổi gì.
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
