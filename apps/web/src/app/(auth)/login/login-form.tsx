"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useActionState, useId } from "react";
import { FormFieldset } from "@/components/form-fieldset";
import { FreshOnVisit } from "@/components/fresh-on-visit";
import { PublicShell } from "@/components/public-shell";
import { SubmitButton } from "@/components/submit-button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login } from "../actions";

const URL_ERRORS: Partial<Record<string, string>> = {
  locked: "Tài khoản đã bị khóa. Vui lòng liên hệ phòng khám.",
  confirm: "Liên kết xác nhận không hợp lệ hoặc đã hết hạn.",
  password:
    "Email đã được xác nhận nhưng chưa đặt được mật khẩu. Vui lòng dùng Quên mật khẩu.",
  unavailable: "Chưa mở được tài khoản lúc này. Vui lòng đăng nhập lại sau.",
};

function UrlError() {
  return URL_ERRORS[useSearchParams().get("error") ?? ""];
}

export function LoginForm() {
  return (
    <FreshOnVisit>
      <LoginFormFields />
    </FreshOnVisit>
  );
}

function LoginFormFields() {
  const formId = useId();
  const fieldId = (name: string) => `${formId}-${name}`;
  const [state, formAction] = useActionState(login, {
    email: "",
    message: "",
  });

  return (
    <PublicShell>
      <h1 className="text-title">Đăng nhập</h1>
      <form action={formAction} className="flex flex-col gap-4">
        <FormFieldset state={state}>
          <div role="alert" className="text-destructive">
            {state.message || (
              <Suspense>
                <UrlError />
              </Suspense>
            )}
          </div>
          <Field>
            <Label htmlFor={fieldId("email")}>Email</Label>
            <Input
              id={fieldId("email")}
              name="email"
              type="email"
              autoComplete="username"
              required
              defaultValue={state.email}
            />
          </Field>
          <Field>
            <Label htmlFor={fieldId("password")}>Mật khẩu</Label>
            <Input
              id={fieldId("password")}
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </Field>
          <SubmitButton size="lg">Đăng nhập</SubmitButton>
        </FormFieldset>
      </form>
      <p>
        <Link href="/forgot-password" className="text-primary underline">
          Quên mật khẩu?
        </Link>
      </p>
      <p>
        Chưa có tài khoản?{" "}
        <Link href="/register" className="text-primary underline">
          Đăng ký
        </Link>
      </p>
    </PublicShell>
  );
}
