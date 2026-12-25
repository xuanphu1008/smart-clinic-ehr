# ADR-0006: Giao diện web theo hệ thống của app

- **Ngày**: 2026-12-25
- **Trạng thái**: đã chấp nhận (theo kế hoạch người dùng duyệt ngày 2026-12-24)
- **Liên quan**: ADR-0004 (chọn font), ADR-0005 (hệ thống giao diện app); kế hoạch `../../03-plans/2026-12-24-dua-ngon-ngu-thiet-ke-sang-web.md`

## Bối cảnh
App di động đã theo ADR-0005, web vẫn là giao diện shadcn/ui mặc định nên hai bên trông như hai sản phẩm. Đo web ngày 2026-12-24: 9 cỡ chữ, vùng bấm cao 28 đến 36, nhãn trạng thái giống hệt nút, các cổng không có điều hướng. Web còn phục vụ nhân viên dùng chuột trên màn lớn cả ngày, nên không thể chép nguyên bố cục của app.

## Các lựa chọn đã xét
1. Web giữ bảng màu và cỡ chữ riêng: không phải sửa nhiều, nhưng hai bên lệch nhau mãi.
2. Tách màu, chữ thành gói dùng chung: một nguồn duy nhất, nhưng phải sinh CSS từ TypeScript, thêm một bước build cho một người bảo trì.
3. Web khai báo lại đúng giá trị của app trong biến của shadcn/ui, có lệnh so hai bên.

## Quyết định
Lựa chọn 3.

- `apps/web/src/app/globals.css` là nơi duy nhất khai báo màu, chữ, bo góc của web. `npm run check:theme` so từng mã màu với `apps/mobile/src/theme.ts` ở cả hai nền và báo tên token bị lệch.
- Nền sáng hay tối theo máy, không có nút chọn. Component không tự pha màu riêng cho nền tối (không dùng lớp `dark:`).
- Năm kiểu chữ của app: `text-number` 44/52, `text-title` 28/38, `text-xl` 20/28, `text-base` 16/24, `text-sm` 14/20. Màn phòng chờ có thêm một cỡ riêng cho số đang gọi.
- Bo góc: `rounded-lg` 12 (ô nhập, ô giờ), `rounded-xl` 20 (danh sách, thẻ), `rounded-2xl` 24 (khối đậm), `rounded-full` (nút, nhãn).
- Nhãn trạng thái (`StatusBadge`) dùng đúng tông màu của `StatusPill` bên app, không viền, không đổi màu khi rê chuột, để không nhầm với nút.

### Khác app ở điểm nào

| | App | Web bệnh nhân, công khai | Web nhân viên |
|---|---|---|---|
| Bề rộng | Cả màn | Tối đa 1024, biểu mẫu 576 | Tối đa 1280 |
| Nút, ô nhập | 48 | 48, riêng "Đăng xuất" ở đầu trang 40 | Ô nhập và nút chính 48; nút trong dòng 40, vì dùng chuột và cần thấy nhiều dòng |
| Điều hướng | Thanh tab ở đáy | Liên kết ở đầu trang; màn hẹp thì xuống hàng thứ hai | Như web bệnh nhân |
| Nút teal đậm | Một nút mỗi màn | Một nút mỗi màn | Chỉ người kế tiếp của mỗi bác sĩ; người sau dùng nút viền, vẫn bấm được (teal nhạt trùng màu nhãn "Đã check-in" đứng cạnh) |
| Thứ tự danh sách | Theo ngày | Theo ngày | Đang khám, chờ khám, xét nghiệm, chưa đến, rồi mới tới đã xong |
| Đặt lịch | Mỗi bước một màn | Ngày, giờ, người khám và khung "Xem lại" trên cùng một trang; bấm giờ chỉ là chọn, nút "Đặt lịch" mới gửi | Dùng chung biểu mẫu với bệnh nhân |
| Chuyển động | Trượt, mờ | Chỉ đổi màu khi rê, nhấn; khung chờ | Như web bệnh nhân; danh sách tải lại 5 giây không có hiệu ứng |
| Phòng chờ (TV) | | | Không có phần đầu trang, số đang gọi co theo bề rộng màn |

## Hệ quả
- Đổi màu ở app thì phải đổi ở `globals.css`; quên thì `check:theme` báo lỗi. Độ tương phản chỉ đo một lần, ở `apps/mobile/src/theme.test.ts`.
- Component mới lấy thêm từ shadcn/ui phải bỏ lớp `dark:` và chỉnh cỡ theo bảng trên trước khi dùng.
- Thứ tự danh sách của nhân viên suy ra từ luồng 2, chưa thử với lễ tân và bác sĩ thật.
- `cn()` hiểu `text-title`, `text-number` là lớp màu, nên không truyền hai lớp này qua `cn()` cùng một lớp màu chữ.
