# ADR-0004: Ngôn ngữ thiết kế teal/mint cho app và web

- **Ngày**: 2026-12-24
- **Trạng thái**: đã chấp nhận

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

## Hệ quả
- `apps/mobile` bỏ `@shopify/react-native-skia` và Lora, vẽ icon bằng `react-native-svg`.
- `apps/web` theo cùng token nhưng làm ở kế hoạch riêng; nhánh `feat/ui-polish` không gộp.
