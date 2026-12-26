# Smart Clinic & EHR

Hệ thống đặt khám thông minh và quản lý hồ sơ sức khỏe điện tử (EHR) đa nền tảng, tích hợp AI. Đồ án của Nguyễn Xuân Phú.

## Quy trình bắt buộc

1. **Lập kế hoạch trước khi code.** Việc nào lớn hơn một sửa nhỏ: làm rõ yêu cầu (skill `superpowers:brainstorming`, `grill-me` khi cần), rồi viết kế hoạch vào `docs/03-plans/` theo `_TEMPLATE-plan.md`. Chỉ code sau khi người dùng đồng ý kế hoạch.
2. **Cập nhật tiến độ vào `docs/04-progress/PROGRESS.md`** sau mỗi đơn vị công việc xong (việc đã làm, việc kế tiếp, vướng mắc).
3. **Ghi quyết định kiến trúc** thành ADR trong `docs/02-architecture/adr/` (mẫu `0000-template.md`).
4. **Việc chưa chốt** ghi ở `docs/90-decisions-pending.md`. Không tự quyết thay người dùng.
5. Xác nhận bằng chạy kiểm tra thật trước khi nói "xong" (`superpowers:verification-before-completion`).
6. **Chọn model và mức suy luận.** Khi bắt đầu thiết kế kiến trúc hoặc lập kế hoạch cho một Phase mới, gọi `EnterPlanMode` trước khi phân tích để `opusplan` dùng Opus; chỉ gọi `ExitPlanMode` sau khi kế hoạch được duyệt. Nếu plan mode không cho ghi vào `docs/03-plans/`, thoát plan mode rồi mới ghi tệp kế hoạch. Subagent mặc định chạy Sonnet (`CLAUDE_CODE_SUBAGENT_MODEL`); bước cần model mạnh (rà soát toàn nhánh cuối phase, thiết kế kiến trúc) thì chỉ định `opus` khi gọi subagent hoặc khai báo `model: opus` trong `.claude/agents/*.md`. Cấu hình mẫu ở `_skills-staging/settings.proposed.json`, chép vào `.claude/settings.json`.

## Nguyên tắc của người dùng (bắt buộc, ghi ngày 2026-12-12)
1. Người dùng làm **một mình**. Mọi lựa chọn phải vừa sức một người.
2. **Chốt mọi thứ trước khi code**: SRS, tech stack, luồng nghiệp vụ, thiết kế dữ liệu, kế hoạch. Chưa chốt thì không viết mã, không cài thư viện, không tạo dự án.
3. **Phân tích kỹ từng luồng nghiệp vụ** (các bước, vai trò, trạng thái, trường hợp lỗi) trước khi xây, để tránh lỗi phát sinh.
4. **Dùng cái có sẵn trước**: chức năng sẵn có của nền tảng, thư viện, dịch vụ đã tốt thì áp dụng ngay, tự viết chỉ khi không có. Phát triển thêm dần sau.
5. **Không làm ẩu, không làm tắt**, không bỏ bước, không xáo trộn cấu trúc dự án, không để dự án phình to khi làm lâu dài. Thêm thành phần phải có kế hoạch được duyệt.
6. **Không viết comment trong code.**
7. **Ghi lại yêu cầu và quyết định** vào `CLAUDE.md`, `docs/04-progress/PROGRESS.md`, `docs/90-decisions-pending.md` và tài liệu liên quan trong `docs/`.
8. Không dùng các mốc thời gian trong SRS/đề cương làm ràng buộc khi thảo luận.
9. **Số liệu thị trường phải có cả Việt Nam**, không chỉ số liệu thế giới hay Mỹ. Ghi rõ nguồn và năm; nếu không tìm được số liệu Việt Nam đáng tin thì nói rõ là không có, không suy diễn.
10. **Phân tích từ công cụ AI khác chỉ là tham khảo**, phải kiểm chứng nguồn trước khi ghi thành quyết định.

## Dữ liệu nhạy cảm
- Không đưa dữ liệu bệnh nhân thật, khóa API, mật khẩu vào repo hay tài liệu. Dùng dữ liệu giả lập.
- Mọi thiết kế dữ liệu y tế phải nêu cách phân quyền, mã hóa và nhật ký truy cập (xem `docs/06-compliance/`).

## Cấu trúc thư mục
Đã duyệt và dựng ngày 2026-12-12. Phase 1 đã khởi tạo mã cho `apps/web`, `apps/mobile`, `packages/shared`, `packages/config`, `supabase/`; Phase 2 thêm `supabase/functions/` và `tests/e2e`; Phase 4 thêm `scripts/` (kịch bản kiểm đặt lịch đồng thời); `services/ai` vẫn là khung rỗng:
- `apps/web`: Next.js, một app cho 4 vai trò qua route group `(patient)`, `(reception)`, `(doctor)`, `(admin)`.
- `apps/mobile`: React Native + Expo, app bệnh nhân.
- `packages/shared`: kiểu dữ liệu từ schema Supabase, schema kiểm tra dữ liệu, lớp truy cập dữ liệu gọi RPC. `packages/config`: cấu hình TS, lint.
- `supabase/`: `migrations/` (bảng, ràng buộc, hàm RPC, RLS), `functions/` (Edge Functions), `templates/` (mẫu thư của Auth), `tests/` (pgTAP), `seed.sql` (giả lập, chỉ nạp trên máy: mã ICD-10 tạm).
- `services/ai`: FastAPI (`prompts/`, `guardrails/`, `evals/`).
- `tests/e2e`, `scripts/`, `docs/`.
- Quy tắc phụ thuộc, đặt tên, cách thêm thành phần: `docs/02-architecture/repository-structure.md`. Đọc trước khi tạo hay di chuyển thư mục.
- Giao diện không chứa quy tắc nghiệp vụ và không truy vấn CSDL trực tiếp; `services/ai` không ghi thẳng vào bảng nghiệp vụ.
- `docs/`: `00-overview` tổng quan, `01-requirements` đặc tả, `02-architecture` kiến trúc và ADR, `03-plans` kế hoạch, `04-progress` tiến độ, `05-testing` kiểm thử, `06-compliance` pháp lý và dữ liệu nhạy cảm, `sources/originals/` tệp gốc docx/pdf do người dùng bỏ vào, `sources/` bản `.md` đã chuyển.
- Không tạo thư mục hay module ngoài cấu trúc trên khi chưa có kế hoạch được duyệt.

## Skill cấp dự án (`.claude/skills/`, nguồn và license ở `.claude/skills/SOURCES.md`)

| Dùng khi | Skill |
|---|---|
| Chuyển đặc tả PDF/DOCX/PPTX sang `.md` | `markitdown` |
| Chất vấn để làm rõ kế hoạch/thiết kế | `grill-me` (gọi `/grill-me`; nội dung nằm ở `grilling`) |
| Review code, thiết kế module, tìm chỗ cải thiện kiến trúc | `code-review` (cần git, xem mục Agent skills), `codebase-design`, `improve-codebase-architecture` |
| Đổi cấu hình issue tracker / domain docs cho các skill trên | `setup-matt-pocock-skills` |
| Mẫu EMR, PHI/HIPAA, hỗ trợ quyết định lâm sàng | `healthcare-emr-patterns`, `healthcare-phi-compliance`, `hipaa-compliance`, `healthcare-cdss-patterns` |
| Postgres, migration, rà soát bảo mật | `postgres-patterns`, `database-migrations`, `security-review` |
| Giao diện/UX | `ui-ux-pro-max` |
| Sơ đồ kiến trúc, ERD, sequence, state | `diagram-design` |
| Xây MCP server | `mcp-builder` |
| Viết prompt cho tính năng AI | `prompt-master` |
| Hỏi đáp, vẽ đồ thị tri thức từ codebase/tài liệu | `graphify` (cần `graphifyy` qua pip; không chạy trên dữ liệu bệnh nhân thật) |
| Trả lời thật ngắn gọn | `caveman` (gọi `/caveman`, tắt bằng "stop caveman") |
| React/Next.js (hiệu năng, cấu trúc component), React Native + Expo, rà giao diện web | `react-best-practices`, `composition-patterns`, `react-native-skills`, `web-design-guidelines` |
| Tìm skill mới | `find-skills` (mỗi skill tải về phải được người dùng duyệt) |

Skill cấp tài khoản vẫn áp dụng: `superpowers`, `supabase`, `engineering`, `design`, `figma`, Playwright, Context7.

## Agent skills

### Issue tracker

Markdown cục bộ trong `docs/03-plans/` (mỗi hạng mục một kế hoạch, coi như spec). Xem `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: `GLOSSARY.md` ở gốc dự án, ADR ở `docs/02-architecture/adr/`. Xem `docs/agents/domain.md`.

## Trạng thái đặc tả và stack
- **SRS đã chốt ở bản 2.0 (2026-12-12), hiện là 2.8 (2026-12-26, theo kế hoạch đợt việc nhỏ: lễ tân xem lịch theo ngày và gắn hồ sơ vãng lai, ghi chú triệu chứng chỉ đọc trong trang khám; người dùng duyệt 2026-12-26)** (`docs/sources/tai-lieu-dac-ta-yeu-cau-he-thong.md`, giữ nguyên vị trí), đề cương ở `docs/sources/de-cuong-kltn.md`. Mọi điểm rà soát trong `docs/01-requirements/srs-review-notes.md` đã giải quyết. Sửa SRS sau này phải qua kế hoạch được duyệt và ghi lịch sử phiên bản.
- **Tech stack đã chốt (2026-12-12, ADR-0001)**: Next.js (một app web cho 4 vai trò), React Native + Expo (app bệnh nhân), Supabase, Python + FastAPI (AI). Tất cả TypeScript trừ dịch vụ AI. Khảo sát ở `docs/02-architecture/tech-stack-review.md`.
- **Nơi đặt logic nghiệp vụ đã chốt (ADR-0002)**: nghiệp vụ lõi trên dữ liệu nằm trong hàm PostgreSQL (RPC) + ràng buộc toàn vẹn + RLS; tác vụ gọi ra ngoài (push, PDF, AI) ở tầng ứng dụng hoặc Edge Functions; không xử lý HTTP trong PL/pgSQL.
- Cấu trúc thư mục đã tái cấu trúc theo kế hoạch `docs/03-plans/2026-12-12-dieu-chinh-cau-truc-thu-muc.md` (xong 2026-12-12). 
- **AI (ADR-0003)**: Gemini API, `gemini-3.8-flash` (OCR, RAG), `gemini-3.5-flash-lite` (chuẩn hóa tên thuốc khi `pg_trgm` dưới ngưỡng, lý do phân luồng AI-02, diễn giải cảnh báo AI-04), embedding `gemini-embedding-001` 768 chiều (`RETRIEVAL_DOCUMENT`/`RETRIEVAL_QUERY`, chuẩn hóa độ dài 1). Phát triển và demo chỉ dùng Free Tier với dữ liệu giả lập; triển khai thật dùng gói trả phí.
- Luồng nghiệp vụ ở `docs/01-requirements/flows/`: luồng 1 (tài khoản, hồ sơ gia đình), luồng 2 (đặt lịch, hàng đợi), luồng 3 (khám, kê đơn), luồng 4 (OCR, nhắc thuốc), luồng 5 (kho tri thức, trợ lý RAG, phân luồng triệu chứng, thống kê) **đã chốt**. Thiết kế CSDL và RLS **đã chốt**: `docs/02-architecture/database-design.md` (17 bảng SRS + 15 bảng bổ sung).
- **Giai đoạn thiết kế tài liệu đã đóng (2026-12-12).** Bắt đầu viết mã chỉ theo kế hoạch đã duyệt.
- **Phase 1 (khởi tạo mã nguồn) đã xong, đã gộp vào `main` (2026-12-12)** (đã push, `origin/main` ở `9b70478` có cả Phase 1 và 2): npm workspaces (`apps/*`, `packages/*`), 3 migration (`identity_core`, `auth_hook_and_rls`, `profile_members`), cấu hình Supabase CLI là `supabase/config.jsonc` (CLI 3.6.0, không phải `config.toml`).
- **Phase 2 (dữ liệu sức khỏe tự khai, chia sẻ hồ sơ, đăng ký và đăng nhập web) đã xong, đã gộp vào `main` (2026-12-13)** (đã push), trừ việc nạp ICD-10 vì chờ tệp; đã qua kiểm tra cuối phase và rà soát toàn nhánh. Có 4 migration mới (`catalog`, `access_audit`, `profile_health`, `profile_share_links`), Edge Function `view-shared-profile`, kiểm thử Playwright. Việc chờ người dùng: `docs/90-decisions-pending.md` mục 7 và 13 đến 20.
- **Phase 3 (giao diện hồ sơ gia đình, dữ liệu sức khỏe, thành viên, liên kết chia sẻ) đã xong, đã gộp vào `main` (2026-12-13, pull request https://github.com/xuanphu1008/smart-clinic-ehr/pull/1).** Có 3 migration mới (`profile_member_rules`, `health_input_rules`, `shared_profile_ingredient_name`), trang đặt mật khẩu sau khi xác nhận email và quên mật khẩu, shadcn/ui (chép vào `apps/web/src/components/ui/`), `qrcode.react`, trang `/share`, `/privacy` phiên bản `2026-12.2`. Mục 15, 17, 19 của `docs/90-decisions-pending.md` đã làm xong; mục mới 21 đến 23 và điểm 18.6 đến 18.9 chờ người dùng.
- **Phase 4 (tầng dữ liệu đặt lịch hẹn) đã xong (2026-12-13), nằm thẳng trên `main` (không qua nhánh riêng), đã push (2026-12-24).** Chỉ tầng dữ liệu (CSDL + RPC), chưa có giao diện cho 4 vai trò, để ở Phase 5. Có 4 migration mới: `staff_accounts` (bảng `staff_invitations`, `invite_staff`/`revoke_staff_invitation`, `handle_new_user` gán vai trò nhân viên từ lời mời còn hạn), `doctors_directory` (`specialties` 8 dòng khởi tạo, `doctors`, bác sĩ chỉ sửa `bio` của mình), `appointments` (`doctor_schedules`, `doctor_schedule_exceptions`, `appointments`, `notification_outbox`, view `appointments_for_reception`, `is_treating_doctor`, trigger ghi outbox khi đổi trạng thái), `appointments_rpc` (toàn bộ RPC đặt lịch, máy trạng thái, quản trị ca làm việc; `get_profile_health` mở thêm cho bác sĩ đang điều trị). Có `scripts/concurrent-booking.mjs` (`npm run test:concurrency`) kiểm khóa theo slot dưới kết nối Postgres thật. Mục 7 và 20 của `docs/90-decisions-pending.md` đã chốt; mục 24 (`complete_appointment` chưa kiểm "bệnh án đã ký") đã xong ở Phase 6B: hàm này đã xóa.
- **Phase 5A (giao diện đặt lịch) đã xong (2026-12-23), nằm thẳng trên `main`** (câu "trên nhánh `feat/phase-5a-giao-dien-dat-lich`, chưa gộp vào `main`" trước đây đã lỗi thời — nhánh đó không còn, các commit nằm thẳng trên `main`, cùng loại lệch đã từng xảy ra với Phase 4). Migration `appointments_read` (view `doctors_directory`, trigger `appointments_guard_note` giới hạn `symptoms_note` 500 ký tự) và `appointments_doctor_account_guard` (chặn đặt lịch khi tài khoản bác sĩ bị khóa). `packages/shared` thêm `appointments.ts`. Web: cổng quản trị (`/admin/staff`, `/admin/doctors`, ca làm việc và ngày nghỉ theo bác sĩ) và cổng bệnh nhân (`/patient/appointments`, đặt lịch ba bước qua tham số truy vấn, phiếu khám có mã QR, hủy lịch). Lệch có chủ ý so với SRS: web cập nhật bằng tải lại định kỳ, không dùng Supabase Realtime (để ở phase di động, mục 25 của `docs/90-decisions-pending.md`).
- **Phase 5B (giao diện ngày khám) đã xong (2026-12-23), nằm thẳng trên `main`.** Migration `appointments_doctor_profile_read` (mở `family_profiles_select` thêm nhánh bác sĩ đang điều trị — phát hiện lúc thực thi kế hoạch rằng `is_treating_doctor()` có từ Phase 4 nhưng chưa được RLS dùng tới, nên bác sĩ đọc tên bệnh nhân qua `get_profile_health` được nhưng đọc thẳng `family_profiles` thì 0 dòng). `apps/web/src/components/refresh-every.tsx` (tải lại định kỳ 5 giây, dùng ở `/reception`, `/doctor`, `/reception/waiting-room`, bỏ qua lượt khi tab ẩn) và `components/booking-form.tsx` (chuyển từ thư mục của bệnh nhân, nay dùng chung cho cả đặt hộ của lễ tân). Web: cổng lễ tân (`/reception` bảng điều phối và check-in bằng mã 8 ký tự, `/reception/book` đặt hộ kèm tạo hồ sơ vãng lai, `/reception/waiting-room` màn hình phòng chờ không hiện tên bệnh nhân) và cổng bác sĩ (`/doctor` hàng đợi, gọi vào khám, chuyển xét nghiệm, gọi lại, hoàn tất). Không thêm migration nào khác ngoài trên.
- **Mobile làm trước web (quyết định 2026-12-23)**: làm trên nhánh `feat/mobile-so-tay`, đã gộp vào `main` (2026-12-24), đã push (2026-12-24). Kiểu "sổ tay khám bệnh" ban đầu đã được thay (2026-12-24) bằng ngôn ngữ thiết kế teal/mint, font Be Vietnam Pro (ADR-0004), rồi hệ thống giao diện với nút chính teal đậm và năm kiểu chữ (**ADR-0005, đọc trước khi sửa giao diện mobile**; kế hoạch `docs/03-plans/2026-12-24-lam-lai-giao-dien-app.md` xong và đã duyệt ngày 2026-12-24). Kế hoạch `docs/03-plans/2026-12-24-cai-dat-va-che-do-toi.md` xong Bước 0 đến 7 (đổi mật khẩu, quyền xem hồ sơ, khóa ứng dụng, nhắc lịch khám, yêu cầu xóa tài khoản kèm trang `/admin/account-requests`), đã duyệt cuối ngày 2026-12-24. Hoàn tất yêu cầu xóa chỉ khóa tài khoản, chưa xóa hay ẩn danh dữ liệu (mục 13). `apps/mobile` có đăng nhập, đăng ký, bốn tab (Trang chủ, Lịch khám, Sức khỏe chỉ xem, Gia đình), đặt lịch ba bước, phiếu khám có QR, hủy lịch; điều hướng bằng React Navigation. Chỉ gọi `fetchProfileHealth` khi tab Sức khỏe đang hiện, vì mỗi lần gọi ghi một dòng nhật ký truy cập. Phiếu khám trong ngày tải lại mỗi 5 giây, chưa dùng Realtime (mục 25). Kế hoạch: `docs/03-plans/2026-12-24-ngon-ngu-thiet-ke-va-app-benh-nhan.md`. Web đã theo cùng hệ thống, xem mục giao diện web bên dưới. Nhánh `feat/ui-polish` của web giữ nguyên, **không gộp**. Kiểm thêm `npm test -w @smart-clinic/mobile` và `cd apps/mobile && npx expo-doctor`; `npm run lint` không kiểm app di động.
- **Giao diện web theo hệ thống của app (2026-12-25)**: xong, đã gộp vào `main`, đã push (2026-12-25); kế hoạch `docs/03-plans/2026-12-24-dua-ngon-ngu-thiet-ke-sang-web.md`. **Đọc ADR-0006 trước khi sửa giao diện web**: màu và năm kiểu chữ khai báo ở `apps/web/src/app/globals.css`, phải khớp `apps/mobile/src/theme.ts` (`npm run check:theme`), không dùng lớp `dark:`, trang trong cổng dùng `PortalHeader`, `PortalMain`. Đặt lịch: chọn ngày, chọn giờ, xem lại rồi mới gửi.
- **Phase 6 (khám bệnh, kê đơn) đã xong**: kế hoạch `docs/03-plans/2026-12-24-phase-6-kham-benh-ke-don.md`. 6A (tầng dữ liệu) xong, đã gộp vào `main`, đã push (2026-12-25). 6B (màn hình bác sĩ) xong, đã gộp vào `main`, đã push (2026-12-26) (trang khám `/doctor/encounters/[appointmentId]`: dị ứng, tóm tắt hồ sơ, sinh hiệu, chẩn đoán, xét nghiệm kèm tệp, đơn thuốc và cảnh báo an toàn thuốc, ký, bỏ về, thay, hủy và kê đơn trong 24 giờ sau ký), 6C (đầu ra cho bệnh nhân) đã duyệt kế hoạch `docs/03-plans/2026-12-26-phase-6c-dau-ra-cho-benh-nhan.md` (2026-12-26), xong, đã gộp vào `main`, đã push (2026-12-26): kết quả khám và thuốc đang dùng cho bệnh nhân trên web và app, đơn thuốc PDF (chỉ web), trang công khai `/verify`, Edge Function `verify-prescription`. Trường bệnh nhân xem được nằm ở `private.build_visit_detail`; trường chỉ dành cho bác sĩ thêm ở `get_encounter`. Câu chữ về liều, chỉ số, sinh hiệu dùng chung ở `packages/shared/src/visit-text.ts`. PDF cần `SITE_URL`, app cần `EXPO_PUBLIC_WEB_URL`. Mục 37 đến 41 và điểm 18.11 của `docs/90-decisions-pending.md` chờ người dùng. Ký (`sign_encounter`) là đường hoàn tất ca duy nhất. Biểu mẫu mới trong trang khám phải báo phần chưa lưu qua `useReportUnsaved` (cũng là căn cứ để hỏi trước khi rời trang) và bọc action bằng `keepOnFailure`. Trang khám không tự tải lại. Bảng lâm sàng không cấp quyền trực tiếp, chỉ đọc và ghi qua hàm. Ký hoặc thay đơn có cảnh báo `HIGH` phải gửi lý do và `high_signature` của lần kiểm mới nhất. Trong hàm CSDL, so vai trò bằng `is distinct from`, không dùng `<>` (vai trò null khi tài khoản bị khóa).
- **Phase 7 (nhắc uống thuốc) đã xong, đã duyệt, đã gộp vào `main`, đã push (2026-12-26)**: kế hoạch `docs/03-plans/2026-12-26-phase-7-nhac-uong-thuoc.md`. Liều thuốc chỉ đọc và ghi qua `get_reminder_schedule`, `get_medication_day`, `confirm_medication`, `get_adherence`; quản trị viên không được đọc liều, kể cả qua `notification_outbox`. Mọi nơi mở tệp xét nghiệm phải gọi `openLabFile` (`open_lab_file` ghi nhật ký rồi Storage mới cho đọc). Nhắc trên app là thông báo cục bộ (`src/settings/notifications.ts`), câu trả lời lúc mất mạng nằm ở `src/doses/answerQueue.ts`, gắn với tài khoản. Nút trên thông báo phải thử bằng bản dựng riêng, Expo Go tự dừng khi bấm. Thay một hàm CSDL bằng `create or replace` thì chép từ bản mới nhất của hàm đó, không từ bản đầu.
- **Đợt việc nhỏ (mục 43, 44, 45 và UC-09) đã xong trên nhánh `feat/dot-viec-nho` (2026-12-26), chưa gộp vào `main`**: kế hoạch `docs/03-plans/2026-12-26-dot-viec-nho.md`. Bác sĩ đọc lịch hẹn qua view `appointments_for_doctor`, không đọc thẳng bảng; `symptoms_note` chỉ ra ngoài qua `get_encounter` (người bệnh vẫn đọc ở phiếu khám). Ca làm việc tắt bằng `deactivate_doctor_schedule`, không bật lại. Gắn và gỡ hồ sơ vãng lai chỉ qua `link_walk_in_profile`, `unlink_walk_in_profile` (gỡ trong 24 giờ, trả lại thông tin gốc ở `original_details`). Thêm bảng dữ liệu theo hồ sơ thì phải thêm vào phần kiểm "hồ sơ còn trống" của `link_walk_in_profile` (test `35` báo khi thiếu) và gắn trigger `private.require_live_profile`.
- **Chạy kiểm tra** (cần Docker và `npm run db:start`; chi tiết ở `docs/05-testing/README.md`): `npm ci`, `npm run lint`, `npm run typecheck`, `npm run check:theme`, `npm run check:functions`, `npm run build -w @smart-clinic/web`, `npm run db:reset && npm run db:test`, `npm run test:concurrency`, `npm run db:reset && npm run test:e2e`, `cd apps/mobile && npx expo-doctor`. Đã chạy `test:e2e` thì phải `db:reset` trước khi `db:test`.
- Danh mục: ICD-10 theo phụ lục Thông tư 06/2026/TT-BYT (cờ `allow_primary_diagnosis`), chưa nạp vì chờ tệp của người dùng; thuốc tự xây khoảng 100 thuốc; tương tác từ DDInter (CC BY-NC-SA 4.0).
- Thông báo đẩy: `notification_outbox` + `pg_cron` + `pg_net`, xác thực bằng `cron_secret` riêng trong Vault qua header `x-cron-secret`, không dùng khóa quản trị (ADR-0002 phần bổ sung).
- Căn cứ pháp lý: Luật KBCB 2023 Điều 69, Thông tư 13/2025/TT-BYT, Luật 91/2025/QH15, Nghị định 356/2025/NĐ-CP (không dùng Nghị định 13/2023 đã hết hiệu lực). Xem `docs/06-compliance/`.

## Nhắc người dùng (dành cho Claude)
**Khi tech stack được chốt, hãy nhắc người dùng**: xem `docs/90-decisions-pending.md` để cài các skill đang chờ, chỉnh cấu trúc thư mục theo stack, ghi ADR, rồi cập nhật SRS.
