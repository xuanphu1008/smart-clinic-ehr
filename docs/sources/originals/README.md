# Tệp gốc (docx, pdf, pptx...)

**Bỏ tài liệu đặc tả vào thư mục này.** Sau đó nói với Claude, ví dụ: "chuyển file `dac-ta.pdf` sang .md". Skill `markitdown` sẽ ghi bản Markdown ra `docs/sources/<tên>.md` và ghi vào bảng ở `docs/sources/README.md`. Tệp gốc không bị sửa hay di chuyển.

Điều kiện: skill `markitdown` đã có trong `.claude/skills/`, máy có Python và đã chạy `python -m pip install "markitdown[all]"`.

Không bỏ vào đây tài liệu chứa dữ liệu bệnh nhân thật.
