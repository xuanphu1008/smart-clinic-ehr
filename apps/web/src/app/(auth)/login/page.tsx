"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useActionState } from "react";
import { login } from "../actions";

const URL_ERRORS: Partial<Record<string, string>> = {
  locked: "Tài khoản đã bị khóa. Vui lòng liên hệ phòng khám.",
  confirm: "Liên kết xác nhận không hợp lệ hoặc đã hết hạn.",
  unavailable: "Chưa mở được tài khoản lúc này. Vui lòng đăng nhập lại sau.",
};

function UrlError() {
  return URL_ERRORS[useSearchParams().get("error") ?? ""];
}

export default function Page() {
  const [state, formAction, pending] = useActionState(login, {
    email: "",
    message: "",
  });

  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-6 px-6 py-16">
      <h1 className="text-2xl font-semibold">Đăng nhập</h1>
      <form action={formAction} className="flex flex-col gap-4">
        <div role="alert" className="text-red-700 dark:text-red-400">
          {state.message || (
            <Suspense>
              <UrlError />
            </Suspense>
          )}
        </div>
        <label className="flex flex-col gap-1">
          Email
          <input
            name="email"
            type="email"
            autoComplete="username"
            required
            defaultValue={state.email}
            className="rounded border px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1">
          Mật khẩu
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="rounded border px-3 py-2"
          />
        </label>
        <button
          type="submit"
          disabled={pending}
          className="rounded bg-foreground px-4 py-2 text-background disabled:opacity-50"
        >
          Đăng nhập
        </button>
      </form>
      <p>
        Chưa có tài khoản?{" "}
        <Link href="/register" className="underline">
          Đăng ký
        </Link>
      </p>
    </main>
  );
}
