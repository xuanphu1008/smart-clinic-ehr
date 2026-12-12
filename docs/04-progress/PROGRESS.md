# Tiến độ

## Tổng quan
| Hạng mục | Trạng thái | Kế hoạch | Ghi chú |
|---|---|---|---|
| Khung tài liệu, `CLAUDE.md` | Xong (2026-12-12) | n/a | |
| Skill cấp dự án | Xong (2026-12-12), bản sửa đã nằm trong `.claude/skills/` | n/a | `.claude/skills/SOURCES.md` |
| ponytail, context-mode | Chờ người dùng tự cài bằng `/plugin` | n/a | `../90-decisions-pending.md` |
| Git cục bộ (nhánh `main`, `.gitignore`) | Xong (2026-12-12) | n/a | Chưa có GitHub, xem `../90-decisions-pending.md` |
| Khung thư mục theo thành phần (`apps/`, `backend/modules/`...) | Xong (2026-12-12), mới là khung rỗng | n/a | `../02-architecture/repository-structure.md`; module là giả định, chỉnh khi có đặc tả |
| Đặc tả yêu cầu | **Đã chốt SRS 2.0** (2026-12-12) | | `../sources/tai-lieu-dac-ta-yeu-cau-he-thong.md` |
| Chốt tech stack | Xong (2026-12-12): Next.js, React Native + Expo, Supabase, FastAPI | n/a | `../02-architecture/adr/0001-tech-stack.md` |
| Nơi đặt logic nghiệp vụ | Xong (2026-12-12) | n/a | `../02-architecture/adr/0002-business-logic-placement.md` |
| Skill vercel-labs (4 skill) | Xong (2026-12-12), đã nằm trong `.claude/skills/` | n/a | `.claude/skills/SOURCES.md` |
| Chỉnh cấu trúc thư mục | Xong (2026-12-12) | `../03-plans/2026-12-12-dieu-chinh-cau-truc-thu-muc.md` | `../02-architecture/repository-structure.md` |
| Phân tích luồng nghiệp vụ, thiết kế CSDL | **Xong**: luồng 1–5 và thiết kế CSDL đã chốt (2026-12-12) | | `../01-requirements/flows/`, `../02-architecture/database-design.md` |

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
- **2026-12-12**: SRS lên 1.3 theo quyết định của người dùng cho điểm rà soát 3, 4, 8, 9, 11; ghi ADR-0003. Kiểm chứng nguồn: phát hiện Free Tier Gemini mâu thuẫn điều khoản, Nghị định 13/2023 đã bị thay, Quyết định 586/QĐ-BYT là kế hoạch triển khai; chờ người dùng. Viết nháp phân tích luồng 1 và thiết kế CSDL 17 bảng kèm ma trận RLS, đề xuất 8 bảng bổ sung.
- **2026-12-12**: người dùng chốt gói Gemini, căn cứ pháp lý, 8 câu luồng 1. SRS lên 1.4 (thêm 9 bảng bổ sung, liên kết người thân), ADR-0003 chốt. Viết lại luồng 1 (đã chốt) và `database-design.md` (bảng bổ sung, ma trận RLS mới). Viết nháp luồng 2: tính slot, hàm đặt lịch với khóa theo slot, máy trạng thái, check-in, Broadcast realtime, thông báo đẩy qua hàng đợi.
- **2026-12-12**: chốt luồng 2 (mặc định 10 câu). Ghi bổ sung ADR-0002 về `notification_outbox`, `pg_cron` + `pg_net`, `cron_secret` riêng. SRS 1.5 (`NO_SHOW`, quy tắc đặt/hủy, sửa `WAITING`, bảng `notification_outbox`). Cập nhật `database-design.md` (lịch hẹn, ca làm việc, ngày nghỉ, outbox, Realtime). Viết nháp luồng 3. Kiểm chứng: danh mục ICD-10 hiện hành theo Thông tư 06/2026/TT-BYT; chưa có nguồn dữ liệu mở cho danh mục thuốc.
- **2026-12-12**: chốt luồng 3 (mặc định 12 câu, kèm hủy chỉ định chờ và cách nạp ICD-10). Cập nhật `database-design.md` (bệnh án, xét nghiệm, đơn thuốc, `icd10_codes`, bảng `drug_condition_rules`), SRS 1.6. Viết nháp luồng 4 (OCR có che định danh bằng PaddleOCR trước khi gửi Gemini; nhắc thuốc cục bộ cuốn chiếu vì iOS giới hạn 64 thông báo chờ; cảnh báo quên uống qua hàng đợi; tỷ lệ tuân thủ).
- **2026-12-12**: chốt luồng 4 (mặc định 12 câu, kèm `pg_trgm` trước mô hình và xác nhận liều lũy đẳng). Cập nhật `database-design.md` (`medication_logs` chi tiết, `match_drug_candidates`, cột OCR, loại thông báo mới), SRS 1.7 (FR-04, AI-01, API 6.1, 6.3.1). Viết nháp luồng 5 (kho tri thức, trợ lý RAG, phân luồng triệu chứng, thống kê quản trị).
- **2026-12-12**: chốt luồng 5 (mặc định 12 câu). Cập nhật `database-design.md` (bảng thứ 12 `triage_red_flag_rules`, 6 cột `knowledge_embeddings`, `appointments.cancelled_by`, `AI_REQUEST`, hàm trợ lý và thống kê), ADR-0003 (`gemini-3.5-flash-lite` cho AI-02 và diễn giải AI-04), **chốt SRS 2.0** (API 6.2, 6.4, 6.5; bỏ OCR thẻ BHYT/CCCD). Đóng giai đoạn thiết kế tài liệu, commit bộ tài liệu.

## Việc kế tiếp
1. Người dùng duyệt kế hoạch Phase 1 (khởi tạo mã nguồn) ở `../03-plans/`, rồi thực thi trong Claude Code.
2. Các phase sau: viết kế hoạch riêng cho từng phase, duyệt trước khi code.
4. Việc phụ: ponytail, context-mode, GitHub (xem `../90-decisions-pending.md`).

## Vướng mắc
- Chưa có.
