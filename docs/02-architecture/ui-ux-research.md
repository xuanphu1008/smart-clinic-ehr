# Nghiên cứu UI/UX

Ngày đọc: 2026-12-24. Dùng cho app di động (kế hoạch `../03-plans/2026-12-24-cai-dat-va-che-do-toi.md`) và cho kế hoạch web sau này. Ngôn ngữ thiết kế ở `adr/0004-ngon-ngu-thiet-ke.md`.

## Các yếu tố cốt lõi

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
