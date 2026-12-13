import type { Metadata } from "next";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = {
  title: "Đăng ký – Smart Clinic",
};

export default function Page() {
  return <RegisterForm />;
}
