# Tiến độ

## Tổng quan
| Hạng mục | Trạng thái | Kế hoạch | Ghi chú |
|---|---|---|---|
| Khung tài liệu, `CLAUDE.md` | Xong (2026-12-12) | n/a | |
| Skill cấp dự án | Xong (2026-12-12), bản sửa đã nằm trong `.claude/skills/` | n/a | `.claude/skills/SOURCES.md` |
| ponytail, context-mode | Chờ người dùng tự cài bằng `/plugin` | n/a | `../90-decisions-pending.md` |
| Git cục bộ (nhánh `main`, `.gitignore`) | Xong (2026-12-12) | n/a | Chưa có GitHub, xem `../90-decisions-pending.md` |
| Khung thư mục theo thành phần (`apps/`, `backend/modules/`...) | Xong (2026-12-12), mới là khung rỗng | n/a | `../02-architecture/repository-structure.md`; module là giả định, chỉnh khi có đặc tả |
| Đặc tả yêu cầu | Chờ người dùng cung cấp | | |
| Chốt tech stack | Chờ | | `../90-decisions-pending.md` |

## Nhật ký
- **2026-12-12**: soạn skill cấp dự án (đặt tạm ở `_skills-staging/` vì không ghi được vào `.claude`), dựng khung `docs/` và `CLAUDE.md`.
- **2026-12-12**: người dùng đã chuyển skill vào `.claude/skills/`. Kiểm tra 17 skill, sửa: thêm `grilling` (để `grill-me` chạy được) và `setup-matt-pocock-skills` từ mattpocock/skills @ 26fa27ad6814; cấu hình issue tracker Markdown trong `docs/agents/`; bỏ tham chiếu agent `healthcare-reviewer` chưa cài trong `hipaa-compliance`; sửa đường dẫn ADR trong `improve-codebase-architecture`.
- **2026-12-12**: khởi tạo git (nhánh `main`), thêm `.gitignore`, quét khóa bí mật, tạo commit đầu tiên. Skill `code-review` đã có lịch sử để lấy diff.
- **2026-12-12**: chép bản sửa skill vào `.claude/skills/` (đối chiếu hash khớp), xóa `_skills-update/`.

- **2026-12-12**: dựng khung thư mục theo thành phần (80 tệp README/.gitkeep), viết `repository-structure.md`, tạo `docs/sources/originals/` cho tệp gốc docx/pdf.
- **2026-12-12**: thêm skill `graphify`, `caveman` (kèm `ultracave`, `megacave`). `playwright-cli` đã có ở cấp người dùng nên không cài trùng.

## Việc kế tiếp
1. Người dùng cài ponytail, context-mode và quyết định có đẩy repo lên GitHub không (xem `../90-decisions-pending.md`).
2. Người dùng đưa tài liệu đặc tả.
3. Chốt tech stack, rồi cài các skill đang chờ.

## Vướng mắc
- Chưa có.
