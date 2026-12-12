# Kế hoạch: Điều chỉnh cấu trúc thư mục theo stack đã chốt

- **Ngày**: 2026-12-12
- **Trạng thái**: xong (duyệt và thực hiện 2026-12-12). Người dùng chọn một app web với route group `(patient)`, `(reception)`, `(doctor)`, `(admin)`, nên bệnh nhân có cả web và app
- **Liên quan**: ADR-0001 (tech stack), ADR-0002 (nơi đặt logic nghiệp vụ), SRS mục 2

## Mục tiêu
Thay khung thư mục giả định cũ (`backend/modules/`, `contracts/`, `db/`, `ai/`, `infra/`) bằng cấu trúc khớp với Supabase + Next.js + Expo + FastAPI. Mỗi thư mục có một trách nhiệm rõ, theo bố cục chuẩn của công cụ (Supabase CLI, Expo monorepo), không tạo thư mục khi chưa cần. Đạt khi cây thư mục trên ổ D khớp sơ đồ dưới đây, mỗi thư mục có README, và tài liệu cấu trúc được cập nhật.

## Ngoài phạm vi
- Không tạo `package.json`, không cài thư viện, không chạy `create-next-app`, `create-expo-app`, `supabase init`. Việc đó thuộc kế hoạch khởi tạo dự án, làm sau khi phân tích xong luồng nghiệp vụ.
- Không viết migration, hàm CSDL hay mã nguồn.

## Cấu trúc đề xuất
```
smart-clinic-ehr/
├── apps/
│   ├── web/                Next.js: cổng nhân viên (lễ tân, bác sĩ) và quản trị, chia route theo vai trò
│   └── mobile/             React Native + Expo: app bệnh nhân
├── packages/
│   ├── shared/             kiểu dữ liệu sinh từ schema Supabase, schema kiểm tra dữ liệu, lớp truy cập dữ liệu gọi RPC
│   └── config/             cấu hình TypeScript, lint dùng chung
├── supabase/               theo bố cục của Supabase CLI
│   ├── migrations/         bảng, ràng buộc, hàm nghiệp vụ (RPC), chính sách RLS
│   ├── functions/          Edge Functions: gửi thông báo đẩy, cron, webhook
│   ├── tests/              kiểm thử pgTAP cho hàm CSDL và RLS (`supabase test db`)
│   └── seed.sql            dữ liệu giả lập (tạo ở kế hoạch khởi tạo)
├── services/
│   └── ai/                 Python + FastAPI: app/, prompts/, guardrails/, evals/, tests/
├── tests/
│   └── e2e/                kiểm thử đầu-cuối xuyên web, app, CSDL
├── scripts/
└── docs/
```

## So với khung cũ
| Khung cũ | Xử lý | Lý do |
|---|---|---|
| `backend/` (gateway, shared, modules/*) | Bỏ | Supabase làm backend; nghiệp vụ lõi nằm trong `supabase/migrations/` (ADR-0002) |
| `db/` | Thay bằng `supabase/` | Dùng bố cục chuẩn của Supabase CLI |
| `ai/` | Chuyển thành `services/ai/` | Khớp tên trong SRS mục 6; là một dịch vụ Python độc lập |
| `contracts/` | Bỏ | Kiểu dữ liệu sinh từ schema Supabase; FastAPI tự sinh OpenAPI |
| `infra/` | Bỏ, thêm lại khi có kế hoạch triển khai | Nơi triển khai chưa chốt |
| `packages/shared-types`, `utils`, `ui-kit` | Gộp vào `packages/shared`; bỏ `ui-kit` | Web và app không dùng chung giao diện (ADR-0001) |
| `apps/staff-portal`, `apps/admin-console` | Gộp thành `apps/web` (nếu người dùng đồng ý câu hỏi 1) | Một app Next.js, chia route theo vai trò, dùng chung đăng nhập |
| `apps/patient-web` | Không tạo | Chờ quyết định kênh cho bệnh nhân (SRS review mục 5) |
| `apps/patient-mobile` | Đổi tên thành `apps/mobile` | Gọn, chỉ có một app di động |
| `tests/load`, `tests/security` | Bỏ | Kiểm thử RLS nằm ở `supabase/tests`; kiểm thử tải thêm khi cần |

## Các bước (chỉ làm sau khi được duyệt)
1. Kiểm tra lại các thư mục cũ chỉ chứa `README.md` và `.gitkeep` do Claude tạo, không có tệp của người dùng.
2. Xin quyền xóa trong `D:\smart-clinic-ehr` (hoặc người dùng tự xóa), xóa các thư mục cũ trong bảng trên.
3. Tạo các thư mục mới kèm `README.md` (vai trò, chứa gì, không chứa gì).
4. Viết lại `docs/02-architecture/repository-structure.md`: sơ đồ, quy tắc phụ thuộc (`apps/*` dùng `packages/shared`; `packages/shared` không phụ thuộc `apps/`; web và app chỉ đổi dữ liệu qua hàm CSDL và RLS; `services/ai` không ghi thẳng vào bảng nghiệp vụ mà trả kết quả cho tầng ứng dụng).
5. Cập nhật `CLAUDE.md` mục Cấu trúc thư mục, `docs/README.md`, `PROGRESS.md`.
6. Sửa SRS mục 2 và mục 5 chỗ ghi `db/`, `db/migrations/` thành `supabase/`, `supabase/migrations/`.

## Rủi ro và câu hỏi mở
1. **Một app web hay hai?** Đề xuất một app `apps/web` cho cả nhân viên và quản trị (ít cấu hình, ít lần triển khai, chung đăng nhập). SRS ghi hai cổng riêng. Cần người dùng chọn.
2. Kênh cho bệnh nhân (chỉ app, hay thêm web) vẫn mở; chưa tạo `apps/patient-web`.
3. Trình quản lý gói (npm, pnpm, Yarn, Bun) chọn ở kế hoạch khởi tạo; Expo hỗ trợ monorepo với cả bốn.
4. Xóa thư mục trên ổ D không hoàn tác được ngoài lịch sử git (thư mục cũ đã nằm trong commit đầu nên vẫn khôi phục được bằng git).

## Cách kiểm chứng
- Liệt kê đệ quy `D:\smart-clinic-ehr`, đối chiếu với sơ đồ.
- `git status` chỉ thấy thay đổi ở các thư mục trong kế hoạch.
- Tìm lại các tham chiếu tới `backend/`, `db/`, `contracts/`, `ai/` cũ trong `docs/` và `CLAUDE.md`, không còn chỗ nào trỏ sai.
