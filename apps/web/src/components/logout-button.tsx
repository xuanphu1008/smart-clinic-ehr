"use client";

import { logout } from "@/app/(auth)/actions";
import { SubmitButton } from "@/components/submit-button";

async function logoutAndReload() {
  await logout();
  window.location.replace("/login");
}

export function LogoutButton() {
  return (
    <form action={logoutAndReload}>
      <SubmitButton variant="outline" size="sm" data-leaves-page>Đăng xuất</SubmitButton>
    </form>
  );
}
