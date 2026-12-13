# Smart Clinic & EHR

Hệ thống đặt khám thông minh và quản lý hồ sơ sức khỏe điện tử (EHR) đa nền tảng, tích hợp AI. Đồ án của Nguyễn Xuân Phú.

## Quy trình bắt buộc

1. **Lập kế hoạch trước khi code.** Việc nào lớn hơn một sửa nhỏ: làm rõ yêu cầu (skill `superpowers:brainstorming`, `grill-me` khi cần), rồi viết kế hoạch vào `docs/03-plans/` theo `_TEMPLATE-plan.md`. Chỉ code sau khi người dùng đồng ý kế hoạch.
2. **Cập nhật tiến độ vào `docs/04-progress/PROGRESS.md`** sau mỗi đơn vị công việc xong (việc đã làm, việc kế tiếp, vướng mắc).
3. **Ghi quyết định kiến trúc** thành ADR trong `docs/02-architecture/adr/` (mẫu `0000-template.md`).
4. **Việc chưa chốt** ghi ở `docs/90-decisions-pending.md`. Không tự quyết thay người dùng.
5. Xác nhận bằng chạy kiểm tra thật trước khi nói "xong" (`superpowers:verification-before-completion`).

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
Đã duyệt và dựng ngày 2026-12-12. Phase 1 đã khởi tạo mã cho `apps/web`, `apps/mobile`, `packages/shared`, `packages/config`, `supabase/`; Phase 2 thêm `supabase/functions/` và `tests/e2e`; `services/ai`, `scripts/` vẫn là khung rỗng:
- `apps/web`: Next.js, một app cho 4 vai trò qua route group `(patient)`, `(reception)`, `(doctor)`, `(admin)`.
- `apps/mobile`: React Native + Expo, app bệnh nhân.
- `packages/shared`: kiểu dữ liệu từ schema Supabase, schema kiểm tra dữ liệu, lớp truy cập dữ liệu gọi RPC. `packages/config`: cấu hình TS, lint.
- `supabase/`: `migrations/` (bảng, ràng buộc, hàm RPC, RLS), `functions/` (Edge Functions), `templates/` (mẫu thư của Auth), `tests/` (pgTAP), `seed.sql` (giả lập, chưa tạo, thuộc phase sau).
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
- **SRS đã chốt ở bản 2.0 (2026-12-12), hiện là 2.2 (2026-12-13, theo kế hoạch Phase 3: FR-01.1 chỉ còn đăng ký bằng email)** (`docs/sources/tai-lieu-dac-ta-yeu-cau-he-thong.md`, giữ nguyên vị trí), đề cương ở `docs/sources/de-cuong-kltn.md`. Mọi điểm rà soát trong `docs/01-requirements/srs-review-notes.md` đã giải quyết. Sửa SRS sau này phải qua kế hoạch được duyệt và ghi lịch sử phiên bản.
- **Tech stack đã chốt (2026-12-12, ADR-0001)**: Next.js (một app web cho 4 vai trò), React Native + Expo (app bệnh nhân), Supabase, Python + FastAPI (AI). Tất cả TypeScript trừ dịch vụ AI. Khảo sát ở `docs/02-architecture/tech-stack-review.md`.
- **Nơi đặt logic nghiệp vụ đã chốt (ADR-0002)**: nghiệp vụ lõi trên dữ liệu nằm trong hàm PostgreSQL (RPC) + ràng buộc toàn vẹn + RLS; tác vụ gọi ra ngoài (push, PDF, AI) ở tầng ứng dụng hoặc Edge Functions; không xử lý HTTP trong PL/pgSQL.
- Cấu trúc thư mục đã tái cấu trúc theo kế hoạch `docs/03-plans/2026-12-12-dieu-chinh-cau-truc-thu-muc.md` (xong 2026-12-12). 
- **AI (ADR-0003)**: Gemini API, `gemini-3.8-flash` (OCR, RAG), `gemini-3.5-flash-lite` (chuẩn hóa tên thuốc khi `pg_trgm` dưới ngưỡng, lý do phân luồng AI-02, diễn giải cảnh báo AI-04), embedding `gemini-embedding-001` 768 chiều (`RETRIEVAL_DOCUMENT`/`RETRIEVAL_QUERY`, chuẩn hóa độ dài 1). Phát triển và demo chỉ dùng Free Tier với dữ liệu giả lập; triển khai thật dùng gói trả phí.
- Luồng nghiệp vụ ở `docs/01-requirements/flows/`: luồng 1 (tài khoản, hồ sơ gia đình), luồng 2 (đặt lịch, hàng đợi), luồng 3 (khám, kê đơn), luồng 4 (OCR, nhắc thuốc), luồng 5 (kho tri thức, trợ lý RAG, phân luồng triệu chứng, thống kê) **đã chốt**. Thiết kế CSDL và RLS **đã chốt**: `docs/02-architecture/database-design.md` (17 bảng SRS + 13 bảng bổ sung).
- **Giai đoạn thiết kế tài liệu đã đóng (2026-12-12).** Bắt đầu viết mã chỉ theo kế hoạch đã duyệt.
- **Phase 1 (khởi tạo mã nguồn) đã xong, đã gộp vào `main` (2026-12-12)** (đã push, `origin/main` ở `9b70478` có cả Phase 1 và 2): npm workspaces (`apps/*`, `packages/*`), 3 migration (`identity_core`, `auth_hook_and_rls`, `profile_members`), cấu hình Supabase CLI là `supabase/config.jsonc` (CLI 3.6.0, không phải `config.toml`).
- **Phase 2 (dữ liệu sức khỏe tự khai, chia sẻ hồ sơ, đăng ký và đăng nhập web) đã xong, đã gộp vào `main` (2026-12-13)** (đã push), trừ việc nạp ICD-10 vì chờ tệp; đã qua kiểm tra cuối phase và rà soát toàn nhánh. Có 4 migration mới (`catalog`, `access_audit`, `profile_health`, `profile_share_links`), Edge Function `view-shared-profile`, kiểm thử Playwright. Việc chờ người dùng: `docs/90-decisions-pending.md` mục 7 và 13 đến 20.
- **Phase 3 (giao diện hồ sơ gia đình, dữ liệu sức khỏe, thành viên, liên kết chia sẻ) đã xong trên nhánh `feat/phase-3-giao-dien-ho-so-suc-khoe` (2026-12-13), CHƯA gộp vào `main`; pull request https://github.com/xuanphu1008/smart-clinic-ehr/pull/1 đang mở.** Chờ người dùng quyết định gộp. Có 3 migration mới (`profile_member_rules`, `health_input_rules`, `shared_profile_ingredient_name`), trang đặt mật khẩu sau khi xác nhận email và quên mật khẩu, shadcn/ui (chép vào `apps/web/src/components/ui/`), `qrcode.react`, trang `/share`, `/privacy` phiên bản `2026-12.2`. Mục 15, 17, 19 của `docs/90-decisions-pending.md` đã làm xong; mục mới 21 đến 23 và điểm 18.6 đến 18.9 chờ người dùng.
- **Chạy kiểm tra** (cần Docker và `npm run db:start`; chi tiết ở `docs/05-testing/README.md`): `npm ci`, `npm run lint`, `npm run typecheck`, `npm run check:functions`, `npm run build -w @smart-clinic/web`, `npm run db:reset && npm run db:test`, `npm run test:e2e`, `cd apps/mobile && npx expo-doctor`. Đã chạy `test:e2e` thì phải `db:reset` trước khi `db:test`.
- Danh mục: ICD-10 theo phụ lục Thông tư 06/2026/TT-BYT (cờ `allow_primary_diagnosis`), chưa nạp vì chờ tệp của người dùng; thuốc tự xây khoảng 100 thuốc; tương tác từ DDInter (CC BY-NC-SA 4.0).
- Thông báo đẩy: `notification_outbox` + `pg_cron` + `pg_net`, xác thực bằng `cron_secret` riêng trong Vault qua header `x-cron-secret`, không dùng khóa quản trị (ADR-0002 phần bổ sung).
- Căn cứ pháp lý: Luật KBCB 2023 Điều 69, Thông tư 13/2025/TT-BYT, Luật 91/2025/QH15, Nghị định 356/2025/NĐ-CP (không dùng Nghị định 13/2023 đã hết hiệu lực). Xem `docs/06-compliance/`.

## Nhắc người dùng (dành cho Claude)
**Khi tech stack được chốt, hãy nhắc người dùng**: xem `docs/90-decisions-pending.md` để cài các skill đang chờ, chỉnh cấu trúc thư mục theo stack, ghi ADR, rồi cập nhật SRS.
