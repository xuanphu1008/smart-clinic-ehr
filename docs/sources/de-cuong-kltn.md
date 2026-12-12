TRƯỜNG ĐẠI HỌC TÀI NGUYÊN VÀ MÔI TRƯỜNG HÀ NỘI  
**KHOA CÔNG NGHỆ THÔNG TIN**

**CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM**  
**Độc lập – Tự do – Hạnh phúc**  
*Hà Nội, ngày 20 tháng 11 năm 2026*

**ĐỀ CƯƠNG KHÓA LUẬN TỐT NGHIỆP ĐẠI HỌC**

Tên đề tài: **Nghiên cứu và phát triển hệ thống dịch vụ y tế thông minh và quản lý hồ sơ sức khỏe đa nền tảng tích hợp trí tuệ nhân tạo**

Giảng viên hướng dẫn : ThS.Trịnh Thị Lý

Sinh viên thực hiện : **Nguyễn Xuân Phú**

Mã Sinh viên : **2311061175** Lớp: **ĐH13C3**

Ngành/Chuyên ngành : Công nghệ Thông tin

Khoa : Công nghệ Thông tin

**1. Lý do lựa chọn đề tài**

Quy trình khám chữa bệnh tại nhiều phòng khám hiện nay vẫn còn tồn tại không ít bất cập trong khâu tiếp đón và quản lý thông tin. Người bệnh thường mất nhiều thời gian chờ đợi do xếp hàng thủ công, hoặc tự đặt nhầm chuyên khoa vì thiếu kiến thức y khoa, dẫn đến tốn kém thời gian và chi phí đi lại. Bên cạnh đó, đơn thuốc và phiếu kết quả xét nghiệm dạng giấy rất dễ thất lạc sau mỗi lần khám, khiến bác sĩ gặp khó khăn khi theo dõi đầy đủ bệnh sử và tiềm ẩn nguy cơ kê trùng hoạt chất hoặc dính thành phần gây dị ứng cho người bệnh.

Phần lớn công nghệ được sử dụng ở các cơ sở hệ thống đặt lịch khám hiện tại mới chỉ dừng lại ở các thao tác lưu trữ và quản lý thông tin cơ bản, chưa hỗ trợ phân tích ngữ cảnh triệu chứng hay khai thác giá trị từ dữ liệu y tế của người dùng. Với sự phát triển của trí tuệ nhân tạo (xử lý ngôn ngữ tự nhiên, thị giác máy tính), khai phá dữ liệu và điện toán đám mây, việc xây dựng một hệ thống vừa giải quyết được bài toán vận hành đặt khám, vừa số hóa và theo dõi hồ sơ sức khỏe cá nhân một cách thông minh là hướng đi mang tính thực tiễn cao.

Thực hiện đề tài này cũng là cơ hội để em vận dụng tổng hợp các kiến thức đã học từ phân tích thiết kế hệ thống, phát triển ứng dụng đa nền tảng đến tích hợp AI và triển khai trên hạ tầng đám mây vào một bài toán thực tế. Vì vậy, em lựa chọn đề tài *"Nghiên cứu và phát triển hệ thống dịch vụ y tế thông minh và quản lý hồ sơ sức khỏe điện tử đa nền tảng tích hợp trí tuệ nhân tạo"* cho khóa luận tốt nghiệp của mình.

**2. Mục tiêu của đề tài**

**Mục tiêu chung:** Vận dụng tổng hợp các kiến thức về phân tích thiết kế hệ thống, phát triển ứng dụng đa nền tảng, trí tuệ nhân tạo, khai phá dữ liệu và điện toán đám mây để xây dựng hoàn chỉnh hệ thống đặt khám thông minh và quản lý hồ sơ sức khỏe điện tử, góp phần giải quyết tình trạng quá tải tiếp đón và phân tán dữ liệu y tế cá nhân trong thực tế.

**Mục tiêu riêng:**

* Khảo sát và phân tích quy trình nghiệp vụ khám chữa bệnh thực tế tại phòng khám để xác định yêu cầu chức năng cho từng nhóm đối tượng sử dụng (bệnh nhân, lễ tân, bác sĩ, quản trị viên).
* Thiết kế kiến trúc hệ thống đồng bộ giữa cổng quản lý trên nền tảng Web và ứng dụng di động (Mobile App), đảm bảo cơ chế phân quyền chặt chẽ theo vai trò và tính toàn vẹn của cơ sở dữ liệu y tế.
* Nghiên cứu và tích hợp các kỹ thuật trí tuệ nhân tạo cùng khai phá dữ liệu vào các nghiệp vụ trọng tâm: hỗ trợ số hóa đơn thuốc và phiếu xét nghiệm từ hình ảnh (OCR), phân luồng chuyên khoa dựa trên mô tả triệu chứng (Semantic Search), giải đáp thông tin chỉ số xét nghiệm dựa trên hồ sơ sức khỏe người dùng (RAG) và cảnh báo nguy cơ tương tác hoạt chất thuốc khi kê đơn.
* Xây dựng, đóng gói và triển khai thử nghiệm hệ thống hoàn chỉnh trên môi trường điện toán đám mây để kiểm thử và đánh giá mức độ hiệu quả trong thực tế.

**3. Nội dung nghiên cứu**

* Tìm hiểu hiện trạng quy trình đặt khám, quản lý bệnh án và các giải pháp công nghệ y tế đang được áp dụng hiện nay.
* Nghiên cứu cơ sở lý thuyết về trí tuệ nhân tạo và khai phá dữ liệu ứng dụng trong bài toán y tế: kỹ thuật nhận diện và trích xuất thông tin có cấu trúc từ hình ảnh (OCR), biểu diễn văn bản và tìm kiếm ngữ nghĩa (Semantic Search), kỹ thuật tạo sinh tăng cường truy xuất (RAG) để hỏi đáp có kiểm soát trên dữ liệu hồ sơ, và khai phá luật xung đột tương tác hoạt chất thuốc.
* Nghiên cứu kiến trúc phát triển phần mềm đa nền tảng, thiết kế cơ sở dữ liệu quan hệ chuẩn hóa kết hợp lưu trữ vector, cơ chế phân quyền theo vai trò và quy trình triển khai ứng dụng trên hạ tầng điện toán đám mây.
* Phân tích và thiết kế hệ thống: xây dựng bộ đặc tả yêu cầu, các biểu đồ phân tích thiết kế hướng đối tượng (UML), thiết kế cơ sở dữ liệu và giao diện người dùng.
* Lập trình xây dựng các phân hệ của hệ thống, triển khai lên máy chủ đám mây và tiến hành kiểm thử, đánh giá kết quả đạt được.

**4. Phương pháp nghiên cứu**

* Phương pháp nghiên cứu tài liệu: Thu thập và tổng hợp các tài liệu khoa học, giáo trình chuyên ngành và tài liệu kỹ thuật liên quan đến trí tuệ nhân tạo, khai phá dữ liệu, chuẩn danh mục y tế và kiến trúc hệ thống đa nền tảng.
* Phương pháp khảo sát và phân tích thiết kế hệ thống: Khảo sát luồng nghiệp vụ thực tế của các đối tượng tham gia hệ thống; áp dụng phương pháp phân tích thiết kế hướng đối tượng với ngôn ngữ mô hình hóa UML để xây dựng các sơ đồ chức năng, luồng xử lý và lược đồ cơ sở dữ liệu.
* Phương pháp phát triển phần mềm lặp và tăng trưởng: Chia quá trình phát triển thành các giai đoạn ngắn từ xây dựng lõi nghiệp vụ, tích hợp dịch vụ AI đến đồng bộ Web và Mobile App để dễ dàng kiểm soát tiến độ và điều chỉnh kịp thời.
* Phương pháp thực nghiệm và kiểm thử: Triển khai hệ thống lên môi trường đám mây, sử dụng các bộ dữ liệu mẫu (đơn thuốc, phiếu xét nghiệm, kịch bản mô tả triệu chứng) để kiểm thử chức năng và đánh giá độ chính xác của các tính năng AI.

**5. Kết quả đạt được (dự kiến)**

* Quyển báo cáo khóa luận tốt nghiệp trình bày đầy đủ cơ sở lý thuyết, quá trình phân tích thiết kế, xây dựng và đánh giá thực nghiệm hệ thống theo đúng quy định của Khoa.
* Hệ thống phần mềm hoàn chỉnh được triển khai trực tuyến trên hạ tầng điện toán đám mây, bao gồm hai phân hệ đồng bộ dữ liệu:
  + Cổng vận hành trên nền tảng Web phục vụ bác sĩ (quản lý bệnh án, chỉ định cận lâm sàng, kê đơn có cảnh báo tương tác thuốc), lễ tân (tiếp đón, check-in, điều phối lịch khám) và quản trị viên (quản lý phân quyền, lịch làm việc, thống kê).
  + Ứng dụng di động dành cho bệnh nhân hỗ trợ quản lý hồ sơ sức khỏe cá nhân và gia đình, đặt lịch khám theo triệu chứng, theo dõi số thứ tự khám, lưu trữ đơn thuốc và nhận nhắc nhở lịch uống thuốc.
* Các dịch vụ AI hoạt động ổn định trong hệ thống, hỗ trợ số hóa giấy tờ y tế, phân luồng chuyên khoa, giải đáp thông tin xét nghiệm và cảnh báo xung đột hoạt chất thuốc.

**6. Bố cục của Khóa luận (dự kiến)**

**MỞ ĐẦU**

**Chương 1. TỔNG QUAN VỀ ĐỀ TÀI VÀ CƠ SỞ LÝ THUYẾT**

* 1.1. Tổng quan bài toán thực tế và hiện trạng các giải pháp quản lý khám chữa bệnh.
* 1.2. Cơ sở lý thuyết về Trí tuệ nhân tạo và Khai phá dữ liệu ứng dụng (OCR trích xuất thông tin, Semantic Search, kiến trúc RAG, khai phá tương tác thuốc).
* 1.3. Cơ sở công nghệ phát triển hệ thống đa nền tảng và Điện toán đám mây.

**Chương 2. PHÂN TÍCH VÀ THIẾT KẾ HỆ THỐNG**

* 2.1. Khảo sát quy trình nghiệp vụ và xác định yêu cầu chức năng, phi chức năng.
* 2.2. Phân tích thiết kế hệ thống hướng đối tượng (Biểu đồ Use Case, biểu đồ hoạt động, biểu đồ tuần tự).
* 2.3. Thiết kế kiến trúc tổng thể hệ thống và thiết kế giao diện người dùng.
* 2.4. Thiết kế cơ sở dữ liệu (Lược đồ thực thể liên kết và đặc tả chi tiết các bảng dữ liệu).

**Chương 3. XÂY DỰNG, TRIỂN KHAI VÀ ĐÁNH GIÁ HỆ THỐNG**

* 3.1. Công nghệ sử dụng và môi trường phát triển, triển khai.
* 3.2. Kết quả xây dựng các phân hệ chức năng (Dịch vụ AI, Backend API, Cổng quản lý Web và Ứng dụng di động).
* 3.3. Đóng gói và triển khai hệ thống lên hạ tầng điện toán đám mây.
* 3.4. Kịch bản kiểm thử và đánh giá kết quả thực nghiệm.

**KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN**

**TÀI LIỆU THAM KHẢO**

**7. Kế hoạch thực hiện đề tài.**

|  |  |  |
| --- | --- | --- |
| Thời gian | Công việc thực hiện | Dự kiến kết quả đạt được |
| 14/11/2026 – 21/11/2026 | Nhận biểu mẫu, khảo sát yêu cầu thực tế tại cơ sở thực tập, xác định phạm vi và xây dựng đề cương Khóa luận tốt nghiệp. | Hoàn thành và nộp Đề cương chi tiết Khóa luận tốt nghiệp cho Giảng viên hướng dẫn. |
| 22/11/2026 – 15/12/2026 | Nghiên cứu cơ sở lý thuyết về AI (OCR, Semantic Search, RAG), khai phá dữ liệu tương tác thuốc và thu thập, chuẩn hóa bộ dữ liệu y khoa. | Tổng hợp đầy đủ cơ sở lý thuyết Chương 1 và chuẩn hóa kho tri thức y khoa, danh mục thuốc. |
| 16/12/2026 – 08/01/2027 | Phân tích quy trình nghiệp vụ, thiết kế các sơ đồ UML, kiến trúc tổng thể và thiết kế cơ sở dữ liệu. | Hoàn thiện bản thiết kế chi tiết hệ thống, nội dung Chương 2 và chuẩn bị hồ sơ báo cáo tiến độ. |
| 09/01/2027 – 25/01/2027 | Lập trình lõi Backend API, dịch vụ AI, Cổng quản lý Web và các chức năng cốt lõi của ứng dụng di động đạt bản chạy thử nghiệm. | Hệ thống vận hành thông suốt các luồng nghiệp vụ chính và tính năng AI lõi để GVHD nghiệm thu tiến độ bảo vệ. |
| 26/01/2027 – 12/02/2027 | Hoàn thiện các tính năng mở rộng, đồng bộ dữ liệu thời gian thực giữa Web và App, đóng gói và triển khai lên hạ tầng đám mây. | Sản phẩm hoàn chỉnh hoạt động ổn định trên môi trường Cloud. |
| 13/02/2027 – 25/02/2027 | Chạy kiểm thử toàn diện, đánh giá độ chính xác của các chức năng AI, hoàn thiện nội dung Chương 3 và quyển báo cáo KLTN. | Hoàn thiện quyển báo cáo Khóa luận tốt nghiệp, xin xác nhận và nộp về Khoa theo đúng kế hoạch. |

**8. Tài liệu tham khảo**

**A-TÀI LIỆU TIẾNG VIỆT**

[1] Tài liệu Giáo trình Nhập môn Trí tuệ nhân tạo

[2] Bộ Y tế (2020), Quyết định số 4069/QĐ-BYT về việc ban hành Danh mục dùng chung áp dụng trong quản lý khám bệnh, chữa bệnh (Mã bệnh quốc tế ICD-10), Hà Nội.
[3] Bộ Y tế (2022), Dược thư Quốc gia Việt Nam (Lần xuất bản thứ ba), Nhà xuất bản Y học, Hà Nội.
[4] Từ Minh Phương (2019), Giáo trình Nhập môn Trí tuệ nhân tạo, Nhà xuất bản Thông tin và Truyền thông, Hà Nội.
[5] Đỗ Văn Nhơn, Nguyễn Gia Tuấn Anh (2018), *Giáo trình Phân tích và Thiết kế Hệ thống Thông tin*, Nhà xuất bản Đại học Quốc gia TP. Hồ Chí Minh.

**B- TÀI LIỆU TIẾNG ANH**

[6] Patrick Lewis et al. (2020), Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks, Advances in Neural Information Processing Systems (NeurIPS 2020), pp. 9459–9474.
[7] Ian Goodfellow, Yoshua Bengio, Aaron Courville (2016), Deep Learning, MIT Press.
[8] Sam Newman (2021), Building Microservices: Designing Fine-Grained Systems (2nd Edition), O'Reilly Media.

**CÁN BỘ HƯỚNG DẪN:** ThS. Trịnh Thị Lý

**SINH VIÊN THỰC HIỆN:** Nguyễn Xuân Phú
