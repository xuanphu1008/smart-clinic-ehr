import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Cổng quản trị – Smart Clinic",
};

export default async function Page() {
  await requireRole("admin");

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <h1 id="admin-title" tabIndex={-1} className="text-2xl font-semibold">
        Cổng quản trị
      </h1>
      <ul className="flex flex-col gap-2">
        <li>
          <Link
            href="/admin/staff"
            className="flex items-center justify-between gap-3 rounded-lg border bg-card p-4 hover:bg-muted"
          >
            Nhân viên
          </Link>
        </li>
        <li>
          <Link
            href="/admin/doctors"
            className="flex items-center justify-between gap-3 rounded-lg border bg-card p-4 hover:bg-muted"
          >
            Bác sĩ và lịch làm việc
          </Link>
        </li>
        <li>
          <Link
            href="/admin/account-requests"
            className="flex items-center justify-between gap-3 rounded-lg border bg-card p-4 hover:bg-muted"
          >
            Yêu cầu xóa tài khoản
          </Link>
        </li>
      </ul>
    </div>
  );
}
