# Cấu trúc kho mã

Trạng thái: **đã duyệt** (kế hoạch `docs/03-plans/2026-12-12-dieu-chinh-cau-truc-thu-muc.md`, 2026-12-12). Căn cứ: ADR-0001 (tech stack), ADR-0002 (nơi đặt logic nghiệp vụ).

## Sơ đồ
```
smart-clinic-ehr/
├── apps/
│   ├── web/              Next.js, route group (patient) (reception) (doctor) (admin)
│   └── mobile/           React Native + Expo, app bệnh nhân
├── packages/
│   ├── shared/           kiểu dữ liệu từ schema Supabase, schema kiểm tra, lớp truy cập dữ liệu gọi RPC
│   └── config/           cấu hình TypeScript, lint dùng chung
├── supabase/             bố cục Supabase CLI
│   ├── migrations/       bảng, ràng buộc, hàm nghiệp vụ (RPC), RLS
│   ├── functions/        Edge Functions: view-shared-profile, verify-prescription, _shared/ (mã dùng chung); push, cron, webhook ở phase sau
│   ├── templates/        mẫu thư của Supabase Auth
│   ├── tests/            pgTAP cho hàm CSDL và RLS
│   └── seed.sql          dữ liệu giả lập, chỉ nạp trên máy (hiện có 34 mã ICD-10 tạm)
├── services/
│   └── ai/               Python + FastAPI: prompts/, guardrails/, evals/
├── tests/e2e/            kiểm thử đầu-cuối (Playwright)
├── scripts/              kiểm đặt lịch và ký đơn đồng thời, so màu web với app
├── docs/
└── .claude/              skill dự án
```

## Quy tắc phụ thuộc
1. `apps/*` dùng `packages/*`. `packages/*` không dùng `apps/*`. Hai app không import lẫn nhau.
2. Mọi thay đổi dữ liệu nghiệp vụ đi qua hàm CSDL gọi bằng RPC; phân quyền bằng RLS. Web và app không tự cài đặt lại quy tắc nghiệp vụ, component giao diện không truy vấn CSDL trực tiếp mà đi qua `packages/shared`.
3. Tác vụ gọi ra ngoài (thông báo đẩy, xuất PDF, gọi `services/ai`) nằm ở tầng ứng dụng hoặc `supabase/functions/`. Không xử lý HTTP trong PL/pgSQL.
4. `services/ai` không ghi thẳng vào bảng nghiệp vụ; trả kết quả cho tầng ứng dụng, người dùng xác nhận rồi mới ghi qua RPC.
5. Khóa `service_role` chỉ dùng ở Edge Functions và máy chủ, không bao giờ xuống web/app phía client.
6. Phụ thuộc có mã native nằm trong `apps/mobile`.

## Trang trong các cổng của `apps/web`
Áp dụng cho mọi trang trong `(patient)`, `(reception)`, `(doctor)`, `(admin)`:
1. Trang có hiển thị dữ liệu tự gọi `requireRole()` (`apps/web/src/lib/auth.ts`) trước khi lấy dữ liệu, kể cả khi layout đã có `RoleGate`.
2. Dữ liệu chỉ lấy qua RLS hoặc RPC, bằng phiên của người đang xem.
3. Không đặt thông tin nhạy cảm trong phần tĩnh của trang (chữ viết sẵn, hằng số, dữ liệu nhúng lúc build).

Lý do: chặn ở layout chỉ để điều hướng, không ngăn nội dung trang được gửi đi. Đã kiểm ở Phase 2: `GET /admin` khi chưa đăng nhập vẫn trả 200 và HTML có tiêu đề "Cổng quản trị"; lệnh chuyển về trang đăng nhập đến sau, trong phần stream. Hiện các trang này chỉ có chữ cố định, không có dữ liệu, nên chưa lộ gì.

## Đặt tên
- Thư mục, tệp tài liệu: `kebab-case`.
- Migration: theo định dạng Supabase CLI (dấu thời gian + tên ngắn), không sửa sau khi đã áp dụng.
- ADR: `docs/02-architecture/adr/NNNN-<tiêu-đề>.md`. Kế hoạch: `docs/03-plans/YYYY-MM-DD-<tên>.md`.

## Thêm thành phần mới
1. Viết kế hoạch ở `docs/03-plans/`, người dùng duyệt.
2. Tạo thư mục kèm `README.md` (vai trò, chứa, không chứa).
3. Cập nhật sơ đồ ở tệp này và mục Cấu trúc thư mục trong `CLAUDE.md`.
4. Quyết định kiến trúc thì ghi ADR. Cập nhật `docs/04-progress/PROGRESS.md`.

## Đã khởi tạo
Phase 1 (2026-12-12): dự án Next.js, Expo, `supabase init`, `package.json` gốc và workspace. Trình quản lý gói chốt là **npm workspaces** (K1): `apps/*` và `packages/*`.

Phase 2 (2026-12-13, đã gộp vào `main`): `supabase/functions/view-shared-profile`, `supabase/templates/`, `tests/e2e` (Playwright), trang đăng ký, đăng nhập và chặn sai cổng trong `apps/web`.

Phase 3 (2026-12-13, đã gộp vào `main`): giao diện hồ sơ gia đình, dữ liệu sức khỏe, thành viên, liên kết chia sẻ và trang `/share` trong `apps/web`; `packages/shared` có thêm `errors`, `labels`, `profiles`, `health`, `members`, `sharing`; `supabase/templates/recovery.html`. `apps/web/src/components/ui/` là các thành phần shadcn/ui sao chép vào kho (nền Radix, kiểu `radix-nova`, cấu hình ở `apps/web/components.json`), không phải gói chạy lúc chạy. Phụ thuộc web thêm: `radix-ui`, `class-variance-authority`, `cn`, `lucide-react`, `tw-animate-css`, `qrcode.react` 4.2.0.

Phase 4 (2026-12-13, nằm thẳng trên `main`, đã push (2026-12-24)): tầng dữ liệu đặt lịch hẹn — 4 migration (`staff_accounts`, `doctors_directory`, `appointments`, `appointments_rpc`), `scripts/concurrent-booking.mjs`. Chưa có giao diện.

Phase 5A (2026-12-23, nằm thẳng trên `main`): migration `appointments_read` (view `doctors_directory`, trigger `appointments_guard_note`) và `appointments_doctor_account_guard`; `packages/shared` thêm `appointments`; giao diện quản trị viên (`(admin)/admin/staff`, `(admin)/admin/doctors`, ca làm việc và ngày nghỉ theo bác sĩ) và giao diện bệnh nhân (`(patient)/patient/appointments`, đặt lịch, phiếu khám, hủy lịch) trong `apps/web`. `apps/web/src/components/ui/textarea.tsx` chép lại từ shadcn (đã xóa ở Phase 3 vì chưa dùng). Giao diện lễ tân và bác sĩ để Phase 5B.

Phase 5B (2026-12-23, nằm thẳng trên `main`): migration `appointments_doctor_profile_read` (mở `family_profiles_select` cho bác sĩ đang điều trị, phát hiện khi thực thi kế hoạch — `is_treating_doctor()` có từ Phase 4 nhưng chưa được RLS dùng). `apps/web/src/components/refresh-every.tsx` (tải lại định kỳ dùng chung) và `components/booking-form.tsx` (chuyển từ `(patient)/patient/appointments/new/`, dùng chung cho bệnh nhân và lễ tân đặt hộ). Giao diện lễ tân (`(reception)/reception` bảng điều phối và check-in, `reception/book` đặt hộ và tạo hồ sơ vãng lai, `reception/waiting-room` màn hình phòng chờ) và bác sĩ (`(doctor)/doctor` hàng đợi, gọi vào khám, chuyển xét nghiệm, gọi lại, hoàn tất) trong `apps/web`.

Cài đặt ứng dụng, Bước 6 (2026-12-24, đã gộp vào `main`): migration `account_deletion_requests`; `packages/shared` thêm `account`; màn `DeletionScreen` trong `apps/mobile/src/settings/`, ô tích dùng chung `ui/CheckRow.tsx`; trang `(admin)/admin/account-requests` trong `apps/web`.

Giao diện web theo hệ thống của app (2026-12-25, đã gộp vào `main`): `scripts/check-theme.mjs`; trong `apps/web/src/components/` có `portal-header.tsx` (đầu trang và khung nội dung của bốn cổng), `public-shell.tsx`, `avatar.tsx`; `apps/web/src/lib/` có `person-tone.ts` (màu từng người, cùng thứ tự với app) và `slots.ts` (chia khung giờ theo buổi). Quyết định ở ADR-0006.

Phase 6A (2026-12-25, đã gộp vào `main`): migration `medical_records`, `lab_orders`, `drug_catalog`, `drug_catalog_data`, `locked_staff_guard`, `prescriptions`, `sign_encounter`; `scripts/concurrent-signing.mjs`.

Phase 6B (2026-12-25, đã gộp vào `main` 2026-12-26): trang khám `(doctor)/doctor/encounters/[appointmentId]` và phần hủy ca của bác sĩ bị khóa ở `(admin)/admin/doctors` trong `apps/web`; `packages/shared` thêm `encounters`, `prescriptions`; migration `encounter_gate` (xóa `complete_appointment`); `apps/web/src/lib/keep-on-failure.ts` (bọc action của biểu mẫu: mất kết nối thì báo tại chỗ và giữ chữ đã gõ).

Phase 6C (2026-12-26, nhánh `feat/phase-6c-dau-ra-cho-benh-nhan`): trong `apps/web` có trang kết quả khám, dòng thời gian, `/verify`, route PDF của đơn thuốc; `src/assets/fonts/` là phông nhúng vào PDF (Be Vietnam Pro; DejaVu Sans cho ký tự Be Vietnam Pro không có như μ, →, β; giấy phép để cạnh tệp; khai báo ở `outputFileTracingIncludes`); phần chỉ đọc dùng chung giữa cổng bác sĩ và bệnh nhân chuyển sang `src/components/` (`lab-result`, `medication-list`, `prescription-items`, `vital-signs`, `panel`), `hash-lookup` dùng cho `/share` và `/verify`. `packages/shared` thêm `results` và `visit-text` (câu chữ về liều, chỉ số, sinh hiệu dùng chung cho web, PDF và app). `apps/mobile` thêm `src/health/VisitResultScreen.tsx`.

## Chưa làm
Dự án Python (`services/ai`), các Edge Function gửi thông báo đẩy và việc theo lịch, Supabase Realtime và client trong trình duyệt (phase di động).
