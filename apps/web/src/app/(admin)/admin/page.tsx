import type { Metadata } from "next";
import { RowLink, RowList } from "@/components/row-list";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Cổng quản trị – Smart Clinic",
};

export default async function Page() {
  await requireRole("admin");

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <h1 id="admin-title" tabIndex={-1} className="text-title">
        Cổng quản trị
      </h1>
      <RowList>
        <RowLink href="/admin/staff">Nhân viên</RowLink>
        <RowLink href="/admin/doctors">Bác sĩ và lịch làm việc</RowLink>
        <RowLink href="/admin/account-requests">Yêu cầu xóa tài khoản</RowLink>
      </RowList>
    </div>
  );
}
