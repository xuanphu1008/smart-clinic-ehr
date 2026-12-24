# Cài đặt ứng dụng, chế độ tối và hoàn thiện UI/UX theo nghiên cứu

- **Ngày**: 2026-12-24
- **Trạng thái**: đã duyệt (2026-12-24); **xong**, đã duyệt cuối (2026-12-24); giao diện theo ADR-0005
- **Nhánh**: `feat/mobile-so-tay`. Commit cục bộ từng bước, không push, không gộp.
- **Liên quan**: FR-01, FR-02.3; ADR-0004; mục 13 của `docs/90-decisions-pending.md`
- **Thay cho**: Bước 3 và 4 chưa làm của `docs/03-plans/2026-12-24-sua-ui-ux-app-benh-nhan.md`, nay chuyển vào Bước 1 và 7

## Context

Bạn muốn tìm hiểu điều gì làm nên một app tốt, học từ các app được ưa chuộng, thêm phần Cài đặt, rồi áp dụng vào dự án. App hiện chưa có Cài đặt; chỉ có nút Đăng xuất ở tab Gia đình.

**Bạn đã chốt:**
- App di động trước, web sau.
- Có khóa ứng dụng, nhắc lịch khám, và mục "Ai xem được hồ sơ".
- Làm chế độ tối ngay đợt này.
- Gửi yêu cầu xóa tài khoản ngay. Khi quản trị viên hoàn tất thì khóa tài khoản trước, ẩn danh dữ liệu ở kế hoạch sau.

**Xong khi:** người dùng chỉnh được giao diện, bảo mật, nhắc lịch và quyền xem ngay trong app; mọi màn hình đọc tốt ở cả nền sáng và tối; yêu cầu xóa tài khoản đi từ app tới quản trị viên.

## Học được gì, áp dụng thế nào

| Nguồn | Điều rút ra | Áp dụng |
|---|---|---|
| [10 nguyên tắc của NN/g](https://www.nngroup.com/articles/ten-usability-heuristics/) | Luôn cho biết trạng thái, cho đường lui, ngừa lỗi | Báo thành công, báo đến lượt khám (Bước 1) |
| [NN/g, người từ 65 tuổi](https://www.nngroup.com/articles/usability-for-senior-citizens/) (123 người) | Chữ và vùng bấm nhỏ, chữ nhạt là lỗi hay gặp | Giữ chữ từ 16, vùng bấm từ 48, đo tương phản ở cả hai nền |
| [NN/g, tính thẩm mỹ](https://www.nngroup.com/articles/aesthetic-usability-effect/) | Đẹp giúp người dùng bỏ qua lỗi nhỏ, không bù được lỗi lớn | Sửa luồng trước, trang trí sau |
| [Android, màn hình Cài đặt](https://developer.android.com/design/ui/mobile/guides/patterns/settings) | Ít mục, chia nhóm, mặc định an toàn, không lặp cài đặt của máy | Không làm mục cỡ chữ, ngôn ngữ, độ rung; app theo máy |
| [NN/g, công tắc](https://www.nngroup.com/articles/toggle-switch-guidelines/) | Công tắc có tác dụng ngay, không cần nút Lưu | Mọi công tắc |
| [Android, quyền thông báo](https://developer.android.com/develop/ui/views/notifications/notification-permission) | Xin quyền đúng lúc cần, không xin khi mới mở | Chỉ xin khi người dùng bật nhắc lịch |
| [Cochrane CD007458](https://pubmed.ncbi.nlm.nih.gov/24310741/) (7 nghiên cứu, 5.841 người) | Tin nhắn nhắc hẹn làm tăng tỷ lệ đến khám, RR 1,14; chứng cứ mức vừa | Nhắc lịch khám. Nghiên cứu về SMS, không phải thông báo trong app |
| [Phỏng vấn 50 người Việt, 2022](https://www.dovepress.com/demand-for-mobile-health-in-developing-countries-during-covid-19-vietn-peer-reviewed-fulltext-article-PPA) | Muốn đăng nhập bằng vân tay, khuôn mặt; câu chữ về dữ liệu ngắn, dễ hiểu | Khóa ứng dụng, "Ai xem được hồ sơ" |

**App tham khảo** (điểm App Store, xem ngày 24/12/2026):
- **Việt Nam:** Long Châu 4,5; MoMo 4,4; YouMed 4,2; Medpro 3,1; VNeID 2,7; VssID 1,9. Các đánh giá xem được chê VNeID ở xác thực và đổi mật khẩu; YouMed bị chê vì số thứ tự trong app khác ở quầy.
- **Nước ngoài:** Zocdoc 4,9 (đặt lại với bác sĩ cũ); MyChart 4,6 (mở bằng khuôn mặt, vân tay); [NHS App](https://www.nhs.uk/nhs-app/help/profile/) (gom đăng nhập, bảo mật, thông báo vào một nơi).

**Giới hạn của phần nghiên cứu:** ba bài trên PMC, bài JMIR và hai nghiên cứu Việt Nam khác chặn đọc tự động, nên không dùng làm căn cứ. Không tìm được số liệu độc lập về lượng người dùng app đặt khám ở Việt Nam. Chỉ xem được 4 đánh giá mỗi app.

## Màn hình Cài đặt

Mở từ nút bánh răng ở Trang chủ và một dòng ở tab Gia đình.

| Nhóm | Mục | Mặc định |
|---|---|---|
| Tài khoản | Tên, email; Đổi mật khẩu; Đăng xuất khỏi thiết bị khác | |
| Giao diện | Theo máy, Sáng, Tối | Theo máy |
| Nhắc lịch khám | Trước 1 ngày; Trước 2 giờ | Tắt |
| Bảo mật | Khóa ứng dụng; Khóa lại sau (Ngay, 1 phút, 5 phút); Ẩn nội dung khi chuyển ứng dụng | Tắt; 1 phút; Tắt |
| Quyền riêng tư | Ai xem được hồ sơ; Chính sách dữ liệu; Xóa tài khoản | |
| Giới thiệu | Phiên bản | |
| | Đăng xuất | |

Lựa chọn lưu trên máy theo từng tài khoản bằng `expo-secure-store` có sẵn.

## Các bước

### Bước 0. Tài liệu
- `docs/03-plans/2026-12-24-cai-dat-va-che-do-toi.md` (kế hoạch này), `docs/02-architecture/ui-ux-research.md` (nghiên cứu kèm nguồn, năm, giới hạn).
- Ghi yêu cầu của Google Play và App Store về xóa tài khoản vào mục 13.

### Bước 1. Các mục nhỏ còn lại
- **Đến lượt khám:** khối "Đến lượt khám · Mời vào phòng 201", rung nhẹ một lần nếu phiếu đang mở.
- **Báo thành công** trên phiếu sau khi đặt hoặc hủy.
- **Số thứ tự:** thêm câu "Số trong hàng chờ của bác sĩ này hôm nay" (bài học từ YouMed).
- **Đặt lại với bác sĩ này** ở phiếu của lần khám đã qua: dùng `fetchDoctor`, mở thẳng bước chọn giờ. Ẩn nút khi bác sĩ đã ngừng nhận lịch.
- **Trình đọc màn hình:** nhãn đầy đủ cho thẻ ở Trang chủ và các lần khám đã qua.
- Thẻ người thân ở Gia đình mở tab Sức khỏe của người đó; nút Đóng đủ 48×48; lề của nút sang web; chỗ chờ tải ở Trang chủ cao gần bằng thẻ thật.

### Bước 2. Chế độ tối và khung Cài đặt
- `theme.ts` có hai bảng màu cùng tên token. Tách token đang mang hai nghĩa: chữ trên nền mint luôn đậm (`onMint`), nền của mục đang chọn (`chosen`).
- Thêm hàm tạo style theo bảng màu, thay `StyleSheet.create` cố định ở khoảng 27 tệp đang dùng `theme`. Đây là sửa lặp lại, không đổi bố cục.
- `app.json` đặt `userInterfaceStyle: automatic`; lựa chọn áp bằng `Appearance.setColorScheme`.
- Mã QR luôn đen trên nền trắng để quét được. Thanh trạng thái, bàn phím và hộp chọn ngày theo cùng chế độ.
- `theme.test.ts` tính tương phản mọi cặp chữ và nền ở cả hai bảng, từ 4,5:1 trở lên.
- `settings/`: `SettingsScreen.tsx`, `preferences.ts` kèm test, các dòng dùng chung (dòng mở trang, dòng công tắc bằng `Switch` của React Native, dòng chọn một). Bổ sung bảng màu tối vào ADR-0004.

⛔ **Duyệt 1:** ảnh mọi màn hình ở nền sáng và tối.

### Bước 3. Tài khoản và quyền xem
- **Đổi mật khẩu:** gửi thư đặt lại tới email đang đăng nhập (`resetPasswordForEmail`), đi tiếp bằng trang web đã có. Báo trước là app sẽ yêu cầu đăng nhập lại.
- **Đăng xuất khỏi thiết bị khác:** `signOut({ scope: 'others' })`.
- **Ai xem được hồ sơ:** với từng hồ sơ của mình, hiện người đang xem, lời mời đang chờ, liên kết còn hạn và số lần xem. Thu hồi có hỏi lại. Dùng `fetchMembers`, `revokeMember`, `fetchShareLinks`, `revokeShareLink`. Mời người và tạo liên kết vẫn ở web.

### Bước 4. Khóa ứng dụng
- Thêm `expo-local-authentication` và `expo-screen-capture`.
- Bật và tắt khóa đều phải xác thực. Máy chưa đặt khóa màn hình thì không bật được và có hướng dẫn.
- Khóa khi mở app và khi quay lại sau thời gian đã chọn. Màn khóa có "Mở khóa" và "Đăng xuất". Hộp hủy đang mở thì đóng lại để không nằm trên màn khóa.
- Quy tắc thời gian là hàm thuần, có test. Bỏ qua lần app tạm ẩn do chính hộp vân tay gây ra.
- "Ẩn nội dung khi chuyển ứng dụng": trên Android cũng chặn chụp màn hình, ghi rõ ngay dưới công tắc.

### Bước 5. Nhắc lịch khám
- Thêm `expo-notifications`, chỉ dùng thông báo cục bộ. Chạy được trong Expo Go, trừ việc bấm vào thông báo và kênh thông báo riêng (xem `docs/05-testing/README.md`).
- Hàm thuần tính các mốc nhắc từ lịch `CONFIRMED` của hồ sơ mình làm chủ, theo giờ Việt Nam, kèm test. Danh sách lịch đổi thì đặt lại toàn bộ; đăng xuất thì xóa hết.
- Nội dung không có tên người, chuyên khoa hay bác sĩ: "Bạn có lịch khám lúc 09:00 ngày mai. Mở ứng dụng để xem phiếu." Bấm vào mở đúng phiếu, sau khi mở khóa.
- Phiếu mới đặt có dòng mời bật nhắc lịch, chỉ lúc đó mới xin quyền. Quyền bị từ chối thì có nút mở cài đặt của máy.
- SRS lên 2.3: thêm nhắc lịch khám và cài đặt ứng dụng; cập nhật luồng 2.

⛔ **Duyệt 2:** ảnh và video ngắn của khóa ứng dụng, nhắc lịch.

### Bước 6. Yêu cầu xóa tài khoản
**CSDL** (một migration mới)
- Bảng `account_deletion_requests`: người dùng, trạng thái `PENDING`, `CANCELLED`, `COMPLETED`, thời điểm, người xử lý. Mỗi người chỉ có một yêu cầu đang chờ.
- RLS: bệnh nhân đọc yêu cầu của mình, quản trị viên đọc tất cả, không ai ghi thẳng vào bảng.
- RPC gửi, rút lại (bệnh nhân) và hoàn tất (quản trị viên), đều ghi `audit_logs`.
- Hoàn tất trong một giao dịch: khóa tài khoản, thu hồi người xem và liên kết chia sẻ, hủy lịch `CONFIRMED` sắp tới. Từ chối nếu có lần khám đang diễn ra. **Không xóa hay ẩn danh dữ liệu.**

**App:** màn hình nói rõ điều gì sẽ xảy ra, dữ liệu nào còn giữ; phải tích xác nhận mới gửi được; rút lại được khi còn chờ.

**Web:** một trang `/admin/account-requests`, dùng `ConfirmDialog` có sẵn. Đây là phần web duy nhất của đợt này, vì yêu cầu cần người xử lý.

**Đi kèm:** `packages/shared` thêm `account.ts` và kiểu dữ liệu sinh lại; `/privacy` mục 6 cập nhật, `POLICY_VERSION` lên `2026-12.3` và sửa các test ghi cứng phiên bản; luồng 1, `database-design.md`, SRS.

### Bước 7. Kiểm tra cuối và tài liệu
`PROGRESS.md`, `docs/05-testing/README.md`, `docs/06-compliance/README.md`, `repository-structure.md`, `CLAUDE.md`.

⛔ **Duyệt 3.**

## Ngoài phạm vi

| Việc | Lý do |
|---|---|
| Ẩn danh hoặc xóa hẳn dữ liệu, trang web công khai để yêu cầu xóa | Mục 13. Cần trước khi lên cửa hàng ứng dụng; chỉ khóa tài khoản là chưa đủ với Apple |
| Rút lại đồng ý xử lý dữ liệu | Mục 16 chưa chốt |
| Thông báo đẩy từ máy chủ, Realtime | Cần bản development build; mục 25 |
| Cài đặt và chế độ tối trên web | Kế hoạch web riêng, dùng lại tài liệu nghiên cứu |
| Mã PIN riêng của app | Mã khóa máy đã làm được việc này |

## Rủi ro

| Rủi ro | Cách xử lý |
|---|---|
| Chế độ tối chạm gần hết tệp giao diện | Làm trước các màn mới; test tương phản tự động; so ảnh nền sáng trước và sau |
| Khóa app làm người dùng kẹt ngoài | Màn khóa luôn có Đăng xuất; đăng nhập lại bằng mật khẩu |
| Lịch bị hủy ở nơi khác khi app chưa mở lại, nhắc sai | Giới hạn của thông báo cục bộ; lời nhắc dẫn về phiếu, nơi hiện trạng thái mới. Hết hẳn khi có thông báo đẩy |
| Android có thể báo trễ, đo trên máy ảo Android 14 thì hệ thống cho phép trễ tới 1 giờ với mốc còn xa | Chấp nhận; không xin quyền báo thức chính xác |
| Thời hạn xử lý yêu cầu xóa (nguồn thứ cấp ghi 20 ngày) và lưu bệnh án (10 năm) chưa đối chiếu văn bản gốc | Không ghi con số vào app hay `/privacy`; ghi vào mục 13 để xác minh |
| Tăng `POLICY_VERSION` nhưng chưa có chức năng hỏi lại người đã đồng ý bản cũ | Đã ghi ở `06-compliance`; chấp nhận khi còn dùng dữ liệu giả lập |

## Cách kiểm chứng

- **Mỗi bước, chạy song song:** test, typecheck của mobile và lint. Sau khi thêm thư viện: `npx expo-doctor`.
- **Bước 6 và 7 thêm:** `npm run db:reset`, `db:test` (pgTAP mới cho quyền, trùng yêu cầu, hoàn tất), `test:concurrency`, build web, `check:functions`, e2e (thêm ca quản trị viên hoàn tất yêu cầu).
- **`db:reset` xóa dữ liệu giả trên máy:** sao lưu trước, rồi tạo lại tài khoản thử. Cổng 3000 đang có chương trình của bạn thì hỏi trước khi dừng.
- **Máy ảo:**
  - Mọi màn hình ở nền sáng, tối và khi đổi lúc app đang mở; cỡ chữ 1.3 và 2.0.
  - Khóa: mở lại app, quay lại trước và sau thời gian chọn, hủy vân tay, máy không có khóa màn hình, đang mở hộp hủy.
  - Nhắc lịch: từ chối quyền, lịch dưới 2 giờ, hủy lịch, đăng xuất, bấm thông báo khi app đang khóa.
  - Thu hồi người xem và liên kết; đổi mật khẩu qua thư ở Mailpit; gửi, rút và hoàn tất yêu cầu xóa.
- **Cần bạn thử sau trên máy thật:** vân tay, khuôn mặt, giờ báo thực tế, quét QR ở chế độ tối, TalkBack. Face ID trên iPhone cần development build.
