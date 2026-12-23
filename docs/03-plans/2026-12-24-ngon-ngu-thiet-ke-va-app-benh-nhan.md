# Ngôn ngữ thiết kế teal/mint (tham khảo Medora) và app bệnh nhân đợt 1

- **Ngày**: 2026-12-24
- **Trạng thái**: đã làm xong Bước 0 đến 6 (2026-12-24); chưa thử trên điện thoại thật
- **Nhánh**: `feat/mobile-so-tay`. Commit cục bộ từng bước, không push, không gộp.
- **Liên quan**: FR-01.2, FR-02.1 đến FR-02.3; ADR-0001, ADR-0002

## Context

Kiểu "sổ tay" (bìa da, giấy kem, cognac) không còn là hướng bạn muốn. Bạn chọn hướng Medora bộ 2. App hiện chỉ có đăng nhập, đăng ký và danh sách hồ sơ chỉ đọc, trong khi `packages/shared` đã có sẵn dữ liệu thật cho lịch khám, đặt lịch và sức khỏe.

**Xong khi:** bệnh nhân đăng nhập trên Android, xem lịch khám, mở phiếu có QR, đặt và hủy lịch, xem dị ứng của từng người thân, tất cả cùng một ngôn ngữ thiết kế và chỉ dùng dữ liệu thật.

**Bạn đã chốt (2026-12-24):**
1. Thay hẳn kiểu sổ tay.
2. Phạm vi mobile: xem, đặt và hủy lịch.
3. Be Vietnam Pro cho toàn bộ chữ và số.

## Đối chiếu SRS và mã

| Ý trong Medora | SRS | Dữ liệu thật hiện có | Đợt này |
|---|---|---|---|
| Lịch khám, phiếu, QR | FR-02.1, 02.3 | `fetchAppointments`, `fetchAppointment` | Làm |
| Đặt lịch | FR-02.1, 02.2 | `fetchSpecialties`, `fetchDoctors`, `fetchAvailableSlots`, `bookingSchema`, `bookAppointment` | Làm |
| Hủy lịch | FR-02.2 | `cancelAppointment` (bắt buộc lý do, máy chủ kiểm mốc 2 giờ) | Làm |
| Gia đình, đổi người | FR-01.2 | `fetchProfiles`, `isOwner` | Làm |
| Dị ứng, bệnh nền, nhóm máu, cao, nặng | FR-01.2 | `fetchProfileHealth` | Chỉ xem |
| Đơn thuốc, xét nghiệm, dòng thời gian | FR-01.3, FR-03 | **Chưa có bảng** | Một ô trạng thái trống |
| Biểu đồ huyết áp | FR-03.1: bác sĩ nhập khi khám | **Chưa có bảng** | Không làm |
| Thanh toán, thẻ thành viên | Không có (`PENDING` chỉ để dành) | Chỉ có `consultationFee` | Chỉ hiện phí khám |
| Nhắn tin, bản đồ, danh sách chờ, phiếu trước khám | Không có | Không | Không làm; triệu chứng dùng `symptomsNote` (500 ký tự) |
| Ảnh bác sĩ | Không có | Không có cột ảnh | Chữ cái đầu của tên |

Không thêm migration, RPC hay API. Không sửa `packages/shared` và `apps/web`. Không dùng logo, tên hay ảnh của Medora; tên hiển thị vẫn là "Smart Clinic".

## Ngôn ngữ thiết kế

### Màu và tương phản (đã tính theo WCAG)

| Token | Mã | Dùng cho | Quy tắc |
|---|---|---|---|
| `page` | `#EEEFF1` | Nền trang | Chữ `ink`: 15,1:1 |
| `card` | `#FFFFFF` | Thẻ | Chữ `ink`: 17,3:1 |
| `deep` | `#0E3B39` | Thẻ tối, mỗi màn tối đa một | Chữ trắng 12,3:1; mint 9,1:1 |
| `teal` | `#2EC4B6` | Biểu đồ, trang trí **trên thẻ tối** (5,7:1) | Cấm làm chữ hay đường biểu đồ trên nền sáng (2,2:1) |
| `mint` | `#7FF0E3` | Nút chính, mục đang chọn | Chữ **luôn** là `ink` (12,8:1); cấm chữ trắng (1,4:1) |
| `ink` | `#141C1B` | Chữ, nút đậm, viền focus | |

Bổ sung vì bảng gốc thiếu: `muted #55605E` (6,5:1 trên thẻ, 5,7:1 trên nền trang, 4,8:1 trên mint), `danger #A3231B` trên `dangerSoft #FBE4E1` (6,1:1), `warn #7A4B00` trên `warnSoft #FFF0D6` (6,6:1).

- Mint trên nền sáng chỉ đạt 1,2 đến 1,4:1, nên mục đang chọn phải có thêm dấu tích hoặc chữ đậm, kèm `accessibilityState`.
- Viền ô nhập dùng `muted`. Focus là viền `ink` 2dp.
- Trạng thái luôn có chữ từ `APPOINTMENT_STATUS_LABELS`, không chỉ có màu.

### Chữ và hình khối
- **Figtree bị loại:** bản trên Google Fonts và bản gốc đều thiếu 96/146 chữ tiếng Việt và ký hiệu `₫`. Be Vietnam Pro 300/400/500/600 đủ 146/146 và `₫`.
- Số lớn: Light 300, từ 40 trở lên. Tiêu đề trang: 500, cỡ 32, `lineHeight` từ 1,25 để không cắt dấu chồng (Ế, Ộ, Ữ). Nội dung từ 16, phụ từ 14.
- Bo góc: thẻ 28, ô nhập 16, nút dạng viên. Vùng bấm từ 48dp. Lề 18, khoảng cách 12.
- Chuyển động: giữ `PressScale`, `Stagger` và xử lý giảm chuyển động sẵn có.

## apps/mobile

### Màn hình
Bốn tab: **Trang chủ, Lịch khám, Sức khỏe, Gia đình**. Đặt lịch và Phiếu khám mở chồng lên trên.

| Màn | Nội dung | Khi trống |
|---|---|---|
| Chào, đăng nhập, đăng ký | Giữ nguyên logic `src/auth/`; giao diện mới | |
| Trang chủ | Lịch gần nhất của cả nhà kèm tên người khám, nút Đặt lịch, lối tắt | "Chưa có lịch khám sắp tới" và nút Đặt lịch |
| Lịch khám | Theo người đang chọn: ngày cỡ lớn, sắp tới, đã qua | Câu trống riêng cho từng phần |
| Phiếu khám | QR và mã 8 ký tự, số thứ tự, trạng thái, hủy kèm lý do | |
| Đặt lịch | Chuyên khoa → bác sĩ → người khám, ngày giờ, ghi chú → xác nhận | "Chuyên khoa này chưa có bác sĩ nhận lịch"; "Chưa có khung giờ trống trong 30 ngày tới" |
| Sức khỏe | Dị ứng đặt đầu tiên, bệnh nền, chỉ số | "Chưa khai báo. Không có nghĩa là không dị ứng." |
| Gia đình | Hồ sơ của tôi, hồ sơ được chia sẻ (nhãn "chỉ xem"), đăng xuất | |

Quy tắc:
- Người đang chọn dùng chung cho Lịch khám và Sức khỏe; tên người đó luôn hiện trên màn.
- Hồ sơ chỉ xem (`isOwner = false`) không hiện trong bước chọn người khám. Nút hủy cũng chỉ hiện với chủ hồ sơ.
- `get_profile_health` ghi nhật ký truy cập mỗi lần gọi, nên chỉ gọi khi mở tab Sức khỏe, không tải trước và không tải lại định kỳ.
- Ô đơn thuốc và xét nghiệm ghi "Tính năng đang được xây dựng", **không** ghi "Bạn không có đơn thuốc".
- Đổi người thì xóa ngay dữ liệu cũ và bỏ kết quả tải về muộn, để không hiện dị ứng của người này dưới tên người khác.
- Phiếu khám trong ngày tải lại mỗi 5 giây khi màn đang mở, giống web. Realtime theo FR-02.3 cần migration nên vẫn để ở mục 25 của `docs/90-decisions-pending.md`.

### Thư viện (cài bằng `npx expo install`)
- **Thêm:** `@react-navigation/native`, `native-stack`, `bottom-tabs`, `react-native-screens` (nút Back, vuốt về, tab có sẵn hỗ trợ tiếp cận); `react-native-svg`, `react-native-qrcode-svg`.
- **Bỏ:** `@shopify/react-native-skia` (chỉ còn icon dùng, và từng bị trống trên Android), `@expo-google-fonts/lora`.

## Các bước và điểm dừng

Mỗi bước là một commit. **⛔ là chỗ mình dừng, gửi ảnh chụp và chờ bạn duyệt.**

**Bước 0. Ghi tài liệu.** Chép kế hoạch vào `docs/03-plans/2026-12-24-ngon-ngu-thiet-ke-va-app-benh-nhan.md`. Tạo `docs/02-architecture/adr/0004-ngon-ngu-thiet-ke.md` (token, font, quy tắc tương phản). Ghi quyết định vào `docs/90-decisions-pending.md`. Đánh dấu kế hoạch sổ tay ngày 23/12 là đã thay thế.

**Bước 1. Nền và màn xác thực.**
- Sửa: `package.json`, `package-lock.json`, `src/theme.ts`, `src/ui/{Icon,Field,buttons,PressScale,Stagger}.tsx`, `App.tsx`.
- Chuyển `src/book/phase.ts` và test sang `src/auth/`: bỏ `unlocking`, `closing`; `signedIn` → `open`, `logout` → `choices`. Sửa test trước.
- Chuyển form từ `src/tag/` sang `src/auth/`: `LoginForm`, `RegisterForm`, `GenderPill`, `CheckEmailSlip`, `Sheet`, `SheetLayout`, `useBack`. Đổi câu "Mở sổ khám bệnh của bạn".
- Thêm `src/auth/Welcome.tsx`.
- Xóa phần còn lại của `src/book/`, `src/tag/{CoverTag,Rivet}.tsx`, `src/ui/InkStamp.tsx`.
- `HomeScreen.tsx` bỏ hiệu ứng lật, tạm giữ nội dung cũ.
- ⛔ **Duyệt 1:** màu, chữ, màn chào, đăng nhập, đăng ký.

**Bước 2. Khung tab, Trang chủ, Gia đình.**
- Thêm `src/nav/Tabs.tsx`, `src/profiles/ProfilesProvider.tsx` (danh sách và người đang chọn), `src/profiles/ProfileSwitcher.tsx`, `src/profiles/FamilyScreen.tsx`.
- Thêm `src/ui/{Card,Avatar,StatusPill,EmptyState}.tsx`, `src/lib/format.ts` kèm test.
- Sửa `src/home/HomeScreen.tsx`.
- ⛔ **Duyệt 2.**

**Bước 3. Lịch khám và phiếu khám.**
- Thêm `src/visits/{VisitsScreen,TicketScreen,CancelSheet}.tsx`, `src/visits/visits.ts` kèm test (chia sắp tới/đã qua, chọn lịch gần nhất; cùng tập trạng thái với web).
- ⛔ **Duyệt 3.**

**Bước 4. Đặt lịch.**
- Thêm `src/booking/{SpecialtyScreen,DoctorScreen,SlotScreen}.tsx`.
- Lỗi hiện qua `errorMessage`. Gặp `SLOT_FULL` thì tải lại khung giờ và giữ ghi chú đã nhập. Khóa nút khi đang gửi.
- ⛔ **Duyệt 4.**

**Bước 5. Sức khỏe.** Thêm `src/health/HealthScreen.tsx`. ⛔ **Duyệt 5.**

**Bước 6. Kiểm tra cuối và tài liệu.** Cập nhật `PROGRESS.md`, `CLAUDE.md`, `apps/mobile/README.md`, `docs/05-testing/README.md`.

## Khung định hướng apps/web (chưa code)

Web cần kế hoạch riêng sau Duyệt 5. Token đi vào `apps/web/src/app/globals.css` qua biến shadcn (`--background`, `--card`, `--primary` = mint, `--primary-foreground` = ink, `--ring` = ink). Font đổi trong `layout.tsx`, khung trang trong `role-gate.tsx`. Không gộp `feat/ui-polish`.

| Khu vực | Hướng | Giới hạn |
|---|---|---|
| Lễ tân: hàng đợi | Thanh bên teal đậm; thẻ "Tiếp theo" theo từng bác sĩ; số chờ, đang khám, xong đếm từ `fetchReceptionAppointments` | Không hiện `symptoms_note`; không có "thời gian chờ trung bình" khi chưa chốt cách tính |
| Bác sĩ: hàng đợi | Một thẻ bệnh nhân hiện tại, một hành động chính; dị ứng luôn hiện | Dị ứng qua `get_profile_health`, có ghi nhật ký |
| Lịch hẹn | Bệnh nhân: đặt ba bước như mobile. Quản trị: ca làm theo tuần | Giữ luồng form và tham số truy vấn hiện có |
| Hồ sơ, xét nghiệm | Đầu trang có dị ứng, bên dưới là dòng thời gian | Xét nghiệm, bệnh án chờ phase luồng 3 |
| Phân quyền | Bốn vai trò cố định; trang nhân viên hiện vai trò và mô tả quyền **chỉ đọc** | Không làm bảng bật/tắt quyền như Medora: quyền nằm ở RLS |

## Rủi ro

| Rủi ro | Cách xử lý |
|---|---|
| Đổi thư viện làm lệch `package-lock.json`, ảnh hưởng web | Sau Bước 1 chạy lại build, lint, typecheck cho toàn kho |
| Câu lỗi dùng chung có "tải lại trang", hơi lạ trên app | Giữ nguyên, vì sửa `packages/shared` có thể làm hỏng kiểm thử web. App có nút "Thử lại" |
| Tập trạng thái "sắp tới" lặp ở web và mobile | Chấp nhận đợt này, có test; gom vào shared khi làm web |
| FR-02.3 yêu cầu cập nhật dưới 2 giây, app tải lại mỗi 5 giây | Lệch có chủ ý, ghi vào mục 25 |
| Chưa có `seed.sql`, app trống khi thử | Tạo bác sĩ và ca làm giả lập qua cổng quản trị trên máy cục bộ |

## Kiểm chứng

- Mỗi bước, chạy song song: `npm test -w @smart-clinic/mobile` và `npm run typecheck -w @smart-clinic/mobile`.
- Bước 1 và 6 thêm: `npx expo-doctor`, `npm run lint`, `npm run typecheck`, `npm run build -w @smart-clinic/web`.
- Bước 6: `npm run db:reset`, `npm run db:test`, rồi `npm run test:e2e`, để chắc web không bị ảnh hưởng. `db:reset` xóa dữ liệu thử cục bộ nên mình sẽ báo bạn trước khi chạy.
- Trên máy ảo Android, có ảnh chụp:
  - Đăng nhập đúng và sai, mở lại app còn phiên, đăng xuất, nút Back.
  - Đặt lịch, thấy phiếu, đọc QR ra đúng mã, lễ tân check-in trên web thì app hiện số thứ tự.
  - Hủy lịch; hủy khi còn dưới 2 giờ; đặt trùng giờ.
  - Hồ sơ chỉ xem không đặt và không hủy được; đổi người thì dị ứng đổi đúng.
  - Mất mạng, cỡ chữ hệ thống lớn, giảm chuyển động, tên dài nhiều dấu ("Nguyễn Thị Ngọc Uyển").
- Độ mượt và cảm giác bấm cần bạn thử trên điện thoại thật.

## Ngoài phạm vi

Sửa hồ sơ và dị ứng, mời thành viên, nhận lời mời, liên kết chia sẻ, thông báo đẩy, Realtime, nhắc thuốc, OCR, chế độ tối, đổi icon app, mọi mã web.
