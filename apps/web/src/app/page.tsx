import Link from "next/link";

export default function Page() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-6 px-6 py-16">
      <h1 className="text-2xl font-semibold">Smart Clinic</h1>
      <nav className="flex gap-4">
        <Link href="/login" className="underline">
          Đăng nhập
        </Link>
        <Link href="/register" className="underline">
          Đăng ký
        </Link>
      </nav>
    </main>
  );
}
