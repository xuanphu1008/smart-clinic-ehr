# Smart Clinic & EHR

Hệ thống đặt khám thông minh và quản lý hồ sơ sức khỏe điện tử (EHR) đa nền tảng, tích hợp AI. Đồ án của Nguyễn Xuân Phú.

## Quy trình bắt buộc

1. **Lập kế hoạch trước khi code.** Việc nào lớn hơn một sửa nhỏ: làm rõ yêu cầu (skill `superpowers:brainstorming`, `grill-me` khi cần), rồi viết kế hoạch vào `docs/03-plans/` theo `_TEMPLATE-plan.md`. Chỉ code sau khi người dùng đồng ý kế hoạch.
2. **Cập nhật tiến độ vào `docs/04-progress/PROGRESS.md`** sau mỗi đơn vị công việc xong (việc đã làm, việc kế tiếp, vướng mắc).
3. **Ghi quyết định kiến trúc** thành ADR trong `docs/02-architecture/adr/` (mẫu `0000-template.md`).
4. **Việc chưa chốt** ghi ở `docs/90-decisions-pending.md`. Không tự quyết thay người dùng.
5. Xác nhận bằng chạy kiểm tra thật trước khi nói "xong" (`superpowers:verification-before-completion`).

## Dữ liệu nhạy cảm
- Không đưa dữ liệu bệnh nhân thật, khóa API, mật khẩu vào repo hay tài liệu. Dùng dữ liệu giả lập.
- Mọi thiết kế dữ liệu y tế phải nêu cách phân quyền, mã hóa và nhật ký truy cập (xem `docs/06-compliance/`).

## Cấu trúc thư mục
- `apps/` (patient-web, patient-mobile, staff-portal, admin-console), `backend/` (gateway, shared, `modules/`: identity-access, patient, provider-directory, scheduling, ehr, notification, audit), `packages/`, `contracts/`, `db/`, `ai/`, `infra/`, `scripts/`, `tests/`. Hiện chỉ là khung rỗng kèm README, **chưa có mã**: chờ chốt tech stack.
- Quy tắc phụ thuộc, đặt tên, cách thêm thành phần: `docs/02-architecture/repository-structure.md`. Đọc trước khi tạo hay di chuyển thư mục.
- Mỗi module backend có `api/ domain/ application/ infrastructure/ tests/`. Module không đọc bảng hay import nội bộ của module khác.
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

## Nhắc người dùng (dành cho Claude)
Người dùng sẽ đưa tài liệu đặc tả và chốt tech stack sau. **Khi tech stack được chốt, hoặc khi người dùng đưa đặc tả, hãy nhắc họ**: xem `docs/90-decisions-pending.md` để cài các skill đang chờ và tạo `src/`.
