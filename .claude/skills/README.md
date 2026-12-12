# Chuyển skill vào .claude\skills

Công cụ của Claude không được phép ghi vào thư mục `.claude`, nên các skill được đặt tạm ở đây. Bạn tự chuyển sau khi xem qua `SOURCES.md` (nguồn, license, ghi chú từng skill). Phần lớn là mã và hướng dẫn của bên thứ ba; đáng đọc lướt các `scripts/` trước khi dùng.

Mở PowerShell tại `D:\smart-clinic-ehr` rồi chạy:

```powershell
New-Item -ItemType Directory -Force .\.claude\skills | Out-Null
Move-Item -Path .\_skills-staging\* -Destination .\.claude\skills\ -Force
Remove-Item .\_skills-staging
```

Nếu `.claude\skills` đã có sẵn thư mục trùng tên, lệnh `-Force` sẽ báo lỗi hoặc ghi đè tùy trường hợp; kiểm tra trước bằng `Get-ChildItem .\.claude\skills`.

Kiểm tra sau khi chuyển: mở phiên Claude Code mới trong thư mục dự án, chạy `/skills` và tìm `markitdown`, `grill-me`, `diagram-design`…

Sau khi chuyển xong có thể xóa file README này và dòng "đang ở `_skills-staging`" trong `CLAUDE.md`.
