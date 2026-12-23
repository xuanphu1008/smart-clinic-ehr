# App bệnh nhân `apps/mobile`: "Sổ tay khám bệnh bỏ túi" (auth và chuyển động)

- **Ngày**: 2026-12-23
- **Trạng thái**: đã thay thế bởi `2026-12-24-ngon-ngu-thiet-ke-va-app-benh-nhan.md` (phần xác thực vẫn dùng)
- **Nhánh**: `feat/mobile-so-tay`, cắt từ `main`

## Context

Bản web trên `feat/ui-polish` bị đánh giá là phẳng, bóng đổ kém, khuy cài trông như ghim bản đồ. Hướng mới: làm app di động đạt chất lượng trước, sau đó mới đồng bộ ngược sang web. `feat/ui-polish` **giữ nguyên, không gộp**.

Xong khi: trên điện thoại Android thật, người dùng đi được trọn luồng sổ khép → tag mở thành form → đăng nhập → bật khuy, lật bìa → trang chủ; đủ 6 trụ cột; bạn xem và chấp nhận.

## Hiện trạng đã khảo sát

- Expo `~58.1.3`, React Native `0.88.2`, React `19.3.0`, TypeScript.
- `App.tsx` chỉ là màn mẫu. **Chưa có màn hình, thư viện UI/motion, client Supabase hay logic xác thực nào.** Vì vậy không có gì để "giữ nguyên" trên mobile; app sẽ lặp đúng luật của web.
- Máy này có Node 24, Android SDK, một máy ảo `XP`. `adb` không nằm trong PATH (gọi bằng đường dẫn đầy đủ). Chưa có điện thoại cắm vào.
- Skill: `ui-ux-pro-max`, `frontend-design`, `react-native-skills`, `composition-patterns` đều có và đã gọi. Gợi ý mặc định của `ui-ux-pro-max` (neumorphism, xanh cyan) không dùng vì trái bảng màu đã chốt.

## Đã chốt với bạn

1. Đăng ký **không mật khẩu** như cũ: xong thì hiện "Kiểm tra hộp thư", sổ vẫn khép; đặt mật khẩu trên web. Sổ chỉ mở khi đăng nhập.
2. Trang trong: lời chào, danh sách hồ sơ gia đình (chỉ đọc), đăng xuất.
3. Duyệt trên điện thoại Android thật, Expo Go, nối USB.

## Thư viện cần cài (trong `apps/mobile`, bằng `npx expo install`)

| Thư viện | Phiên bản theo Expo 58 | Vì sao |
|---|---|---|
| `react-native-reanimated`, `react-native-worklets` | 4.7.1, 0.13.0 | Spring, lật 3D, stagger trên UI thread |
| `@shopify/react-native-skia` | 2.14.0 | Vân da, chỉ khâu đứt nét, highlight kim loại, vignette, chồng giấy |
| `expo-haptics` | ~58.0.8 | Rung khi lỗi, mở khuy, thành công |
| `react-native-keyboard-controller` | 1.22.7 | Bàn phím không che nút khi tag bung |
| `react-native-safe-area-context` | ~5.11.1 | Tai thỏ, thanh điều hướng |
| `expo-font`, `@expo-google-fonts/be-vietnam-pro`, `@expo-google-fonts/mali` | ~58.0.12 | Chữ Việt, cùng cặp font với web |
| `@react-native-community/datetimepicker` | 9.2.1 | Chọn ngày sinh |
| `@supabase/supabase-js`, `expo-secure-store` | theo `packages/shared`, ~58.0.4 | Xác thực; phiên lưu mã hóa, chia khúc dưới 2048 byte |
| `expo-crypto` | ~58.0.9 | Sinh mật khẩu ngẫu nhiên lúc đăng ký |

Không cài: `gesture-handler` (`Pressable` đủ và giữ khả năng tiếp cận), `linear-gradient`, `react-native-svg` (Skia lo phần vẽ), thư viện điều hướng (một màn, chuyển theo trạng thái). Bóng nhiều lớp dùng `boxShadow` có sẵn của React Native.

## Bảng thiết kế

Bản đầu (bìa xanh nhạt, chỉ khâu, hai khuy, Mali) bị từ chối ngày 2026-12-23. Bản hiện hành theo hướng tối giản, lì mịn:

| Vai trò | Mã |
|---|---|
| Mặt bàn | `#F3F0EA` → `#E8E3D8` |
| Bìa | `#3F5E4E`, sáng nhất `#466856`, gáy `#355042`, chữ `#F4F1EA` (5.5 đến 7.8:1) |
| Giấy | `#FCFBF7`, chữ `#1F2D27` |
| Cognac | `#7C5A41`, chữ `#FAF7F2` (5.8:1) |
| Đồng mờ, ruy-băng, chồng giấy | `#B08D57`, `#2E4438`, `#EAE4D7` |

- Sổ rộng 79% màn hình, tỷ lệ 0.72, căn giữa.
- Bìa (v3, chiều sâu 2.5D, hình học không nghiêng): gradient xéo, rãnh bản lề lõm, viền mép sáng/tối, đường dập chìm; "Smart Clinic" và biểu tượng vẽ bằng Skia có bóng trong; dải sáng mờ 6% dịch theo cảm biến trọng lực (không có cảm biến thì theo ngón tay; giảm chuyển động thì đứng yên). Không noise, không chỉ khâu.
- Một khuy bên phải: tai da mảnh, nút đồng mờ.
- Chồng giấy 4dp có vạch kẽ; ruy-băng đuôi én; bóng tiếp xúc đứng yên, bóng môi trường dịch tối đa 3dp.
- Trang giấy: bóng gáy mềm, chấm bi mờ.
- Chữ: Lora cho tên trên bìa, Be Vietnam Pro cho phần còn lại (nội dung và nút từ 16, dòng phụ trang trí trên bìa 13).
- Mở: rung nhẹ, khuy bật 200ms, bìa xoay 180° trong 750ms, mờ dần từ 90° đến 125°, bóng quét trang tới 90°. Đóng chạy ngược, khuy cài sau cùng. Giảm chuyển động: mờ dần 200ms.

Các mục Bố cục, Kịch bản và Cấu trúc bên dưới còn nhắc hai khuy, chỉ khâu, vân da và Mali: đọc theo bảng này.

## Bố cục

```
 SỔ KHÉP                 TAG MỞ FORM             TRONG SỔ
┌───────────────┐      ┌───────────────┐      ┌───────────────┐
│ ▒ Smart Clinic│      │ ▒ Smart Clinic│      │┊ Chào, …      │
│ ▒             │      │ ▒┌───o───────┐│      │┊              │
│◖▒┌───o──────┐◗│      │◖▒│ Đăng nhập ││◗     │┊ Hồ sơ gia đình│
│ ▒│Đăng nhập ││      │ ▒│ Email     ││      │┊ ┌───────────┐ │
│ ▒│Đăng ký   ││      │ ▒│ Mật khẩu  ││      │┊ │ Bản thân  │ │
│◖▒└──────────┘◗│      │ ▒│ [Mở sổ]   ││      │┊ └───────────┘ │
│ ▒             │      │ ▒└Đăng ký · ✕┘│      │┊  [Đăng xuất] │
└──▌────────────┘≡     └──▌────────────┘≡     └───────────────┘≡
 ▒ gáy   ◖◗ khuy   ▌ ruy-băng   ≡ chồng giấy   o lỗ đinh tán
```

Form đăng ký dài hơn màn hình: tag cuộn bên trong, khuy và gáy đứng yên, nút gửi nằm trên bàn phím.

## Kịch bản chuyển động

| Lúc | Chuyển động | Thông số |
|---|---|---|
| Vào app | sổ đặt xuống bàn | `withSpring` duration 500, dampingRatio 0.8; tag rơi trễ 120ms và lắc nhẹ quanh đinh tán (±2°) |
| Sổ đứng yên | thở | scale 1↔1.006, chu kỳ 3.6s; tắt khi form mở hoặc giảm chuyển động |
| Nhấn nút | lún | scale 0.97, bóng thu một nửa, spring 150 / 0.9 |
| Chọn chế độ | tag giãn thành form | `LinearTransition.springify()` duration 420, dampingRatio 0.85; ô nhập trượt lên 12dp so le 45ms |
| Đổi Đăng nhập ↔ Đăng ký, thu gọn | cùng tag đó morph | như trên, nội dung cũ mờ ra 120ms |
| Đang gửi | tag tự có mũi chỉ chạy quanh viền | nét đứt dịch liên tục |
| Lỗi | tag lắc ±8dp 3 nhịp, `notificationAsync(Error)` | 280ms |
| Đăng ký xong | dấu mực "Kiểm tra hộp thư" đóng xuống | scale 1.4→1, 250ms |
| Mở sổ 1 | tick mực, rung Success | 0–250ms |
| Mở sổ 2 | tag mờ đi, hai nút đồng bật, quai văng ra | 200–450ms, khuy phải trễ 80ms, `impactAsync(Light)` |
| Mở sổ 3 | bìa lật quanh gáy: `perspective 1200`, `rotateY 0→-105°`, `transformOrigin: left`; bóng quét qua trang | 350–1050ms; đổi sang mặt trong ở -90° |
| Mở sổ 4 | nội dung trang trượt vào so le 60ms | từ 800ms, tổng khoảng 1.1s |
| Đăng xuất | đóng sổ, chạy ngược | khoảng 0.6s |

**Giảm chuyển động:** bỏ thở, lắc, lật 3D, stagger; thay bằng mờ chéo 200ms. Rung vẫn giữ (hệ thống tự tắt nếu người dùng đã tắt).

## Cấu trúc (trong `apps/mobile`)

```
App.tsx                 nạp font, provider, chọn cảnh
src/theme.ts            màu, chữ, bóng, spring
src/lib/supabase.ts     client, lưu phiên bằng SecureStore
src/auth/               AuthProvider (state, actions), đăng nhập, đăng ký
src/book/               Book, Book.Cover, Book.Pages, Clasp, Leather, phase.ts
src/tag/                NameTag, TagChoices, LoginForm, RegisterForm, CheckEmailSlip
src/home/               HomePage, ProfileRow
src/ui/                 StampButton, Field, InkStamp
```

- Ghép component theo `composition-patterns`: mỗi chế độ là một component riêng, không dùng cờ boolean; `AuthProvider` là nơi duy nhất biết cách xác thực.
- `phase.ts`: máy trạng thái thuần `choices → login | register → checkEmail`, `login → unlocking → open → closing`. Mở app khi còn phiên thì đi thẳng vào mở sổ.

## Xác thực (lặp đúng luật web, dùng lại `packages/shared`)

- Dùng: `loginSchema`, `registerSchema`, `POLICY_VERSION`, `fetchCurrentUser` (`src/auth.ts`), `fetchProfiles` (`src/profiles.ts`), `RELATIONSHIP_LABELS`, `GENDER_LABELS`, `errorMessage`.
- Thông báo lỗi lấy nguyên văn từ `apps/web/src/app/(auth)/actions.ts`; email đã tồn tại vẫn hiện như đăng ký mới.
- Chỉ vai trò `patient` và tài khoản đang hoạt động được mở sổ; còn lại đăng xuất và báo lỗi.
- "Quên mật khẩu" và "Chính sách dữ liệu" mở trang web sẵn có.
- `.env` (không commit) và `.env.example` cho `EXPO_PUBLIC_SUPABASE_URL`, khóa publishable, URL web. Khi nối USB dùng `adb reverse` cho cổng 54321, 3000, 8081.
- Không sửa migration, RLS, RPC, `packages/shared`, `apps/web`.

## Khác kế hoạch khi thực thi (2026-12-23)

- Bỏ `react-native-keyboard-controller`: `KeyboardProvider` chèn lề tạo dải trắng trong Expo Go; dùng `KeyboardAvoidingView` có sẵn của React Native.
- Không tạo `AuthProvider`: chỉ có một màn, `src/auth/actions.ts` là nơi duy nhất biết cách xác thực, `App.tsx` giữ trạng thái.
- Chưa làm: chuyển động thở, tag rơi lúc vào app, mũi chỉ chạy khi đang gửi, ô nhập trượt so le.
- Nhân viên đăng nhập thì thấy câu "Ứng dụng này dành cho bệnh nhân…"; tài khoản bị khóa thấy câu như web.

## Làm lại lớp UI (bản v2, 2026-12-23)

Giao diện ở `6ab315f` bị đánh giá 3/10. Bản v2 theo đặc tả của người dùng cùng ngày: màu 60–30–10, tag nhỏ trên bìa, form là phiếu giấy kem, đăng ký hai bước, trang trong kín màn hình. Xác thực, máy trạng thái và `packages/shared` giữ nguyên.

- "Mờ dịu" làm bằng lớp phủ màu bàn, không làm nhòe (sẽ phải thêm thư viện).
- Icon vẽ bằng Skia phải có `androidWarmup`, nếu không thỉnh thoảng trống trên Android.
- Không giảm độ đục trực tiếp cả cuốn sổ: Android áp riêng từng lớp nên chấm lưới trang giấy lộ qua bìa.

## Trình tự làm

1. Nhánh `feat/mobile-so-tay` cắt từ `main`. Ghi kế hoạch này vào `docs/03-plans/2026-12-23-mobile-so-tay-auth-motion.md`.
2. Cài thư viện, chạy `expo-doctor`.
3. **Thử nghiệm sớm trên điện thoại**: bìa có Skia lật 3D quanh gáy, và một khuy cài. Gửi bạn ảnh/video để duyệt chất liệu **trước khi làm tiếp**. Nếu Skia lật không ổn trên Android thì chụp bìa thành ảnh tĩnh rồi lật ảnh.
4. Sổ khép và tag (tĩnh), rồi morph và form.
5. Nối xác thực, mở sổ, trang chủ, đóng sổ.
6. Giảm chuyển động, lỗi, bàn phím, rà tương phản và vùng bấm.
7. Cập nhật `PROGRESS.md`, `CLAUDE.md` (hướng mới: mobile trước), `apps/mobile/README.md`, `docs/05-testing/README.md`.

Commit cục bộ theo từng bước; không push, không gộp.

## Kiểm chứng

- `npm run typecheck`, `npx expo-doctor` trong `apps/mobile`.
- `node --test` cho `phase.ts` và bộ lưu phiên chia khúc (viết test trước, không thêm thư viện).
- Trên điện thoại: đăng ký → thư ở Mailpit → đặt mật khẩu trên web → đăng nhập → mở sổ; sai mật khẩu; chưa xác nhận email; tài khoản nhân viên; tài khoản bị khóa; mở lại app còn phiên; đăng xuất; bật giảm chuyển động; bàn phím ở form đăng ký; cỡ chữ hệ thống lớn.
- Tôi chụp màn hình và quay video qua `adb`; bạn duyệt cảm giác rung và độ mượt trên tay.

## Cần bạn chuẩn bị và rủi ro

- Điện thoại Android bật USB debugging, cài Expo Go bản hỗ trợ SDK 58 (chưa kiểm được Play Store đã có bản đó chưa; nếu chưa, Expo CLI cài qua USB).
- Độ mượt 60fps chỉ kết luận được trên máy của bạn.
- Sổ khép dạng này chiếm cả màn; điện thoại rất nhỏ kèm cỡ chữ lớn sẽ phải cuộn trong tag.
