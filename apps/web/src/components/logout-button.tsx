"use client";

import { logout } from "@/app/(auth)/actions";

async function logoutAndReload() {
  await logout();
  window.location.replace("/login");
}

export function LogoutButton() {
  return (
    <form action={logoutAndReload}>
      <button type="submit" className="rounded border px-3 py-1.5">
        Đăng xuất
      </button>
    </form>
  );
}
