# Tài liệu gốc đã chuyển sang Markdown

## Quy trình
1. Bỏ tệp gốc (docx, pdf, pptx, xlsx) vào `originals/`.
2. Nhờ Claude chuyển bằng skill `markitdown`. Kết quả: `docs/sources/<tên>.md` (nằm ngay thư mục này).
3. Claude ghi một dòng vào bảng dưới, rồi bạn rà soát chất lượng (bảng, ảnh, công thức thường bị lỗi).
4. Từ `.md` mới rút ra yêu cầu vào `docs/01-requirements/`.

Ghi mỗi lần chuyển đổi: tệp gốc, ngày, ghi chú chất lượng.

| Tệp `.md` | Tệp gốc | Ngày | Ghi chú |
|---|---|---|---|
| `tai-lieu-dac-ta-yeu-cau-he-thong.md` | `originals/# TÀI LIỆU ĐẶC TẢ YÊU CẦU HỆ THỐNG.txt` | 2026-12-12 | Tệp gốc là văn bản thuần đã mất định dạng từ mục 6; đã khôi phục tiêu đề, khối JSON, danh sách. Nội dung không đổi. Cần rà lại bảng mục 3 và danh sách mục 5 |
| `de-cuong-kltn.md` | `originals/Đề cương KLTN.docx` | 2026-12-12 | Chuyển bằng markitdown; hai bảng đầu/cuối (quốc hiệu, chữ ký) đổi thành đoạn văn. Bảng kế hoạch giữ nguyên |

## Lịch sử chỉnh sửa bản `.md`
| Tệp | Ngày | Thay đổi |
|---|---|---|
| `tai-lieu-dac-ta-yeu-cau-he-thong.md` | 2026-12-12 | Lên phiên bản 1.1 theo yêu cầu người dùng: mục 2.2 và mục 7 theo ADR-0001, ADR-0002; sửa các chỗ nhắc công nghệ di động cũ. Bản này không còn trùng tệp gốc trong `originals/` |
| `tai-lieu-dac-ta-yeu-cau-he-thong.md` | 2026-12-12 | Lên 1.2 theo yêu cầu người dùng: mục 2, mục 3, AI-04, API 6.3, đường dẫn ở mục 5 và mục 8 đồng bộ với ADR-0002 và cấu trúc thư mục đã duyệt |
| `tai-lieu-dac-ta-yeu-cau-he-thong.md` | 2026-12-12 | Lên 1.3 theo quyết định của người dùng cho các điểm rà soát 3, 4, 8, 9, 11 (ADR-0003); hai phần còn chờ xác nhận được ghi rõ trong tài liệu |
| `tai-lieu-dac-ta-yeu-cau-he-thong.md` | 2026-12-12 | Lên 1.4: chốt gói dịch vụ Gemini, căn cứ bảo vệ dữ liệu cá nhân, liên kết tài khoản người thân, 9 bảng bổ sung |
| `tai-lieu-dac-ta-yeu-cau-he-thong.md` | 2026-12-12 | Lên 1.5: quyết định luồng 2 (trạng thái `NO_SHOW`, quy tắc đặt, hủy, số thứ tự), sửa `WAITING`, thêm `notification_outbox` |
| `tai-lieu-dac-ta-yeu-cau-he-thong.md` | 2026-12-12 | Lên 1.6: quyết định luồng 3 (FR-03.2 đến FR-03.5, bảng `drug_condition_rules`, giới hạn phạm vi) |
| `tai-lieu-dac-ta-yeu-cau-he-thong.md` | 2026-12-12 | Lên 1.7: quyết định luồng 4 (FR-04, AI-01, trạng thái `medication_logs`, API 6.1, 6.3.1, giới hạn múi giờ) |
| `tai-lieu-dac-ta-yeu-cau-he-thong.md` | 2026-12-12 | Lên **2.0, đã chốt**: quyết định luồng 5 (FR-05.3, FR-05.4, AI-01 đến AI-03, API 6.2, 6.4, 6.5, bảng `triage_red_flag_rules`, giới hạn phạm vi) |
| `tai-lieu-dac-ta-yeu-cau-he-thong.md` | 2026-12-13 | Lên 2.1 theo kế hoạch Phase 2 đã duyệt: mục 5 bỏ `blood_type` khỏi `family_profiles`, thêm bảng số 30 `profile_health_info` |
