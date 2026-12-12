# Quyết định đang chờ

Cập nhật lần cuối: 2026-12-12.

| # | Quyết định | Trạng thái | Việc phải làm khi chốt |
|---|---|---|---|
| 5 | Cài ponytail và context-mode (plugin có hook, người dùng tự chạy lệnh) | Người dùng đã chọn cài. Chờ người dùng chạy lệnh và báo lại | ponytail (Node trong PATH; gửi **hai prompt riêng**): `/plugin marketplace add DietrichGebert/ponytail` rồi `/plugin install ponytail@ponytail`. context-mode (Node ≥ 24.15; Windows cần Git Bash; license ELv2): `claude plugin marketplace add mksglu/context-mode` rồi `claude plugin install context-mode@context-mode`; kiểm tra bằng `/ctx-doctor`. Cả hai chạy hook trên máy người dùng. Cân nhắc ponytail (ưu tiên ít code) với yêu cầu test dày của code y tế. |
| 6 | Đẩy repo lên GitHub (git cục bộ đã có, nhánh `main`) | Chưa quyết | Hỏi người dùng trước khi tạo repo hoặc push. Issue tracker đã cấu hình tạm là Markdown trong `docs/03-plans/`; khi có GitHub thì chạy `/setup-matt-pocock-skills` để chuyển sang GitHub Issues. |
| 7 | Tạo tài khoản nhân viên qua Auth admin API thất bại với `CONSENT_REQUIRED`: Auth chèn `auth.users` trước khi áp `app_metadata`, trigger đăng ký thấy người dùng không có vai trò nên coi là bệnh nhân (đã kiểm chứng cục bộ, không tạo người dùng). | Chưa quyết | Chọn trước khi viết Edge Function cho nhân viên. Phương án: (a) bảng lời mời nhân viên theo email, trigger đăng ký tra bảng này để gán vai trò; (b) cách khác. |
| 8 | Tài khoản bị khóa vẫn truy cập được đến khi JWT hết hạn, vì `app_role()` chỉ đọc claim (`jwt_expiry` 3600 giây). | Chưa quyết | Phương án: (a) chấp nhận; (b) rút ngắn `jwt_expiry`; (c) `app_role()` kiểm tra thêm `users.is_active`. |
| 9 | Hai chỗ mã chặt hơn văn bản đã duyệt: `is_profile_member` loại cả hồ sơ đã xóa mềm (database-design mục 2 không nêu); bác sĩ và lễ tân không tự sửa được dòng `users` của mình (kế hoạch ghi mọi vai trò, ma trận mục 5 chỉ cho đọc). | Chưa quyết | Xác nhận giữ như mã hiện tại, hoặc sửa văn bản, hoặc nới mã cho khớp. |
| 10 | `blood_type` nằm ở `family_profiles` nên lễ tân và quản trị viên đọc được, lễ tân ghi được trên hồ sơ vãng lai, trong khi ma trận ghi họ không thấy dữ liệu sức khỏe. | Chưa quyết | Phương án: chấp nhận; chuyển cột sang bảng riêng chỉ cho bệnh nhân và bác sĩ; hạn chế bằng cấp quyền theo cột. |
| 11 | `invite_profile_member` trả lỗi riêng cho email không có tài khoản và email của nhân viên (theo UC-05), nên bệnh nhân dò được email nào có tài khoản. | Chưa quyết | Phương án: chấp nhận; gộp hai lỗi thành một; thêm giới hạn tần suất. |

## Đã chốt
- 2026-12-12: **SRS 2.0 đã chốt**, giữ nguyên vị trí `sources/tai-lieu-dac-ta-yeu-cau-he-thong.md` (không chuyển thư mục để khỏi gãy liên kết). **Luồng 5 đã chốt** theo mặc định 12 câu: gộp AI-02; không lưu hội thoại trợ lý; hạn mức 30/20 mỗi ngày; bảng `triage_red_flag_rules`; `gemini-3.5-flash-lite` cho AI-02 và diễn giải AI-04 (ADR-0003); `appointments.cancelled_by`; `AI_REQUEST`; bỏ OCR thẻ BHYT/CCCD. Đóng giai đoạn thiết kế tài liệu.
- 2026-12-12: **luồng 4 đã chốt** theo mặc định 12 câu, kèm: chuẩn hóa tên thuốc bằng `pg_trgm` trong PostgreSQL trước, chỉ gọi `gemini-3.5-flash-lite` khi điểm dưới ngưỡng; `confirm_medication` lũy đẳng (chỉ đổi dòng `PENDING`, ngoại lệ `MISSED` → `TAKEN` trong 12 giờ); SRS 1.7.
- 2026-12-12: **luồng 3 đã chốt** theo mặc định 12 câu, kèm: bác sĩ hủy chỉ định chờ (`CANCELLED`, lý do bắt buộc); ICD-10 nạp đầy đủ kèm cờ cột 24 (`allow_primary_diagnosis`) hoặc khoảng 300 mã có cả mã cấm làm bệnh chính; bảng `drug_condition_rules`; SRS 1.6.
- 2026-12-12: **luồng 2 đã chốt** theo mặc định 10 câu; thông báo đẩy qua `notification_outbox` + `pg_cron` + `pg_net` với `cron_secret` riêng (ADR-0002 phần bổ sung); SRS 1.5.
- 2026-12-12: SRS 1.4: Gemini Free Tier chỉ với dữ liệu giả lập, triển khai thật dùng gói trả phí (ADR-0003); căn cứ Luật 91/2025/QH15, Nghị định 356/2025/NĐ-CP (Điều 10), Quyết định 586/QĐ-BYT làm bối cảnh.
- 2026-12-12: **luồng 1 đã chốt**: liên kết người thân qua `profile_members`; hồ sơ vãng lai; bác sĩ xem EHR khi lịch ở `CONFIRMED`..`TESTING` hoặc 24 giờ sau `COMPLETED`; admin không xem dữ liệu lâm sàng; email + mật khẩu; mỗi tài khoản một vai trò; lễ tân không thấy `symptoms_note`; 9 bảng bổ sung.
- 2026-12-12: SRS 1.3: mô hình AI và embedding 768 chiều (ADR-0003), bác sĩ nhập sinh hiệu, điều dưỡng ở hướng phát triển, `expo_push_token` + `platform`, căn cứ Luật KBCB 2023 Điều 69 và Thông tư 13/2025/TT-BYT, giới hạn CA và BHYT.
- 2026-12-12: **cấu trúc thư mục** theo kế hoạch đã duyệt: một app `apps/web` với route group `(patient)`, `(reception)`, `(doctor)`, `(admin)`; `apps/mobile`; `packages/shared`, `packages/config`; `supabase/`; `services/ai`; `tests/e2e`. Đã xóa khung cũ.
- 2026-12-12: bệnh nhân dùng cả app di động và web (route group `(patient)` trong `apps/web`).
- 2026-12-12: SRS 1.2 đồng bộ với ADR-0002: RPC kiểm tra cứng an toàn đơn thuốc; dịch vụ AI chuẩn hóa tên thuốc tự do và diễn giải cảnh báo.
- 2026-12-12: đã chuyển 4 skill vercel-labs vào `.claude/skills/`, xóa `_skills-staging/`.
- 2026-12-12: dùng git cho dự án, nhánh chính `main`, có `.gitignore` chặn khóa bí mật và dữ liệu bệnh nhân thật.
- 2026-12-12: skill đã chuyển vào `.claude/skills/` (bỏ `_skills-staging/`). Đã soạn bản sửa `grill-me` (thêm `grilling`), cấu hình issue tracker cho `code-review`, sửa `hipaa-compliance` và đường dẫn ADR trong `improve-codebase-architecture`. Chi tiết ở `.claude/skills/SOURCES.md`.
- 2026-12-12: **nơi đặt logic nghiệp vụ** (ADR-0002): hàm PostgreSQL/RPC + ràng buộc + RLS; tác vụ gọi ra ngoài ở tầng ứng dụng hoặc Edge Functions.
- 2026-12-12: **tech stack phương án B** (ADR-0001): Next.js, React Native + Expo, Supabase, Python + FastAPI.
- 2026-12-12: nguyên tắc làm việc của người dùng ghi ở `CLAUDE.md` (làm một mình, chốt hết trước khi code, dùng cái có sẵn trước, không comment code, không làm tắt, không phình to).
