# Danh mục thuốc, tương tác, bệnh nền và xét nghiệm (đợt đầu, Phase 6A)

Tạo từ dữ liệu trong migration `lab_orders` và `drug_catalog_data` ngày 2026-12-24 để người dùng rà. Sửa danh mục thì sửa bằng migration mới, rồi cập nhật tệp này.

**Chưa có người có chuyên môn y, dược kiểm tra. Chỉ dùng cho đồ án với dữ liệu giả lập, không dùng để kê đơn thật.**

## Nguồn và giới hạn
- Mức độ tương tác và quy tắc bệnh nền lấy từ DDInter 2.0 (https://ddinter2.scbdd.com, CC BY-NC-SA 4.0, xem ngày 2026-12-24), tra từng cặp trên trang kiểm tra tương tác. Mỗi dòng trong CSDL ghi mã của DDInter. Quy đổi: Major thành `HIGH`, Moderate thành `MODERATE`, Minor thành `LOW`.
- Phần tiếng Việt về cơ chế và xử trí do Claude tóm tắt từ DDInter, không phải bản dịch chính thức. Cặp `MODERATE` chỉ có cơ chế, cặp `LOW` chỉ có mức độ.
- 32 hoạt chất tạo thành 496 cặp: 177 cặp có mức độ, 235 cặp DDInter ghi "Unknown", 84 cặp không có trong DDInter. **Không có dữ liệu không có nghĩa là an toàn**; giao diện kê đơn không được hiện là "an toàn".
- Chọn mã ICD-10 cho từng tên bệnh của DDInter là do Claude chọn, cần rà.
- Tên thuốc, dạng dùng, hàm lượng là kiến thức chung, chưa đối chiếu với danh mục của Cục Quản lý Dược. `registration_number` để trống cả 32 thuốc.
- Hai chỗ có thể cảnh báo quá tay, cần cân nhắc: (1) `bisoprolol` với `I50` để `HIGH` theo DDInter, nhưng thuốc này vẫn được dùng điều trị suy tim đã ổn định; (2) tiền tố `K7` gồm mọi bệnh gan từ `K70` đến `K77`, kể cả gan nhiễm mỡ nhẹ.
- Giá xét nghiệm là giả lập. Khoảng tham chiếu là khoảng thường gặp ở người lớn, chưa có nguồn, không phân biệt nam nữ, tuổi hay máy xét nghiệm.

## 32 thuốc
| Tên | Hoạt chất | Dạng dùng | Hàm lượng |
|---|---|---|---|
| Aldactone | spironolactone | viên nén bao phim | 25 mg |
| Amaryl | glimepiride | viên nén | 2 mg |
| Amoxicillin | amoxicillin | viên nang | 500 mg |
| Aspirin | acetylsalicylic acid | viên nén bao tan trong ruột | 81 mg |
| Augmentin | amoxicillin, clavulanic acid | viên nén bao phim | 500 mg/125 mg |
| Bactrim | sulfamethoxazole, trimethoprim | viên nén | 400 mg/80 mg |
| Brufen | ibuprofen | viên nén bao phim | 400 mg |
| Ciprobay | ciprofloxacin | viên nén bao phim | 500 mg |
| Clarityne | loratadine | viên nén | 10 mg |
| Concor | bisoprolol | viên nén bao phim | 5 mg |
| Coumadin | warfarin | viên nén | 5 mg |
| Coversyl | perindopril | viên nén bao phim | 5 mg |
| Digoxin | digoxin | viên nén | 0,25 mg |
| Efferalgan | paracetamol | viên sủi | 500 mg |
| Flagyl | metronidazole | viên nén bao phim | 250 mg |
| Glucophage | metformin | viên nén bao phim | 500 mg |
| Klacid | clarithromycin | viên nén bao phim | 500 mg |
| Lasix | furosemide | viên nén | 40 mg |
| Lipitor | atorvastatin | viên nén bao phim | 20 mg |
| Losec | omeprazole | viên nang | 20 mg |
| Medrol | methylprednisolone | viên nén | 16 mg |
| Mobic | meloxicam | viên nén | 7,5 mg |
| Norvasc | amlodipine | viên nén | 5 mg |
| Panadol | paracetamol | viên nén | 500 mg |
| Panadol Extra | caffeine, paracetamol | viên nén | 500 mg/65 mg |
| Plavix | clopidogrel | viên nén bao phim | 75 mg |
| Ultracet | paracetamol, tramadol | viên nén bao phim | 37,5 mg/325 mg |
| Ventolin | salbutamol | bình xịt định liều | 100 mcg/liều |
| Voltaren | diclofenac | viên nén bao tan trong ruột | 50 mg |
| Zinnat | cefuroxime | viên nén bao phim | 500 mg |
| Zocor | simvastatin | viên nén bao phim | 20 mg |
| Zoloft | sertraline | viên nén bao phim | 50 mg |

## 23 cặp tương tác mức cao (`HIGH`)
| Cặp | Cơ chế | Xử trí |
|---|---|---|
| acetylsalicylic acid + ibuprofen | Ibuprofen cạnh tranh với aspirin tại tiểu cầu, làm giảm tác dụng bảo vệ tim mạch của aspirin liều thấp và tăng nguy cơ loét, chảy máu tiêu hóa. | Tránh dùng ibuprofen thường xuyên ở người uống aspirin liều thấp; cân nhắc paracetamol. |
| acetylsalicylic acid + warfarin | Aspirin ức chế kết tập tiểu cầu và gây tổn thương niêm mạc tiêu hóa, làm tăng nguy cơ chảy máu dù ở liều thấp. | Nên tránh, trừ khi lợi ích lớn hơn nguy cơ; nếu dùng thì kiểm tra INR thường xuyên và theo dõi chảy máu. |
| amlodipine + simvastatin | Amlodipin ức chế CYP3A4, làm tăng nồng độ simvastatin và nguy cơ bệnh cơ, tiêu cơ vân. | Không dùng quá 20 mg simvastatin mỗi ngày; cân nhắc pravastatin hoặc rosuvastatin. |
| atorvastatin + clarithromycin | Clarithromycin ức chế CYP3A4, làm tăng nồng độ atorvastatin và nguy cơ bệnh cơ, tiêu cơ vân. | Cân nhắc lợi ích và nguy cơ; dùng liều statin thấp hơn, dặn người bệnh báo khi đau hoặc yếu cơ. |
| ciprofloxacin + glimepiride | Quinolon làm rối loạn đường huyết, có thể gây hạ đường huyết nặng khi dùng cùng sulfonylurea. | Theo dõi sát đường huyết, nhất là ở người cao tuổi hoặc suy thận. |
| ciprofloxacin + methylprednisolone | Corticoid làm tăng nguy cơ viêm gân, đứt gân của nhóm fluoroquinolon. | Thận trọng, nhất là ở người trên 60 tuổi. Dặn ngừng thuốc và báo ngay khi đau hoặc sưng gân. |
| ciprofloxacin + tramadol | Cùng hạ ngưỡng co giật, tăng nguy cơ co giật. | Thận trọng, nhất là ở người cao tuổi, động kinh hoặc có tiền sử co giật. |
| ciprofloxacin + warfarin | Quinolon có thể ức chế chuyển hóa warfarin và diệt vi khuẩn ruột sinh vitamin K, làm tăng tác dụng chống đông. | Theo dõi INR thường xuyên, chỉnh liều warfarin, nhất là khi bắt đầu hoặc ngừng thuốc kia. Dặn người bệnh báo ngay khi có dấu hiệu chảy máu. |
| clarithromycin + digoxin | Clarithromycin ức chế P-glycoprotein, làm tăng nồng độ digoxin và nguy cơ ngộ độc. | Theo dõi nồng độ và dấu hiệu ngộ độc digoxin, chỉnh liều khi bắt đầu hoặc ngừng clarithromycin. |
| clarithromycin + methylprednisolone | Clarithromycin ức chế CYP3A4, làm tăng nồng độ methylprednisolon và tác dụng phụ của corticoid. | Không nên phối hợp trừ khi lợi ích lớn hơn nguy cơ; nếu dùng thì cân nhắc giảm liều methylprednisolon. |
| clarithromycin + simvastatin | Clarithromycin ức chế mạnh CYP3A4, làm tăng rất nhiều nồng độ simvastatin và nguy cơ tiêu cơ vân. | Chống chỉ định phối hợp. Cân nhắc pravastatin hoặc rosuvastatin. |
| clarithromycin + warfarin | Clarithromycin có thể làm tăng mạnh tác dụng chống đông của warfarin ở một số người; cơ chế chưa rõ. | Theo dõi INR thường xuyên, chỉnh liều warfarin, nhất là khi bắt đầu hoặc ngừng thuốc kia. Dặn người bệnh báo ngay khi có dấu hiệu chảy máu. |
| clopidogrel + omeprazole | Omeprazol ức chế CYP2C19, làm giảm chuyển clopidogrel thành dạng có hoạt tính, giảm bảo vệ tim mạch. | Tránh phối hợp nếu có thể; chỉ dùng ở người có nguy cơ chảy máu tiêu hóa cao. |
| clopidogrel + warfarin | Cộng tác dụng chống kết tập tiểu cầu và chống đông, tăng nguy cơ chảy máu. | Thận trọng, theo dõi sát INR và dấu hiệu chảy máu. |
| diclofenac + warfarin | Thuốc chống viêm không steroid làm tăng tác dụng chống đông và nguy cơ chảy máu. | Chỉ dùng khi lợi ích lớn hơn nguy cơ; kiểm tra INR thường xuyên và theo dõi chảy máu. |
| ibuprofen + warfarin | Thuốc chống viêm không steroid làm tăng tác dụng chống đông và nguy cơ chảy máu. | Chỉ dùng khi lợi ích lớn hơn nguy cơ; kiểm tra INR thường xuyên và theo dõi chảy máu. |
| meloxicam + warfarin | Thuốc chống viêm không steroid làm tăng tác dụng chống đông và nguy cơ chảy máu. | Chỉ dùng khi lợi ích lớn hơn nguy cơ; kiểm tra INR thường xuyên và theo dõi chảy máu. |
| metronidazole + warfarin | Metronidazol ức chế CYP2C9, làm tăng nồng độ và tác dụng chống đông của warfarin. | Theo dõi INR thường xuyên, chỉnh liều warfarin, nhất là khi bắt đầu hoặc ngừng thuốc kia. Dặn người bệnh báo ngay khi có dấu hiệu chảy máu. |
| perindopril + spironolactone | Cùng làm giảm thải kali, tăng nguy cơ tăng kali máu. | Theo dõi kali máu và chức năng thận, đặc biệt ở người suy thận, đái tháo đường, cao tuổi. |
| perindopril + trimethoprim | Trimethoprim giảm thải kali ở ống thận, cộng tác dụng làm tăng kali máu. | Theo dõi kali máu và chức năng thận, đặc biệt ở người suy thận, đái tháo đường, cao tuổi. |
| sertraline + tramadol | Cộng tác dụng serotonin, tăng nguy cơ hội chứng serotonin. | Nên tránh phối hợp; nếu buộc dùng thì theo dõi sát, nhất là khi bắt đầu và khi tăng liều. |
| spironolactone + trimethoprim | Trimethoprim giảm thải kali ở ống thận, cộng tác dụng làm tăng kali máu. | Theo dõi kali máu và chức năng thận, đặc biệt ở người suy thận, đái tháo đường, cao tuổi. |
| sulfamethoxazole + warfarin | Sulfonamid ức chế CYP2C9, làm tăng nồng độ và tác dụng chống đông của warfarin. | Theo dõi INR thường xuyên, chỉnh liều warfarin, nhất là khi bắt đầu hoặc ngừng thuốc kia. Dặn người bệnh báo ngay khi có dấu hiệu chảy máu. |

## Quy tắc thuốc với bệnh nền
`M01A` là nhóm thuốc chống viêm không steroid, `C10AA` là nhóm statin. Mã bệnh là tiền tố ICD-10.

| Thuốc hoặc nhóm | Mã bệnh | Mức | Ghi chú |
|---|---|---|---|
| acetylsalicylic acid | D66, D67, D68 | HIGH | Chống chỉ định khi có rối loạn chảy máu. |
| acetylsalicylic acid | J45 | HIGH | Chống chỉ định nếu từng lên cơn hen hoặc dị ứng sau khi dùng aspirin hay thuốc chống viêm không steroid. |
| acetylsalicylic acid | K25, K26, K27, K28 | HIGH | Aspirin có thể gây chảy máu và tổn thương niêm mạc tiêu hóa. |
| acetylsalicylic acid | N18 | HIGH | Salicylat thải qua thận; thận trọng khi suy thận, nhất là suy nặng. |
| bisoprolol | I44 | HIGH | Chống chỉ định khi blốc nhĩ thất trên độ 1 và chưa có máy tạo nhịp. |
| bisoprolol | I50 | HIGH | Nói chung không dùng khi suy tim mất bù. |
| bisoprolol | J45 | MODERATE | Có thể gây co thắt phế quản; nói chung tránh dùng ở người hen. |
| ciprofloxacin | G40 | HIGH | Có thể kích thích thần kinh trung ương và gây co giật. |
| ciprofloxacin | G70.0 | HIGH | Có thể làm yếu cơ nặng thêm ở người nhược cơ. |
| digoxin | E87.6 | HIGH | Hạ kali máu làm tim nhạy hơn với độc tính của digoxin. |
| digoxin | I44 | HIGH | Làm chậm dẫn truyền nhĩ thất, blốc có thể nặng thêm. |
| digoxin | I45.6 | HIGH | Có thể tăng dẫn truyền qua đường phụ trong hội chứng Wolff-Parkinson-White. |
| digoxin | N18 | HIGH | Digoxin thải chủ yếu qua thận, suy thận dễ gây ngộ độc. |
| metformin | N18 | HIGH | Suy thận làm tăng nguy cơ nhiễm toan lactic; kiểm tra chức năng thận trước khi dùng. |
| methylprednisolone | E10, E11 | MODERATE | Corticoid có thể làm tăng đường huyết. |
| methylprednisolone | K25, K26, K27, K28 | MODERATE | Thận trọng khi có loét dạ dày, tá tràng. |
| nhóm C10AA | K7 | HIGH | Chống chỉ định khi bệnh gan đang hoạt động hoặc men gan tăng kéo dài không rõ nguyên nhân. |
| nhóm M01A | J45 | HIGH | Chống chỉ định nếu từng lên cơn hen hoặc dị ứng sau khi dùng aspirin hay thuốc chống viêm không steroid. |
| nhóm M01A | K25, K26, K27, K28 | HIGH | Thuốc chống viêm không steroid có thể gây loét, chảy máu, thủng đường tiêu hóa. |
| nhóm M01A | N18 | HIGH | Có thể làm giảm tưới máu thận và gây tổn thương thận. |
| nhóm M01A | I10 | MODERATE | Có thể làm huyết áp tăng thêm. |
| nhóm M01A | I50 | MODERATE | Gây giữ nước và phù; tránh dùng khi suy tim nặng. |
| paracetamol | K7 | HIGH | Người suy gan có nguy cơ ngộ độc paracetamol cao hơn. |
| perindopril | D84.1, T78.3 | HIGH | Chống chỉ định khi từng phù mạch vô căn hoặc phù mạch di truyền. |
| perindopril | E87.5 | HIGH | Có thể làm kali máu tăng thêm. |
| spironolactone | E87.5 | HIGH | Chống chỉ định khi kali máu tăng. |
| spironolactone | N18 | HIGH | Nguy cơ tăng kali máu nặng; chống chỉ định khi suy thận cấp hoặc tiến triển. |
| tramadol | J96 | HIGH | Chống chỉ định khi suy hô hấp nặng. |
| tramadol | K56 | HIGH | Chống chỉ định khi tắc ruột hoặc liệt ruột. |
| tramadol | G40 | MODERATE | Có thể gây co giật ở người động kinh. |
| warfarin | D66, D67, D68 | HIGH | Nói chung chống chỉ định khi có tạng chảy máu. |
| warfarin | K7 | HIGH | Suy gan làm tăng đáp ứng với thuốc chống đông. |

## 12 dịch vụ xét nghiệm
| Mã | Tên | Mẫu | Giá giả lập (đồng) | Chỉ số và khoảng tham chiếu |
|---|---|---|---|---|
| CBC | Tổng phân tích tế bào máu | Máu toàn phần | 60000 | Bạch cầu 4–10 G/L; Hồng cầu 3.8–5.8 T/L; Hemoglobin 120–170 g/L; Hematocrit 36–50 %; Tiểu cầu 150–400 G/L |
| ELEC | Điện giải đồ | Huyết thanh | 60000 | Natri 135–145 mmol/L; Kali 3.5–5.0 mmol/L; Clo 98–106 mmol/L |
| GLU | Glucose máu lúc đói | Huyết tương | 30000 | Glucose 3.9–6.1 mmol/L |
| HBA1C | HbA1c | Máu toàn phần | 120000 | HbA1c ≤ 5.6 % |
| INR | Thời gian prothrombin và INR | Huyết tương citrat | 65000 | INR 0.8–1.2 |
| LIPID | Bộ mỡ máu | Huyết thanh | 130000 | Cholesterol toàn phần ≤ 5.2 mmol/L; Triglycerid ≤ 1.7 mmol/L; HDL-C ≥ 1.0 mmol/L; LDL-C ≤ 3.4 mmol/L |
| LIVER | Men gan | Huyết thanh | 70000 | AST (GOT) ≤ 40 U/L; ALT (GPT) ≤ 40 U/L; GGT ≤ 60 U/L |
| RENAL | Chức năng thận | Huyết thanh | 70000 | Urê 2.5–7.5 mmol/L; Creatinin 53–115 µmol/L |
| THYROID | Chức năng tuyến giáp | Huyết thanh | 220000 | TSH 0.4–4.0 mIU/L; FT4 12–22 pmol/L |
| URIC | Acid uric máu | Huyết thanh | 35000 | Acid uric 150–420 µmol/L |
| URINE | Tổng phân tích nước tiểu | Nước tiểu | 40000 | pH 5.0–8.0; Tỷ trọng 1.005–1.030; Protein (ghi chữ); Glucose (ghi chữ); Bạch cầu (ghi chữ); Nitrit (ghi chữ) |
| XRCHEST | X-quang ngực thẳng | không | 120000 | Kết luận (ghi chữ) |

## 124 cặp tương tác mức vừa (`MODERATE`)
| Cặp | Cơ chế |
|---|---|
| acetylsalicylic acid + amlodipine; amlodipine + diclofenac; amlodipine + ibuprofen; amlodipine + meloxicam | Thuốc ức chế cyclooxygenase có thể làm giảm tác dụng hạ huyết áp của thuốc chẹn kênh calci. |
| acetylsalicylic acid + ciprofloxacin; ciprofloxacin + diclofenac; ciprofloxacin + ibuprofen; ciprofloxacin + meloxicam | Thuốc chống viêm không steroid có thể làm tăng độc tính thần kinh trung ương của fluoroquinolon. |
| acetylsalicylic acid + clopidogrel | Cộng tác dụng ức chế kết tập tiểu cầu. |
| acetylsalicylic acid + diclofenac; acetylsalicylic acid + meloxicam | Dùng aspirin cùng thuốc chống viêm không steroid làm tăng nguy cơ loét, chảy máu tiêu hóa. |
| acetylsalicylic acid + digoxin; diclofenac + digoxin; digoxin + ibuprofen | Có thể làm giảm thải digoxin qua thận, tăng nồng độ digoxin. |
| acetylsalicylic acid + glimepiride; diclofenac + glimepiride; glimepiride + ibuprofen; glimepiride + meloxicam; glimepiride + perindopril; glimepiride + sertraline; glimepiride + sulfamethoxazole | Có thể làm tăng tác dụng hạ đường huyết của sulfonylurea. |
| acetylsalicylic acid + methylprednisolone | Corticoid có thể làm giảm nồng độ salicylat; nồng độ này có thể tăng lại khi ngừng corticoid. |
| acetylsalicylic acid + perindopril | Aspirin có thể làm giảm tác dụng giãn mạch và hạ huyết áp của thuốc ức chế men chuyển. |
| acetylsalicylic acid + sertraline; clopidogrel + sertraline; diclofenac + sertraline; ibuprofen + sertraline; meloxicam + sertraline; sertraline + warfarin | Thuốc ức chế tái thu hồi serotonin làm tăng nguy cơ chảy máu. |
| amlodipine + atorvastatin; atorvastatin + ciprofloxacin; ciprofloxacin + simvastatin | Ức chế CYP3A4 có thể làm tăng nồng độ statin. |
| amlodipine + bisoprolol | Có thể cộng tác dụng làm chậm nhịp tim, giảm dẫn truyền và sức co bóp cơ tim. |
| amlodipine + ciprofloxacin; amlodipine + clarithromycin | Ức chế CYP3A4 có thể làm tăng nồng độ amlodipin. |
| amlodipine + methylprednisolone; bisoprolol + methylprednisolone; methylprednisolone + perindopril; methylprednisolone + spironolactone | Corticoid gây giữ muối nước, có thể làm giảm tác dụng hạ huyết áp. |
| amoxicillin + warfarin | Penicillin đôi khi làm tăng nguy cơ chảy máu ở người dùng thuốc chống đông; cơ chế chưa rõ. |
| atorvastatin + clopidogrel | Atorvastatin cạnh tranh CYP3A4, có thể làm giảm hoạt hóa clopidogrel. |
| atorvastatin + digoxin | Atorvastatin liều cao có thể làm tăng nhẹ nồng độ digoxin. |
| atorvastatin + metronidazole; atorvastatin + simvastatin; metronidazole + simvastatin | Cùng có thể gây bệnh thần kinh ngoại biên, nguy cơ tăng khi dùng chung. |
| atorvastatin + omeprazole; omeprazole + simvastatin | Thuốc ức chế bơm proton có thể làm tăng nồng độ statin và nguy cơ bệnh cơ; chứng cứ từ ca báo cáo. |
| bisoprolol + diclofenac; bisoprolol + ibuprofen; bisoprolol + meloxicam | Thuốc chống viêm không steroid ức chế prostaglandin ở thận, có thể làm giảm tác dụng hạ huyết áp của thuốc chẹn beta. |
| bisoprolol + digoxin | Cùng làm chậm dẫn truyền nhĩ thất và nhịp tim, tăng nguy cơ nhịp chậm. |
| bisoprolol + furosemide; bisoprolol + spironolactone | Thuốc lợi tiểu cùng thuốc chẹn beta có thể làm tăng đường huyết và triglycerid ở một số người. |
| bisoprolol + glimepiride | Thuốc chẹn beta có thể che dấu hiệu hạ đường huyết như run, tim nhanh. |
| bisoprolol + salbutamol | Thuốc chẹn beta có thể làm xấu chức năng hô hấp ở người hen hoặc bệnh phổi tắc nghẽn. |
| caffeine + ciprofloxacin | Ciprofloxacin ức chế CYP1A2, làm tăng nồng độ và tác dụng của cafein. |
| cefuroxime + furosemide | Furosemid có thể làm tăng độc tính trên thận của một số cephalosporin. |
| cefuroxime + omeprazole | Giảm acid dạ dày có thể làm giảm hấp thu cefuroxim axetil. |
| cefuroxime + warfarin | Cephalosporin có thể làm tăng tác dụng chống đông của warfarin. |
| ciprofloxacin + clarithromycin; ciprofloxacin + sertraline; clarithromycin + tramadol | Cùng có thể kéo dài khoảng QT, tăng nguy cơ loạn nhịp thất. |
| ciprofloxacin + metformin | Quinolon có thể làm rối loạn đường huyết, cả tăng và hạ. |
| ciprofloxacin + salbutamol; clarithromycin + salbutamol; salbutamol + sertraline; salbutamol + tramadol | Salbutamol có thể kéo dài khoảng QT và gây mất kali; nguy cơ loạn nhịp tăng khi dùng cùng thuốc kéo dài QT. |
| clarithromycin + clopidogrel | Clarithromycin ức chế CYP3A4, có thể làm giảm hoạt hóa clopidogrel. |
| clarithromycin + glimepiride | Clarithromycin có thể làm tăng tác dụng hạ đường huyết của sulfonylurea, nhất là ở người cao tuổi, suy thận. |
| clarithromycin + metformin | Có báo cáo hạ đường huyết khi dùng clarithromycin cùng thuốc đái tháo đường. |
| clarithromycin + sertraline | Clarithromycin có thể làm tăng nồng độ sertralin, tăng nguy cơ hội chứng serotonin. |
| clopidogrel + diclofenac; clopidogrel + ibuprofen; clopidogrel + meloxicam | Có thể cộng tác dụng ức chế tiểu cầu, tăng nguy cơ chảy máu tiêu hóa. |
| clopidogrel + tramadol | Opioid có thể làm chậm và giảm hấp thu clopidogrel. |
| diclofenac + furosemide; diclofenac + spironolactone; furosemide + ibuprofen; furosemide + meloxicam; ibuprofen + spironolactone; meloxicam + spironolactone | Thuốc chống viêm không steroid ức chế prostaglandin ở thận, có thể làm giảm chức năng thận khi dùng cùng thuốc lợi tiểu. |
| diclofenac + ibuprofen; diclofenac + meloxicam; ibuprofen + meloxicam | Dùng cùng lúc hai thuốc chống viêm không steroid làm tăng nguy cơ loét, chảy máu, thủng đường tiêu hóa. |
| diclofenac + metformin; ibuprofen + metformin; meloxicam + metformin | Thuốc chống viêm không steroid có thể làm tăng nguy cơ nhiễm toan lactic của metformin. |
| diclofenac + methylprednisolone; ibuprofen + methylprednisolone; meloxicam + methylprednisolone | Dùng corticoid cùng thuốc chống viêm không steroid làm tăng nguy cơ loét, chảy máu tiêu hóa. |
| diclofenac + perindopril; ibuprofen + perindopril; meloxicam + perindopril | Thuốc chống viêm không steroid ức chế prostaglandin ở thận, có thể làm giảm tác dụng hạ huyết áp của thuốc ức chế men chuyển. |
| digoxin + furosemide | Furosemid gây hạ kali và magiê máu, làm tăng nguy cơ loạn nhịp do digoxin. |
| digoxin + metformin | Về lý thuyết, digoxin cạnh tranh thải trừ ở thận với metformin. |
| digoxin + methylprednisolone | Corticoid có thể gây hạ kali máu, làm tăng nguy cơ ngộ độc digoxin. |
| digoxin + omeprazole | Omeprazol có thể làm tăng hấp thu digoxin. |
| digoxin + perindopril | Thuốc ức chế men chuyển có thể làm giảm thải digoxin qua thận. |
| digoxin + salbutamol | Salbutamol có thể làm giảm nồng độ digoxin trong máu. |
| digoxin + tramadol | Có báo cáo hiếm về ngộ độc digoxin khi dùng cùng tramadol; cơ chế chưa rõ. |
| furosemide + glimepiride; glimepiride + methylprednisolone; glimepiride + salbutamol; metformin + methylprednisolone; metformin + salbutamol | Có thể làm tăng đường huyết, giảm hiệu quả của thuốc đái tháo đường. |
| furosemide + metformin | Furosemid có thể làm tăng nồng độ metformin; metformin có thể làm giảm nồng độ furosemid. |
| furosemide + methylprednisolone; furosemide + salbutamol | Cùng gây mất kali, tăng nguy cơ hạ kali máu. |
| furosemide + omeprazole | Dùng omeprazol kéo dài có thể gây hạ magiê máu, nguy cơ tăng khi dùng cùng thuốc lợi tiểu. |
| furosemide + perindopril | Cộng tác dụng, dễ gây tụt huyết áp và giảm thể tích tuần hoàn. |
| furosemide + sertraline; sertraline + spironolactone | Thuốc lợi tiểu làm tăng nguy cơ hạ natri máu của thuốc ức chế tái thu hồi serotonin. |
| glimepiride + metformin | Cộng tác dụng hạ đường huyết, tăng nguy cơ hạ đường huyết. |
| glimepiride + warfarin | Warfarin có thể đẩy glimepirid khỏi protein huyết tương, làm tăng tác dụng hạ đường huyết. |
| meloxicam + sulfamethoxazole | Ức chế CYP2C9 có thể làm tăng nồng độ meloxicam. |
| metformin + perindopril | Thuốc ức chế men chuyển có thể làm tăng tác dụng hạ đường huyết. |
| metformin + spironolactone | Lợi tiểu gây mất nước, giảm chức năng thận, có thể làm tăng nguy cơ nhiễm toan lactic của metformin. |
| metformin + trimethoprim | Trimethoprim có thể làm giảm thải metformin qua thận. |
| metformin + warfarin | Metformin có thể làm giảm tác dụng chống đông của warfarin. |
| methylprednisolone + warfarin | Corticoid có thể làm thay đổi tác dụng của warfarin theo cả hai chiều. |
| omeprazole + warfarin | Omeprazol đôi khi làm tăng tác dụng chống đông của warfarin. |
| paracetamol + warfarin | Paracetamol có thể làm tăng tác dụng chống đông của warfarin; cơ chế chưa rõ, dữ liệu chưa thống nhất. |
| tramadol + warfarin | Tramadol có thể làm tăng tác dụng chống đông của warfarin; có báo cáo hiếm về tăng INR và chảy máu. |
| trimethoprim + warfarin | Kháng sinh có thể làm tăng tác dụng chống đông của warfarin; cơ chế chưa rõ. |

## 30 cặp tương tác mức nhẹ (`LOW`)
acetylsalicylic acid + bisoprolol; acetylsalicylic acid + caffeine; acetylsalicylic acid + furosemide; acetylsalicylic acid + omeprazole; acetylsalicylic acid + spironolactone; amlodipine + perindopril; amoxicillin + clarithromycin; atorvastatin + warfarin; ciprofloxacin + furosemide; ciprofloxacin + metronidazole; ciprofloxacin + omeprazole; ciprofloxacin + sulfamethoxazole; clarithromycin + loratadine; clarithromycin + metronidazole; clarithromycin + omeprazole; clarithromycin + sulfamethoxazole; clopidogrel + glimepiride; digoxin + spironolactone; digoxin + trimethoprim; glimepiride + omeprazole; methylprednisolone + salbutamol; metronidazole + salbutamol; metronidazole + sertraline; metronidazole + sulfamethoxazole; metronidazole + tramadol; salbutamol + sulfamethoxazole; sertraline + sulfamethoxazole; simvastatin + warfarin; spironolactone + warfarin; sulfamethoxazole + tramadol.
