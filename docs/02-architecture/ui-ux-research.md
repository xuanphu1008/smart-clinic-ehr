# Nghiên cứu UI/UX

Ngày đọc: 2026-12-24. Phần 1 đến 3 là nền tảng thị giác, dùng cho kế hoạch `../03-plans/2026-12-24-lam-lai-giao-dien-app.md`. Phần 4 trở đi là tính năng, dùng cho `../03-plans/2026-12-24-cai-dat-va-che-do-toi.md`. Ngôn ngữ thiết kế ở `adr/0004-ngon-ngu-thiet-ke.md`.

## 1. Nền tảng thị giác: tài liệu gốc nói gì

| Chủ đề | Nguồn | Điều rút ra |
|---|---|---|
| Cỡ chữ | [NN/g, thứ bậc thị giác](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/) | Khoảng 3 cỡ trên một màn; tối đa 2 thứ to; thân 14 đến 16, tiêu đề phụ 18 đến 22, tiêu đề tới 32 (con số cho web) |
| | [Material 3, type scale](https://m3.material.io/styles/typography/type-scale-tokens) | Chọn ít kiểu trong một thang, tránh các cỡ gần bằng nhau; nhấn bằng độ đậm |
| Độ đậm | [Apple, Typography](https://developer.apple.com/design/human-interface-guidelines/typography) | Tránh nét Thin, Light; tạo thứ bậc bằng độ đậm, cỡ, màu |
| | [NN/g, chữ đọc lướt](https://www.nngroup.com/articles/glanceable-fonts/) (2017) | Chữ lớn, bề ngang thường đọc nhanh hơn |
| Chữ Việt | [Vietnamese Typography](https://vietnamesetypography.com/design-challenges/) | Dấu là một phần của nghĩa, không được chạm chữ bên cạnh: không bóp sát chữ, dòng cần cao hơn chữ Anh |
| Khoảng trắng | [Material 3, spacing](https://m3.material.io/foundations/layout/grids-spacing/spacing), [NN/g, thứ bậc](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/) | Trong nhóm sát, giữa các nhóm xa; tiêu đề gần nội dung của nó hơn nhóm phía trên |
| Khung, thẻ | [Material 3, cards](https://m3.material.io/components/cards/guidelines), [NN/g, common region](https://www.nngroup.com/articles/common-region/) (2020) | Dùng khoảng cách và tiêu đề trước, khung sau; nhiều khung quá thành rối |
| Danh sách | [Material 3, lists](https://m3.material.io/components/lists/guidelines) | Hình ở đầu dòng, cùng vị trí ở mọi dòng để mắt lướt theo cột |
| Màu | [Material 3, color roles](https://m3.material.io/styles/color/roles), [Apple, Color](https://developer.apple.com/design/human-interface-guidelines/color) | Mỗi màu một việc; màu mạnh nhất cho hành động chính |
| Bớt nhàm chán | [Google, M3 Expressive](https://design.google/library/expressive-material-design-google-research) (46 nghiên cứu, hơn 18.000 người) | Cỡ, màu, hình khối dồn vào việc chính giúp tìm nút nhanh hơn tới 4 lần. Bản thân nguồn này cũng lưu ý: bỏ nhãn hay phá thói quen thì khó dùng hơn, và nhiều người thích kiểu dịu |
| Chuyển động | [NN/g, thời lượng](https://www.nngroup.com/articles/animation-duration/) | Phản hồi khoảng 100 ms, đổi màn 200 đến 300 ms, 500 ms là chậm; việc lặp nhiều thì càng nhẹ |
| | [Material 3, motion](https://m3.material.io/styles/motion/overview/how-it-works) | Lớp phủ 10% khi nhấn; mở trang con trượt tới, đổi tab chỉ mờ dần |
| Chờ tải | [NN/g, skeleton](https://www.nngroup.com/articles/skeleton-screens/) | Khung chờ phải giống nội dung thật, không chỉ là trang trống |
| Bớt phải nghĩ | [NN/g, cognitive load](https://www.nngroup.com/articles/minimize-cognitive-load/) (2013) | Bỏ kiểu chữ không mang nghĩa, cho giá trị mặc định tốt, hiện lại thông tin đã nhập |

App đang được dùng nhiều, xem ảnh trên Google Play:
- **Zocdoc, One Medical**: giờ trống nằm ngay ở thẻ bác sĩ, bấm giờ là đặt.
- **NHS App**: gần như chỉ có danh sách, chữ đậm và khoảng trắng; dễ dùng nhưng khô.
- **Doctolib**: một dải đậm cho lịch sắp tới, phần còn lại nền sáng.

## 2. Đo app hiện tại (commit `c5ef6b6`)

| Bạn nhận xét | Số đo | Vì sao thấy vậy |
|---|---|---|
| Chữ chỗ quá to, chỗ quá bé | 19 cỡ chữ, từ 14 tới 132 | Từ 14 tới 17 có hơn 10 kiểu gần giống nhau, rồi nhảy vọt lên 48 và 116 |
| Kiểu chữ chưa nịnh mắt | Số lớn dùng nét 300, bóp chữ tới −7; tiêu đề không có nét đậm | Trái khuyến nghị của Apple về nét mảnh; mọi thứ cùng độ đậm nên không có gì nổi |
| Dày chữ, khoảng trắng chưa tốt | 18 giá trị khoảng cách; trong nhóm và giữa nhóm đều 12 | Mắt không tách được nhóm |
| Bố cục nhàm chán | Khoảng 15 kiểu bo góc; gần như mọi thứ là viên hoặc thẻ trắng | Mọi khối nặng như nhau, viên lồng trong thẻ |
| Màu chưa dễ nhìn | Mint làm 6 việc: nút, trạng thái, ảnh đại diện, tab, mục chọn, dấu tích | Không biết cái gì bấm được; nút mint trên nền sáng chỉ tương phản 1,3:1 |
| Chưa có hiệu ứng | Có thu nhỏ khi nhấn và thanh chọn trượt; chờ tải là vòng quay | Không có chuyển màn, khung chờ hay lớp phủ khi nhấn |
| Luồng thao tác tệ | Đặt lịch 6 lần bấm từ Trang chủ; bước cuối là một trang rất dài | Người khám, ngày, giờ, ghi chú, xác nhận dồn vào một màn |

### Từng màn hình

| Màn | Nên giữ | Cần sửa |
|---|---|---|
| Trang chủ | Lịch gần nhất ở trên cùng | Số "24" to nhất dù đã ghi "Hôm nay", giờ khám lại nhỏ; lời chào chiếm hai dòng; thanh tab nổi che phần "Cả nhà" |
| Lịch khám | Lọc theo người, "Cả nhà" mặc định | Lịch sau đó nằm trong thẻ kéo ngang, thấy hai thẻ một lúc |
| Sức khỏe | Dị ứng ở đầu, "chưa khai báo" không bị hiểu là không dị ứng | Mỗi chỉ số một thẻ, ô nhóm máu to dù thường trống |
| Gia đình | Có lịch gần nhất của từng người | Thẻ cao, ba viên lồng nhau; mũi tên chéo vừa là mở trong app vừa là ra web |
| Chọn bác sĩ | Có học vị, phí, phòng | Phí khám to hơn tên bác sĩ; chưa thấy giờ trống |
| Chọn giờ | Thanh ghim khi đã chọn giờ | Trang dài; "Tiếp tục" chỉ cuộn xuống |
| Phiếu khám | Mã QR lớn, có mã chữ | Giờ và người khám nằm dưới màn hình đầu |
| Cài đặt | Danh sách gọn, ít cỡ chữ | Theo hệ chữ mới |

**Phép thử nheo mắt** (làm mờ ảnh chụp, cách NN/g gợi ý): ở Trang chủ cũ mắt dừng ở "24", nút mint và tab mint cùng lúc. Ở bản thử mới mắt dừng ở khối đậm có giờ khám.

## 3. Hướng áp dụng

- **Chữ, 5 kiểu:** số 44/52 đậm, tiêu đề 28/38 đậm, mục 20/28 đậm, nội dung 16/24, phụ 14/20. Nhấn bằng nét 500 và 600, bỏ nét 300.
- **Khoảng cách:** 4, 8, 12, 16, 24, 32. Trong nhóm 8 đến 12, giữa nhóm 32, lề 20.
- **Bo góc, 4 mức:** 12 (ô nhập, ô giờ), 20 (danh sách, thẻ), 24 (khối đậm), viên (nút, chip).
- **Màu, mỗi màu một việc:** teal đậm là bấm được; teal nhạt là đang chọn; khối tối là việc quan trọng nhất; vàng và đỏ là cảnh báo. Mỗi người trong nhà có một màu riêng, luôn đi kèm chữ cái và tên.
- **Chuyển động:** lớp phủ khi nhấn, trượt 280 ms khi mở trang con, mờ 200 ms khi đổi tab, khung chờ, dấu tích khi đặt xong. Tắt theo cài đặt giảm chuyển động của máy.

Điểm không theo tài liệu:
- Apple khuyên không làm nút chọn sáng, tối riêng trong app. App có nút này vì người dùng dự án đã chọn; mặc định vẫn là theo máy.
- Be Vietnam Pro không có chữ số rộng bằng nhau (đo: mười số 1 rộng 66, mười số 0 rộng 111). Cột giờ phải đặt bề ngang cố định.
- Hướng này là suy ra từ tài liệu và từ ảnh chụp, chưa thử với người dùng thật.

## 4. Các yếu tố cốt lõi khác

| Yếu tố | Nguồn | Điều rút ra cho dự án |
|---|---|---|
| Luôn cho biết trạng thái, có đường lui, ngừa lỗi | [NN/g, 10 nguyên tắc](https://www.nngroup.com/articles/ten-usability-heuristics/) (1994, xem lại 2024) | Báo kết quả sau mỗi thao tác; phiếu khám nói rõ đang ở bước nào |
| Dễ đọc, dễ bấm với người lớn tuổi | [NN/g, người từ 65 tuổi](https://www.nngroup.com/articles/usability-for-senior-citizens/) (2019, 123 người) | Chữ nội dung từ 16, vùng bấm từ 48, lỗi viết bằng câu đầy đủ |
| Đẹp chỉ che được lỗi nhỏ | [NN/g, tính thẩm mỹ](https://www.nngroup.com/articles/aesthetic-usability-effect/) (dẫn Kurosu và Kashimura 1995, 252 người) | Sửa luồng trước, trang trí sau |
| Phiên dùng trên điện thoại ngắn | [NN/g, mobile UX](https://www.nngroup.com/articles/mobile-ux/) (2015, 151 người; trung bình 72 giây, máy tính 150 giây) | Lịch gần nhất ở ngay Trang chủ; giữ lại ghi chú khi khung giờ bị người khác đặt |
| Chỉ hỏi lại ở việc nghiêm trọng | [NN/g, hộp xác nhận](https://www.nngroup.com/articles/confirmation-dialog/) (2018, xem lại 2026) | Hộp hủy lịch, thu hồi quyền; nút ghi tên việc, không ghi "Có/Không" |
| Công tắc có tác dụng ngay | [NN/g, công tắc](https://www.nngroup.com/articles/toggle-switch-guidelines/) | Cài đặt không có nút Lưu |
| Nền sáng hay tối | [NN/g, dark mode](https://www.nngroup.com/articles/dark-mode/) | Nền sáng dễ đọc hơn với mắt bình thường, nền tối giúp một số người có bệnh về mắt: cho chọn, mặc định theo máy |
| Tiếp cận | [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Tương phản chữ 4,5:1, phóng chữ 200%, cho dán và cho trình quản lý mật khẩu điền |

## Màn hình Cài đặt

- [Android, Settings](https://developer.android.com/design/ui/mobile/guides/patterns/settings): chỉ chứa lựa chọn ít đổi, chia nhóm có tiêu đề, mặc định an toàn, không lặp cài đặt của máy.
- [Android, quyền thông báo](https://developer.android.com/develop/ui/views/notifications/notification-permission): xin quyền trong ngữ cảnh, không xin khi mới mở app.
- [OWASP MASWE-0055](https://mas.owasp.org/MASWE/MASVS-PLATFORM/MASWE-0055/): màn hình có dữ liệu nhạy cảm nên được che khi chụp hoặc khi chuyển ứng dụng.
- [NHS App, Profile](https://www.nhs.uk/nhs-app/help/profile/): gom thông tin cá nhân, đăng nhập, bảo mật, thông báo và đăng xuất vào một nơi.
- [Google Play](https://support.google.com/googleplay/android-developer/answer/13327111) và [App Store](https://developer.apple.com/support/offering-account-deletion-in-your-app/): app cho đăng ký phải cho xóa tài khoản. Xem mục 13 ở `../90-decisions-pending.md`.

## Riêng với y tế

- [Cochrane CD007458](https://pubmed.ncbi.nlm.nih.gov/24310741/) (2013): tin nhắn nhắc hẹn làm tăng tỷ lệ đến khám so với không nhắc, RR 1,14 (khoảng tin cậy 95%: 1,03 đến 1,26), 7 nghiên cứu, 5.841 người, chứng cứ mức vừa. Nghiên cứu về SMS, chưa phải thông báo trong app.
- [Phỏng vấn 50 người Việt](https://www.dovepress.com/demand-for-mobile-health-in-developing-countries-during-covid-19-vietn-peer-reviewed-fulltext-article-PPA) (Patient Preference and Adherence, 2022): muốn một app làm được nhiều việc, đăng nhập bằng vân tay hoặc khuôn mặt, câu chữ về dữ liệu ngắn và dễ hiểu.

## App tham khảo

Điểm trên App Store, xem ngày 24/12/2026.

| App | Điểm (lượt) | Học được |
|---|---|---|
| Long Châu (VN) | 4,5 (23.236) | |
| MoMo (VN) | 4,4 (403.073) | |
| YouMed (VN) | 4,2 (604) | Có người dùng phàn nàn số thứ tự trong app khác số ở quầy: phải nói rõ số đó là số gì |
| Medpro (VN) | 3,1 (1.549) | Có phàn nàn vẫn phải xếp hàng, lỗi biểu mẫu bảo hiểm |
| VNeID (VN) | 2,7 (65.770) | Có phàn nàn ở xác thực và đổi mật khẩu: luôn có đường lui khi khóa app |
| VssID (VN) | 1,9 (33.055) | |
| Zocdoc (Mỹ) | 4,9 (192.000) | Đặt lại với bác sĩ cũ |
| MyChart (Mỹ) | 4,6 (759.000) | Mở bằng khuôn mặt, vân tay; chỉnh thông báo |

## Giới hạn

- Mỗi app chỉ xem được khoảng 4 đánh giá, nên cột "Học được" là gợi ý, không phải thống kê.
- Ba bài trên PMC, bài JMIR và hai nghiên cứu Việt Nam khác chặn đọc tự động nên không dùng làm căn cứ.
- Không tìm được số liệu độc lập về lượng người dùng app đặt khám ở Việt Nam, cũng không tìm được tỷ lệ Android và iOS đáng tin.
- Chưa thử với người dùng thật của dự án.
