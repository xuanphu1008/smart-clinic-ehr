# Quyết định đang chờ

Cập nhật lần cuối: 2026-12-12.

| # | Quyết định | Trạng thái | Việc phải làm khi chốt |
|---|---|---|---|
| 1 | **Tech stack** (frontend, di động, backend) | Chờ người dùng đưa tài liệu đặc tả, rồi cùng quyết | Nhắc người dùng. Cài skill `vercel-labs/agent-skills` phù hợp (`react-best-practices`, `composition-patterns`, `web-design-guidelines`, thêm `react-native-skills` nếu dùng React Native). Tạo `src/` theo stack. Ghi ADR. |
| 2 | Cài ponytail và context-mode (plugin có hook, người dùng tự chạy lệnh) | Người dùng đã chọn cài. Chờ người dùng chạy lệnh và báo lại | ponytail (Node trong PATH; gửi **hai prompt riêng**): `/plugin marketplace add DietrichGebert/ponytail` rồi `/plugin install ponytail@ponytail`. context-mode (Node ≥ 24.15; Windows cần Git Bash; license ELv2): `claude plugin marketplace add mksglu/context-mode` rồi `claude plugin install context-mode@context-mode`; kiểm tra bằng `/ctx-doctor`. Cả hai chạy hook trên máy người dùng. Cân nhắc ponytail (ưu tiên ít code) với yêu cầu test dày của code y tế. |
| 2b | Chép bản sửa skill từ `_skills-update/` vào `.claude/skills/` | Chờ người dùng chạy lệnh | Xem `_skills-update/README.md`. Công cụ từ xa không ghi được vào `.claude`. Chép xong thì xóa `_skills-update/` và dòng này. |
| 3 | Đẩy repo lên GitHub (git cục bộ đã có, nhánh `main`) | Chưa quyết | Hỏi người dùng trước khi tạo repo hoặc push. Issue tracker đã cấu hình tạm là Markdown trong `docs/03-plans/`; khi có GitHub thì chạy `/setup-matt-pocock-skills` để chuyển sang GitHub Issues. |

## Đã chốt
- 2026-12-12: dùng git cho dự án, nhánh chính `main`, có `.gitignore` chặn khóa bí mật và dữ liệu bệnh nhân thật.
- 2026-12-12: skill đã chuyển vào `.claude/skills/` (bỏ `_skills-staging/`). Đã soạn bản sửa `grill-me` (thêm `grilling`), cấu hình issue tracker cho `code-review`, sửa `hipaa-compliance` và đường dẫn ADR trong `improve-codebase-architecture`. Chi tiết ở `.claude/skills/SOURCES.md`.
