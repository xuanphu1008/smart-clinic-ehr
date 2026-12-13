import type { Metadata } from "next";
import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = {
  title: "Quên mật khẩu – Smart Clinic",
};

export default function Page() {
  return <ForgotPasswordForm />;
}
