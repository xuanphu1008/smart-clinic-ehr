# Kế hoạch: Phase 5B — Ngày khám (lễ tân, bác sĩ, màn hình phòng chờ)

> **Dành cho agent thực thi:** BẮT BUỘC dùng skill `superpowers:subagent-driven-development` hoặc `superpowers:executing-plans`.

- **Ngày**: 2026-12-23
- **Trạng thái**: đã duyệt
- **Liên quan**: SRS 2.2 (FR-02.3), `docs/01-requirements/flows/02-dat-lich-hang-doi.md` mục 1, 4, 5, 6; ADR-0002; `docs/90-decisions-pending.md` mục 25
- **Nhánh**: `feat/phase-5b-ngay-kham`, cắt từ `main`

## Context — vì sao làm

Phase 4 xong tầng dữ liệu luồng 2, Phase 5A xong phần thiết lập (quản trị viên) và phần đặt lịch (bệnh nhân). Còn thiếu **ngày khám**: `(reception)/reception/page.tsx` và `(doctor)/doctor/page.tsx` hiện chỉ là một thẻ `<h1>` giữ chỗ. Nghĩa là hôm nay không ai check-in được, không ai gọi được bệnh nhân vào phòng, và máy trạng thái `CHECKED_IN → IN_CONSULTATION → TESTING → COMPLETED` dù đã có đủ RPC thì không có đường nào gọi tới ngoài SQL.

**Khảo sát mã cho kết quả quan trọng: Phase 5B không cần migration nào.** Mọi thứ đã có sẵn:

| Việc | Đường đã có |
|---|---|
| Lễ tân xem lịch hôm nay kèm tên | View `appointments_for_reception` (`security_invoker = false`, gated `app_role() in ('receptionist','admin')`, không có `symptoms_note`) |
| Check-in bằng mã | `check_in(p_booking_code)` — chỉ lễ tân/quản trị, tự kiểm đúng ngày, tự cấp `queue_number` dưới khóa tư vấn |
| Gọi vào phòng | `call_patient(p_id)` — lễ tân, quản trị, và bác sĩ của lịch đó |
| Xét nghiệm, hoàn tất | `send_to_testing(p_id)`, `complete_appointment(p_id)` — chỉ bác sĩ của lịch (`current_doctor_id()`) |
| Hủy tại quầy | `cancel_appointment(p_id, p_reason)` — lễ tân hủy được cả `CONFIRMED` và `CHECKED_IN` |
| Đặt hộ | `book_appointment` đã cho `receptionist` đặt cho **mọi** hồ sơ |
| Hồ sơ vãng lai | Policy `family_profiles_insert`/`_update` đã cho lễ tân thêm, sửa hồ sơ `owner_user_id is null` |
| Hàng đợi của bác sĩ | Policy `appointments_select_doctor` (`doctor_id = current_doctor_id()`) cho bác sĩ đọc thẳng bảng, **kèm `symptoms_note`**; tên bệnh nhân lấy từ `family_profiles` theo policy `is_treating_doctor` rồi ghép trong TypeScript — đúng khuôn Phase 5A đã dùng cho tên bác sĩ |
| Câu lỗi tiếng Việt | `errors.ts` đã có đủ mọi mã của luồng 2, kể cả `BOOKING_NOT_FOUND`, `CHECK_IN_WRONG_DATE`, `NOT_TREATING_DOCTOR` (Phase 5A đã thêm trước) |

Ba quyết định của người dùng (2026-12-23):
1. **Tải lại định kỳ bằng một component client dùng chung** gọi `router.refresh()` mỗi 5 giây, tạm dừng khi tab bị ẩn — không dùng `<meta http-equiv="refresh">` (mất tiêu điểm, mất nội dung đang gõ).
2. **Màn hình phòng chờ là một trang chung cho mọi phòng**, mở bằng tài khoản lễ tân (luồng 2 quyết định 8).
3. **Đặt hộ có cả phần tạo hồ sơ vãng lai tại quầy.**

## Mục tiêu

Xong khi: lễ tân mở `/reception` thấy bảng lịch hôm nay tự làm mới, gõ mã 8 ký tự là check-in và có số thứ tự; lễ tân đặt hộ được cho hồ sơ sẵn có hoặc hồ sơ vãng lai tạo ngay tại quầy; bác sĩ mở `/doctor` thấy hàng đợi của mình, gọi vào khám, chuyển xét nghiệm, gọi lại, hoàn tất; `/reception/waiting-room` mở trên TV hiện số đang gọi theo từng phòng, **không có tên bệnh nhân**; toàn bộ chuỗi kiểm tra ở `docs/05-testing/README.md` xanh.

## Ngoài phạm vi

- Migration mới ngoài Task 1a dưới đây: **không có**. Nếu phát sinh thì dừng lại hỏi người dùng trước khi viết.
- Realtime Broadcast, client Supabase trong trình duyệt, TanStack Query → phase di động (mục 18.3, 25).
- Trang phòng chờ cho `anon` (TV không cần đăng nhập): không làm, luồng 2 quyết định 8 đã chốt dùng tài khoản lễ tân.
- Quét QR bằng camera: chỉ ô nhập mã (quyết định Phase 5A).
- `mark_no_shows()` chạy định kỳ, Edge Function `process-notification-outbox`, `pg_cron`, `pg_net` → cùng phase với outbox.
- Gắn hồ sơ vãng lai vào tài khoản (UC-09), bệnh án và sinh hiệu (luồng 3), điều kiện "bệnh án đã ký" của `complete_appointment` (mục 24).
- Màn hình quản trị `specialties`, khóa/mở tài khoản, thống kê.

## Kiến trúc

Không thêm thư mục, không thêm phụ thuộc. Đúng khuôn Phase 3/5A: trang Server Component tự gọi `requireRole()`, biểu mẫu là Server Action + `useActionState` bọc `FreshOnVisit`, dùng `FormFieldset`, `useFieldIds`, `SubmitButton`, `ConfirmDialog`; đọc qua RLS/view, ghi qua RPC trong `packages/shared/src/appointments.ts`.

**Một thành phần mới duy nhất:** `apps/web/src/components/refresh-every.tsx` — component client không render gì, `setInterval` gọi `router.refresh()` mỗi `seconds` giây, bỏ qua lượt khi `document.hidden`, dọn `clearInterval` khi unmount. Vì `cacheComponents: true` và `createClient()` gọi `await io()`, mọi trang đọc Supabase đã nằm ở nhánh động, nên `router.refresh()` lấy lại dữ liệu thật mà không tải lại cả tài liệu — giữ tiêu điểm bàn phím và nội dung đang gõ.

**Đường đọc tên của bác sĩ:** hai truy vấn rồi ghép theo `profile_id` trong TypeScript (`appointments` theo policy bác sĩ + `family_profiles` theo policy `is_treating_doctor`), không thêm view. Hệ quả có chủ ý: hàng đợi của bác sĩ chỉ lấy các trạng thái đang hoạt động (`CHECKED_IN`, `IN_CONSULTATION`, `TESTING`) và `COMPLETED` trong 24 giờ — đúng bằng phạm vi `is_treating_doctor`, nên không có dòng nào thiếu tên.

**Bác sĩ tự biết `doctor_id` của mình:** `private.current_doctor_id()` nằm ở schema `private` nên PostgREST không gọi được; lấy bằng `doctors_directory` lọc `user_id = auth.uid()` (view mở cho mọi vai trò đã đăng nhập).

## Các bước

### Task 0: Chép kế hoạch vào kho và cắt nhánh

- [x] Ghi kế hoạch này thành `docs/03-plans/2026-12-23-phase-5b-ngay-kham.md`.
- [ ] `git switch -c feat/phase-5b-ngay-kham` từ `main`. Commit `docs: ke hoach phase 5b ngay kham`.

### Task 1a: Migration — mở RLS `family_profiles` cho bác sĩ đang điều trị

> **Thêm sau khi duyệt kế hoạch** (2026-12-23, trong lúc thực thi Task 1 Bước 1): xác nhận migration cho thấy `family_profiles_select` chỉ có nhánh `receptionist`/`admin` và chủ/thành viên hồ sơ — **không có nhánh bác sĩ**, dù `private.is_treating_doctor()` đã tồn tại từ Phase 4 và `database-design.md` mục 5 ghi bác sĩ được "R hồ sơ `is_treating_doctor`". Đây là lỗi còn sót của Phase 4 (cùng loại với lỗi `DOCTOR_INACTIVE` mà Phase 5A đã sửa), không phải do kế hoạch này gây ra. Người dùng đã chọn sửa bằng migration nhỏ.

**Tệp:** migration mới `appointments_doctor_profile_read`, `supabase/tests/19_appointments_doctor_profile_read_test.sql`.

- [ ] **Bước 1:** viết `19_appointments_doctor_profile_read_test.sql` (hỏng trước): bác sĩ đang điều trị (`is_treating_doctor` đúng) đọc được dòng `family_profiles` tương ứng; bác sĩ không điều trị đọc 0 dòng; không đổi quyền ghi (vẫn không có policy insert/update/delete cho bác sĩ).
- [ ] **Bước 2:** `npm run db:reset && npm run db:test` → tệp 19 hỏng.
- [ ] **Bước 3:** migration: `drop policy family_profiles_select on public.family_profiles` rồi tạo lại với thêm nhánh `or private.is_treating_doctor(id)` (xem phần Context, giữ nguyên các nhánh khác).
- [ ] **Bước 4:** `npm run db:reset && npm run db:test` → 01–19 đạt; `npm run db:types`; `npm run typecheck`.
- [ ] **Bước 5:** cập nhật `docs/02-architecture/database-design.md` mục 5 (xóa caveat "chưa có mã" nếu còn) và `docs/01-requirements/flows/01-...md` nếu có câu nói ngược lại.
- [ ] **Bước 6:** commit `fix(db): mo RLS family_profiles cho bac si dang dieu tri`.

### Task 1: Tầng truy cập dữ liệu cho ngày khám

**Tệp:** `packages/shared/src/appointments.ts`, `packages/shared/src/profiles.ts` (chỉ nếu cần), `packages/shared/src/index.ts`.

- [ ] **Bước 1:** xác nhận bằng cách đọc migration (không đoán): policy `family_profiles_insert`/`_update` cho lễ tân với `owner_user_id is null`; policy select của `family_profiles` cho bác sĩ theo `is_treating_doctor`; các cột bắt buộc của `family_profiles`. Nếu `createProfile` ở `profiles.ts` không ghi được `owner_user_id: null` thì thêm nhánh, **không** tạo hàm mới trùng vai trò.
- [ ] **Bước 2:** hàm ghi, bọc RPC đã có: `checkIn(client, bookingCode)` (tự `.trim().toUpperCase()` vì mã là A–Z0–9 viết hoa), `callPatient(client, appointmentId)`, `sendToTesting(client, appointmentId)`, `completeAppointment(client, appointmentId)`. Trả về đúng thứ cần hiển thị (số thứ tự, trạng thái mới).
- [ ] **Bước 3:** hàm đọc: `fetchReceptionAppointments(client, date)` (view `appointments_for_reception`, sắp theo `queue_number` rồi `slot_start_time`), `fetchDoctorQueue(client, doctorId, date)` (ghép hai truy vấn như mục Kiến trúc), `fetchMyDoctor(client)` (`doctors_directory` theo `auth.uid()`, null nếu tài khoản bác sĩ chưa có hồ sơ bác sĩ), `searchProfilesForReception(client, query)` (tìm theo họ tên và số điện thoại, giới hạn số dòng trả về).
- [ ] **Bước 4:** `fetchAppointmentIdByBookingCode` hiện truy vấn **bảng** `appointments`, nên lễ tân nhận 0 dòng và `.single()` ném lỗi. Kiểm xem Phase 5A có nơi nào gọi nó không; nếu không ai gọi thì **xóa** thay vì sửa (check-in nhận thẳng mã, không cần tra trước).
- [ ] **Bước 5:** `errors.ts` không cần thêm gì — xác nhận lại bằng cách đối chiếu danh sách mã lỗi của `check_in`, `call_patient`, `send_to_testing`, `complete_appointment` với bảng hiện có.
- [ ] **Bước 6:** `npm run typecheck`, `npm run lint`. Commit `feat(shared): tang truy cap du lieu ngay kham`.

### Task 2: Component tải lại định kỳ

**Tệp:** `apps/web/src/components/refresh-every.tsx`.

- [ ] **Bước 1:** `"use client"`, props `{ seconds: number }`, `useRouter()`, `useEffect` đặt `setInterval`, trong callback `if (!document.hidden) router.refresh()`, dọn khi unmount. Không render gì.
- [ ] **Bước 2:** commit `feat(web): tu tai lai trang theo chu ky`.

### Task 3: Lễ tân — bảng điều phối và check-in

**Tệp:** `apps/web/src/app/(reception)/reception/{page.tsx,actions.ts,check-in-form.tsx,appointment-actions.tsx}`.

- [ ] **Bước 1:** `/reception` thay trang giữ chỗ: ô nhập mã 8 ký tự ở trên cùng (tự lấy tiêu điểm), gọi `check_in`; thành công hiện tên bệnh nhân, bác sĩ, **số thứ tự** rõ to; `BOOKING_NOT_FOUND`, `CHECK_IN_WRONG_DATE`, `INVALID_TRANSITION` hiện câu tiếng Việt ngay tại ô.
- [ ] **Bước 2:** bảng lịch hôm nay từ `fetchReceptionAppointments`, nhóm theo bác sĩ: số thứ tự, giờ hẹn, tên bệnh nhân, tên bác sĩ, `Badge` trạng thái, mã phiếu. Mỗi dòng có nút theo trạng thái: `CHECKED_IN` → "Gọi vào khám" (`call_patient`); `CONFIRMED`/`CHECKED_IN` → "Hủy" trong `ConfirmDialog` có ô lý do bắt buộc (khuôn `cancel-appointment-button.tsx` của Phase 5A). Không hiện `symptoms_note` (view không có cột đó).
- [ ] **Bước 3:** `<RefreshEvery seconds={5} />` trên trang. Ô nhập mã bọc `FreshOnVisit`.
- [ ] **Bước 4:** đường dẫn sang `/reception/book` và `/reception/waiting-room`.
- [ ] **Bước 5:** commit `feat(web): bang dieu phoi va check-in cua le tan`.

### Task 4: Lễ tân — đặt hộ, kể cả hồ sơ vãng lai

**Tệp:** `apps/web/src/app/(reception)/reception/book/{page.tsx,actions.ts,profile-search.tsx,walk-in-form.tsx}`, chuyển `booking-form.tsx` thành thành phần dùng chung.

- [ ] **Bước 1:** `/reception/book` theo đúng khuôn tham số truy vấn của `(patient)/patient/appointments/new` — `?profile=` → `?specialty=` → `?doctor=`, không dùng trạng thái phía client. Bước đầu: ô tìm hồ sơ theo họ tên hoặc số điện thoại (`searchProfilesForReception`), kèm biểu mẫu "Tạo hồ sơ vãng lai" (họ tên, ngày sinh, giới tính, số điện thoại; `relationship` khác `'self'`, `owner_user_id` để trống).
- [ ] **Bước 2:** chuyển `patient/appointments/new/booking-form.tsx` sang `apps/web/src/components/booking-form.tsx`, nhận `action` và danh sách hồ sơ qua props, để hai cổng dùng chung lưới chọn khung giờ (`SubmitButton name="slot"`). Cập nhật trang của bệnh nhân để import từ nơi mới; **không đổi hành vi** phía bệnh nhân.
- [ ] **Bước 3:** đặt xong chuyển về `/reception` kèm mã phiếu mới hiện rõ để lễ tân đọc cho bệnh nhân. `SLOT_FULL` hiện câu "chọn giờ khác" và `revalidatePath` để lưới slot cập nhật.
- [ ] **Bước 4:** commit `feat(web): le tan dat ho va tao ho so vang lai`.

### Task 5: Bác sĩ — hàng đợi và máy trạng thái

**Tệp:** `apps/web/src/app/(doctor)/doctor/{page.tsx,actions.ts,queue-actions.tsx}`.

- [ ] **Bước 1:** `/doctor` thay trang giữ chỗ: `requireRole("doctor")`, `fetchMyDoctor`; nếu chưa có hồ sơ bác sĩ thì hiện câu nhắc liên hệ quản trị viên (không phải trang lỗi).
- [ ] **Bước 2:** hàng đợi hôm nay từ `fetchDoctorQueue`, sắp theo `queue_number`: số thứ tự, tên bệnh nhân, giờ hẹn, `Badge` trạng thái, `symptoms_note` (bác sĩ được xem). Nút theo trạng thái: `CHECKED_IN` → "Gọi vào khám"; `IN_CONSULTATION` → "Chuyển xét nghiệm", "Hoàn tất"; `TESTING` → "Gọi lại" (`call_patient`).
- [ ] **Bước 3:** `TESTING` **không** chuyển thẳng sang `COMPLETED` (máy trạng thái của Phase 4 không có cạnh đó) — giao diện chỉ hiện "Gọi lại", và câu lỗi `INVALID_TRANSITION` vẫn phải hiện được nếu hai thẻ cùng thao tác.
- [ ] **Bước 4:** `<RefreshEvery seconds={5} />`.
- [ ] **Bước 5:** commit `feat(web): hang doi kham cua bac si`.

### Task 6: Màn hình phòng chờ

**Tệp:** `apps/web/src/app/(reception)/reception/waiting-room/page.tsx`.

- [ ] **Bước 1:** trang chung mọi phòng: ghép `fetchReceptionAppointments(today)` với `fetchDoctors` để lấy `room_number`; mỗi bác sĩ có lịch hôm nay là một thẻ: **số đang gọi** (`IN_CONSULTATION`), vài số kế tiếp (`CHECKED_IN` theo `queue_number`), số phòng, tên bác sĩ. **Không hiện tên bệnh nhân, không hiện mã phiếu, không hiện `symptoms_note`** (luồng 2 mục 6).
- [ ] **Bước 2:** chữ lớn, tương phản cao, đọc được từ xa; không có nút bấm nào.
- [ ] **Bước 3:** `<RefreshEvery seconds={5} />`.
- [ ] **Bước 4:** commit `feat(web): man hinh phong cho`.

### Task 7: Kiểm thử đầu-cuối

**Tệp:** `tests/e2e/reception.spec.ts`, `tests/e2e/doctor-queue.spec.ts`.

- [ ] **Bước 1:** `reception.spec.ts`: lễ tân check-in bằng mã đúng → có số thứ tự; mã sai → `BOOKING_NOT_FOUND`; mã của lịch ngày khác → `CHECK_IN_WRONG_DATE`; check-in hai lần → `INVALID_TRANSITION`; hủy tại quầy kèm lý do; đặt hộ cho hồ sơ sẵn có; tạo hồ sơ vãng lai rồi đặt, kiểm dòng `family_profiles` có `owner_user_id` rỗng bằng `readDatabase`; bệnh nhân gõ thẳng `/reception` bị đẩy về `/patient`.
- [ ] **Bước 2:** `doctor-queue.spec.ts`: bác sĩ thấy đúng bệnh nhân của mình và không thấy của bác sĩ khác; gọi vào khám → xét nghiệm → gọi lại → hoàn tất đi hết được; bác sĩ chưa có hồ sơ bác sĩ thấy câu nhắc; màn hình phòng chờ hiện số đang gọi và **không** chứa tên bệnh nhân (khẳng định bằng `not.toContainText` trên tên thật).
- [ ] **Bước 3:** mỗi tệp `test.describe.configure({ mode: 'serial' })` và có `login` cục bộ như các tệp khác; biết trước là dùng chung `staff('receptionist')`/`staff('doctor')` nên có thể chập chờn khi chạy song song (vướng mắc đã biết).
- [ ] **Bước 4:** commit `test(e2e): ngay kham cua le tan va bac si`.

### Task 8: Tài liệu

**Tệp:** `docs/01-requirements/flows/02-dat-lich-hang-doi.md`, `docs/02-architecture/repository-structure.md`, `docs/04-progress/PROGRESS.md`, `docs/05-testing/README.md`, `docs/90-decisions-pending.md`, `CLAUDE.md`.

- [ ] **Bước 1:** luồng 2: ghi phần đã làm ở 5B, ghi rõ chu kỳ tải lại 5 giây và lý do `TESTING` phải qua `call_patient` mới `COMPLETED` được.
- [ ] **Bước 2:** `repository-structure.md`: thêm Phase 5B (`(reception)`, `(doctor)`, `refresh-every.tsx`, `components/booking-form.tsx` dùng chung); bỏ "giao diện lễ tân và bác sĩ" khỏi mục "Chưa làm".
- [ ] **Bước 3:** mục 25 của `90-decisions-pending.md`: ghi 5B đã dùng tải lại 5 giây, vẫn chờ xác nhận lại ở phase di động.
- [ ] **Bước 4:** `PROGRESS.md`, `CLAUDE.md`, `05-testing/README.md` (hai tệp Playwright mới). **Sửa câu sai sự thật**: Phase 5A đang được ghi là "trên nhánh `feat/phase-5a-giao-dien-dat-lich`, chưa gộp vào `main`", nhưng `git branch` cho thấy nhánh đó không còn và các commit Phase 5A nằm thẳng trên `main` (`main` đang vượt `origin/main` 22 commit) — đúng loại lệch đã xảy ra với Phase 4.
- [ ] **Bước 5:** commit `docs: ghi nhan xong Phase 5B ngay kham`.

## Rủi ro và câu hỏi mở

- **Không có migration là một khẳng định cần kiểm.** Bước 1 của Task 1 phải đọc migration để xác nhận policy của `family_profiles` cho lễ tân (thêm, sửa hồ sơ vãng lai) và cho bác sĩ (`is_treating_doctor`). Nếu một trong hai không đúng như ma trận RLS ở `database-design.md` mục 5 thì **dừng, báo người dùng** trước khi viết SQL.
- `appointments_for_reception` nối trong nên hồ sơ đã xóa mềm vẫn hiện trên bảng điều phối (đã biết từ Phase 5A, không sửa ở đây).
- Không có chỉ mục riêng cho `appointment_date`, nên "lịch hôm nay của mọi bác sĩ" là quét tuần tự. Với quy mô đồ án thì chấp nhận; nếu bảng lớn lên thì thêm chỉ mục là việc của phase sau.
- Tải lại mỗi 5 giây trên ba trang: mỗi lượt là một vòng truy vấn đầy đủ qua máy chủ Next.js. Chấp nhận ở quy mô một phòng khám; nếu thấy chậm thì nới chu kỳ, không đổi cơ chế.
- `complete_appointment` vẫn chưa kiểm "bệnh án đã ký" (mục 24) — bác sĩ hoàn tất tự do. Giữ nguyên, xử lý ở phase khám bệnh.
- Hai người cùng bấm một nút trên hai thẻ: người sau nhận `INVALID_TRANSITION`. Giao diện phải hiện câu lỗi đó, không vào trang lỗi.
- Chuyển `booking-form.tsx` sang `components/` đụng vào trang đặt lịch của bệnh nhân đã chạy ổn; `appointments.spec.ts` của Phase 5A là lưới an toàn, phải xanh y nguyên.

## Cách kiểm chứng

Trên nhánh `feat/phase-5b-ngay-kham`, theo đúng chuỗi ở `docs/05-testing/README.md`:

1. `npm ci`, `npm run lint`, `npm run typecheck`, `npm run check:functions`, `npm run build -w @smart-clinic/web`.
2. `npm run db:reset && npm run db:test` — pgTAP 01–19 xanh (thêm tệp 19 của Task 1a; không còn migration nào khác ngoài phạm vi).
3. `npm run test:concurrency`.
4. `npm run db:reset && npm run test:e2e` — Phase 2, 3, 5A không gãy; `reception.spec.ts`, `doctor-queue.spec.ts` xanh.
5. `cd apps/mobile && npx expo-doctor`.
6. Đi hết màn hình mới chỉ bằng bàn phím ở chế độ sáng và tối: dấu tiêu điểm nhìn thấy, hộp thoại giữ tiêu điểm bên trong, lỗi lưu đưa tiêu điểm về ô sai đầu tiên. **Riêng Phase 5B:** xác nhận `RefreshEvery` không cướp tiêu điểm và không xóa nội dung đang gõ trong ô mã check-in khi tới chu kỳ làm mới.
7. Mở `/reception/waiting-room` và đọc HTML trả về: không chứa tên bệnh nhân, mã phiếu hay ghi chú triệu chứng.
8. Rà soát toàn nhánh cuối phase bằng subagent chỉ định `opus`, dùng skill `code-review`.
