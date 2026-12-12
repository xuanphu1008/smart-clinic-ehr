# Nguồn gốc các skill cấp dự án

Ngày lấy: 2026-12-12. Mỗi skill được chép nguyên từ repo gốc (đọc README, frontmatter và soát các hook/script trước khi chép; chưa audit từng dòng mã). Muốn cập nhật: so sánh với commit ghi dưới đây rồi chép lại.

| Skill (thư mục) | Nguồn @ commit | License | Ghi chú |
|---|---|---|---|
| prompt-master | nidhinjs/prompt-master @ b9f82f6173b9 | MIT | Nguyên bản. |
| diagram-design | cathrynlavery/diagram-design @ 65ed6104138f (`skills/diagram-design`) | MIT | **Đã lược**: giữ SKILL.md, references, scripts, 8 file template/icon và ví dụ bản chuẩn của 21 loại sơ đồ hay dùng (kiến trúc, ER, sequence, flowchart, state, swimlane, deployment…). Bỏ khoảng 200 file ví dụ biến thể. Có `scripts/report_issue.py` (có thể tạo issue GitHub, chỉ chạy khi người dùng cho phép) và `scripts/mcp_server.py` (chưa bật). |
| mcp-builder | anthropics/skills @ c82f95bc9d46 (`skills/mcp-builder`) | Apache-2.0 (`LICENSE.txt` trong thư mục) | Nguyên bản. |
| find-skills | vercel-labs/skills @ d6a9216cb6f7 (`skills/find-skills`) | MIT | Dùng `npx skills` (cần Node). Mọi skill tải về phải được xem xét trước khi cài. |
| grill-me, grilling, code-review, codebase-design, improve-codebase-architecture, setup-matt-pocock-skills | mattpocock/skills @ 26fa27ad6814 | MIT | `grilling` và `setup-matt-pocock-skills` thêm ngày 2026-12-12 (`grill-me` chỉ gọi sang `grilling`). Issue tracker đã cấu hình ở `docs/agents/`. **Sửa so với gốc**: `improve-codebase-architecture` đổi `docs/adr/` thành `docs/02-architecture/adr/`. |
| healthcare-emr-patterns, healthcare-phi-compliance, hipaa-compliance, healthcare-cdss-patterns, postgres-patterns, security-review, database-migrations | affaan-m/everything-claude-code @ 4adeee6732a1 (commit 2026-11-19) | MIT | Chỉ chọn 7 trong hơn 1.000 skill. Là mẫu tham khảo (nhiều ví dụ theo HIPAA/Mỹ), không thay thế yêu cầu pháp lý của Việt Nam. **Sửa so với gốc**: `hipaa-compliance` bỏ tham chiếu agent `healthcare-reviewer` và skill `healthcare-eval-harness` (không cài), thay bằng bước tự rà theo `healthcare-emr-patterns`/`healthcare-cdss-patterns` rồi hỏi người dùng. |
| ui-ux-pro-max | nextlevelbuilder/ui-ux-pro-max-skill @ 24355cfcc529 (`.claude/skills/ui-ux-pro-max`) | MIT | Đã bỏ `scripts/tests`. Tham số `--stack` chọn khi chạy nên không phụ thuộc lúc cài. |
| markitdown | Tự soạn SKILL.md; công cụ gốc microsoft/markitdown | MIT (công cụ gốc) | Cần `pip install "markitdown[all]"` trên máy. |

Bản sao license: `_licenses/`.

## Chưa cài (đang chờ quyết định hoặc không cài)
- superpowers: đã bật ở cấp tài khoản, không cài trùng.
- ponytail, context-mode: là plugin có hook, người dùng tự cài bằng lệnh `/plugin` (xem `docs/90-decisions-pending.md`). Không nằm trong thư mục này.
- vercel-labs/agent-skills (React, composition, web-design): chờ chốt tech stack.
- sickn33/agentic-awesome-skills: không cài (11.000+ skill, trùng với mattpocock/ECC).
