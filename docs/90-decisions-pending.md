# Quyết định đang chờ

Cập nhật lần cuối: 2026-12-12.

| # | Quyết định | Trạng thái | Việc phải làm khi chốt |
|---|---|---|---|
| 2 | **Chốt SRS** | Chờ chốt stack và sửa các điểm trong `01-requirements/srs-review-notes.md` | Cập nhật SRS, tăng phiên bản, chuyển bản chốt vào `01-requirements/` |
| 3 | **Phân tích luồng nghiệp vụ** | Chưa bắt đầu | Mô tả từng luồng (bước, vai trò, trạng thái, lỗi) trong `01-requirements/` trước khi thiết kế chi tiết |
| 5 | Cài ponytail và context-mode (plugin có hook, người dùng tự chạy lệnh) | Người dùng đã chọn cài. Chờ người dùng chạy lệnh và báo lại | ponytail (Node trong PATH; gửi **hai prompt riêng**): `/plugin marketplace add DietrichGebert/ponytail` rồi `/plugin install ponytail@ponytail`. context-mode (Node ≥ 24.15; Windows cần Git Bash; license ELv2): `claude plugin marketplace add mksglu/context-mode` rồi `claude plugin install context-mode@context-mode`; kiểm tra bằng `/ctx-doctor`. Cả hai chạy hook trên máy người dùng. Cân nhắc ponytail (ưu tiên ít code) với yêu cầu test dày của code y tế. |
| 6 | Đẩy repo lên GitHub (git cục bộ đã có, nhánh `main`) | Chưa quyết | Hỏi người dùng trước khi tạo repo hoặc push. Issue tracker đã cấu hình tạm là Markdown trong `docs/03-plans/`; khi có GitHub thì chạy `/setup-matt-pocock-skills` để chuyển sang GitHub Issues. |

## Đã chốt
- 2026-12-12: **cấu trúc thư mục** theo kế hoạch đã duyệt: một app `apps/web` với route group `(patient)`, `(reception)`, `(doctor)`, `(admin)`; `apps/mobile`; `packages/shared`, `packages/config`; `supabase/`; `services/ai`; `tests/e2e`. Đã xóa khung cũ.
- 2026-12-12: bệnh nhân dùng cả app di động và web (route group `(patient)` trong `apps/web`).
- 2026-12-12: SRS 1.2 đồng bộ với ADR-0002: RPC kiểm tra cứng an toàn đơn thuốc; dịch vụ AI chuẩn hóa tên thuốc tự do và diễn giải cảnh báo.
- 2026-12-12: đã chuyển 4 skill vercel-labs vào `.claude/skills/`, xóa `_skills-staging/`.
- 2026-12-12: dùng git cho dự án, nhánh chính `main`, có `.gitignore` chặn khóa bí mật và dữ liệu bệnh nhân thật.
- 2026-12-12: skill đã chuyển vào `.claude/skills/` (bỏ `_skills-staging/`). Đã soạn bản sửa `grill-me` (thêm `grilling`), cấu hình issue tracker cho `code-review`, sửa `hipaa-compliance` và đường dẫn ADR trong `improve-codebase-architecture`. Chi tiết ở `.claude/skills/SOURCES.md`.
- 2026-12-12: **nơi đặt logic nghiệp vụ** (ADR-0002): hàm PostgreSQL/RPC + ràng buộc + RLS; tác vụ gọi ra ngoài ở tầng ứng dụng hoặc Edge Functions.
- 2026-12-12: **tech stack phương án B** (ADR-0001): Next.js, React Native + Expo, Supabase, Python + FastAPI.
- 2026-12-12: nguyên tắc làm việc của người dùng ghi ở `CLAUDE.md` (làm một mình, chốt hết trước khi code, dùng cái có sẵn trước, không comment code, không làm tắt, không phình to).
