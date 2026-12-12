# ai/ (thành phần AI)

> Trạng thái: **khung rỗng**, chưa có code. Tech stack chưa chốt (xem `docs/90-decisions-pending.md`). Nội dung dưới đây là giả định suy ra từ mô tả dự án, sẽ chỉnh khi có đặc tả.

Phần AI tách riêng để kiểm thử và thay đổi độc lập. Phạm vi tính năng AI chưa có trong đặc tả, nên chưa tạo thư mục tính năng cụ thể.

| Thư mục | Nội dung |
|---|---|
| `prompts/` | Prompt có phiên bản (dùng skill `prompt-master`) |
| `evals/` | Bộ đánh giá chất lượng, dữ liệu giả lập |
| `guardrails/` | Quy tắc an toàn: không chẩn đoán thay bác sĩ, che dữ liệu định danh, từ chối ngoài phạm vi |
| `services/` | Mã gọi mô hình và điều phối (chọn khi chốt stack) |

Mọi đầu vào gửi tới mô hình bên ngoài phải qua bước che thông tin định danh (xem `docs/06-compliance/`).
