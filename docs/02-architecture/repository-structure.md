# Cấu trúc kho mã

Trạng thái: **đã duyệt** (kế hoạch `docs/03-plans/2026-12-12-dieu-chinh-cau-truc-thu-muc.md`, 2026-12-12). Căn cứ: ADR-0001 (tech stack), ADR-0002 (nơi đặt logic nghiệp vụ).

## Sơ đồ
```
smart-clinic-ehr/
├── apps/
│   ├── web/              Next.js, route group (patient) (reception) (doctor) (admin)
│   └── mobile/           React Native + Expo, app bệnh nhân
├── packages/
│   ├── shared/           kiểu dữ liệu từ schema Supabase, schema kiểm tra, lớp truy cập dữ liệu gọi RPC
│   └── config/           cấu hình TypeScript, lint dùng chung
├── supabase/             bố cục Supabase CLI
│   ├── migrations/       bảng, ràng buộc, hàm nghiệp vụ (RPC), RLS
│   ├── functions/        Edge Functions: push, cron, webhook
│   ├── tests/            pgTAP cho hàm CSDL và RLS
│   └── seed.sql          dữ liệu giả lập (chưa tạo, thuộc phase sau)
├── services/
│   └── ai/               Python + FastAPI: prompts/, guardrails/, evals/
├── tests/e2e/            kiểm thử đầu-cuối
├── scripts/
├── docs/
└── .claude/              skill dự án
```

## Quy tắc phụ thuộc
1. `apps/*` dùng `packages/*`. `packages/*` không dùng `apps/*`. Hai app không import lẫn nhau.
2. Mọi thay đổi dữ liệu nghiệp vụ đi qua hàm CSDL gọi bằng RPC; phân quyền bằng RLS. Web và app không tự cài đặt lại quy tắc nghiệp vụ, component giao diện không truy vấn CSDL trực tiếp mà đi qua `packages/shared`.
3. Tác vụ gọi ra ngoài (thông báo đẩy, xuất PDF, gọi `services/ai`) nằm ở tầng ứng dụng hoặc `supabase/functions/`. Không xử lý HTTP trong PL/pgSQL.
4. `services/ai` không ghi thẳng vào bảng nghiệp vụ; trả kết quả cho tầng ứng dụng, người dùng xác nhận rồi mới ghi qua RPC.
5. Khóa `service_role` chỉ dùng ở Edge Functions và máy chủ, không bao giờ xuống web/app phía client.
6. Phụ thuộc có mã native nằm trong `apps/mobile`.

## Đặt tên
- Thư mục, tệp tài liệu: `kebab-case`.
- Migration: theo định dạng Supabase CLI (dấu thời gian + tên ngắn), không sửa sau khi đã áp dụng.
- ADR: `docs/02-architecture/adr/NNNN-<tiêu-đề>.md`. Kế hoạch: `docs/03-plans/YYYY-MM-DD-<tên>.md`.

## Thêm thành phần mới
1. Viết kế hoạch ở `docs/03-plans/`, người dùng duyệt.
2. Tạo thư mục kèm `README.md` (vai trò, chứa, không chứa).
3. Cập nhật sơ đồ ở tệp này và mục Cấu trúc thư mục trong `CLAUDE.md`.
4. Quyết định kiến trúc thì ghi ADR. Cập nhật `docs/04-progress/PROGRESS.md`.

## Đã khởi tạo
Phase 1 (2026-12-12): dự án Next.js, Expo, `supabase init`, `package.json` gốc và workspace. Trình quản lý gói chốt là **npm workspaces** (K1): `apps/*` và `packages/*`.

## Chưa làm
Dự án Python (`services/ai`), `supabase/seed.sql`, Edge Functions (`supabase/functions/`).
