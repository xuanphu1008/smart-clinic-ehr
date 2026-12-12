# Domain docs

Cách các skill kỹ thuật đọc tài liệu nghiệp vụ của dự án (một bối cảnh duy nhất, single-context).

## Đọc trước khi khám phá mã
- **`GLOSSARY.md`** ở thư mục gốc dự án: thuật ngữ nghiệp vụ (bệnh nhân, lượt khám, lịch hẹn…). Tạo dần khi thuật ngữ được chốt.
- **`docs/02-architecture/adr/`**: các quyết định kiến trúc. Đọc ADR liên quan đến phần sắp làm.
- **`docs/01-requirements/`**: đặc tả yêu cầu.

Nếu file chưa tồn tại thì bỏ qua, không cần báo.

## Dùng đúng thuật ngữ
Khi đặt tên khái niệm nghiệp vụ (tên việc, đề xuất refactor, tên test), dùng đúng thuật ngữ trong `GLOSSARY.md`.

## Báo khi trái ADR
Nếu đề xuất trái với một ADR đã có, nói rõ: _Trái với ADR-000X (…), nhưng nên xem lại vì…_
