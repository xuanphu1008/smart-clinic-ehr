import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Đăng nhập – Smart Clinic",
};

export default function Page() {
  return <LoginForm />;
}
