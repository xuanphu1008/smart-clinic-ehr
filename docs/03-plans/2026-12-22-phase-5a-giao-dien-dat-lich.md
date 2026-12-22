# Kế hoạch: Phase 5A — Giao diện đặt lịch (quản trị thiết lập + bệnh nhân đặt)

> **Dành cho agent thực thi:** BẮT BUỘC dùng skill superpowers:subagent-driven-development hoặc superpowers:executing-plans để làm theo từng task. Các bước dùng ô đánh dấu (`- [ ]`) để theo dõi.

- **Ngày**: 2026-12-22
- **Trạng thái**: đã duyệt
- **Liên quan**: SRS 2.2 (FR-02.1, FR-02.2, FR-05.2), `docs/01-requirements/flows/02-dat-lich-hang-doi.md` mục 1–3, 8; ADR-0002; `docs/90-decisions-pending.md` mục 18.3
- **Nhánh**: `feat/phase-5a-giao-dien-dat-lich`, cắt từ `main` — git cho thấy Phase 4 thực ra nằm thẳng trên `main` (11 commit chưa push lên `origin`), không còn nhánh `feat/phase-4-lich-hen-du-lieu`; câu "chưa gộp vào main" ở `PROGRESS.md`/`CLAUDE.md` đã lỗi thời, sửa ở Task 7.

## Context — vì sao làm

Phase 4 đã xong **tầng dữ liệu** của luồng 2: bảng, máy trạng thái, toàn bộ RPC đặt lịch và quản trị ca làm việc, pgTAP 910 test xanh. Nhưng chưa có một màn hình nào: hiện muốn tạo một bác sĩ hay một ca làm việc phải gõ SQL, và bệnh nhân không có cách nào đặt lịch. Phase 5 lấp khoảng đó.

Khảo sát mã Phase 4 phát hiện hai điều chi phối kế hoạch này:

1. **Thiếu đường đọc tên.** `public.users` chỉ cho đọc dòng của chính mình hoặc quản trị viên, nên bệnh nhân **không đọc được tên bác sĩ** (tên nằm ở `users.full_name`, `doctors` chỉ có `user_id`). Lễ tân đã có view `appointments_for_reception`; bệnh nhân và bác sĩ thì chưa có gì. Vậy Phase 5 vẫn phải thêm migration, không chỉ giao diện.
2. **Realtime chưa có gì trong mã** (không có chính sách `realtime.messages`, không có trigger broadcast, web không có client Supabase trong trình duyệt).

Theo quyết định của người dùng (2026-12-22), Phase 5 **tách đôi**:

- **5A (kế hoạch này)**: quản trị viên thiết lập (nhân viên, bác sĩ, ca làm việc, ngày nghỉ) + bệnh nhân đặt, xem phiếu, hủy. Xong 5A là đặt lịch chạy đầu-cuối mà không cần gõ SQL.
- **5B (kế hoạch sau)**: ngày khám — lễ tân (check-in bằng mã, bảng điều phối, đặt hộ), bác sĩ (hàng đợi, gọi/xét nghiệm/hoàn tất), màn hình phòng chờ, cập nhật trực tiếp bằng tải lại định kỳ.

Hai quyết định khác của người dùng, áp dụng ở 5B nhưng ghi ở đây cho liền mạch: **cập nhật hàng đợi bằng tải lại định kỳ (polling)**, để Realtime Broadcast sang phase di động (nơi tiêu chí "dưới 2 giây" của SRS thực sự áp dụng, và app di động không vướng mục 18.3 vì không dùng cookie); **check-in bằng ô nhập mã 8 ký tự**, không dùng camera.

## Mục tiêu

Xong khi: quản trị viên mời được một bác sĩ, bác sĩ đó đăng ký xong thì quản trị viên lập hồ sơ bác sĩ và ca làm việc cho họ; bệnh nhân vào `/patient` chọn chuyên khoa → bác sĩ → khung giờ, đặt được lịch, xem phiếu có mã QR, hủy được khi còn hơn 2 giờ; mọi lỗi nghiệp vụ của Phase 4 (`SLOT_FULL`, `CANCEL_TOO_LATE`, `SCHEDULE_OVERLAP`…) hiện thành câu tiếng Việt; toàn bộ chuỗi kiểm tra ở `docs/05-testing/README.md` xanh.

## Ngoài phạm vi

- Mọi màn hình của lễ tân và bác sĩ, màn hình phòng chờ, tải lại định kỳ → **5B**.
- Realtime Broadcast, chính sách `realtime.messages`, client Supabase trong trình duyệt, TanStack Query → phase di động (cần chốt mục 18.3 trước).
- Edge Function `process-notification-outbox`, `pg_cron`, `pg_net`: `notification_outbox` vẫn chỉ được ghi vào, chưa ai đọc.
- `mark_no_shows()` chạy định kỳ (hàm không cấp cho `authenticated`, cần `pg_cron` — cùng phase với outbox).
- Gợi ý bác sĩ theo chuyên khoa kèm slot sớm nhất (`list_doctors_with_next_slot`): FR-02.1 chỉ yêu cầu chọn chuyên khoa → bác sĩ → ngày → giờ, nên không làm.
- Màn hình quản trị `specialties` (8 dòng nạp sẵn là đủ cho đồ án) và màn hình khóa/mở tài khoản.
- Gắn hồ sơ vãng lai vào tài khoản (UC-09), gửi thư mời nhân viên tự động qua Auth admin API (quản trị viên tự báo email mời cho người được mời).

## Kiến trúc

Không thêm thành phần nào ngoài cấu trúc đã duyệt, không thêm phụ thuộc chạy lúc chạy. Mọi thứ theo đúng khuôn Phase 3:

- Dữ liệu đọc qua RLS hoặc view, ghi qua RPC; tầng truy cập là `packages/shared/src/appointments.ts` (hàm nhận `SupabaseClient<Database>` làm tham số đầu, trả camelCase).
- Trang Server Component, mỗi trang tự gọi `requireRole()` (`apps/web/src/lib/auth.ts`) rồi mới lấy dữ liệu; biểu mẫu là Server Action + `useActionState`, bọc `FreshOnVisit`, dùng `FormFieldset`, `useFieldIds`, `SubmitButton`, `ConfirmDialog`.
- **Đường đọc tên**: thêm **một** view định danh chủ view `public.doctors_directory` (khuôn `appointments_for_reception`), dùng chung cho cả 5A và 5B. Danh sách lịch hẹn của bệnh nhân lấy hai truy vấn (`appointments` theo RLS + `doctors_directory`) rồi ghép theo `doctor_id` trong TypeScript, thay vì thêm view thứ hai — embed của PostgREST không đi qua được RLS của `users`.
- Không làm Realtime nên **mục 18.3 vẫn chưa phải chốt** ở phase này.

## Các bước

### Task 1: Migration `appointments_read` — view danh bạ bác sĩ, chặn ghi chú quá dài

**Tệp:** migration mới `appointments_read`, `supabase/tests/17_appointments_read_test.sql`.

**Giao diện tạo ra:**
- View `public.doctors_directory` với `(security_invoker = false)`: `id`, `user_id`, `full_name` (từ `users`), `specialty_id`, `specialty_code`, `specialty_name`, `degree`, `experience_years`, `room_number`, `consultation_fee`, `bio`, `is_active`; mệnh đề `where (select private.app_role()) is not null`. `grant select` cho `authenticated`. Không có `license_number` (số chứng chỉ hành nghề không cần cho giao diện đặt lịch).
- Trigger `appointments_guard_note` (`before insert or update of symptoms_note on public.appointments`): `char_length(new.symptoms_note) > 500` → `SYMPTOMS_NOTE_TOO_LONG` (`P0001`). Lý do dùng trigger thay vì ràng buộc `check`: ràng buộc `check` ghi cả dòng dữ liệu vào log máy chủ khi từ chối (quy ước Phase 2–4), và `book_appointment` hiện không kiểm độ dài nên gọi thẳng RPC vẫn lưu được văn bản dài tùy ý.

- [ ] **Bước 1:** viết `17_appointments_read_test.sql` (hỏng trước): mọi vai trò đọc được `doctors_directory` và thấy đúng `full_name`, `specialty_name`; `anon` đọc 0 dòng; view không có cột `license_number` (`hasnt_column`); `book_appointment` với `p_symptoms_note` 501 ký tự → `SYMPTOMS_NOTE_TOO_LONG`, 500 ký tự → được.
- [ ] **Bước 2:** `npm run db:reset && npm run db:test` → tệp 17 hỏng.
- [ ] **Bước 3:** viết migration.
- [ ] **Bước 4:** `npm run db:reset && npm run db:test` → 01–17 đạt; `npm run db:types`; `npm run typecheck`.
- [ ] **Bước 5:** commit `feat(db): view danh ba bac si va gioi han ghi chu trieu chung`.

### Task 2: Tầng truy cập dữ liệu và câu lỗi tiếng Việt

**Tệp:** `packages/shared/src/appointments.ts` (mới), `packages/shared/src/errors.ts`, `packages/shared/src/labels.ts`, `packages/shared/src/index.ts`.

- [ ] **Bước 1:** `appointments.ts` — hàm đọc: `fetchDoctors(client, { specialtyId?, activeOnly })`, `fetchSpecialties(client)`, `fetchAvailableSlots(client, doctorId)` (gọi `get_available_slots` cho [hôm nay, hôm nay+30], gom theo ngày, bỏ ngày không còn chỗ), `fetchAppointments(client, profileIds)` (select `appointments` + ghép `doctors_directory`), `fetchAppointment(client, id)`, `fetchSchedules(client, doctorId)`, `fetchExceptions(client, doctorId)`, `fetchStaffInvitations(client)`, `fetchDoctorCandidates(client)` (dòng `users` vai trò `doctor` chưa có trong `doctors`). Hàm ghi: bọc `book_appointment`, `cancel_appointment`, `save_doctor_schedule`, `add_schedule_exception`, `delete_schedule_exception`, `invite_staff`, `revoke_staff_invitation`, và `insert`/`update` trực tiếp cho `doctors` (admin, theo RLS sẵn có).
  - Giữ đúng quy ước Phase 3: `if (error) throw error`; `.select('id')` trả 0 dòng thì `throw new Error('APPOINTMENT_NOT_FOUND')`; lỗi `23505` trên `license_number` đổi thành `LICENSE_NUMBER_TAKEN`; kết quả RPC dạng bảng kiểm lại bằng zod, lệch thì ném `'AVAILABLE_SLOTS_SHAPE'`.
- [ ] **Bước 2:** `errors.ts` — thêm câu tiếng Việt cho: `NOT_ALLOWED`, `SLOT_IN_PAST`, `SLOT_TOO_FAR`, `SLOT_INVALID`, `SLOT_ON_LEAVE`, `SLOT_FULL`, `DOCTOR_INACTIVE`, `DUPLICATE_DOCTOR_SAME_DAY`, `DUPLICATE_TIME_SLOT`, `BOOKING_CODE_GENERATION_FAILED`, `APPOINTMENT_NOT_FOUND`, `INVALID_TRANSITION`, `CANCEL_REASON_REQUIRED`, `CANCEL_TOO_LATE`, `NOT_ADMIN`, `INVALID_ROLE`, `EMAIL_REQUIRED`, `EMAIL_ALREADY_REGISTERED`, `INVITATION_ALREADY_SENT`, `INVITATION_NOT_FOUND`, `SCHEDULE_OVERLAP`, `SCHEDULE_NOT_FOUND`, `SCHEDULE_MAX_BELOW_BOOKED`, `SCHEDULE_CHANGE_BREAKS_BOOKING`, `EXCEPTION_CONFLICTS_WITH_BOOKINGS`, `EXCEPTION_NOT_FOUND`, `FORBIDDEN_COLUMN`, `SYMPTOMS_NOTE_TOO_LONG`, `LICENSE_NUMBER_TAKEN`. `SLOT_FULL` phải nói rõ "chọn giờ khác" (tiêu chí SRS FR-02.2). Thêm `BOOKING_NOT_FOUND`, `CHECK_IN_WRONG_DATE`, `NOT_TREATING_DOCTOR` luôn để 5B không phải đụng lại tệp này.
- [ ] **Bước 3:** `labels.ts` — nhãn tiếng Việt cho `appointment_status` (8 trạng thái) và thứ trong tuần (0 = Chủ nhật, theo `day_of_week` của Postgres).
- [ ] **Bước 4:** `index.ts` xuất thêm; `npm run typecheck`, `npm run lint`.
- [ ] **Bước 5:** commit `feat(shared): tang truy cap du lieu lich hen`.

### Task 3: Cổng quản trị — nhân viên và hồ sơ bác sĩ

**Tệp:** `apps/web/src/app/(admin)/admin/page.tsx` (thay trang giữ chỗ bằng trang điều hướng), `admin/staff/{page.tsx,actions.ts,invite-form.tsx,revoke-invitation-button.tsx}`, `admin/doctors/{page.tsx,actions.ts,doctor-form.tsx}`, `admin/doctors/new/page.tsx`, `admin/doctors/[doctorId]/page.tsx`.

- [ ] **Bước 1:** `/admin/staff`: biểu mẫu mời (email, vai trò qua `NativeSelect`, họ tên) gọi `invite_staff`; bảng lời mời chưa dùng (`staff_invitations`, hạn 7 ngày) kèm nút thu hồi trong `ConfirmDialog`. Có câu nhắc: hệ thống chưa gửi thư, quản trị viên tự báo người được mời vào trang đăng ký bằng đúng email đó.
- [ ] **Bước 2:** `/admin/doctors`: danh sách từ `doctors_directory`; trang thêm chọn tài khoản từ `fetchDoctorCandidates` (`NativeSelect`), chuyên khoa, học vị, số chứng chỉ, số năm kinh nghiệm, phòng, phí khám; trang sửa dùng chung biểu mẫu, thêm công tắc `is_active`. Giá trị tiền và số theo cách nhập kiểu Việt Nam như Phase 3 đã làm với chiều cao/cân nặng; `BadInputFlag` cho các ô số.
- [ ] **Bước 3:** `tests/e2e/admin-staff.spec.ts`: mời bác sĩ → đăng ký bằng email đó (dùng `createPatient`-style qua Mailpit như `register.spec.ts`) → tài khoản vào đúng cổng bác sĩ; mời trùng → câu lỗi `INVITATION_ALREADY_SENT`; thu hồi rồi mời lại được; lễ tân gõ thẳng `/admin/staff` bị đẩy về cổng của mình.
- [ ] **Bước 4:** `tests/e2e/admin-doctors.spec.ts`: tạo hồ sơ bác sĩ, sửa phòng, tắt `is_active`; số chứng chỉ trùng → `LICENSE_NUMBER_TAKEN`; kiểm dòng trong CSDL bằng `readDatabase`.
- [ ] **Bước 5:** commit `feat(web): cong quan tri nhan vien va ho so bac si`.

### Task 4: Cổng quản trị — ca làm việc và ngày nghỉ

**Tệp:** `admin/doctors/[doctorId]/schedule/{page.tsx,actions.ts,schedule-form.tsx,exception-form.tsx,delete-exception-button.tsx}`.

- [ ] **Bước 1:** một trang cho mỗi bác sĩ: danh sách ca theo thứ (thứ, giờ bắt đầu/kết thúc, độ dài slot, số bệnh nhân mỗi slot) + biểu mẫu thêm/sửa gọi `save_doctor_schedule`; `slot_duration_minutes` là `NativeSelect` 15/20/30 (ràng buộc `check` của bảng trả `23514` thô, nên giao diện không được để người dùng nhập giá trị khác).
- [ ] **Bước 2:** ngày nghỉ: biểu mẫu thêm (ngày, lý do bắt buộc, giờ bắt đầu/kết thúc tùy chọn — trống nghĩa là nghỉ cả ngày) gọi `add_schedule_exception` với `p_cancel_confirmed = false`. Khi gặp `EXCEPTION_CONFLICTS_WITH_BOOKINGS`: hiện `ConfirmDialog` nêu rõ "sẽ hủy các lịch đã xác nhận trong khoảng này và ghi thông báo cho bệnh nhân", xác nhận thì gọi lại với `p_cancel_confirmed = true`. Nút xóa ngày nghỉ dùng `ConfirmDialog`.
- [ ] **Bước 3:** `tests/e2e/admin-schedule.spec.ts`: thêm ca hợp lệ; ca chồng giờ → `SCHEDULE_OVERLAP`; ca 08:00–08:50 slot 30 phút → câu lỗi chung (không phải trang lỗi 500); đặt một lịch bằng `writeDatabase`/RPC rồi giảm số bệnh nhân mỗi slot → `SCHEDULE_MAX_BELOW_BOOKED`; thêm ngày nghỉ đụng lịch đã đặt → hiện hộp xác nhận, xác nhận thì lịch chuyển `CANCELLED` và có dòng `notification_outbox`.
- [ ] **Bước 4:** commit `feat(web): cong quan tri ca lam viec va ngay nghi`.

### Task 5: Bệnh nhân — danh sách lịch hẹn, phiếu khám, hủy lịch

**Tệp:** `(patient)/patient/appointments/{page.tsx,actions.ts,cancel-appointment-button.tsx}`, `patient/appointments/[appointmentId]/page.tsx`, sửa `patient/page.tsx` (thêm đường dẫn sang phần lịch hẹn).

- [ ] **Bước 1:** danh sách: lịch sắp tới và lịch đã qua, mỗi dòng có tên bác sĩ, chuyên khoa, ngày giờ, `Badge` trạng thái, mã phiếu. Nguồn: `fetchAppointments` cho mọi hồ sơ người dùng xem được (chủ và thành viên — RLS đã lọc sẵn bằng `can_view_profile`).
- [ ] **Bước 2:** trang phiếu: mã QR `booking_code` bằng `QRCodeSVG` (khuôn `share-link-form.tsx`), thông tin hẹn, số thứ tự nếu đã check-in, ghi chú triệu chứng, nút hủy. Trang bọc `ReloadOnRestore` theo quy tắc trang có dữ liệu cá nhân (đã có sẵn trong `RoleGate`).
- [ ] **Bước 3:** hủy: `ConfirmDialog` có ô lý do bắt buộc (`cancel_appointment` yêu cầu `p_reason`), chỉ hiện với lịch `CONFIRMED`; thành viên liên kết thấy nút nhưng nhận `NOT_PROFILE_OWNER` từ RPC — hiện câu lỗi, không tự chặn ở giao diện (một chỗ kiểm quyền duy nhất, trong CSDL).
- [ ] **Bước 4:** `tests/e2e/appointments.spec.ts` phần 1: xem danh sách và phiếu; hủy khi còn hơn 2 giờ; hủy lịch trong vòng 2 giờ → `CANCEL_TOO_LATE`; gõ thẳng đường dẫn phiếu của hồ sơ người khác → không thấy.
- [ ] **Bước 5:** commit `feat(web): benh nhan xem va huy lich hen`.

### Task 6: Bệnh nhân — đặt lịch

**Tệp:** `patient/appointments/new/{page.tsx,actions.ts,booking-form.tsx}`, `apps/web/src/components/ui/textarea.tsx` (chép lại từ shadcn, đã từng có ở Phase 3 rồi bị xóa vì chưa dùng).

- [ ] **Bước 1:** một trang ba bước bằng tham số truy vấn (`?specialty=`, `?doctor=`), không dùng trạng thái phía client: chọn chuyên khoa → danh sách bác sĩ của chuyên khoa đó (tên, học vị, kinh nghiệm, phòng, phí) → chọn bác sĩ thì gọi **một** lần `get_available_slots` cho cả 30 ngày, hiện theo từng ngày, mỗi slot là một nút; slot `remaining = 0` hiện mờ và không bấm được.
- [ ] **Bước 2:** biểu mẫu đặt: hồ sơ (chỉ hồ sơ mình làm chủ, vì `book_appointment` chặn thành viên liên kết), slot đã chọn ở `input hidden`, ghi chú triệu chứng (`Textarea`, tối đa 500 ký tự, kiểm bằng zod trước khi gọi RPC). Đặt xong chuyển sang trang phiếu kèm mã QR.
- [ ] **Bước 3:** xử lý lỗi đua: `SLOT_FULL` hiện câu "khung giờ vừa hết chỗ, vui lòng chọn giờ khác" **và** tải lại danh sách slot (`revalidatePath`) thay vì giữ màn hình cũ.
- [ ] **Bước 4:** `tests/e2e/appointments.spec.ts` phần 2: đặt đầu-cuối (admin dựng bác sĩ + ca bằng fixture SQL); đặt lại cùng bác sĩ trong ngày → `DUPLICATE_DOCTOR_SAME_DAY`; slot đã đầy → `SLOT_FULL` và danh sách slot cập nhật; ghi chú 501 ký tự → báo lỗi ô, không gọi RPC.
- [ ] **Bước 5:** commit `feat(web): benh nhan dat lich kham`.

### Task 7: Tài liệu

**Tệp:** `docs/01-requirements/flows/02-dat-lich-hang-doi.md`, `docs/02-architecture/repository-structure.md`, `docs/02-architecture/database-design.md`, `docs/90-decisions-pending.md`, `docs/04-progress/PROGRESS.md`, `CLAUDE.md`, `docs/05-testing/README.md`.

- [ ] **Bước 1:** luồng 2: ghi phần đã làm ở 5A; ghi rõ web dùng tải lại định kỳ còn Broadcast thuộc phase di động.
- [ ] **Bước 2:** `database-design.md`: thêm view `doctors_directory` và trigger `appointments_guard_note`.
- [ ] **Bước 3:** `90-decisions-pending.md`: thêm mục mới — "FR-02.3 nói màn hình phòng chờ cập nhật qua Supabase Realtime; 5B dùng tải lại định kỳ, Realtime để ở phase di động" (lệch có chủ ý, cần người dùng xác nhận lại khi làm phase di động). Ghi mục 18.3 vẫn chưa phải chốt vì web chưa có client trình duyệt.
- [ ] **Bước 4:** `PROGRESS.md`, `CLAUDE.md`, `repository-structure.md`, `docs/05-testing/README.md` (tệp pgTAP 17, các tệp Playwright mới). Sửa câu "Phase 4 ... chưa gộp vào main" thành đúng thực tế (đã nằm thẳng trên `main`, chưa push lên `origin`).
- [ ] **Bước 5:** commit `docs: ghi nhan xong Phase 5A giao dien dat lich`.

## Rủi ro và câu hỏi mở

- **Phase 4 chưa qua kiểm tra cuối phase và rà soát toàn nhánh** (`PROGRESS.md` mục "Việc kế tiếp" số 1), và thực ra đã nằm thẳng trên `main` chứ không phải một nhánh riêng — nghĩa là `main` cục bộ hiện chưa được rà soát. Chạy đủ chuỗi kiểm tra sạch của Phase 4 (mục "Cách kiểm chứng" của kế hoạch Phase 4) **trước** khi bắt đầu Task 1 của kế hoạch này; nếu phát hiện lỗi thì sửa trên `main` trước, tách nhánh `feat/phase-5a-giao-dien-dat-lich` sau.
- `appointments_for_reception` nối trong (inner join) nên hồ sơ đã xóa mềm vẫn hiện; `doctors_directory` sẽ dính y hệt nếu một tài khoản bác sĩ bị khóa. View lọc theo `doctors.is_active`, không theo `users.is_active` — cần xác nhận trong Task 1 là bác sĩ bị khóa tài khoản không còn nhận lịch mới (`book_appointment` chỉ kiểm `doctors.is_active`). Nếu lệch thì đây là lỗi của Phase 4, sửa trong migration của Task 1.
- Quản trị viên **không đọc được `appointments` ở bảng gốc** (không có policy nào cho admin), chỉ thấy qua `appointments_for_reception`. Màn hình ngày nghỉ cần biết "có bao nhiêu lịch sẽ bị hủy" — lấy từ view đó, không phải bảng gốc.
- `book_appointment` **không cho vai trò `admin` đặt lịch** (`NOT_ALLOWED`). Đúng với luồng 2, chỉ cần nhớ khi viết e2e cho admin.
- Enum `PENDING` có trong `appointment_status` nhưng không đường nào dẫn tới; nhãn vẫn phải có để TypeScript đủ nhánh.
- Người được mời làm nhân viên phải tự được báo email: chưa gửi thư tự động. Nếu người dùng muốn gửi thư thật thì phải thêm Edge Function, ngoài phạm vi 5A.

## Cách kiểm chứng

Trên nhánh `feat/phase-5a-giao-dien-dat-lich`, theo đúng chuỗi ở `docs/05-testing/README.md`:

1. `npm ci`, `npm run lint`, `npm run typecheck`, `npm run check:functions`, `npm run build -w @smart-clinic/web`.
2. `npm run db:reset && npm run db:test` — pgTAP 01–17 xanh.
3. `npm run test:concurrency` — đúng một lượt đặt thành công.
4. `npm run db:reset && npm run test:e2e` — Phase 2, 3 không gãy; các tệp mới (`admin-staff`, `admin-doctors`, `admin-schedule`, `appointments`) xanh.
5. `cd apps/mobile && npx expo-doctor`.
6. Đi hết màn hình mới chỉ bằng bàn phím ở chế độ sáng và tối (như Phase 3 đã làm): dấu tiêu điểm nhìn thấy, hộp thoại giữ tiêu điểm bên trong, lỗi lưu đưa tiêu điểm về ô sai đầu tiên.
7. Rà soát toàn nhánh cuối phase bằng subagent chỉ định `opus`, dùng skill `code-review`.
