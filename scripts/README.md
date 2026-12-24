# scripts/ (tiện ích dòng lệnh)

> Trạng thái: **khung rỗng, chưa có mã**. Mã nguồn và cấu hình được tạo ở kế hoạch khởi tạo dự án, sau khi phân tích xong luồng nghiệp vụ. Kiến trúc: ADR-0001, ADR-0002 trong `docs/02-architecture/adr/`.

Script hỗ trợ phát triển (sinh dữ liệu giả lập, sinh kiểu dữ liệu từ schema, chạy kiểm tra). Script phá hủy dữ liệu phải hỏi xác nhận trước khi chạy.

- `check-theme.mjs` (`npm run check:theme`): so mã màu trong `apps/web/src/app/globals.css` với `apps/mobile/src/theme.ts` ở cả hai nền, lệch thì thoát mã 1.
