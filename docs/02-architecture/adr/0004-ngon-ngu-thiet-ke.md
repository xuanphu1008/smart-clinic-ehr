# ADR-0004: Ngôn ngữ thiết kế teal/mint cho app và web

- **Ngày**: 2026-12-24
- **Trạng thái**: đã chấp nhận; bảng màu, cỡ chữ và bố cục đã thay bằng ADR-0005 (app di động)

## Bối cảnh
Kiểu "sổ tay khám bệnh" trên app di động không còn là hướng người dùng muốn. Người dùng chọn hướng của thiết kế tham khảo Medora (bản Patient App, Behance), chỉ học bố cục, nhịp chữ và cách dùng màu; không dùng logo, tên hay ảnh.

## Các lựa chọn đã xét
1. Thay hẳn kiểu sổ tay: một ngôn ngữ duy nhất, bớt mã vẽ và thư viện Skia; bỏ công đã làm ở bìa sổ.
2. Giữ bìa sổ, chỉ đổi trang trong: giữ cảnh mở sổ, nhưng phải nuôi hai kiểu hình ảnh.

Font: Figtree (font của bản tham khảo) thiếu 96/146 chữ có dấu tiếng Việt và ký hiệu `₫`, kiểm bằng bảng `cmap` của tệp trên Google Fonts và của kho gốc ngày 2026-12-24. Be Vietnam Pro nét 300 đến 600 đủ cả.

## Quyết định
Lựa chọn 1. Be Vietnam Pro cho toàn bộ chữ và số.

| Token | Mã | Dùng cho | Quy tắc |
|---|---|---|---|
| `page` | `#EEEFF1` | Nền trang | Chữ `ink` 15,1:1 |
| `card` | `#FFFFFF` | Thẻ | Chữ `ink` 17,3:1 |
| `deep` | `#0E3B39` | Thẻ tối | Chữ trắng 12,3:1, mint 9,1:1 |
| `teal` | `#2EC4B6` | Biểu đồ, trang trí trên thẻ tối | Cấm làm chữ hay đường biểu đồ trên nền sáng (2,2:1) |
| `mint` | `#7FF0E3` | Nút chính, mục đang chọn | Chữ luôn là `ink` (12,8:1), cấm chữ trắng (1,4:1) |
| `ink` | `#141C1B` | Chữ, nút đậm, viền focus, bộ lọc đang chọn (chọn người thân) | Chữ trắng 17,3:1 |
| `muted` | `#55605E` | Chữ phụ, viền ô nhập | 6,5:1 trên thẻ, 5,7:1 trên nền trang |
| `danger`, `dangerSoft` | `#A3231B`, `#FBE4E1` | Lỗi, dị ứng, hủy | 6,1:1 |
| `warn`, `warnSoft` | `#7A4B00`, `#FFF0D6` | Cần chú ý | 6,6:1 |

- Mint trên nền sáng chỉ đạt 1,2 đến 1,4:1: mục đang chọn phải có thêm dấu tích hoặc chữ đậm.
- Trạng thái luôn có chữ, không chỉ có màu.
- Bố cục theo bản tham khảo: tiêu đề trang 48, số ngày cỡ lớn nét 300, thẻ khuyết góc có nút mũi tên tròn, hàng dạng viên, dock nổi bốn mục luôn có nhãn chữ (bổ sung 2026-12-24 sau góp ý ở Duyệt 2).
- Cỡ chữ nội dung từ 16, phụ từ 14; `lineHeight` từ 1,25 để không cắt dấu chồng; vùng bấm từ 48.

### Bảng màu tối (bổ sung 2026-12-24, app di động)
Cùng tên token, khác giá trị. `apps/mobile/src/theme.test.ts` đo tương phản mọi cặp chữ và nền ở cả hai bảng: chữ từ 4,5:1, nền của mục đang chọn từ 3:1.

| Token | Sáng | Tối | Dùng cho |
|---|---|---|---|
| `page` | `#EEEFF1` | `#0F1615` | Nền trang |
| `card` | `#FFFFFF` | `#1B2524` | Thẻ |
| `raised` | `#FFFFFF` | `#273331` | Thanh tab, thanh ghim khi chọn giờ |
| `ink`, `muted` | `#141C1B`, `#55605E` | `#EDF2F1`, `#A6B3B1` | Chữ chính, chữ phụ |
| `mint`, `onMint` | `#7FF0E3`, `#141C1B` | như bên sáng | Nền mint và chữ trên đó, luôn là chữ đậm |
| `chosen`, `onChosen`, `chosenAccent` | `#141C1B`, `#FFFFFF`, `#7FF0E3` | `#EDF2F1`, `#141C1B`, `#0B5E57` | Người, ngày, giờ đang chọn |
| `danger`, `onDanger`, `dangerSoft` | `#A3231B`, `#FFFFFF`, `#FBE4E1` | `#FF9C92`, `#2A0E0B`, `#3B1B18` | Lỗi, dị ứng, hủy |
| `warn`, `warnSoft` | `#7A4B00`, `#FFF0D6` | `#FFC56B`, `#3A2A0F` | Cần chú ý |

- Chữ trên mint dùng `onMint`, không dùng `ink`, vì `ink` đổi màu theo nền.
- Style viết bằng `themed((colors) => ...)` trong `apps/mobile/src/themed.ts`, không gọi `StyleSheet.create` với màu cố định.
- Mã QR luôn đen trên nền trắng.
- Lựa chọn Theo máy, Sáng, Tối lưu theo máy (`expo-secure-store`), không theo tài khoản, để đọc được trước khi vẽ màn hình đầu tiên.

## Hệ quả
- `apps/mobile` bỏ `@shopify/react-native-skia` và Lora, vẽ icon bằng `react-native-svg`.
- `apps/web` theo cùng token nhưng làm ở kế hoạch riêng; nhánh `feat/ui-polish` không gộp.
