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
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export default function Page() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-6 py-16">
      <h1 className="text-2xl font-semibold">Chính sách xử lý dữ liệu</h1>
      <p>Phiên bản {POLICY_VERSION}</p>
      <p>
        Smart Clinic là một đồ án, chỉ dùng dữ liệu giả lập. Vui lòng không nhập
        thông tin cá nhân hay thông tin sức khỏe thật.
      </p>
      <Section title="1. Dữ liệu thu thập">
        <ul className="list-disc pl-6">
          <li>
            Thông tin tài khoản: email, mật khẩu, họ tên, số điện thoại (nếu có).
          </li>
          <li>
            Hồ sơ thành viên: họ tên, ngày sinh, giới tính, quan hệ với chủ tài
            khoản, số điện thoại, số thẻ bảo hiểm y tế (nếu có).
          </li>
          <li>
            Dữ liệu sức khỏe bạn tự khai: nhóm máu, chiều cao, cân nặng, dị ứng,
            bệnh nền.
          </li>
          <li>Thời điểm bạn đồng ý và phiên bản chính sách đã đồng ý.</li>
        </ul>
        <p>
          Hiện trang web chỉ thu thập thông tin trong biểu mẫu đăng ký. Màn hình
          khai dữ liệu sức khỏe và thêm thành viên chưa có.
        </p>
      </Section>
      <Section title="2. Mục đích">
        <p>
          Dữ liệu dùng để đặt khám, quản lý hồ sơ sức khỏe và nhắc thuốc. Chức
          năng đặt khám và nhắc thuốc đang được xây dựng, chưa hoạt động.
        </p>
      </Section>
      <Section title="3. Ai xem được">
        <ul className="list-disc pl-6">
          <li>
            Chủ hồ sơ và thành viên đã nhận lời mời của chủ hồ sơ xem được hồ sơ
            và dữ liệu sức khỏe của hồ sơ đó.
          </li>
          <li>
            Bác sĩ đang điều trị sẽ xem được khi chức năng đặt khám hoạt động.
            Hiện chưa bác sĩ nào xem được qua hệ thống.
          </li>
          <li>
            Lễ tân và quản trị viên không xem dữ liệu sức khỏe. Họ xem được thông
            tin hành chính của hồ sơ.
          </li>
        </ul>
      </Section>
      <Section title="4. Chia sẻ ra ngoài">
        <p>
          Hồ sơ chỉ được chia sẻ ra ngoài qua liên kết do chủ hồ sơ tạo. Liên kết
          có hiệu lực tối đa 24 giờ và chủ hồ sơ thu hồi được. Màn hình tạo và
          thu hồi liên kết chưa có.
        </p>
        <p>
          Chức năng AI chưa hoạt động. Khi có, chức năng này cần bạn đồng ý riêng;
          việc đồng ý khi đăng ký không bao gồm AI.
        </p>
      </Section>
      <Section title="5. Nhật ký">
        <p>
          Mọi lần đọc và thay đổi dữ liệu sức khỏe qua hệ thống đều được ghi lại.
        </p>
      </Section>
      <Section title="6. Quyền của bạn">
        <p>
          Bạn có quyền xem dữ liệu của mình, sửa các mục tự khai và rút lại đồng
          ý. Màn hình để tự làm các việc này chưa có. Chức năng rút lại đồng ý
          hiện chỉ ghi nhận yêu cầu, chưa tự động dừng xử lý hay xóa dữ liệu.
        </p>
      </Section>
      <Section title="7. Căn cứ">
        <p>
          Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP.
        </p>
      </Section>
    </main>
  );
}
