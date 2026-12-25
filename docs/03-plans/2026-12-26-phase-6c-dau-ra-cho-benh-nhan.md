# Kế hoạch: Phase 6C, đầu ra cho bệnh nhân

- **Ngày**: 2026-12-26
- **Trạng thái**: đã duyệt (2026-12-26), xong Bước C1 đến C5 (2026-12-26); còn Duyệt 4 (người dùng đi thử rồi gộp)
- **Liên quan**: FR-01.3, FR-03.5; luồng 1 (UC-07, UC-08), luồng 3 mục 8 đến 10; `database-design.md` mục 3.8, 3.9, 3.14; ADR-0002, 0005, 0006; mục 28, 35, 36 của `docs/90-decisions-pending.md`

## Context

Phase 6A và 6B đã xong: bác sĩ khám, kê đơn, ký được. Nhưng bệnh nhân chỉ thấy lịch hẹn "Đã hoàn tất". Họ chưa xem được chẩn đoán, kết quả xét nghiệm, đơn thuốc, và nhà thuốc chưa có gì để kiểm tra đơn. App vẫn ghi "Tính năng đang được xây dựng" ở mục đó.

## Mục tiêu

Ký xong, bệnh nhân và người thân được mời xem được kết quả trên web và app, tải đơn thuốc PDF trên web, đưa mã QR cho nhà thuốc quét.

**Đạt khi:** đi trọn một ca từ gọi khám tới ký, rồi bệnh nhân thấy ca đó, mở tệp xét nghiệm, tải PDF; quét QR ra đúng tình trạng đơn; hủy đơn thì quét lại ra "Đã hủy". Lễ tân, quản trị viên và người ngoài không đọc được gì.

## Đã chốt (2026-12-26)

| Điểm | Quyết định |
|---|---|
| Mục 28, mã QR | Lưu mã gốc trong CSDL, mỗi đơn một mã cố định. Thay cho "chỉ lưu bản băm" ở luồng 3 mục 8 |
| App | Xem đơn, kết quả và QR ngay trong app. Muốn tệp PDF thì mở web. Không thêm thư viện cho app |
| Bệnh nhân xem được | Tất cả, trừ lý do vẫn kê khi có cảnh báo và kết quả kiểm tra an toàn thuốc |
| Mục 35 | Tắt "Đang nhận lịch" chỉ chặn đặt lịch mới, bác sĩ vẫn làm nốt ca đang có |
| Mục 36 | Bác sĩ của ca ghi được dị ứng trong 24 giờ sau ký |

## Ngoài phạm vi

- Nhắc uống thuốc, quét đơn giấy (OCR), chuyển đơn sang "đã xong", mục 33.
- Thông báo đẩy khi có kết quả hoặc đơn bị hủy.
- Tải PDF trong app, chữ ký số CA, PDF cho phiếu xét nghiệm.
- Lễ tân in đơn: lễ tân không được đọc đơn (luồng 3). Khách vãng lai không có tài khoản thì bác sĩ tải PDF và in.

## Thiết kế

### Tầng dữ liệu
Mọi hàm mới: `security definer`, `search_path = ''`, chỉ cấp quyền gọi cho đúng vai trò, so vai trò bằng `is distinct from`.

| Hàm | Ai gọi được | Trả về | Nhật ký |
|---|---|---|---|
| `get_medical_timeline(p_profile_id)` | Chủ hồ sơ, thành viên | Thuốc đang dùng, các ca đã ký (mới nhất trước) kèm tên xét nghiệm và mã đơn | `READ` |
| `get_visit_result(p_appointment_id)` | Chủ hồ sơ, thành viên, chỉ ca đã ký | Chi tiết ca, xét nghiệm, đơn, đơn đã hủy, mã QR | `READ` |
| `export_prescription(p_prescription_id)` | Chủ hồ sơ, thành viên, bác sĩ đã ký đơn. Đơn hủy hoặc nháp thì từ chối | Nội dung để dựng PDF | `EXPORT` |
| `lookup_prescription(p_code, p_token, p_ip_hash)` | Chỉ `service_role`, qua Edge Function | Tình trạng, ngày kê, bác sĩ, thuốc và số lượng, chữ cái đầu họ tên, năm sinh | `SHARE_VIEW` |

- **Mã QR:** thêm cột `prescriptions.verify_token`, giá trị mặc định là chuỗi ngẫu nhiên 32 byte, cùng cách tạo như `create_share_link`. Đơn cũ được điền luôn khi thêm cột. Trigger `guard_prescription` chặn sửa cột này.
- **Dùng lại, không chép:** tách phần dựng dữ liệu của `get_encounter` thành `private.build_visit_detail`, chỉ chứa trường bệnh nhân được xem. `get_encounter` ghép thêm phần riêng của bác sĩ. Nhờ vậy trường mới của bác sĩ không tự lộ ra cho bệnh nhân.
- Tách "thuốc đang dùng" của `get_patient_ehr` thành `private.build_current_medications`, dùng cho cả dòng thời gian và liên kết chia sẻ.
- **Tệp xét nghiệm:** `private.can_read_medical_file` thêm nhánh: người xem được hồ sơ, bệnh án đã ký, xét nghiệm đã có kết quả. Đường dẫn ký vẫn hết hạn sau 15 phút.
- **Chống dò mã:** dùng chung giới hạn 10 lần sai trong 15 phút của `view_shared_profile`, tách ra một hàm riêng.
- **Khác UC-07:** mỗi mục trên dòng thời gian là một ca khám, xét nghiệm và đơn nằm bên trong, thay vì ba loại sự kiện rời. Có trường `kind` để phase OCR thêm loại khác.

### PDF
- Dựng ở route của Next.js khi có yêu cầu, không lưu lại. Phản hồi có `Cache-Control: private, no-store`. Nút tải dùng thẻ `<a>`, không dùng `Link`, để tránh tải trước và ghi nhật ký thừa.
- **Thư viện mới cho web, cần bạn đồng ý khi duyệt kế hoạch:** `@react-pdf/renderer` 4.9.2 (hỗ trợ React 19, Next.js đã có sẵn trong danh sách gói chạy ngoài bundle) và `qrcode` 1.5.4 (đã có trong `node_modules` do app dùng), kèm `@types/qrcode`.
- Chép hai tệp phông Be Vietnam Pro (thường, đậm) và giấy phép vào `apps/web/src/assets/fonts/`, khai báo `outputFileTracingIncludes` để có mặt khi lên Vercel.
- Nội dung theo luồng 3 mục 8, kèm dòng "Đơn chưa có chữ ký số CA".
- Địa chỉ trong QR lấy từ biến `SITE_URL` cố định, không lấy từ yêu cầu, vì QR đã in thì không sửa được.

### Trang tra cứu công khai `/verify`
- QR trỏ tới `/verify#<mã đơn>.<mã xác thực>`. Mã nằm sau dấu `#` nên không vào nhật ký máy chủ. Người quét phải bấm nút mới tải, giống `/share`.
- Edge Function mới `verify-prescription`; phần đọc yêu cầu, băm IP và tiêu đề tách ra `supabase/functions/_shared/` dùng chung với `view-shared-profile`.
- Ba tình trạng: hợp lệ, đã hủy, hết hạn. Mã sai, hồ sơ đã xóa hoặc tài khoản bị khóa: "Không tra cứu được đơn này", không kết luận là đơn giả. Không hiện chẩn đoán.

### Phân quyền, mã hóa, nhật ký
- Bảng lâm sàng vẫn không cấp quyền trực tiếp. Lễ tân, quản trị viên gọi các hàm trên đều bị từ chối.
- Mã QR là dữ liệu mật: chỉ trả qua `get_visit_result` và `export_prescription`, không ghi vào nhật ký. Ai cầm tờ đơn đều tra cứu được; đây là chủ đích, nên trang tra cứu chỉ hiện tối thiểu.
- Mã hóa đường truyền và ổ đĩa dựa vào nền tảng như phần còn lại, không thêm cơ chế mới.

## Các bước

Làm trên nhánh `feat/phase-6c-dau-ra-cho-benh-nhan`. Mỗi bước viết kiểm thử trước, xem nó hỏng đúng lý do, rồi mới viết mã. Xong mỗi bước thì cập nhật `PROGRESS.md`.

**C1. Mục 35 và 36** (xong 2026-12-26)
- Migration: `private.current_doctor_id()` bỏ điều kiện `is_active` của `doctors`. Tài khoản bị khóa vẫn mất quyền qua `app_role()`; `book_appointment` vẫn tự chặn. `record_doctor_allergy` nhận thêm ca đã ký chưa quá 24 giờ.
- Web: `closed-encounter.tsx` cho thêm và xóa dị ứng trong cửa sổ đó. Biểu mẫu thay đơn (`issue-prescription.tsx`) kiểm tra an toàn lại khi dị ứng đổi; hiện `healthKey` đang để trống.
- Kiểm: `27_doctor_access_test.sql`; Playwright: ký, ghi dị ứng, thay đơn thì hiện cảnh báo.

**C2. Tầng dữ liệu, `packages/shared`, Edge Function** (xong 2026-12-26)
- Migration cho các hàm và cột ở trên; `view_shared_profile` trả thêm thuốc đang dùng (tên, liều, giờ uống, ngày hết).
- `packages/shared/src/results.ts` mới; `sharing.ts` thêm thuốc và tra cứu đơn; sinh lại kiểu dữ liệu. `supabase/config.jsonc` và `check:functions` thêm function mới.
- Kiểm: `28_patient_results_test.sql`, `29_prescription_lookup_test.sql`, mở rộng `11` và `22`. Bắt buộc có: chủ hồ sơ, thành viên, người đã bị thu hồi quyền, lễ tân, quản trị viên, bác sĩ khác, ca chưa ký; kết quả trả cho bệnh nhân không chứa lý do vẫn kê.
- **Duyệt 1:** bạn xem kết quả kiểm quyền.

**C3. Web bệnh nhân, PDF, tra cứu** (xong 2026-12-26)
- **Duyệt 2, trước khi viết mã giao diện:** bạn xem bố cục trang dòng thời gian, trang kết quả, tờ PDF và trang tra cứu.
- `/patient/profiles/[profileId]/history` (dòng thời gian, thuốc đang dùng); `/patient/appointments/[appointmentId]/result` (chi tiết). Vào từ trang hồ sơ và từ phiếu khám đã hoàn tất.
- Route PDF cho bệnh nhân và bác sĩ, dùng chung `apps/web/src/lib/prescription-pdf.tsx`. Route mở tệp xét nghiệm cho bệnh nhân.
- Chuyển phần chỉ đọc của `lab-panel.tsx`, `prescription-items.tsx`, `vital-fields` sang `apps/web/src/components/` để hai cổng dùng chung.
- `/verify`, thêm vào phần loại trừ của `proxy.ts`.
- `/share` và lời mô tả ở trang chia sẻ thêm "thuốc đang dùng".
- Hộp thoại hủy đơn, thay đơn, hủy xét nghiệm thêm câu "Người bệnh xem được lý do này."
- `/privacy` cập nhật, `POLICY_VERSION` lên `2026-12.4` trong cùng commit, kèm các kiểm thử đang ghi phiên bản cũ.
- Kiểm: Playwright cho cả luồng, quyền thành viên, đơn đã hủy; mở PDF thật và quét QR từ PDF.

**C4. App di động** (xong 2026-12-26)
- **Duyệt 3, trước khi viết mã:** bạn xem bố cục.
- `HealthScreen.tsx`: thay "Tính năng đang được xây dựng" bằng thuốc đang dùng và các ca khám; vẫn chỉ tải khi tab đang hiện. Màn hình mới `src/health/VisitResultScreen.tsx` có QR, nút mở tệp xét nghiệm bằng trình duyệt và liên kết sang web để lấy PDF. `TicketScreen.tsx` thêm nút "Xem kết quả khám".
- Kiểm: `npm test -w @smart-clinic/mobile`, `expo-doctor`, chạy trên máy ảo ở chế độ sáng, tối và cỡ chữ lớn.

**C5. Kiểm cuối và tài liệu** (xong 2026-12-26, trừ Duyệt 4). Đêm 26/12 người dùng giao toàn quyền điều phối nên Duyệt 1 đến 3 do Claude tự kiểm; danh sách quyết định ở `../04-progress/PROGRESS.md`
- Chạy toàn bộ kiểm tra từ CSDL sạch. Cập nhật SRS 2.6, luồng 1 và 3, `database-design.md`, `docs/06-compliance/`, `docs/05-testing/README.md`, `CLAUDE.md`, mục 28, 35, 36.
- Ghi cho phần deploy: thêm biến `SITE_URL` và function `verify-prescription`.
- Rà soát toàn nhánh bằng Opus. **Duyệt 4:** bạn xem kết quả, đi thử một ca, rồi mới gộp vào `main`.

## Rủi ro và câu hỏi mở

- **`db:reset` xóa dữ liệu đi thử** (ca khám ngày 26 đến 28/12 và bốn tài khoản). Mình sẽ hỏi trước lần đầu cần chạy ở C1, và tạo lại dữ liệu sau khi xong.
- **Thông tin phòng khám trên PDF** chưa có trong dự án. Tạm dùng "Smart Clinic" với địa chỉ và số điện thoại ghi rõ là giả lập. Bạn cho thông tin khác thì đổi một chỗ.
- **Tiếng Việt trong PDF** (dấu, xuống dòng) chưa thử. Đây là việc đầu tiên của C3; nếu hỏng thì dừng lại báo bạn trước khi đổi thư viện.
- **Lộ CSDL thì lộ mã QR.** Chấp nhận, vì khi đó nội dung đơn cũng đã lộ.
- Mỗi lần mở trang kết quả ghi một dòng nhật ký; màn hình kết quả không tự tải lại.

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
cd apps/mobile && npx expo-doctor
```

Đi thử bằng tay trên bản build: bác sĩ ký một ca có xét nghiệm kèm tệp và đơn thuốc; bệnh nhân xem trên web và app, tải PDF; quét QR bằng điện thoại; bác sĩ hủy đơn, quét lại; mở liên kết chia sẻ thấy thuốc đang dùng; lễ tân thử mở đường dẫn kết quả và PDF thì bị từ chối.
