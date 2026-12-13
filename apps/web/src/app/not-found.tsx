import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Không tìm thấy trang – Smart Clinic",
};

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-4 px-6 py-16">
      <h1 className="text-2xl font-semibold">Không tìm thấy trang</h1>
      <p>Trang không tồn tại hoặc bạn không có quyền xem.</p>
      <Link href="/patient" className="underline">
        Về trang chính
      </Link>
    </main>
  );
}
