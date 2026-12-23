# Kế hoạch: Giao diện "Sổ tay khám bệnh" — tái thiết kế UI `apps/web`

> **Dành cho agent thực thi:** BẮT BUỘC dùng skill `superpowers:subagent-driven-development` hoặc `superpowers:executing-plans`.

- **Ngày**: 2026-12-23
- **Trạng thái**: đã duyệt
- **Liên quan**: không gắn SRS/ADR cụ thể — đây là việc chỉnh giao diện (visual system), không đổi nghiệp vụ, không đổi migration/RPC/`packages/shared`.
- **Nhánh**: `feat/ui-polish`, cắt từ `main`

## Context — vì sao làm

Giao diện hiện tại dùng token mặc định của shadcn/ui (nền đen/trắng trung tính, không có bản sắc), chưa truyền tải được cảm giác "ấm áp, gần gũi" phù hợp cho cả người lớn tuổi lẫn người trẻ mà sản phẩm nhắm tới. Người dùng muốn đổi toàn bộ hệ thống thị giác của `apps/web` theo hình tượng **cuốn sổ khám bệnh bỏ túi**: bìa xanh lá nhạt bo góc, 2 móc khóa hai bên, trang giấy kem, tai mục lục làm điều hướng, và một hiệu ứng "chữ ký xác nhận" khi ghi dữ liệu thành công.

**Rà soát skill trước khi chốt spec** (theo yêu cầu người dùng 2026-12-23):
- `ui-ux-pro-max`: đã gọi, dùng `scripts/search.py --design-system`, `--domain typography`, `--domain ux`, `--stack shadcn`. Bảng màu gợi ý mặc định của skill (teal/cam) không áp dụng vì bảng màu đã được người dùng chốt riêng, nhưng các nguyên tắc sau được dùng để kiểm tra bảng màu đã chọn: tương phản ≥ 4.5:1 cho chữ thường, vùng bấm ≥ 44px, tối đa 1–2 phần tử hoạt ảnh mỗi màn hình, tôn trọng `prefers-reduced-motion`, dark mode qua class `.dark` (đúng hướng đã chọn), không dùng emoji làm icon.
- `design` và `design-taste-frontend`: **không có trong danh sách skill của phiên này** (đã kiểm danh sách skill khả dụng, không tìm thấy hai tên này; có `frontend-design` nhưng đó là tên khác, không được yêu cầu nên không tự ý dùng thay thế). Báo rõ ở đây theo yêu cầu không được bỏ qua âm thầm.

**Kiểm tra tương phản WCAG đã tính tay (công thức luminance chuẩn WCAG) cho bảng màu đã chốt:**

| Cặp màu | Tỷ lệ tương phản | Đạt AA (≥4.5:1 chữ thường)? |
|---|---|---|
| Chữ chính `#1F2D27` / giấy `#FAF8F3` | 13.53:1 | Đạt |
| Chữ phụ `#4A5D54` / giấy `#FAF8F3` | 6.63:1 | Đạt |
| Chữ trắng / nút chính `#2B624C` | 7.11:1 | Đạt |
| Màu hủy/cảnh báo `#B44C43` / giấy `#FAF8F3` | 4.88:1 | Đạt (sát ngưỡng) |
| Mực `#2B624C` / bìa `#CFE3D5` | 5.28:1 | Đạt |
| Chữ tối `#E7EDE9` / nền tối `#16211C` | 13.94:1 | Đạt |
| Chữ tối `#E7EDE9` / thẻ tối `#1E2C25` | 12.26:1 | Đạt |
| Đồng `#C69760` (khuy gài) / giấy `#FAF8F3` | **2.47:1** | **Không đạt** |

Hàng cuối xác nhận ràng buộc bắt buộc: **`--clasp` (#C69760) chỉ được dùng cho khuy gài/viền trang trí, tuyệt đối không dùng làm màu chữ trên nền giấy kem.**

**Bộ token `.dark` đầy đủ đã chốt (theo yêu cầu duyệt 2026-12-23), kèm kiểm tương phản:**

| Biến | Giá trị tối | Cặp kiểm | Tỷ lệ | Ngưỡng áp dụng | Đạt? |
|---|---|---|---|---|---|
| `--background` | `#16211C` | `--foreground`/`--background` | 13.94:1 | AA chữ ≥4.5:1 | Đạt |
| `--card` | `#1E2C25` | `--foreground`/`--card` | 12.26:1 | AA chữ ≥4.5:1 | Đạt |
| `--foreground` | `#E7EDE9` | (đã tính ở hai dòng trên) | — | — | — |
| `--muted-foreground` | `#AFC2B7` | `--muted-foreground`/`--background` | 8.85:1 | AA chữ ≥4.5:1 | Đạt |
| | | `--muted-foreground`/`--card` | 7.78:1 | AA chữ ≥4.5:1 | Đạt |
| `--primary` | `#7FB99B` | `--primary-foreground`/`--primary` | 7.34:1 | AA chữ ≥4.5:1 (chữ nút) | Đạt |
| `--primary-foreground` | `#16211C` | (xem dòng trên) | — | — | — |
| `--destructive` | `#E79287` | `--destructive`/`--background` | 6.98:1 | AA chữ ≥4.5:1 (chữ lỗi) | Đạt |
| | | `--destructive`/`--card` | 6.14:1 | AA chữ ≥4.5:1 | Đạt |
| `--border` | `#6B8777` | `--border`/`--background` | 4.22:1 | Phi-chữ (viền UI) ≥3:1 | Đạt |
| | | `--border`/`--card` | 3.71:1 | Phi-chữ ≥3:1 | Đạt |
| `--cover` | `#24352B` | `--foreground`/`--cover` | 10.92:1 | AA chữ ≥4.5:1 | Đạt |
| `--clasp` | `#D9AD78` | `--clasp`/`--cover` | 6.30:1 | Phi-chữ (trang trí) ≥3:1 | Đạt |

Ghi chú ngưỡng: `--border` và `--clasp` là thành phần phi-chữ (viền/khuy gài), áp đúng tiêu chuẩn WCAG 1.4.11 (≥3:1), không áp nhầm ngưỡng 4.5:1 dành cho chữ — tránh đòi hỏi sai tiêu chuẩn. Màu nền `.dark` tuyệt đối không dùng `#000000` thuần (đúng yêu cầu gốc).

## Mục tiêu

Xong khi: toàn bộ `apps/web` (4 vai trò + trang công khai) dùng chung một hệ token "sổ tay" (sáng mặc định, có nút gạt Tối độc lập OS, nhớ lựa chọn), component sổ tay dùng chung (bìa + móc khóa, tai mục lục điều hướng, hiệu ứng "chữ ký xác nhận"), font Be Vietnam Pro cho nội dung + Mali rất tiết chế cho lời chào/dấu xác nhận; mọi `role`/`aria-*`/`data-testid`/nhãn hiện có giữ nguyên; `npm run lint`, `typecheck`, `check:functions`, `build -w @smart-clinic/web`, `test:e2e` (cả hai theme) đều xanh.

## Ngoài phạm vi

- `apps/mobile`, `services/ai`, mọi migration/RPC/RLS, logic nghiệp vụ trong `packages/shared`.
- Thêm dependency ngoài (kể cả `next-themes`) — tự viết toggle bằng `@custom-variant dark` + script nhỏ.
- Đổi nội dung/nghiệp vụ của SRS, luồng, hay cấu trúc route hiện có — chỉ đổi lớp trình bày.
- Trang `/reception/waiting-room`: không thêm họa tiết sổ tay, giữ tối giản chữ số to.

## Kiến trúc

### 1. Token & font (`apps/web/src/app/globals.css`, `layout.tsx`)
- Đổi giá trị biến shadcn hiện có (`--background`, `--card`, `--primary`, `--border`, `--destructive`, `--foreground`, `--muted-foreground`, `--ring`...) theo bảng màu đã chốt, không đổi tên biến.
- Thêm biến mới: `--cover` (#CFE3D5), `--clasp` (#C69760) — chỉ dùng trong component sổ tay, không map vào `--primary`/`--foreground`.
- Chuyển dark mode từ `@media (prefers-color-scheme: dark)` sang `@custom-variant dark (&:where(.dark, .dark *));` — class `.dark` trên `<html>`.
- Thêm `color-scheme: light` ở `:root` và `color-scheme: dark` ở `.dark` trong `globals.css` — để input `date`/`time`, scrollbar và các control gốc trình duyệt không tự tối theo OS lệch với theme đang chọn.
- Root `layout.tsx`: thêm `<html suppressHydrationWarning>` (bắt buộc — tránh cảnh báo hydration vì script gắn class `dark` chạy trước React hydrate), và một script nội tuyến nhỏ (chạy trước paint): đọc `localStorage.theme` trong khối `try/catch` (phòng khi `localStorage` bị chặn — Safari riêng tư, chính sách trình duyệt), mặc định `light` nếu chưa có hoặc đọc lỗi; khi giá trị là `dark` thì `classList.add('dark')`, khi là `light` thì gọi `classList.remove('dark')` tường minh (không chỉ bỏ qua) để tránh sót class `dark` từ lần render trước.
- Đổi font: `Be Vietnam Pro` qua `next/font/google` với `subsets: ['latin', 'vietnamese']` và `weight` liệt kê rõ ràng (ví dụ `['400', '500', '600', '700']`, không dùng `weight: 'variable'` ngầm định) thay `Geist` cho `--font-sans`; thêm `Mali` cùng cấu hình `subsets: ['latin', 'vietnamese']` và `weight` rõ ràng, biến CSS map vào `@theme inline` làm `--font-accent` (cùng cách `--font-sans`/`--font-mono` hiện có), chỉ dùng ở class `font-accent` áp cho lời chào/dấu xác nhận — không dùng cho số liệu, mã đặt lịch, ngày giờ, bảng (đúng yêu cầu gốc).

### 2. Component sổ tay dùng chung (thêm mới, không sửa file trong `components/ui/` hiện có)
- `components/notebook-shell.tsx`: khung bìa bo góc + gáy sổ + 2 khuy gài SVG hai bên, prop `open: boolean` điều khiển animation mở/khép bằng CSS transform; tôn trọng `prefers-reduced-motion` (bỏ animation, giữ trạng thái cuối, không mất nội dung).
- `components/tab-divider-nav.tsx`: điều hướng dạng tai mục lục, render danh sách `<Link>` (không dùng Radix Tabs vì đây là điều hướng giữa route khác nhau, không phải chuyển nội dung trong cùng trang).
- `components/ledger-stamp.tsx`: SVG stroke-dashoffset (~0.6–0.8s) + con dấu "Đã ghi sổ"/nhãn tuỳ biến qua prop `label`; **bắt buộc `pointer-events-none`** (không bao giờ chặn click) **và `aria-hidden="true"`** (không bao giờ lọt vào accessibility tree); tự ẩn sau khi chạy; tắt hẳn animation khi `prefers-reduced-motion`, chỉ hiện con dấu tĩnh. Nhãn hiển thị trên con dấu (ví dụ "Đã ghi sổ", "Đã check-in") **không được trùng chữ với thông báo thành công gốc của form** — tránh Playwright strict-mode locator khớp 2 node cùng text trong lúc animation 0.6–0.8s còn hiện trên DOM; chọn cách diễn đạt khác (ví dụ thông báo gốc giữ nguyên "Đặt lịch thành công", con dấu ghi "Đã ghi sổ" thay vì lặp lại).
- `components/theme-toggle.tsx`: nút gạt Sáng/Tối, ghi `localStorage.theme`, đặt ở header dùng chung mỗi layout vai trò.

Trước khi viết 4 component này: gọi skill `composition-patterns` để chọn đúng mẫu ghép component (props vs. slot/children) tránh prop-boolean phình to, và `frontend-design` để kiểm hướng thẩm mỹ/tỉ lệ trước khi dựng.

### 3. Áp dụng theo trang (không đổi `role`, `aria-*`, `data-testid`, nhãn, text nút)
- `/`, `/login`, `/register`: bọc `notebook-shell`, mở khuy gài khi chuyển form.
- `/patient/*`: bố cục 2 trang sổ đối xứng (desktop) / 1 cột (mobile); phiếu hẹn dạng tờ giấy gài + QR nổi.
- `/admin/*`, `/reception`, `/reception/book`, `/doctor`: sổ mở toàn màn hình, `tab-divider-nav` theo vai trò.
- `/reception/waiting-room`: giữ nguyên tối giản, chỉ đổi màu nền/chữ theo token mới, không thêm họa tiết.
- Gắn `ledger-stamp` tại các điểm ghi dữ liệu thành công hiện có (đăng ký, đặt lịch, tạo/sửa bác sĩ, ca làm, check-in, hồ sơ vãng lai, gọi vào phòng, hủy lịch) — thêm sau khi `FormState`/server action báo thành công, không đổi luồng xử lý.

### 4. Chuẩn thân thiện người lớn tuổi (áp cho mọi trang)
Chữ nội dung ≥ 16px, line-height thoáng (1.5–1.75), vùng bấm nút/input ≥ 44px, mọi cặp chữ/nền đạt WCAG AA (bảng ở Context), `--clasp` chỉ trang trí.

## Các bước

### Task 0: Commit spec sẵn có, cắt nhánh
File spec đã có sẵn tại `docs/03-plans/2026-12-23-ui-polish-so-tay-kham-benh.md` (không chép lặp) — commit nguyên trạng, rồi cắt nhánh `feat/ui-polish` từ `main`.

### Task 1: Token, font, dark-mode toggle
Sửa `globals.css`, `layout.tsx` (thêm `suppressHydrationWarning`, script chống nhấp-nháy, đổi font). Kiểm: `npm run build -w @smart-clinic/web` chạy được, tắt/mở toggle thủ công trong trình duyệt không nhấp nháy.

### Task 2: Component sổ tay dùng chung
Gọi `composition-patterns` và `frontend-design` trước khi viết. Viết `notebook-shell.tsx`, `tab-divider-nav.tsx`, `ledger-stamp.tsx` (có `pointer-events-none`, `aria-hidden="true"`, nhãn không trùng text thông báo gốc), `theme-toggle.tsx`. Kiểm: `npm run typecheck`, `npm run lint`.

### Task 3: Trang công khai (`/`, `/login`, `/register`)
Áp `notebook-shell`. Kiểm: `test:e2e` phần `auth.spec.ts`, `register.spec.ts` vẫn xanh.

### Task 4: Cổng bệnh nhân
Áp bố cục 2 trang sổ, phiếu hẹn kiểu tờ giấy gài. Kiểm: `appointments.spec.ts`, `profiles.spec.ts`, `members.spec.ts`, `share.spec.ts`, `health.spec.ts` xanh.

### Task 5: Cổng admin/reception/doctor + phòng chờ
Áp `tab-divider-nav`, đổi token phòng chờ. Kiểm: `admin-doctors.spec.ts`, `admin-schedule.spec.ts`, `admin-staff.spec.ts`, `reception.spec.ts`, `doctor-queue.spec.ts` xanh.

### Task 6: Gắn hiệu ứng "chữ ký xác nhận"
Thêm `ledger-stamp` vào các điểm ghi dữ liệu thành công đã liệt kê ở Kiến trúc mục 3. Kiểm: chạy lại toàn bộ `test:e2e` — hiệu ứng không chặn thao tác kế tiếp.

### Task 7: Rà soát chất lượng giao diện
Gọi `react-best-practices` (kiểm hiệu năng component/font loading) và `web-design-guidelines` (rà accessibility/tương phản/contrast thực tế trên trình duyệt) trước khi coi là xong. Dùng `webapp-testing`/Playwright để chụp và kiểm cả hai theme Sáng/Tối trên `/`, `/patient`, `/admin`, `/reception`, `/doctor`, `/reception/waiting-room`.

### Task 8: Kiểm tra toàn bộ
Không chạy `npm ci` (không đổi dependency). Tắt dev server đang chiếm cổng 3000 trước khi build/test. Chạy `npm run lint`, `npm run typecheck`, `npm run check:functions`, `npm run build -w @smart-clinic/web`, `npm run db:reset && npm run test:e2e` (toàn bộ, ở theme Sáng mặc định — không đổi `localStorage` trước lượt này). Thêm 1 file test Playwright riêng (`tests/e2e/theme-toggle.spec.ts`) kiểm: bấm nút gạt chuyển Sáng↔Tối, `localStorage.theme` được ghi đúng giá trị, tải lại trang vẫn giữ theme đã chọn (đọc lại từ `localStorage`); kèm chụp ảnh/kiểm layout theme Tối không vỡ bố cục cho `/`, `/patient`, `/admin`, `/reception`, `/doctor`.

## Rủi ro và câu hỏi mở

- Font `Mali` dùng cho tiếng Việt có dấu thanh xếp chồng — đã xác nhận có subset `vietnamese` trên Google Fonts, nhưng cần xem thực tế trong trình duyệt trước khi dùng rộng (Task 2).
- Script chống nhấp-nháy chạy trước hydrate cần kiểm kỹ không lệch giữa server/client để không vi phạm CSP mặc định của Next.js (nếu dự án có cấu hình CSP, phải thêm nonce — kiểm tra `next.config.ts` ở Task 1).
- `tab-divider-nav` thay điều hướng hiện có — cần đối chiếu từng layout vai trò xem điều hướng hiện tại có `data-testid` nào bị Playwright bắt theo cấu trúc DOM cũ không (Task 3–5 kiểm từng spec tương ứng).

## Cách kiểm chứng

Toàn bộ lệnh ở Task 8 phải chạy xanh; ngoài ra chụp màn hình thủ công (qua Playwright) đối chiếu bảng tương phản ở Context cho ít nhất 1 trang mỗi vai trò, cả hai theme.
