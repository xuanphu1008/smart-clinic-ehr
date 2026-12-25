# Kế hoạch: Đưa ngôn ngữ thiết kế của app sang web

- **Ngày**: 2026-12-24
- **Trạng thái**: đã duyệt (2026-12-24), xong Bước 0 đến 7, đã qua Duyệt 4, đã gộp vào `main` (2026-12-25), chưa push
- **Nhánh khi làm**: `feat/web-giao-dien-teal`, tách từ `main`. Commit từng bước, không push, không gộp khi chưa được duyệt. Nhánh `feat/ui-polish` giữ nguyên, không gộp, không lấy mã từ đó.
- **Liên quan**: ADR-0004, ADR-0005; `../02-architecture/ui-ux-research.md`; luồng 2 (đặt lịch, hàng đợi)
- **Phân vai**: Sonnet viết mã; rà soát toàn nhánh ở Bước 7 dùng Opus

## Bối cảnh
App di động đã đổi sang teal/mint, Be Vietnam Pro, nút teal đậm. Web vẫn là giao diện shadcn mặc định nên hai bên trông như hai sản phẩm khác nhau, và web có vài điểm khó dùng thật sự, không chỉ xấu.

Bạn đã chọn ngày 2026-12-24:
1. **Nền tối**: vẫn tự đổi theo máy, thay bằng bảng màu tối của app. Không có nút chọn.
2. **Trang Cài đặt trên web**: để kế hoạch riêng.
3. **Đặt lịch**: sửa như app, chọn ngày, chọn giờ, xem lại rồi mới bấm đặt.
4. **Lễ tân**: ô check-in cố định bên trái, danh sách theo bác sĩ bên phải.

## Mục tiêu
Cả bốn cổng và trang công khai dùng chung màu, chữ, khoảng cách với app, và sửa các điểm yếu đo được. Đạt khi:
- Màu trên web trùng `apps/mobile/src/theme.ts` ở cả nền sáng và tối, có lệnh kiểm tự động.
- Chỉ còn năm kiểu chữ của app, cộng một cỡ riêng cho màn phòng chờ.
- Nhãn trạng thái không còn giống nút. Mỗi trang trong cổng đi được sang trang khác mà không cần nút Back.
- Bấm vào giờ khám không đặt lịch ngay.
- 160 ca Playwright vẫn đạt, chỉ sửa 7 ca nêu ở mục "Ảnh hưởng tới Playwright".

## Hiện trạng
Đo ngày 2026-12-24 bằng bản build của `main` (`b974a6f`) với dữ liệu giả lập: 24 màn, ở 1440 nền sáng, 1440 nền tối và 375.

| Điểm yếu | Số đo hoặc ví dụ |
|---|---|
| Nhãn trạng thái giống hệt nút | "Đã check-in" và "Gọi vào khám" cùng là khối teal đậm (`Badge` và `Button` cùng `bg-primary`) |
| Không có điều hướng | Đầu trang chỉ có tên và "Đăng xuất". `/admin/staff`, `/reception/book`, `/patient/appointments` không có đường về trang chính của cổng |
| Màn hình lớn bị bỏ trống | Mọi trang là một cột giữa rộng 384 đến 768 trên màn 1440 |
| Đặt lịch dễ nhầm | 390 nút giờ trên một trang cao 3.661, chữ 12,8, nút cao 28; bấm là đặt ngay |
| Việc đang chờ bị lẫn | Người đã khám xong nằm trên cùng, đẩy người đang chờ xuống (`/reception`, `/doctor`) |
| Vùng bấm nhỏ | Nút và ô nhập cao 28 đến 36; app quy định từ 48 |
| Cỡ chữ lộn xộn | 9 cỡ: 12; 12,8; 14; 16; 18; 20; 24; 30; 72 |
| Ngày viết kiểu máy | `2026-12-26` ở phiếu khám, danh sách lịch, chọn giờ, ngày nghỉ |
| Màn phòng chờ còn phần đầu trang | TV trong phòng chờ hiện tên lễ tân và nút "Đăng xuất" |
| Nền tối khác app | Nền đen xám, nút teal chói |

Nên giữ: cách báo lỗi, quản lý focus, trạng thái đang gửi, `ConfirmDialog`, `FormFieldset`, dòng "Chưa khai báo. Không có nghĩa là không dị ứng."

## Thiết kế

### Màu
Khai báo một lần trong `globals.css`, gắn vào biến có sẵn của shadcn/ui để component tự đổi theo:

| Biến web | Token của app |
|---|---|
| `background` / `foreground` | `page` / `ink` |
| `card`, `popover` | `card` |
| `primary` / `primary-foreground` | `primary` / `onPrimary` |
| `secondary`, `accent` và chữ của chúng | `soft` / `onSoft` |
| `muted` / `muted-foreground` | `line` / `muted` |
| `border` / `input` / `ring` | `line` / `muted` / `primary` |
| `destructive`, `destructive-soft` | `danger`, `dangerSoft` |
| Thêm mới: `warning`, `warning-soft`; `deep`, `deep-foreground`, `deep-muted`; `mint`, `mint-foreground`; sáu cặp màu người nhà | cùng tên trong `theme.ts` |

Xóa các biến `chart-*` và `sidebar-*` vì không nơi nào dùng.

Màu trạng thái lấy đúng như `StatusPill.tsx` của app: đã xác nhận, đã check-in là teal nhạt; đang khám là teal đậm; đang xét nghiệm, không đến là vàng; hoàn tất, đã hủy là xám. Nhãn không có viền, không có hiệu ứng rê chuột, nên khác nút. Hình vẽ lúc hỏi bạn tô vàng cho "Đã check-in"; kế hoạch theo app cho thống nhất.

### Chữ, khoảng cách, bo góc
- Be Vietnam Pro nét 400, 500, 600 qua `next/font/google` có sẵn (tự lưu lúc build, trình duyệt không gọi Google). Bỏ Geist và Geist Mono.
- `text-sm` 14/20, `text-base` 16/24, `text-xl` 20/28 của Tailwind đã trùng phụ, nội dung, mục của app. Chỉ thêm `text-title` 28/38 và `text-number` 44/52. Không dùng `text-xs`, `text-lg`, `text-2xl`, `text-3xl`.
- Khoảng cách 4, 8, 12, 16, 24, 32. Bo góc 12 cho ô nhập và ô giờ, 20 cho danh sách và thẻ, 24 cho khối đậm, viên cho nút và nhãn.
- Danh sách cùng loại nằm trong một khối có đường kẻ, không tách mỗi mục một thẻ.

### Khác app ở điểm nào
Ghi thành ADR-0006.

| | App | Web bệnh nhân, công khai | Web nhân viên |
|---|---|---|---|
| Bề rộng | Cả màn | Tối đa 1024, biểu mẫu 576 | Tối đa 1280 |
| Nút, ô nhập | 48 | 48 | Ô nhập và nút chính 48; nút trong dòng 40, vì dùng chuột và cần thấy nhiều dòng |
| Điều hướng | Thanh tab ở đáy | Liên kết ở đầu trang; màn hẹp thì xuống hàng thứ hai | Như cột bên |
| Nút teal đậm | Một nút mỗi màn | Một nút mỗi màn | Chỉ người kế tiếp của mỗi bác sĩ có nút teal đậm; người sau dùng teal nhạt, vẫn bấm được |
| Thứ tự danh sách | Theo ngày | Theo ngày | Đang khám, chờ khám, xét nghiệm, chưa đến, rồi mới tới đã xong |
| Chuyển động | Trượt, mờ | Chỉ đổi màu khi rê, nhấn; khung chờ | Như cột bên; danh sách tải lại 5 giây không có hiệu ứng |
| Phòng chờ (TV) | | | Không có phần đầu trang, số đang gọi co theo bề rộng màn |

## Ngoài phạm vi
- Trang Cài đặt trên web, gồm lối yêu cầu xóa tài khoản mà Google Play đòi. Ghi vào `90-decisions-pending.md`, phải làm trước khi app lên cửa hàng.
- Nút chọn sáng, tối trên web.
- CSDL, RPC, RLS, `packages/shared`, app di động. Không thêm thư viện.
- Realtime (mục 25), tìm kiếm, bộ lọc, phân trang, quét QR bằng camera ở quầy.
- Nội dung `/privacy`: chỉ đổi trình bày, giữ `POLICY_VERSION`.
- Trang khám bệnh của bác sĩ: thuộc kế hoạch luồng khám bệnh.

## Các bước
Mỗi bước là một commit chạy được. Kiểm chung sau mỗi bước: `npm run lint`, `npm run typecheck`, `npm run check:theme`, các tệp Playwright liên quan, và ảnh chụp ở 1440 sáng, 1440 tối, 375. Trước khi viết mã Next.js, đọc hướng dẫn trong `node_modules/next/dist/docs/` như `apps/web/AGENTS.md` yêu cầu.

### Bước 0. Mốc so sánh
`npm run db:reset`, chạy đủ 160 ca trên `main`, lưu ảnh "trước". Có ca hỏng sẵn thì dừng và báo, không sửa lẫn vào kế hoạch này.

### Bước 1. Nền tảng
- `apps/web/src/app/globals.css`, `layout.tsx`: màu, chữ, bo góc, font.
- `apps/web/src/components/ui/`: `button` (mặc định 48, `sm` 40, `lg` bằng mặc định; bỏ các cỡ không dùng), `input`, `native-select`, `textarea`, `card`, `badge`, `field`, `alert-dialog`. Bỏ các lớp `dark:` pha màu riêng, vì biến đã đổi theo nền.
- Component mới trong `apps/web/src/components/`: `status-badge.tsx`, `row-list.tsx` (khối danh sách có đường kẻ, thay 18 tệp đang lặp `rounded-lg border bg-card`), `page-skeleton.tsx` (thay `<p>Đang tải…</p>` ở 28 tệp, vẫn đọc "Đang tải…" cho trình đọc màn hình).
- `apps/web/src/lib/format.ts`: ngày `26/12/2026`, thứ trong tuần. Gom ba chỗ đang tự viết.
- `scripts/check-theme.mjs` và lệnh `check:theme`: so mã màu trong `globals.css` với `theme.ts` ở hai nền, lệch thì báo tên token. Đặt ở `scripts/` vì hai app không được import lẫn nhau. Độ tương phản đã có `theme.test.ts` của app đo trên cùng giá trị.
- `docs/02-architecture/adr/0006-giao-dien-web.md`.
- **Kiểm**: cố tình đổi một mã màu thì `check:theme` phải báo lỗi; chạy đủ Playwright.

### Bước 2. Khung cổng và trang công khai
- `components/role-gate.tsx` và `portal-header.tsx` mới: tên phòng khám, liên kết của cổng, tên người dùng, "Đăng xuất". Mục đang mở có `aria-current` và nền teal nhạt.
  - Bệnh nhân: Gia đình, Lịch khám. Lễ tân: Điều phối, Đặt lịch hộ, Phòng chờ. Quản trị: Nhân viên, Bác sĩ, Yêu cầu xóa. Bác sĩ: chưa có mục nào vì mới có một trang.
  - Ở `/reception/waiting-room` không hiện phần đầu; trang có một liên kết nhỏ về Điều phối.
- `components/public-shell.tsx`: màn lớn chia đôi, bên trái khối teal đậm giới thiệu ngắn, bên phải biểu mẫu; màn nhỏ chỉ còn biểu mẫu. Không đặt liên kết "Đăng nhập", "Đăng ký" trong khung này.
- Áp cho `/`, `/login`, `/register`, `/forgot-password`, `/auth/confirm`, `error.tsx`, `not-found.tsx`. Riêng `/privacy` và `/share` dùng một cột chữ.
- **Kiểm**: `auth`, `register`, `share`, `admin-staff`.

⛔ **Duyệt 1**: ảnh trước và sau của trang công khai, phần đầu của bốn cổng, sáng và tối. Sau đây mới làm từng cổng.

### Bước 3. Lễ tân, phòng chờ, bác sĩ
- `(reception)/reception/page.tsx`: từ 1024 trở lên chia hai cột, trái 320 giữ ô check-in khi cuộn và khối đậm báo số vừa cấp; phải là danh sách theo bác sĩ, có phòng và số người chờ. Mỗi người một dòng: số, giờ, tên, mã phiếu, trạng thái, nút. Phần "Đã xong" ở cuối mỗi bác sĩ, không gập lại.
- Gom nhóm theo `doctorId` làm khóa React ở cả trang này và phòng chờ; hiện dùng tên nên hai bác sĩ trùng tên sẽ trùng khóa.
- `waiting-room/page.tsx`: thẻ phòng lớn, số đang gọi là thứ to nhất, đọc được từ xa.
- `(doctor)/doctor/page.tsx`: khối đậm cho người đang khám, có ghi chú triệu chứng và hai nút; bên dưới là danh sách chờ, xét nghiệm, đã xong.
- **Kiểm**: `reception`, `doctor-queue`. Mở hộp hủy và gõ dở mã phiếu qua hai lượt tải lại 5 giây: không mất chữ, không đóng hộp.

⛔ **Duyệt 2**: ảnh và thao tác thử check-in, gọi vào khám, hoàn tất, màn TV 1920.

### Bước 4. Cổng bệnh nhân
- `/patient`: khối đậm lịch khám gần nhất (dùng `fetchAppointments` có sẵn) và danh sách người nhà có màu riêng, cùng thứ tự màu với app. Không gọi `fetchProfileHealth` ở đây vì mỗi lần gọi ghi một dòng nhật ký truy cập.
- `/patient/appointments` và phiếu khám: giờ, mã QR, người khám thấy ngay không cần cuộn; QR luôn đen trên nền trắng.
- Hồ sơ, sức khỏe, thành viên và chia sẻ, các biểu mẫu trong `profiles/`: màn lớn chia hai cột, dị ứng lên đầu.
- **Kiểm**: `profiles`, `health`, `members`, `share`, `appointments`.

### Bước 5. Đặt lịch
- `components/booking-form.tsx`, dùng chung cho bệnh nhân và lễ tân đặt hộ:
  - Hàng chọn ngày, mặc định là ngày sớm nhất còn chỗ; chỉ hiện giờ của ngày đang chọn, chia sáng, chiều, tối.
  - Giờ là ô chọn (`radio` tên `slot`), giờ hết chỗ bị khóa.
  - Khung xem lại: bác sĩ, ngày giờ, người khám, phí. Nút "Đặt lịch" ở đây; chưa chọn giờ thì nút báo cần chọn giờ.
  - Giờ vừa hết chỗ: báo lỗi, bỏ chọn giờ đó, giữ người khám và ghi chú.
- Dữ liệu gửi lên giữ nguyên tên trường nên hai tệp `actions.ts` không đổi.
- Trang chọn chuyên khoa và chọn bác sĩ: danh sách mới, có dòng "Bước 1/3".
- **Kiểm**: `appointments`, `reception`; dùng bàn phím đi hết luồng.

⛔ **Duyệt 3**: ảnh cổng bệnh nhân và thử đặt lịch từ đầu đến cuối.

### Bước 6. Cổng quản trị
- `/admin`: giữ ba mục, theo kiểu danh sách mới. `/admin/staff`, `/admin/account-requests`: danh sách mới, biểu mẫu mời ở cột bên.
- `/admin/doctors`: mỗi bác sĩ một dòng gồm tên, chuyên khoa, phòng, trạng thái nhận lịch.
- Ca làm việc và ngày nghỉ: hai cột, danh sách bên trái, biểu mẫu bên phải. Giữ câu "Thứ Hai: 08:00–12:00", không làm lưới tuần, vì lưới làm hỏng nhiều ca kiểm thử mà lợi ích chưa rõ.
- **Kiểm**: `admin-doctors`, `admin-schedule`, `admin-staff`, `admin-account-requests`.

### Bước 7. Kiểm tra cuối và tài liệu
- Chạy lại toàn bộ lệnh ở mục "Cách kiểm chứng", rà soát toàn nhánh bằng Opus, chụp lại đủ 24 màn.
- Cập nhật `PROGRESS.md`, `CLAUDE.md`, `docs/05-testing/README.md`, `repository-structure.md`, `90-decisions-pending.md`; dòng "Web chưa theo hệ thống này" ở ADR-0005.

⛔ **Duyệt 4**, rồi mới hỏi việc gộp và push.

## Ảnh hưởng tới Playwright
Phần lớn 160 ca tìm theo tên nút, nhãn, tiêu đề nên không phụ thuộc màu hay bố cục.

| Loại | Số ca | Xử lý |
|---|---|---|
| Bấm `button[name="slot"]` là đặt luôn | 6 (4 ở `appointments`, 2 ở `reception`) | Một hàm chung `chooseSlot` trong `support/actions.ts`: chọn ngày, chọn giờ, bấm "Đặt lịch" |
| Tìm ngày dạng `2026-12-26` | 1 (`admin-schedule`, ngày nghỉ) | Đổi sang `26/12/2026` |
| Phải tránh bằng cách đặt tên | 0 nếu giữ đúng quy tắc dưới | |
| Thêm mới | khoảng 6 | Đi lại giữa các trang của ba cổng; bấm giờ thì chưa tạo lịch; phòng chờ không có tên lễ tân; không cuộn ngang ở 375 cho trang lễ tân, bác sĩ, quản trị; nền tối đổi màu theo máy |

Quy tắc để không làm hỏng ca khác:
- Mục điều hướng là "Gia đình", "Yêu cầu xóa", không phải "Hồ sơ gia đình", "Yêu cầu xóa tài khoản": tên trùng làm Playwright thấy hai liên kết.
- Tên người dùng ở phần đầu không phải liên kết; "Đăng xuất" luôn thấy, không giấu trong menu.
- Tên bác sĩ chỉ xuất hiện một lần trên phiếu khám và phòng chờ.
- `/doctor` không có chữ "Bệnh nhân" đứng riêng làm tiêu đề cột.
- Mỗi lịch hẹn vẫn là một `li` có mã phiếu; danh sách "Được chia sẻ với bạn" vẫn là `ul` ngay sau tiêu đề.

Ca nào ngoài 7 ca trên bị hỏng thì sửa giao diện, không sửa ca. Nếu buộc phải sửa ca thì dừng và hỏi.

## Rủi ro và câu hỏi mở
- **Luồng khám bệnh đang được lập kế hoạch ở phiên khác** và cũng sẽ chạm `(doctor)`. Nên xong Bước 1 đến 3 trước khi viết giao diện khám bệnh, để trang mới dùng luôn khung này. Không làm hai việc cùng lúc trên cùng thư mục.
- **Đổi ở Bước 1 lan ra mọi trang cùng lúc**: giữa Bước 1 và 6 có trang đã đổi màu mà bố cục còn cũ. Vì vậy chỉ gộp sau Duyệt 4.
- **Nhiều bác sĩ thì trang lễ tân dài**: chấp nhận với phòng khám nhỏ; cần lọc thì làm kế hoạch sau.
- **Be Vietnam Pro không có chữ số rộng bằng nhau**: cột số và giờ phải đặt bề ngang cố định.
- **Build cần mạng** để tải font lần đầu, giống Geist hiện nay.
- Chưa thử với lễ tân, bác sĩ thật, nên cách sắp thứ tự là suy ra từ luồng 2.

## Cách kiểm chứng
```
npm ci
npm run lint
npm run typecheck
npm run check:theme
npm test -w @smart-clinic/mobile
npm run build -w @smart-clinic/web
npm run db:reset
npm run db:test
npm run test:e2e
```
- Bằng mắt: 24 màn ở 1440 sáng, 1440 tối, 375; phòng chờ ở 1920; làm mờ ảnh xem mắt dừng ở đâu.
- Đo lại bằng cùng cách đã dùng cho mục Hiện trạng: số cỡ chữ, chiều cao vùng bấm, cuộn ngang.
- Bàn phím: check-in, gọi khám, đặt lịch, hủy lịch. Phóng trình duyệt 200% không mất nội dung. Bật giảm chuyển động thì không còn hiệu ứng.
- Chưa làm được trên máy này: trình đọc màn hình, TV thật, Safari.
