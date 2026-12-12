# Tiến độ

## Tổng quan
| Hạng mục | Trạng thái | Kế hoạch | Ghi chú |
|---|---|---|---|
| Khung tài liệu, `CLAUDE.md` | Xong (2026-12-12) | n/a | |
| Skill cấp dự án | Xong (2026-12-12), bản sửa đã nằm trong `.claude/skills/` | n/a | `.claude/skills/SOURCES.md` |
| ponytail, context-mode | Chờ người dùng tự cài bằng `/plugin` | n/a | `../90-decisions-pending.md` |
| Git cục bộ (nhánh `main`, `.gitignore`) | Xong (2026-12-12) | n/a | Chưa có GitHub, xem `../90-decisions-pending.md` |
| Khung thư mục theo thành phần (`apps/`, `backend/modules/`...) | Xong (2026-12-12), mới là khung rỗng | n/a | `../02-architecture/repository-structure.md`; module là giả định, chỉnh khi có đặc tả |
| Đặc tả yêu cầu | Đã nhận SRS v1.0 và đề cương (2026-12-12), đang rà soát, chưa chốt | | `../01-requirements/srs-review-notes.md` |
| Chốt tech stack | Xong (2026-12-12): Next.js, React Native + Expo, Supabase, FastAPI | n/a | `../02-architecture/adr/0001-tech-stack.md` |
| Nơi đặt logic nghiệp vụ | Xong (2026-12-12) | n/a | `../02-architecture/adr/0002-business-logic-placement.md` |
| Skill vercel-labs (4 skill) | Xong (2026-12-12), đã nằm trong `.claude/skills/` | n/a | `.claude/skills/SOURCES.md` |
| Chỉnh cấu trúc thư mục | Xong (2026-12-12) | `../03-plans/2026-12-12-dieu-chinh-cau-truc-thu-muc.md` | `../02-architecture/repository-structure.md` |
| Phân tích luồng nghiệp vụ | Chưa bắt đầu, làm sau khi chốt stack | | |

## Nhật ký
- **2026-12-12**: soạn skill cấp dự án (đặt tạm ở `_skills-staging/` vì không ghi được vào `.claude`), dựng khung `docs/` và `CLAUDE.md`.
- **2026-12-12**: người dùng đã chuyển skill vào `.claude/skills/`. Kiểm tra 17 skill, sửa: thêm `grilling` (để `grill-me` chạy được) và `setup-matt-pocock-skills` từ mattpocock/skills @ 26fa27ad6814; cấu hình issue tracker Markdown trong `docs/agents/`; bỏ tham chiếu agent `healthcare-reviewer` chưa cài trong `hipaa-compliance`; sửa đường dẫn ADR trong `improve-codebase-architecture`.
- **2026-12-12**: khởi tạo git (nhánh `main`), thêm `.gitignore`, quét khóa bí mật, tạo commit đầu tiên. Skill `code-review` đã có lịch sử để lấy diff.
- **2026-12-12**: chép bản sửa skill vào `.claude/skills/` (đối chiếu hash khớp), xóa `_skills-update/`.

- **2026-12-12**: dựng khung thư mục theo thành phần (80 tệp README/.gitkeep), viết `repository-structure.md`, tạo `docs/sources/originals/` cho tệp gốc docx/pdf.
- **2026-12-12**: thêm skill `graphify`, `caveman` (kèm `ultracave`, `megacave`). `playwright-cli` đã có ở cấp người dùng nên không cài trùng.
- **2026-12-12**: chuyển SRS (`.txt`) và đề cương (`.docx`) sang `.md` trong `docs/sources/`. Ghi nguyên tắc làm việc của người dùng vào `CLAUDE.md`. Rà SRS, khảo sát thị trường cho tech stack.
- **2026-12-12**: thêm nguyên tắc 9 (số liệu Việt Nam) và 10 (kiểm chứng phân tích từ AI khác). Kiểm chứng ba rủi ro Expo do Gemini nêu. **Chốt stack phương án B**, ghi ADR-0001.
- **2026-12-12**: đánh giá 4 skill vercel-labs @ 18e8440f8e9e (MIT, chỉ Markdown), đặt ở `_skills-staging/`. Ghi ADR-0002. SRS lên 1.1: sửa mục 2.2, mục 7, các chỗ nhắc Flutter. Viết kế hoạch chỉnh cấu trúc thư mục.
- **2026-12-12**: người dùng duyệt kế hoạch cấu trúc thư mục. Xóa khung cũ (80 tệp README/.gitkeep, còn trong commit `df0cf02`), dựng cấu trúc mới (19 tệp): `apps/web` (route group 4 vai trò), `apps/mobile`, `packages/shared`, `packages/config`, `supabase/`, `services/ai`, `tests/e2e`. Viết lại `repository-structure.md`. SRS lên 1.2: mục 2, 3, 5, 8, AI-04, API 6.3 đồng bộ ADR-0002.

## Việc kế tiếp
1. Xử lý các điểm còn mở trong `../01-requirements/srs-review-notes.md` (3, 4, 8, 9, 10, 11), chốt SRS.
2. Phân tích chi tiết từng luồng nghiệp vụ.
3. Viết kế hoạch khởi tạo dự án (Next.js, Expo, `supabase init`, FastAPI, trình quản lý gói). Chỉ code sau khi mọi thứ trên đã chốt.
4. Việc phụ: ponytail, context-mode, GitHub (xem `../90-decisions-pending.md`).

## Vướng mắc
- Chưa có.
