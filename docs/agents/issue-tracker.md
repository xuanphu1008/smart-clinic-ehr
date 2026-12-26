# Issue tracker: Markdown cục bộ trong `docs/03-plans/`

Repo ở GitHub (`xuanphu1008/smart-clinic-ehr`) nhưng việc cần làm và đặc tả vẫn được ghi bằng file Markdown ngay trong `docs/03-plans/`. Muốn đổi sang GitHub Issues sau này: chạy `/setup-matt-pocock-skills`.

## Quy ước
- Mỗi hạng mục là một kế hoạch: `docs/03-plans/<ten-hang-muc>.md`, theo `docs/03-plans/_TEMPLATE-plan.md`. File này đóng vai trò **spec** của hạng mục.
- Nếu hạng mục cần chia việc nhỏ: `docs/03-plans/<ten-hang-muc>/issues/<NN>-<slug>.md`, đánh số từ `01`, mỗi việc một file.
- Trạng thái ghi bằng dòng `Status:` gần đầu file việc (`nháp`, `đã duyệt`, `đang làm`, `xong`).
- Trao đổi thêm ghi ở cuối file dưới tiêu đề `## Comments`.
- Đặc tả gốc của cả dự án ở `docs/01-requirements/`.

## Khi một skill nói "publish to the issue tracker"
Tạo file mới trong `docs/03-plans/` theo quy ước trên.

## Khi một skill nói "fetch the relevant ticket"
Đọc file theo đường dẫn người dùng đưa, hoặc tìm trong `docs/03-plans/` theo tên hạng mục.
