# Tiến độ

## Tổng quan
| Hạng mục | Trạng thái | Kế hoạch | Ghi chú |
|---|---|---|---|
| Khung tài liệu, `CLAUDE.md` | Xong (2026-12-12) | n/a | |
| Skill cấp dự án | Xong (2026-12-12), bản sửa đã nằm trong `.claude/skills/` | n/a | `.claude/skills/SOURCES.md` |
| ponytail, context-mode | Chờ người dùng tự cài bằng `/plugin` | n/a | `../90-decisions-pending.md` |
| Git cục bộ (nhánh `main`, `.gitignore`) | Xong (2026-12-12) | n/a | Chưa có GitHub, xem `../90-decisions-pending.md` |
| Khung thư mục theo thành phần (`apps/`, `backend/modules/`...) | Xong (2026-12-12), đã thay bằng cấu trúc ở dòng "Chỉnh cấu trúc thư mục"; từ Phase 1 `apps/`, `packages/`, `supabase/` đã có mã | n/a | `../02-architecture/repository-structure.md`; module là giả định, chỉnh khi có đặc tả |
| Đặc tả yêu cầu | **Đã chốt SRS 2.0** (2026-12-12); bản 2.1 theo kế hoạch Phase 2, bản 2.2 theo kế hoạch Phase 3 (2026-12-13) | | `../sources/tai-lieu-dac-ta-yeu-cau-he-thong.md` |
| Chốt tech stack | Xong (2026-12-12): Next.js, React Native + Expo, Supabase, FastAPI | n/a | `../02-architecture/adr/0001-tech-stack.md` |
| Nơi đặt logic nghiệp vụ | Xong (2026-12-12) | n/a | `../02-architecture/adr/0002-business-logic-placement.md` |
| Skill vercel-labs (4 skill) | Xong (2026-12-12), đã nằm trong `.claude/skills/` | n/a | `.claude/skills/SOURCES.md` |
| Chỉnh cấu trúc thư mục | Xong (2026-12-12) | `../03-plans/2026-12-12-dieu-chinh-cau-truc-thu-muc.md` | `../02-architecture/repository-structure.md` |
| Phase 1: khởi tạo mã nguồn | Xong (2026-12-12), đã gộp vào `main`, đã push (`origin/main` ở `9b70478`) | `../03-plans/2026-12-12-phase-1-khoi-tao-ma-nguon.md` | |
| Phase 2: dữ liệu sức khỏe, chia sẻ hồ sơ, đăng nhập web | Xong (2026-12-13), đã gộp vào `main`, đã push (`origin/main` ở `9b70478`). Đã qua kiểm tra cuối phase và rà soát toàn nhánh | `../03-plans/2026-12-12-phase-2-suc-khoe-chia-se-dang-nhap.md` | Task 8 (nạp ICD-10) bỏ qua vì chưa có tệp, xem `../90-decisions-pending.md` mục 14 |
| Phase 3: giao diện hồ sơ gia đình, dữ liệu sức khỏe, chia sẻ | Xong (2026-12-13), đã gộp vào `main` (pull request https://github.com/xuanphu1008/smart-clinic-ehr/pull/1). Đã qua kiểm tra cuối phase và rà soát toàn nhánh | `../03-plans/2026-12-13-phase-3-giao-dien-ho-so-suc-khoe.md` | |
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
- **2026-12-12**: xong Phase 1 (khởi tạo mã nguồn) trên nhánh `feat/phase-1-khoi-tao`, chưa gộp vào `main`, chưa push. Có: npm workspaces; `apps/web` (Next.js, 4 route group, trang giữ chỗ); `apps/mobile` (Expo); `packages/shared` (kiểu dữ liệu sinh từ schema), `packages/config`; `supabase/` với `config.jsonc` (CLI 3.6.0) và 3 migration (`identity_core`, `auth_hook_and_rls`, `profile_members`) gồm trigger đăng ký, hook claim `user_role`, RLS, mời và thu hồi thành viên hồ sơ. Kiểm tra từ trạng thái sạch (`npm ci`, `lint`, `typecheck`, `build` web, `db:reset`, `db:test`, `expo-doctor`) đều đạt: pgTAP 7 tệp, 396 test (340 ở lần kiểm tra từ trạng thái sạch, 396 sau đợt sửa ghi ở dòng dưới), `expo-doctor` 20/20. Quét bí mật không có khóa thật. Các điểm lệch so với văn bản đã duyệt và việc cần người dùng quyết ghi ở `../90-decisions-pending.md` (mục 7 đến 13). Ghi nhận: `next build` chạy bình thường ở terminal của người dùng; riêng shell của tác tử trong ứng dụng Claude cần `NEXT_TELEMETRY_DISABLED=1` vì lỗi EXDEV khi Next ghi cấu hình telemetry dưới AppData.
- **2026-12-12**: sửa theo rà soát toàn nhánh Phase 1. `app_role()` đối chiếu claim với `public.users`, nên tài khoản bị khóa hoặc bị hạ quyền mất quyền ngay dù JWT cũ còn hạn; `withdraw_consent` đóng mọi đồng ý còn mở trùng mục đích và hồ sơ; `soft_delete_profile` thu hồi lời mời và thành viên, có ghi nhật ký; ràng buộc họ tên không để trống và `date_of_birth` từ 1900-01-01; thu quyền trên sequence của `audit_logs`. Kiểm tra lại qua Auth API cục bộ: cùng một token đọc được 1 dòng `users` trước khi khóa và 0 dòng sau khi khóa.

- **2026-12-12**: người dùng duyệt, gộp `feat/phase-1-khoi-tao` vào `main` trên máy, chưa push.
- **2026-12-12**: người dùng chốt mục 8 (giữ `app_role()` đối chiếu claim với `users`) và mục 9 (giữ hai chỗ mã chặt hơn văn bản). Sửa `database-design.md` mục 2 và 5 cho khớp.
- **2026-12-13**: viết nháp kế hoạch Phase 2. Kiểm chứng: PDF Thông tư 06/2026/TT-BYT (5 trang) không kèm phụ lục mã bệnh; tài khoản nhân viên để kiểm thử tạo được bằng SQL kèm `app_metadata` rồi đặt mật khẩu qua Auth admin API; FR-01.2 yêu cầu chiều cao, cân nặng trong hồ sơ nhưng thiết kế CSDL chưa có.
- **2026-12-13**: người dùng duyệt kế hoạch Phase 2. Đã làm Task 1–7 trên nhánh `feat/phase-2-suc-khoe-dang-nhap`:
  - CSDL: 4 migration `catalog` (34 hoạt chất, bảng ICD-10 còn rỗng, tìm không dấu), `access_audit` (nhật ký đổi vai trò và khóa tài khoản, gộp lỗi lời mời), `profile_health` (nhóm máu, chiều cao, cân nặng, dị ứng, bệnh nền đọc ghi qua hàm có nhật ký), `profile_share_links` (liên kết có hạn, thu hồi, giới hạn thử).
  - Edge Function `view-shared-profile`.
  - Web: trang đầu, đăng ký, xác nhận email, đăng nhập, đăng xuất, `/privacy`, chặn sai cổng theo vai trò.
  - Kiểm thử trong kho: pgTAP 11 tệp, 683 test; Playwright 3 tệp, 31 test.
  - Khác kế hoạch: `search_icd10_codes` là `security definer` (`../02-architecture/database-design.md` mục 4.8); function lấy địa chỉ cuối của `x-forwarded-for` (ghi chú ở Task 7 của kế hoạch); Task 8 bỏ qua.
- **2026-12-13**: cập nhật tài liệu theo mã Phase 2: `database-design.md`, SRS 2.1, luồng 1, `repository-structure.md`, `docs/05-testing/`, `docs/06-compliance/`, các README. Mục 10, 11, 12 ở `../90-decisions-pending.md` chuyển sang "Đã chốt"; thêm mục 14 đến 18. **Chưa chạy**: kiểm tra từ trạng thái sạch, quét bí mật, rà soát toàn nhánh.
- **2026-12-13**: sửa theo rà soát toàn nhánh Phase 2: `save_profile_health_info` kiểm nhóm máu, chiều cao, cân nặng trước khi ghi để giá trị không vào log Postgres; `view_shared_profile` so hạn với giờ thật sau khi chờ khóa; lỗi tạm thời của Auth không còn hiện thành "Tài khoản đã bị khóa"; tắt log tham số Server Function khi chạy dev; họ tên tối đa 200 ký tự; thông báo đăng ký thành công được trình đọc màn hình đọc. Thêm mục 19, 20 và bổ sung mục 15, 18.1 ở `../90-decisions-pending.md`.
- **2026-12-13**: kiểm tra cuối Phase 2 từ trạng thái sạch, tất cả đạt: `npm ci`, lint, typecheck, `check:functions`, build web, pgTAP 683/683, Playwright 31/31, expo-doctor 20/20. Quét bí mật trong tệp git theo dõi và `apps/web/.next/static`: không có khóa thật. Rà soát toàn nhánh không còn điểm nào cản việc gộp.
- **2026-12-13**: người dùng duyệt, gộp `feat/phase-2-suc-khoe-dang-nhap` vào `main` trên máy (fast-forward), chưa push vì chưa có remote. Chạy lại toàn bộ kiểm tra trên `main` sau khi gộp, tất cả đạt: pgTAP 683/683, Playwright 31/31, expo-doctor 20/20.
- **2026-12-13**: viết nháp kế hoạch Phase 3. Người dùng chốt mục 15, 17, 19 và để TanStack Query tới phase đặt lịch. Đã thử trên Auth cục bộ: mật khẩu của người đăng ký trước vẫn dùng được sau khi chủ email xác nhận, và hết hiệu lực khi đặt mật khẩu mới. Đã thử shadcn/ui trên bản sao repo: build, lint, typecheck đạt.
- **2026-12-13**: xong Phase 3 trên nhánh `feat/phase-3-giao-dien-ho-so-suc-khoe` (chưa gộp vào `main`; pull request https://github.com/xuanphu1008/smart-clinic-ehr/pull/1 đang mở), theo `../03-plans/2026-12-13-phase-3-giao-dien-ho-so-suc-khoe.md`. Có:
  - CSDL: 3 migration mới `profile_member_rules` (chỉ mời tài khoản đã xác nhận email, thành viên mất quyền khi chủ hồ sơ bị khóa, hai hàm đọc `list_profile_members` và `list_my_invitations`, đồng bộ tên hồ sơ `self`), `health_input_rules` (giới hạn độ dài, mốc ngày khởi phát, liên kết chết không tính lần thử sai), `shared_profile_ingredient_name` (không có trong kế hoạch: bản chia sẻ trả thêm tên hoạt chất của dị ứng).
  - Web: shadcn/ui (chép vào kho), đăng ký không mật khẩu, trang xác nhận có nút bấm và đặt mật khẩu, quên mật khẩu, trang lỗi tiếng Việt, danh sách và chi tiết hồ sơ, chỉ số, dị ứng, bệnh nền, thành viên và lời mời, liên kết chia sẻ kèm mã QR, trang `/share`. `/privacy` lên `2026-12.2`. SRS 2.2.
  - Mục 15, 17, 19 của `../90-decisions-pending.md` đã làm xong. Mục mới 21 đến 23 và điểm 18.6 đến 18.9 chờ người dùng.
  - Sửa lệch: `/privacy` mục 3 ghi quản trị viên đọc được thông tin tài khoản, các lần đồng ý, nhật ký truy cập (khớp RLS của `users`, `user_consents`, `audit_logs`).
- **2026-12-13**: kiểm tra cuối Phase 3 từ trạng thái sạch, tất cả đạt (đọc mã thoát từng lệnh): `npm ci`, lint, typecheck, `check:functions`, build web, pgTAP 765/765 (12 tệp), Playwright 120/120 (6 tệp), expo-doctor 20/20; `db:reset` trước pgTAP và sau Playwright. Quét bí mật (`sb_secret_`, `service_role`, `eyJ`) trong tệp git theo dõi, `apps/web/.next/static` và `git log 9d18c7f..HEAD -p`: không có khóa thật. Đi hết các màn hình chỉ bằng bàn phím ở chế độ sáng và tối: mọi điểm dừng có dấu tiêu điểm nhìn thấy và theo thứ tự đọc, hộp thoại giữ tiêu điểm bên trong và trả về nút mở khi đóng, lỗi lưu đưa tiêu điểm về ô sai đầu tiên; sửa thêm một lỗi: sau khi gửi lỗi bằng bàn phím ở đăng ký, đăng nhập, quên mật khẩu, xác nhận thì tiêu điểm về ô sai hoặc thông báo.
- **2026-12-13**: rà soát toàn nhánh Phase 3 xong; đợt sửa duy nhất đã làm hết mọi điểm:
  - Biểu mẫu đăng ký, đăng nhập, quên mật khẩu, xác nhận bọc `FreshOnVisit` (trước đó đi sang Đăng nhập rồi quay lại vẫn thấy "Kiểm tra hộp thư" hay thông báo sai cũ). Trang xác nhận email (không phải đặt lại mật khẩu) có câu nhắc kiểm tra họ tên, ngày sinh vì đăng ký lại giữ thông tin lần đầu.
  - Hộp thoại xóa đóng khi trang bị ẩn (Back rồi mở lại bản ghi không còn thấy hộp thoại mở). Trang 404 "Về trang chính" về `/patient`.
  - Hồ sơ đã có tên dài hơn 200 ký tự vẫn sửa ô khác và xóa được; tên mới hoặc đổi vẫn bị từ chối (`FULL_NAME_TOO_LONG`), định nghĩa lại `guard_family_profile` ở `health_input_rules`. Ngày khởi phát có nhãn "Khởi phát".
  - Dùng chung `Row`, `INVALID`, `GONE`, `useFieldIds`; xóa `ui/alert.tsx`, `ui/textarea.tsx`. Sửa ba câu tài liệu nói Back luôn tải lại trang sau khi thu hồi; ghi thứ tự triển khai (migration, function, web); sửa "chưa push" của Phase 1, 2.
  - Kiểm tra sau đợt sửa, đạt cả (đọc mã thoát từng lệnh): lint, typecheck, `check:functions`, build web, Playwright 124/124, pgTAP 770/770; `db:reset` trước và sau.
- **2026-12-13**: người dùng duyệt, gộp `feat/phase-3-giao-dien-ho-so-suc-khoe` vào `main` (fast-forward) và đẩy `main` lên GitHub. Toàn bộ kiểm tra đã chạy lại từ `npm ci` trên commit 212b05e, đạt cả; sau đó chỉ đổi tài liệu nên không chạy lại.

## Việc kế tiếp
1. Người dùng chọn nội dung phase tiếp theo, rồi viết kế hoạch. Kho GitHub là kho công khai: kiểm tra trước khi push thêm.
2. Còn chờ ở `../90-decisions-pending.md`: mục 14 cần tệp ICD-10; mục 20 (quyền bác sĩ với mục tự khai) chốt trước phase đặt lịch; mục 7, 13, 16, 18, 21, 22, 23.
3. Việc phụ: ponytail, context-mode, GitHub (xem `../90-decisions-pending.md`).

## Lưu ý cho phase sau
- `cacheComponents` và `partialPrefetching` đang bật (mặc định của create-next-app): đọc cookie phải nằm trong `Suspense`.
- Trang trong cổng có hiển thị dữ liệu phải tự gọi `requireRole()`: quy tắc ở `../02-architecture/repository-structure.md`.
- Sửa nội dung `/privacy` thì tăng `POLICY_VERSION`: `../06-compliance/README.md`.
- Mỗi form dùng `useActionState` phải bọc `FreshOnVisit` và lấy mã phần tử từ `useId()`: `cacheComponents` giữ các trang cũ ở dạng ẩn, form không được hiện lại dữ liệu cũ.
- Trang có dữ liệu cá nhân bị làm trống khi rời khỏi tài liệu (`reload-on-restore.tsx` ở cổng, `/share`), để Back từ ngoài ứng dụng không hiện lại dữ liệu. Back trong ứng dụng có thể hiện trang đã tải cho tới lần tải kế tiếp, kể cả sau khi quyền bị thu hồi.
- Hai thẻ cùng sửa một mục: lần lưu sau ghi đè, chưa chốt (`../90-decisions-pending.md` mục 21). Mời lại không giới hạn và thành viên không tự rời hồ sơ: mục 22, 23.
- `/share` không bọc `FreshOnVisit`: nếu Next ẩn rồi hiện lại trang khi chuyển trang trong ứng dụng, bộ đếm ngược bắt đầu lại từ đầu.
- Test thường dùng chung tài khoản nhân viên nên có thể chập chờn khi chạy song song (đặt lại mật khẩu của `staff('receptionist')`); chạy lại là qua.
- Lỗi mạng trong lúc lưu: trang lỗi làm mất những gì người dùng đã gõ.
- Sửa Edge Function xong phải `db:reset` hoặc khởi động lại container `supabase_edge_runtime_*`: `../05-testing/README.md`.
- Trước khi triển khai: thêm `deno.lock` cho Edge Function, đo thời gian phản hồi khi đăng ký và quên mật khẩu (có thể khác nhau giữa email có và không có tài khoản, chưa đo), đặt lại mẫu thư `recovery`, bỏ chuỗi truy vấn của `/auth/confirm` khỏi log proxy: `../90-decisions-pending.md` mục 18.
- Kiểm thử còn thiếu: ngày sinh 1900-01-01, hai kết nối cùng chờ khóa khi xem liên kết, header CORS do function tự trả, khóa băm của `ip_hash`. Test đăng ký lặp có thể chập chờn trên máy chậm.
- `search_icd10_codes` lặp lại điều kiện của policy đọc: sửa policy thì sửa cả hàm. Đổi từ điển `unaccent` thì phải dựng lại chỉ mục tìm không dấu.
- `next dev` tự tạo lại `apps/web/AGENTS.md`: không commit tệp này.
- Chạy `test:e2e` xong phải `db:reset` trước khi `db:test`: `../05-testing/README.md`.
- `public.users.email` là bản sao lúc đăng ký, không đồng bộ khi email Auth đổi và không duy nhất; lời mời tra email ở `auth.users`.
- Lời mời chỉ hiện khi người được mời mở `/patient`; chưa báo bằng email hay thông báo đẩy (UC-05 bước 2).
- Gửi thông báo đẩy phải kiểm tra thành viên còn `ACTIVE` (tránh race giữa đăng ký thiết bị và thu hồi) và `users.is_active`.
- Điện thoại đã đăng ký cho một hồ sơ thì tài khoản khác không đăng ký lại được cho hồ sơ đó (unique `profile_id` + `expo_push_token`); cần RPC `register_device`.
- `config.jsonc` không tự áp lên môi trường hosted; mật khẩu tối thiểu 8 ký tự, bắt buộc xác nhận email và mẫu thư phải được đặt lại trên môi trường hosted.
- Sau khi đổi vai trò, người dùng phải làm mới phiên đăng nhập thì mới có quyền mới (claim phải khớp `public.users.role`).
- Gắn hồ sơ vãng lai vào tài khoản (UC-09) cần một RPC; hiện lễ tân sửa hồ sơ vãng lai nhưng giữ `owner_user_id` rỗng.
- `npm audit` còn 3 cảnh báo mức moderate qua `@expo/fingerprint` (công cụ build, sửa cần nâng bản chính).

## Vướng mắc
- Chưa có.
