import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PublicShell } from "@/components/public-shell";
import { ConfirmForm } from "./confirm-form";

export const metadata: Metadata = {
  title: "Xác nhận tài khoản – Smart Clinic",
  referrer: "no-referrer",
};

async function Content({ searchParams }: PageProps<"/auth/confirm">) {
  const { token_hash: tokenHash, type } = await searchParams;
  if (
    typeof tokenHash === "string" &&
    tokenHash &&
    (type === "email" || type === "recovery")
  ) {
    return <ConfirmForm type={type} tokenHash={tokenHash} />;
  }

  return (
    <PublicShell>
      <h1 className="text-title">Xác nhận tài khoản</h1>
      <p role="alert">Liên kết không hợp lệ hoặc đã hết hạn.</p>
      <p>
        <Link href="/login" className="text-primary underline">
          Đăng nhập
        </Link>
        {" · "}
        <Link href="/forgot-password" className="text-primary underline">
          Quên mật khẩu
        </Link>
      </p>
    </PublicShell>
  );
}

export default function Page(props: PageProps<"/auth/confirm">) {
  return (
    <Suspense>
      <Content {...props} />
    </Suspense>
  );
}
