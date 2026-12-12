# Cấu trúc kho mã

Trạng thái: bản nháp, **giả định** suy từ mô tả dự án. Chỉnh khi có đặc tả và chốt tech stack.

## Sơ đồ
```
smart-clinic-ehr/
├── apps/                 ứng dụng người dùng cuối
│   ├── patient-web/
│   ├── patient-mobile/
│   ├── staff-portal/
│   └── admin-console/
├── backend/              modular monolith
│   ├── gateway/
│   ├── shared/
│   └── modules/
│       ├── identity-access/  patient/  provider-directory/
│       ├── scheduling/  ehr/  notification/  audit/
│       └── (mỗi module: api/ domain/ application/ infrastructure/ tests/)
├── packages/             shared-types, ui-kit, config, utils
├── contracts/            openapi/, events/
├── db/                   migrations/, seeds/, schema-docs/
├── ai/                   prompts/, evals/, guardrails/, services/
├── infra/                docker/, ci/, environments/
├── scripts/
├── tests/                e2e/, load/, security/
├── docs/                 tài liệu và tiến độ
└── .claude/              skill dự án
```

## Quy tắc phụ thuộc
1. `apps/` → `packages/` và `contracts/`. Không import `backend/`.
2. `packages/` không import `apps/` hay `backend/`.
3. Module backend gọi nhau qua `api/` công khai hoặc sự kiện trong `contracts/events/`. Không đọc bảng của module khác, không import `domain/` hay `infrastructure/` của module khác.
4. Trong một module: `api` → `application` → `domain`; `infrastructure` triển khai các cổng mà `application` khai báo. `domain` không phụ thuộc gì bên ngoài.
5. Không phụ thuộc vòng giữa các module. Nếu hai module cần nhau, tách phần chung hoặc dùng sự kiện.
6. `backend/shared/` không chứa khái niệm nghiệp vụ.
7. Module `audit` chỉ nhận ghi thêm; mọi truy cập dữ liệu y tế phải sinh bản ghi audit.

## Đặt tên
- Thư mục và tệp: `kebab-case`. Tên module là danh từ nghiệp vụ số ít hoặc cụm danh từ.
- Migration: `NNNN_<mô-tả-ngắn>` đánh số tăng dần, không sửa sau khi đã áp dụng.
- ADR: `docs/02-architecture/adr/NNNN-<tiêu-đề>.md`.
- Kế hoạch: `docs/03-plans/YYYY-MM-DD-<tên>.md`.

## Phiên bản hóa
- Contract (`openapi/`, `events/`): thay đổi phá vỡ tương thích thì tăng phiên bản chính và ghi ADR.
- Dữ liệu trong `db/seeds/` luôn giả lập.

## Thêm thành phần mới
1. Viết kế hoạch ở `docs/03-plans/` và được người dùng duyệt.
2. Tạo thư mục theo mẫu anh em, kèm `README.md` (vai trò, chứa, không chứa).
3. Cập nhật bảng ở README cấp trên và sơ đồ ở tệp này.
4. Nếu là quyết định kiến trúc, ghi ADR.
5. Cập nhật `docs/04-progress/PROGRESS.md`.

## Khi chốt tech stack
`apps/*`, `backend/*`, `packages/*` sẽ được điền mã theo stack; cấu trúc thư mục ở trên giữ nguyên, chỉ thêm tệp cấu hình đặc thù (manifest, workspace). Ghi ADR cho lựa chọn stack.
