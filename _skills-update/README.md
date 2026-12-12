# Bản sửa skill, chờ chép vào .claude\skills

Công cụ từ xa của Claude không được ghi vào `.claude`, nên bản sửa đặt tạm ở đây (2026-12-12). Gồm:

- `grilling/` (mới): skill mà `grill-me` gọi sang. Thiếu nó thì `/grill-me` không chạy được.
- `setup-matt-pocock-skills/` (mới): cấu hình issue tracker cho `code-review`. Cấu hình đã ghi sẵn ở `docs/agents/`, chỉ cần chạy lại khi muốn đổi sang GitHub Issues.
- `hipaa-compliance/SKILL.md` (sửa): bỏ tham chiếu agent `healthcare-reviewer` và skill `healthcare-eval-harness` không được cài.
- `improve-codebase-architecture/SKILL.md` (sửa): ADR ở `docs/02-architecture/adr/`.
- `SOURCES.md`, `README.md` (sửa): ghi nguồn và các chỗ đã sửa.

Nguồn `grilling` và `setup-matt-pocock-skills`: github.com/mattpocock/skills @ 26fa27ad68141638ee4bc87a99b37dbca79a13da (MIT), chép nguyên văn.

## Cách chép

Mở PowerShell tại `D:\smart-clinic-ehr` rồi chạy:

```powershell
robocopy .\_skills-update .\.claude\skills /E /XF README.md README-skills.md
Copy-Item .\_skills-update\README-skills.md .\.claude\skills\README.md -Force
Remove-Item -Recurse -Force .\_skills-update
```

`robocopy` ghi đè các file trùng tên và giữ nguyên các skill khác. Mã thoát 1 hoặc 3 của robocopy nghĩa là đã chép thành công.

Kiểm tra: mở phiên Claude Code mới trong thư mục dự án, chạy `/skills` và tìm `grilling`, `setup-matt-pocock-skills`. Xong thì xóa dòng 2b trong `docs/90-decisions-pending.md` (hoặc nhờ Claude).
