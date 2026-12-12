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
