import type { Metadata } from "next";
import Link from "next/link";
import { PublicShell } from "@/components/public-shell";

export const metadata: Metadata = {
  title: "Không tìm thấy trang – Smart Clinic",
};

export default function NotFound() {
  return (
    <PublicShell>
      <h1 className="text-title">Không tìm thấy trang</h1>
      <p>Trang không tồn tại hoặc bạn không có quyền xem.</p>
      <Link href="/patient" className="text-primary underline">
        Về trang chính
      </Link>
    </PublicShell>
  );
}
