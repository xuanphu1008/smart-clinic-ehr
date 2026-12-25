import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PublicShell } from "@/components/public-shell";

export default function Page() {
  return (
    <PublicShell>
      <p className="text-xl font-semibold lg:hidden">Smart Clinic</p>
      <h1 className="text-title">Đặt khám và hồ sơ sức khỏe cho cả nhà</h1>
      <nav className="flex gap-4">
        <Button asChild>
          <Link href="/login">Đăng nhập</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/register">Đăng ký</Link>
        </Button>
      </nav>
    </PublicShell>
  );
}
