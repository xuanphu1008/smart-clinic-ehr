# Dữ liệu nhạy cảm và tuân thủ

Hồ sơ sức khỏe là dữ liệu nhạy cảm. Mục này ghi: phân loại dữ liệu, phân quyền, mã hóa, nhật ký truy cập, thời hạn lưu giữ, và các yêu cầu pháp lý áp dụng cho đồ án.

Các skill `healthcare-phi-compliance` và `hipaa-compliance` là mẫu tham khảo theo luật Mỹ. Quy định áp dụng tại Việt Nam cần được người dùng xác định (và xác minh với nguồn chính thức) trước khi ghi vào đây.

## Căn cứ pháp lý đã chốt (2026-12-12)
- Luật Khám bệnh, chữa bệnh 2023 (15/2023/QH15), Điều 69: hồ sơ bệnh án.
- Thông tư 13/2025/TT-BYT: hướng dẫn triển khai hồ sơ bệnh án điện tử, thay Thông tư 46/2018/TT-BYT.

- Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP (hiệu lực 01/01/2026, thay Nghị định 13/2023/NĐ-CP): tình trạng sức khỏe là dữ liệu nhạy cảm; sự đồng ý phải lưu trữ và kiểm chứng được; Điều 10 về bảo vệ dữ liệu cá nhân trong hệ thống trí tuệ nhân tạo.
- Quyết định 586/QĐ-BYT (09/3/2026): kế hoạch triển khai bệnh án điện tử toàn quốc năm 2026; chỉ dùng làm bối cảnh.

## Chính sách dữ liệu và sự đồng ý
- Trang `/privacy` (`apps/web/src/app/privacy/page.tsx`) là chính sách người đăng ký đồng ý. Phiên bản là `POLICY_VERSION` trong `packages/shared/src/auth.ts`, lưu vào `user_consents.policy_version`. Hiện là `2026-12.4` (2026-12-26: thêm dữ liệu bác sĩ ghi khi khám ở mục 1, ai xem được kết quả khám ở mục 3, mã QR trên đơn ở mục 4, nhật ký tra cứu ở mục 5). Bản `2026-12.3` (2026-12-24: thêm cách yêu cầu xóa tài khoản ở mục 6; sửa mục 2 và 3 cho đúng với chức năng đặt khám đã hoạt động). Sự đồng ý được ghi hai lần: khi đăng ký (trigger) và khi chủ email xác nhận ở trang `/auth/confirm` (chỉ với loại xác nhận email, không ghi khi đặt lại mật khẩu). Nếu bước ghi dòng thứ hai lỗi thì chỉ còn dòng của lúc đăng ký: chủ email thấy thông báo lỗi và đăng nhập được sau đó.
- **Sửa nội dung `/privacy` thì phải tăng `POLICY_VERSION` trong cùng commit**, nếu không bản ghi đồng ý cũ sẽ trỏ tới nội dung mà người dùng chưa đọc. Kiểm thử ghi cứng phiên bản ở `tests/e2e/register.spec.ts`, `tests/e2e/members.spec.ts`, `tests/e2e/support/local-stack.ts` và `supabase/tests/01_identity_core_test.sql`, sửa theo.
- Chưa có chức năng hỏi lại người đã đồng ý bản cũ.
- Yêu cầu xóa tài khoản (2026-12-24): hoàn tất thì khóa tài khoản, thu hồi quyền xem và liên kết chia sẻ, hủy lịch sắp tới; mọi bước ghi `audit_logs`. Dữ liệu **chưa** bị xóa hay ẩn danh, app và `/privacy` nói rõ điều này. Phần còn lại và các thời hạn phải đối chiếu văn bản gốc: `../90-decisions-pending.md` mục 13.
- Nội dung trang đã chốt ở mục 17 (2026-12-13); trang chưa nêu đầu mối liên hệ và thời hạn lưu, xem điểm 18.9. Việc phải làm khi rút đồng ý (mục 16) chưa chốt. Cả hai ở `../90-decisions-pending.md`.
- Khi triển khai: proxy ngược và máy chủ phải bỏ chuỗi truy vấn của `/auth/confirm` khỏi log, vì nó mang mã dùng một lần (điểm 18.8).

## AI và dữ liệu
- Phát triển và demo: Gemini API Free Tier, chỉ dữ liệu giả lập. Triển khai thật: gói trả phí (ADR-0003).
- Ẩn danh hóa trước khi gửi mô hình bên ngoài; tính năng AI chỉ mang tính tham khảo.
- OCR: PaddleOCR chạy cục bộ che vùng định danh trên ảnh và văn bản trước khi gửi Gemini; không số hóa thẻ BHYT/CCCD.
- Trợ lý RAG: ngữ cảnh tối thiểu không định danh lấy qua hàm CSDL có kiểm quyền và ghi nhật ký; không lưu nội dung hỏi đáp ở máy chủ; khuyến cáo gắn cố định.
- Phân luồng triệu chứng: dấu hiệu cấp cứu kiểm trong CSDL, không gửi ra ngoài; không lưu mô tả triệu chứng ở dịch vụ AI.
- Mọi tính năng AI cần đồng ý `AI_PROCESSING` của hồ sơ; mọi lượt gọi mô hình ghi `audit_logs` (`AI_REQUEST`) không kèm nội dung.
- Thống kê quản trị chỉ trả số đếm đã gộp; quản trị viên không đọc dữ liệu lâm sàng từng người.

## Giới hạn phạm vi
Không tích hợp chữ ký số CA, không kết nối cổng giám định BHYT, chỉ dùng dữ liệu giả lập (SRS mục 9).

## Biện pháp kỹ thuật
RLS trên mọi bảng có dữ liệu bệnh nhân; Storage riêng tư truy cập qua Signed URL dưới 15 phút; ẩn danh hóa trước khi gửi mô hình bên ngoài; nhật ký truy cập dữ liệu y tế (`audit_logs`), lưu sự đồng ý (`user_consents`); thiết kế ở `../02-architecture/database-design.md`.

Đã có trong mã (Phase 2): nhóm máu, chiều cao, cân nặng, dị ứng, bệnh nền chỉ đọc và ghi qua hàm có kiểm quyền, mỗi lần có dòng trong `audit_logs`; liên kết chia sẻ có hạn, thu hồi được, CSDL chỉ giữ bản băm của mã; đổi vai trò và khóa tài khoản có nhật ký. Phần AI chưa có trong mã.

Thêm ở Phase 6C (Bước C2): người bệnh và người thân được mời chỉ đọc được ca đã ký, đơn và tệp xét nghiệm của ca đó, mỗi lần mở trang kết quả có một dòng nhật ký (từ Phase 7 mỗi lần mở tệp xét nghiệm cũng có dòng riêng), mỗi lần xuất đơn có dòng `EXPORT`; lý do vẫn kê khi có cảnh báo và kết quả kiểm tra an toàn thuốc không trả cho người bệnh; lễ tân và quản trị viên không đọc được. Mã xác thực trên QR của đơn lưu bản gốc: ai cầm tờ đơn đều tra được, nên trang tra cứu chỉ trả tối thiểu (không chẩn đoán, không họ tên đầy đủ, không lý do hủy) và mã không nằm trong nhật ký. Tra cứu đơn và liên kết chia sẻ dùng chung giới hạn 10 lần sai trong 15 phút mỗi địa chỉ.

Thêm ở Phase 7 (2026-12-26):
- **Phân quyền**: liều thuốc chỉ đọc và xác nhận qua hàm; chủ hồ sơ và thành viên xem, xác nhận; bác sĩ đang điều trị chỉ xem số liều đã uống, bỏ qua, quên trong 30 ngày gần nhất; lễ tân và quản trị viên không đọc được, kể cả qua bảng thông báo chờ gửi (`notification_outbox`) hay nhật ký (nhật ký chỉ ghi số liều đã trả lời, không ghi uống hay bỏ). Quản trị viên khóa được tài khoản nhân viên, phiên đang mở mất quyền ngay; không tự khóa mình.
- **Mã hóa**: câu trả lời chờ gửi (mã tài khoản, mã liều, giờ bấm) nằm trong kho mã hóa của máy (`expo-secure-store`). Thông báo đã hẹn (giờ, tên gọi, số thuốc, mã hồ sơ, mã liều) do hệ thống thông báo của máy giữ trong vùng riêng của ứng dụng, không qua kho mã hóa. Không chỗ nào có tên thuốc; đăng xuất thì xóa cả hai.
- **Nhật ký**: mỗi lần đọc lịch uống, tỷ lệ uống thuốc và mở tệp xét nghiệm có dòng `READ`; xác nhận liều có dòng `STATUS_CHANGE`.

Thêm ở đợt việc nhỏ (2026-12-26):
- **Phân quyền**: bác sĩ chỉ đọc ghi chú triệu chứng trong trang khám, nơi mỗi lần mở có dòng `READ`; máy lễ tân không còn nhận ghi chú này khi check-in, gọi khám hay hủy lịch. Lễ tân gắn hồ sơ vãng lai vào tài khoản sau khi đối chiếu trực tiếp, việc này mở bệnh án đã ký của hồ sơ cho chủ tài khoản; gỡ được trong 24 giờ, nhưng không lấy lại được những gì người đó đã xem.
- **Mã hóa**: không thêm nơi lưu mới.
- **Nhật ký**: gắn và gỡ hồ sơ có dòng `MEMBER_CHANGE` kèm mã tài khoản, không kèm tên hay số điện thoại. Chưa ghi nhật ký: chủ hồ sơ và người được mời xem ghi chú triệu chứng trên phiếu khám (`/privacy` mục 5 có nói).

Thêm ở Phase 3: người được mời chỉ đọc được hồ sơ khi chủ hồ sơ còn hoạt động và vẫn là bệnh nhân; hàm đọc danh sách thành viên chỉ trả họ tên sau khi thành viên chấp nhận; trang `/share` lấy mã từ phần sau dấu `#` nên mã không vào log máy chủ hay header `Referer`; trang chứa dữ liệu cá nhân bị xóa khỏi màn hình khi rời khỏi tài liệu (sang trang ngoài ứng dụng) để nút Back không hiện lại dữ liệu cũ; Back trong ứng dụng có thể hiện lại trang đã tải cho tới lần tải kế tiếp, nên một thu hồi quyền có thể chưa hiện ngay; mật khẩu do người đăng ký trước đặt không còn dùng được sau khi chủ email đặt mật khẩu (giới hạn còn lại ở luồng 1 UC-01).
