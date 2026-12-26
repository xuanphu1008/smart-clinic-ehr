import { POLICY_VERSION } from "@smart-clinic/shared";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Chính sách xử lý dữ liệu – Smart Clinic",
};

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export default function Page() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-16 leading-7 sm:px-6">
      <h1 className="text-title">Chính sách xử lý dữ liệu</h1>
      <p>Phiên bản {POLICY_VERSION}</p>
      <p>
        Smart Clinic là một đồ án, chỉ dùng dữ liệu giả lập. Vui lòng không nhập
        thông tin cá nhân hay thông tin sức khỏe thật.
      </p>
      <Section title="1. Dữ liệu thu thập">
        <ul className="flex list-disc flex-col gap-2 pl-6">
          <li>
            Thông tin tài khoản: email, mật khẩu, họ tên, số điện thoại (nếu có).
          </li>
          <li>
            Hồ sơ thành viên: họ tên, ngày sinh, giới tính, quan hệ với chủ tài
            khoản, số điện thoại, số thẻ bảo hiểm y tế (nếu có).
          </li>
          <li>
            Dữ liệu sức khỏe bạn tự khai: nhóm máu, chiều cao, cân nặng, dị ứng,
            bệnh nền, ghi chú triệu chứng khi đặt lịch.
          </li>
          <li>
            Lịch uống thuốc theo đơn và các lần bạn ghi đã uống hoặc bỏ qua trong
            ứng dụng.
          </li>
          <li>
            Dữ liệu bác sĩ ghi khi khám: triệu chứng, sinh hiệu, chẩn đoán, lời
            dặn, kết quả xét nghiệm kèm tệp, đơn thuốc, dị ứng và bệnh nền phát
            hiện khi khám.
          </li>
          <li>Thời điểm bạn đồng ý và phiên bản chính sách đã đồng ý.</li>
        </ul>
      </Section>
      <Section title="2. Mục đích">
        <p>
          Dữ liệu dùng để đặt khám, quản lý hồ sơ sức khỏe và nhắc uống thuốc.
          Nhắc uống thuốc chỉ chạy trên máy mà bạn tự bật. Thông báo hiện giờ
          uống, tên gọi của người bệnh và số thuốc, không hiện tên thuốc.
        </p>
      </Section>
      <Section title="3. Ai xem được">
        <ul className="flex list-disc flex-col gap-2 pl-6">
          <li>
            Chủ hồ sơ và thành viên đã nhận lời mời của chủ hồ sơ xem được hồ sơ
            và dữ liệu sức khỏe của hồ sơ đó. Khi bạn mời một người, họ thấy tên
            hồ sơ và tên của bạn; sau khi họ chấp nhận, bạn thấy họ tên của họ.
            Nếu tài khoản của chủ hồ sơ bị khóa, thành viên cũng ngừng xem được.
          </li>
          <li>
            Sau khi bác sĩ ký bệnh án, chủ hồ sơ và thành viên xem được kết quả
            khám, kết quả xét nghiệm và đơn thuốc, gồm cả đơn đã hủy kèm lý do.
            Không hiện hai mục: kết quả kiểm tra an toàn thuốc và lý do bác sĩ
            vẫn kê khi có cảnh báo.
          </li>
          <li>
            Bác sĩ có lịch khám với hồ sơ xem được tên và dữ liệu sức khỏe của
            hồ sơ đó, từ khi lịch được xác nhận đến 24 giờ sau khi khám xong. Bác
            sĩ khám luôn xem lại được bệnh án và đơn thuốc do mình ký. Dữ liệu
            này gồm tỷ lệ uống thuốc trong 30 ngày gần nhất.
          </li>
          <li>
            Lễ tân và quản trị viên không xem dữ liệu sức khỏe. Họ xem được thông
            tin hành chính của hồ sơ.
          </li>
          <li>
            Nếu bạn từng khám khi chưa có tài khoản, lễ tân gắn được hồ sơ khám đó
            vào tài khoản của bạn sau khi đối chiếu trực tiếp. Từ lúc đó bạn xem
            được kết quả khám cũ.
          </li>
          <li>
            Quản trị viên xem được thông tin tài khoản, các lần đồng ý và nhật ký
            truy cập, không xem được dữ liệu sức khỏe.
          </li>
        </ul>
      </Section>
      <Section title="4. Chia sẻ ra ngoài">
        <p>
          Hồ sơ chỉ được chia sẻ ra ngoài qua liên kết do chủ hồ sơ tạo. Liên kết
          có hiệu lực tối đa 24 giờ và chủ hồ sơ thu hồi được. Ai có liên kết đều
          xem được bản tóm tắt: họ tên, năm sinh, nhóm máu, dị ứng, bệnh nền,
          thuốc đang dùng. Bạn tạo, xem số lượt mở và thu hồi liên kết trong trang
          Thành viên và chia sẻ.
        </p>
        <p>
          Đơn thuốc có mã QR để nhà thuốc kiểm tra. Ai có mã này đều xem được tình
          trạng đơn, ngày kê, tên bác sĩ, tên thuốc và số lượng, chữ cái đầu họ tên
          và năm sinh của người bệnh; không thấy chẩn đoán. Mã đi theo đơn và không
          thu hồi riêng được, nên chỉ đưa đơn cho người bạn muốn cho xem.
        </p>
        <p>
          Chức năng AI chưa hoạt động. Khi có, chức năng này cần bạn đồng ý riêng;
          việc đồng ý khi đăng ký không bao gồm AI.
        </p>
      </Section>
      <Section title="5. Nhật ký">
        <p>
          Mọi lần đọc và thay đổi dữ liệu sức khỏe qua hệ thống đều được ghi lại,
          gồm cả từng lần mở tệp xét nghiệm từ hệ thống. Riêng ghi chú triệu
          chứng hiện trên phiếu khám cho chủ hồ sơ và người được mời; hệ thống
          không ghi từng lần xem đó.
          Khi có người mở liên kết chia sẻ hoặc quét mã QR trên đơn thuốc, hệ
          thống lưu thời điểm và một mã băm của địa chỉ mạng, không lưu địa chỉ
          gốc.
        </p>
      </Section>
      <Section title="6. Quyền của bạn">
        <p>
          Bạn có quyền xem, sửa và xóa các mục tự khai trong trang hồ sơ. Mục đã
          xóa không còn hiện trong hồ sơ nhưng vẫn được lưu trong cơ sở dữ liệu,
          vì chưa đặt thời hạn lưu. Màn hình rút lại đồng ý chưa có.
        </p>
        <p>
          Bạn gửi yêu cầu xóa tài khoản trong ứng dụng di động, mục Cài đặt, và
          rút lại được khi phòng khám chưa xử lý. Khi yêu cầu được xử lý, tài
          khoản bị khóa, mọi quyền xem và liên kết chia sẻ bị thu hồi, lịch khám
          sắp tới bị hủy. Hồ sơ và dữ liệu sức khỏe vẫn được lưu, chưa bị xóa hay
          ẩn danh.
        </p>
      </Section>
      <Section title="7. Căn cứ">
        <p>
          Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP.
        </p>
      </Section>
      <Section title="8. Liên hệ và thời hạn lưu">
        <p>
          Đây là đồ án dùng dữ liệu giả lập nên chưa có đầu mối liên hệ chính
          thức và chưa đặt thời hạn lưu dữ liệu. Hai nội dung này sẽ được bổ sung
          trước khi triển khai thật.
        </p>
      </Section>
    </main>
  );
}
