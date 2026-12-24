# Kế hoạch: Làm lại giao diện app bệnh nhân theo nguyên tắc thiết kế

- **Ngày**: 2026-12-24
- **Trạng thái**: đã duyệt (2026-12-24, nút chính teal đậm), xong cả 6 bước, người dùng đã duyệt cuối (Duyệt 3, 2026-12-24)
- **Nhánh**: `feat/mobile-so-tay`. Commit cục bộ từng bước, không push, không gộp.
- **Liên quan**: `../02-architecture/ui-ux-research.md` phần 1 đến 3; ADR-0004; FR về đặt lịch và hồ sơ gia đình
- **Tạm dừng**: Bước 3 đến 7 của `2026-12-24-cai-dat-va-che-do-toi.md`, làm tiếp sau kế hoạch này

## Mục tiêu
Sửa bảy điểm người dùng nêu: cỡ chữ, khoảng trắng, kiểu chữ, bố cục, hiệu ứng, màu, luồng thao tác. Coi là đạt khi:
- Mã giao diện chỉ còn 5 kiểu chữ, 6 mức khoảng cách, 4 mức bo góc, tất cả lấy từ `theme.ts`.
- Đặt lịch cho mình từ Trang chủ còn 4 lần bấm (hiện 6), khi chọn một trong các giờ sớm nhất.
- Mọi cặp chữ và nền từ 4,5:1 ở cả hai bảng màu; nút chính tách khỏi nền từ 3:1.
- Mở phiếu khám thấy giờ, mã QR và người khám mà không cuộn, ở cỡ chữ thường.

## Ngoài phạm vi
- Web, CSDL, RPC. Không thêm thư viện.
- Ảnh bác sĩ, vì hồ sơ bác sĩ chưa có ảnh.
- Khai báo sức khỏe và thêm người thân ngay trong app: vẫn mở trang web.
- Các phần Cài đặt chưa làm.

## Các bước

### Bước 1. Nền tảng
- `theme.ts`: thang chữ, khoảng cách, bo góc, bảng màu sáng và tối mới, 6 màu cho người nhà. `theme.test.ts` đo các cặp màu mới.
- Màu của từng người chọn theo thứ tự hồ sơ, bằng một hàm thuần có test. Không lưu vào CSDL.
- `ui/`: nút (chính, phụ, chữ), dòng danh sách, chip chọn, khối đậm, khung chờ, ảnh đại diện; `PressScale` thêm lớp phủ khi nhấn. Bỏ thẻ khuyết góc.
- `nav/Tabs.tsx`: thanh tab gắn đáy, không che nội dung.
- ADR-0005 thay phần màu, chữ và bố cục của ADR-0004.

### Bước 2. Trang chủ và Lịch khám
- Trang chủ: khối đậm có giờ, phòng, người khám, nút "Mở phiếu khám"; nút "Đặt lịch khám"; ô màu cho từng người. Khi chưa có lịch, khối đậm mời đặt lịch.
- Lịch khám: danh sách dọc theo ngày, giờ ở cột trái.

⛔ **Duyệt 1**: ảnh hai màn, sáng và tối, đặt cạnh bản cũ. Bước 1 và 2 xong và được duyệt ngày 2026-12-24.

### Bước 3. Đặt lịch
- Chọn chuyên khoa: một danh sách.
- Chọn bác sĩ: mỗi thẻ hiện 3 giờ sớm nhất, bấm là sang bước xem lại; "Giờ khác" mở lịch đầy đủ. Dùng `fetchAvailableSlots` có sẵn, mỗi bác sĩ một lần gọi. Giờ không tải được thì vẫn hiện bác sĩ và nút "Giờ khác".
- Chọn giờ: chỉ còn ngày và giờ, nút ở đáy ghi giờ đã chọn.
- Màn mới `booking/ReviewScreen.tsx`: người khám, giờ, bác sĩ, phí, ghi chú gập lại, nút "Đặt lịch cho ...". Giữ nguyên xử lý lỗi, chặn bấm hai lần và rung như hiện nay. Nếu giờ vừa bị người khác đặt thì báo lỗi, quay về chọn giờ và giữ ghi chú.

⛔ **Duyệt 2**: ảnh và video ngắn của luồng. Bước 3 xong và được duyệt ngày 2026-12-24.

### Bước 4. Các màn còn lại
Phiếu khám, hộp hủy, Sức khỏe, Gia đình, Cài đặt, đăng nhập, đăng ký. Xong và được duyệt ngày 2026-12-24.

### Bước 5. Chuyển động
Trượt khi mở trang con, mờ khi đổi tab, khung chờ thay vòng quay, dấu tích khi đặt xong. Dùng Reanimated và React Navigation có sẵn; tắt khi máy bật giảm chuyển động. Xong ngày 2026-12-24; còn khoảng trống ngắn khi rời trang, xem `PROGRESS.md`.

### Bước 6. Kiểm tra cuối và tài liệu
`PROGRESS.md`, `CLAUDE.md`, `docs/05-testing/README.md`. Xong ngày 2026-12-24.

⛔ **Duyệt 3**

## Rủi ro và câu hỏi mở
- **Màu nút chính**: đề xuất teal đậm `#0B5E57` thay mint `#7FF0E3`, vì mint tách khỏi nền sáng chỉ 1,3:1. Mint giữ lại trên khối đậm và ở nền tối. Việc này đổi lựa chọn trước của người dùng nên cần duyệt.
- **Nhiều bác sĩ trong một chuyên khoa** thì có nhiều lần gọi khung giờ. Chấp nhận với phòng khám nhỏ; nếu chậm thì cần một RPC gộp, theo kế hoạch riêng.
- **Người khám chọn sẵn là người đang xem gần nhất** (mặc định là chủ tài khoản), có thể đặt nhầm người: bước xem lại hỏi "Khám cho ai?", ghi họ tên đầy đủ và nút luôn ghi tên.
- **Cỡ chữ hệ thống 2.0**: lưới 4 giờ một hàng phải xuống 2 hàng; kiểm ở mỗi bước.
- Chạm khoảng 25 tệp giao diện. Làm theo từng màn, mỗi bước app vẫn chạy được.

## Cách kiểm chứng
- Mỗi bước: `npm test -w @smart-clinic/mobile`, typecheck và `npm run lint`, chạy song song.
- Máy ảo: mọi màn ở nền sáng, tối, cỡ chữ 1.0, 1.3 và 2.0; đặt, hủy, lỗi trùng giờ, mất mạng khi tải giờ; bật giảm chuyển động.
- Làm mờ ảnh chụp để xem mắt dừng ở đâu; đếm lại số lần bấm.
- Chưa làm được trên máy này: điện thoại thật, iPhone, TalkBack.
