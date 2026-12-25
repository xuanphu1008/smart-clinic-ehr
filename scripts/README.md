# scripts/ (tiện ích dòng lệnh)

Script hỗ trợ phát triển (sinh dữ liệu giả lập, sinh kiểu dữ liệu từ schema, chạy kiểm tra). Script phá hủy dữ liệu phải hỏi xác nhận trước khi chạy.

- `concurrent-booking.mjs`, `concurrent-signing.mjs` (`npm run test:concurrency`): kiểm khóa khi đặt lịch, ký đơn và kê đơn sau ký cùng lúc trên Postgres cục bộ.
- `check-theme.mjs` (`npm run check:theme`): so mã màu trong `apps/web/src/app/globals.css` với `apps/mobile/src/theme.ts` ở cả hai nền, lệch thì thoát mã 1.
