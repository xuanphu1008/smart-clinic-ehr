import type { Metadata } from "next";
import { RowLink, RowList } from "@/components/row-list";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Cổng quản trị – Smart Clinic",
};

const SECTIONS = [
  { href: "/admin/staff", title: "Nhân viên", description: "Mời lễ tân, bác sĩ, quản trị viên" },
  { href: "/admin/doctors", title: "Bác sĩ và lịch làm việc", description: "Hồ sơ bác sĩ, ca làm việc, ngày nghỉ" },
  {
    href: "/admin/account-requests",
    title: "Yêu cầu xóa tài khoản",
    description: "Yêu cầu bệnh nhân gửi từ ứng dụng di động",
  },
];

export default async function Page() {
  await requireRole("admin");

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <h1 id="admin-title" tabIndex={-1} className="text-title">
        Cổng quản trị
      </h1>
      <RowList>
        {SECTIONS.map(({ href, title, description }) => (
          <RowLink key={href} href={href} className="flex-col items-start justify-center gap-0">
            <span className="font-medium">{title}</span>
            <span className="text-sm text-muted-foreground">{description}</span>
          </RowLink>
        ))}
      </RowList>
    </div>
  );
}
