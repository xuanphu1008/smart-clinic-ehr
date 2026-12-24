# Sửa UI/UX app bệnh nhân sau đánh giá

- **Ngày**: 2026-12-24
- **Trạng thái**: Bước 0 đến 2 xong; Bước 3 và 4 chuyển sang `2026-12-24-cai-dat-va-che-do-toi.md`
- **Nhánh**: `feat/mobile-so-tay`. Commit cục bộ từng bước, không push, không gộp.
- **Liên quan**: FR-01.2, FR-02.1 đến FR-02.3; ADR-0004

## Context

Đợt đánh giá UI/UX ngày 24/12 cho thấy hình thức tốt nhưng luồng dùng có chỗ gây hiểu nhầm. Nặng nhất: tab Lịch khám báo "Chưa có lịch khám sắp tới" trong khi con có lịch hôm nay, và dị ứng nặng nằm dưới dị ứng nhẹ.

**Xong khi:** không lịch nào bị khuất, dị ứng nặng luôn đứng trước, người dùng luôn thấy bước tiếp theo khi đặt lịch, hộp hủy ghi rõ tên người khám, phiếu khám chỉ được phòng và báo rõ khi đến lượt.

**Bạn đã chốt:** tab Lịch khám mở ở "Cả nhà"; làm 5 mục chính và các mục nhỏ.

Chỉ sửa `apps/mobile` và tài liệu. Không thêm thư viện, migration hay RPC. Không sửa `packages/shared` và `apps/web`.

## Đính chính kết quả đánh giá

- **Bỏ** lỗi "hai nút phía sau vẫn đọc được khi mở hộp đăng ký": `App.tsx` đã ẩn chúng với trình đọc màn hình. Công cụ đo của mình liệt kê cả phần đã ẩn.
- **Rút lại** đề xuất đổi "Chưa đối chiếu được" thành "Chưa khớp danh mục thuốc": không đúng với dị ứng thức ăn như "Tôm, cua".

## Các bước

### Bước 0. Tài liệu
Chép kế hoạch vào `docs/03-plans/2026-12-24-sua-ui-ux-app-benh-nhan.md`, thêm một dòng vào `PROGRESS.md`.

### Bước 1. Lịch khám, dị ứng, hủy lịch
**Lịch khám cả nhà** (`visits/VisitsScreen.tsx`, `profiles/ProfileSwitcher.tsx`, `nav/Tabs.tsx`, `home/HomeScreen.tsx`)
- Thêm nút lọc "Cả nhà" đứng đầu `ProfilePills`, chỉ ở tab Lịch khám và chỉ khi có từ hai hồ sơ.
- Người đang lọc nằm trong tham số của tab: `Visits: { profileId?: string } | undefined`. Không có tham số là "Cả nhà".
- Bấm tab Lịch khám ở thanh dưới luôn về "Cả nhà". Bấm ô người thân ở Trang chủ thì mở đúng người đó. Mở phiếu rồi quay lại thì giữ bộ lọc.
- Chọn một người vẫn gọi `select`, để tab Sức khỏe và bước đặt lịch theo cùng người.
- Ở "Cả nhà", mọi lịch (gần nhất, sau đó, đã qua) đều ghi tên người khám.
- Ô "Chưa có lịch khám sắp tới" có nút "Đặt lịch khám". Hồ sơ chỉ xem thì không có nút và dùng câu riêng.

**Dị ứng** (`health/allergies.ts` mới kèm test, `health/HealthScreen.tsx`)
- Thứ tự: Nặng, Vừa, chưa rõ mức độ, Nhẹ. Cùng mức thì giữ thứ tự nhập. Chưa rõ đứng trên Nhẹ để không bị bỏ sót.

**Hộp hủy** (`visits/CancelSheet.tsx`, `visits/TicketScreen.tsx`)
- Câu mới: "Trần Gia Hưng khám với Lê Minh Khôi, 19:00 ngày 24/12/2026. Hủy rồi không khôi phục được."
- Thêm "Giữ lịch khám" dưới nút đỏ, dùng `TextLink` có sẵn.

### Bước 2. Đặt lịch và phiếu khám
**Thanh ghim khi chọn giờ** (`booking/SlotScreen.tsx`, `ui/Card.tsx`)
- Chọn giờ xong, đáy màn hiện "15:00 · T5 24/12", tên người khám và nút "Tiếp tục". Bấm thì cuộn tới ghi chú và thẻ xác nhận.
- Thanh tự ẩn khi thẻ xác nhận đã vào màn hình hoặc khi đang gửi. Vẫn chỉ đặt lịch ở thẻ xác nhận, để không đặt nhầm bằng một lần chạm.
- `Screen` nhận thêm phần đáy cố định và vị trí cuộn. Khi hệ thống bật giảm chuyển động thì nhảy thẳng, không cuộn mượt.

**Số phòng** (`visits/TicketScreen.tsx`)
- Lấy từ `fetchDoctors` có sẵn, tải một lần khi mở phiếu, không tải lại mỗi 5 giây.
- Chỉ hiện với lịch sắp tới, vì phòng hiện tại có thể khác phòng của lần khám cũ. Không có phòng hoặc tải lỗi thì ẩn dòng này, phiếu vẫn dùng được.

⛔ **Duyệt 1:** mình gửi ảnh cả 5 mục chính.

### Bước 3. Các mục nhỏ
- **Đến lượt khám** (`TicketScreen.tsx`, `ui/StatusPill.tsx`): trạng thái `IN_CONSULTATION` có khối nổi bật "Đến lượt khám · Mời vào phòng 201", rung nhẹ một lần nếu phiếu đang mở. Nhãn "Đang khám" dùng nền `ink`, chữ mint (12,8:1).
- **Báo thành công** (`ui/EmptyState.tsx`, `SlotScreen.tsx`, `TicketScreen.tsx`): phiếu hiện "Đã đặt lịch khám cho Hưng." hoặc "Đã hủy lịch khám."
- **Trình đọc màn hình** (`HomeScreen.tsx`, `VisitsScreen.tsx`): nút mở phiếu ở Trang chủ và các lần khám đã qua đọc đủ người khám, ngày giờ, bác sĩ, trạng thái.
- **Thẻ người thân ở Gia đình** (`profiles/FamilyScreen.tsx`): bấm vào mở tab Sức khỏe của người đó, có biểu tượng mũi tên. Mỗi lần mở ghi một dòng nhật ký đọc, đúng quy tắc hiện có.
- **Chỉnh nhỏ:** nút Đóng đủ 48×48; nút sang web có lề trên dưới khi chữ to; chỗ chờ tải ở Trang chủ cao gần bằng thẻ thật để đỡ nhảy bố cục.

### Bước 4. Kiểm tra cuối và tài liệu
Cập nhật `PROGRESS.md`, `docs/05-testing/README.md` (số test, danh sách kiểm tay), và đoạn mobile trong `CLAUDE.md`.

⛔ **Duyệt 2.**

## Ngoài phạm vi

| Việc | Lý do |
|---|---|
| Đổi chữ "Chưa đối chiếu được" | Web và e2e dùng cùng chữ này; đổi một lượt ở kế hoạch giao diện web |
| Tìm kiếm bác sĩ | Danh sách dài hiện chỉ do dữ liệu e2e; làm khi một khoa có hơn khoảng 10 bác sĩ thật |
| Nhãn thanh tab to theo hệ thống | Bốn cột hẹp, chữ to sẽ bị cắt; tab đã có biểu tượng và nhãn cho trình đọc màn hình |
| Realtime | Mục 25 của `docs/90-decisions-pending.md` |

## Rủi ro

| Rủi ro | Cách xử lý |
|---|---|
| Tham số tab bị giữ lại, lịch lại bị khuất | Thử riêng: lọc Hưng, sang Trang chủ, bấm lại tab, phải về "Cả nhà" |
| Thanh ghim che nội dung hoặc chồng bàn phím | Chừa lề đáy; thử với bàn phím và cỡ chữ 1.3, 2.0 |
| Khung giờ vừa hết chỗ khi thanh đang hiện | Thanh ẩn cùng lựa chọn cũ, thông báo lỗi và ghi chú vẫn còn |
| `fetchDoctors` tải cả danh bạ để lấy một phòng | Chấp nhận với quy mô một phòng khám; hàm lọc theo bác sĩ cần sửa `packages/shared` |

## Cách kiểm chứng

- **Mỗi bước, chạy song song:** `npm test -w @smart-clinic/mobile`, `npm run typecheck -w @smart-clinic/mobile`, `npm run lint`.
- **Bước 4 thêm:** `npx expo-doctor`, `npm run typecheck`, và `git diff` xác nhận `apps/web`, `packages/shared`, `supabase` không đổi. Vì vậy không chạy lại e2e, test CSDL và `db:reset`.
- **Máy ảo, có ảnh chụp:**
  - Lịch cả nhà, lọc từng người, hồ sơ chỉ xem, tài khoản chỉ có một hồ sơ, không có lịch nào.
  - Dị ứng đủ bốn mức, nhập theo thứ tự ngược.
  - Chọn giờ, bấm "Tiếp tục", đổi giờ, đổi ngày, mở bàn phím, khung giờ vừa hết chỗ, đặt thành công.
  - Hủy, giữ lịch, bỏ trống lý do.
  - Check-in rồi gọi vào khám khi phiếu đang mở; bác sĩ không có số phòng; mất mạng.
  - Cỡ chữ 1.3 và 2.0, giảm chuyển động, nhãn trong cây trợ năng.
- **Dữ liệu:** dùng tài khoản và lịch giả đã tạo trên CSDL cục bộ, thêm lịch giả khi cần, không xóa dữ liệu nào.
- **Cần bạn thử sau trên máy thật:** TalkBack, độ rung, cảm giác cuộn.
