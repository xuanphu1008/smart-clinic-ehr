# ADR-0005: Hệ thống giao diện app bệnh nhân

- **Ngày**: 2026-12-24
- **Trạng thái**: đã chấp nhận
- **Thay cho**: bảng màu, cỡ chữ và quy tắc bố cục của ADR-0004. ADR-0004 vẫn đúng ở phần chọn font và bỏ kiểu sổ tay.

## Bối cảnh
Người dùng nhận xét giao diện dày chữ, cỡ chữ lộn xộn, màu khó nhìn, bố cục nhàm chán, thiếu hiệu ứng. Đo mã nguồn thấy 19 cỡ chữ, 18 mức khoảng cách, khoảng 15 kiểu bo góc và màu mint làm sáu việc. Phân tích và nguồn ở `../ui-ux-research.md` phần 1 đến 3.

## Các lựa chọn đã xét
1. Giữ mint làm màu nút chính, chỉ dọn chữ và khoảng cách: giống bản tham khảo hơn, nhưng nút tách khỏi nền sáng chỉ 1,3:1.
2. Teal đậm làm màu nút chính, mint chỉ dùng trên khối đậm và ở nền tối: 7,1:1.

## Quyết định
Lựa chọn 2, người dùng duyệt ngày 2026-12-24 sau khi so hai màu trên bản thử.

### Màu: mỗi màu một việc

| Token | Sáng | Tối | Dùng cho |
|---|---|---|---|
| `page`, `card`, `raised` | `#F4F7F6`, `#FFFFFF`, `#FFFFFF` | `#0F1615`, `#1B2524`, `#1B2524` | Nền trang; danh sách và thẻ; thanh tab, thanh ghim |
| `line` | `#E1E8E6` | `#2D3938` | Đường kẻ, ảnh đại diện của bác sĩ |
| `ink`, `muted` | `#12201E`, `#55625F` | `#EDF2F1`, `#A6B3B1` | Chữ chính, chữ phụ |
| `primary`, `onPrimary` | `#0B5E57`, `#FFFFFF` | `#7FF0E3`, `#12201E` | Nút chính, ngày và giờ đang chọn |
| `soft`, `onSoft` | `#D8F3EE`, `#084841` | `#17443F`, `#B9F6EE` | Nút phụ, mục đang chọn, trạng thái bình thường |
| `deep`, `onDeep`, `onDeepMuted` | `#0E3B39`, `#FFFFFF`, `#C5D6D4` | `#12433F`, như bên sáng | Khối đậm |
| `frost` | `rgba(255,255,255,0.14)` | như bên sáng | Nút phụ trên khối đậm |
| `mint`, `onMint` | `#7FF0E3`, `#12201E` | như bên sáng | Nút trên khối đậm. Không đặt trên nền sáng |
| `danger…`, `warn…` | như ADR-0004 | như ADR-0004 | Lỗi, dị ứng, hủy; cần chú ý |

Mỗi người trong nhà có một màu trong sáu cặp `rose`, `blue`, `violet`, `olive`, `sand`, `sky`, chọn theo vị trí trong danh sách hồ sơ và luôn đi kèm chữ cái hoặc tên. Không lưu vào CSDL, nên thêm hay bớt hồ sơ có thể làm màu của người khác đổi. Bác sĩ dùng màu trung tính.

### Chữ: năm kiểu
`number` 44/52, `title` 28/38, `heading` 20/28 (nét 600); `body` 16/24, `caption` 14/20 (nét 400). Nhấn bằng nét 500 hoặc 600, không thêm cỡ mới. Không dùng nét 300. Be Vietnam Pro không có chữ số rộng bằng nhau, nên cột giờ đặt bề ngang cố định. Khi người dùng phóng chữ của máy, `number` và `title` chỉ phóng tới 1.3, `heading` tới 1.4 (`maxFontSizeMultiplier`): Android 14 phóng khoảng cách dòng chậm hơn cỡ chữ, để `heading` phóng tới 2.0 thì chân chữ và dấu nặng bị cắt.

### Khoảng cách và bo góc
- Khoảng cách 4, 8, 12, 16, 24, 32; lề trang 20. Trong nhóm 8 đến 12, giữa các nhóm 32.
- Bo góc: 12 cho ô nhập và ô giờ, 20 cho danh sách và thẻ, 24 cho khối đậm, viên cho nút và chip.

### Bố cục
- Mỗi màn nhiều nhất một khối đậm, dành cho việc quan trọng nhất.
- Thông tin cùng loại nằm trong một danh sách có đường kẻ, không tách mỗi mục một thẻ, không lồng viên trong thẻ.
- Thanh tab gắn đáy, luôn có nhãn chữ, không che nội dung.
- Mũi tên phải là mở trong app, mũi tên chéo là ra trang web.
- Trạng thái luôn có chữ, trừ lịch "Đã xác nhận" trong danh sách sắp tới: đó là trạng thái mặc định nên chỉ ghi khi khác đi, trình đọc màn hình vẫn đọc đủ. Vùng bấm từ 48.

### Chuyển động
Nhấn: lớp phủ 10% và thu nhỏ nhẹ; dòng trong danh sách chỉ có lớp phủ. Đổi tab mờ 200 ms, mở trang con trượt ngang khoảng 200 ms (kiểu có sẵn của thư viện trên Android), bảng đăng nhập và dấu tích 280 ms, chờ tải bằng khung có hình của nội dung. Tắt phần di chuyển khi máy bật giảm chuyển động.

## Hệ quả
- `apps/mobile/src/theme.ts` là nơi duy nhất khai báo màu, chữ, khoảng cách, bo góc; `theme.test.ts` đo tương phản cả hai bảng màu.
- Các màn được làm lại dần theo kế hoạch `../../03-plans/2026-12-24-lam-lai-giao-dien-app.md`. Từ Bước 4 mọi màn dùng chung năm kiểu chữ; riêng chữ cái trong ảnh đại diện co theo cỡ ảnh.
- Web theo cùng màu và năm kiểu chữ từ 2026-12-25, các điểm khác app ghi ở ADR-0006.
