"use client";

import Link from "next/link";
import { useActionState, useId } from "react";
import { FormFieldset } from "@/components/form-fieldset";
import { SubmitButton } from "@/components/submit-button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { confirmAccount, type ConfirmValues } from "./actions";

type Props = { type: "email" | "recovery"; tokenHash: string };

export function ConfirmForm({ type, tokenHash }: Props) {
  const formId = useId();
  const fieldId = (name: string) => `${formId}-${name}`;
  const [state, formAction] = useActionState(confirmAccount, {
    message: "",
    errors: {},
    values: { password: "", consent: false },
  });
  const { errors, values } = state;
  const isEmail = type === "email";

  const errorProps = (name: keyof ConfirmValues) => ({
    "aria-invalid": name in errors,
    "aria-describedby": name in errors ? fieldId(`${name}-error`) : undefined,
  });
  const errorText = (name: keyof ConfirmValues) =>
    errors[name] && (
      <p id={fieldId(`${name}-error`)} className="text-sm text-destructive">
        {errors[name]}
      </p>
    );

  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-6 px-6 py-16">
      <h1 className="text-2xl font-semibold">
        {isEmail ? "Xác nhận email" : "Đặt lại mật khẩu"}
      </h1>
      {isEmail && <p>Nếu bạn không đăng ký tài khoản này, hãy đóng trang.</p>}
      <form action={formAction} noValidate className="flex flex-col gap-4">
        <FormFieldset state={state}>
          <input type="hidden" name="token_hash" value={tokenHash} />
          <input type="hidden" name="type" value={type} />
          <div role="alert" className="text-destructive">
            {state.message}
          </div>
          <Field>
            <Label htmlFor={fieldId("password")}>
              {isEmail ? "Mật khẩu" : "Mật khẩu mới"} (ít nhất 8 ký tự)
            </Label>
            <Input
              id={fieldId("password")}
              name="password"
              type="password"
              autoComplete="new-password"
              required
              {...errorProps("password")}
            />
            {errorText("password")}
          </Field>
          {isEmail && (
            <Field>
              <label className="flex items-start gap-2">
                <input
                  name="consent"
                  type="checkbox"
                  required
                  defaultChecked={values.consent}
                  className="mt-1 size-4 accent-primary"
                  {...errorProps("consent")}
                />
                <span>
                  Tôi đã đọc và đồng ý với{" "}
                  <Link href="/privacy" target="_blank" className="underline">
                    chính sách xử lý dữ liệu
                  </Link>
                  , gồm cả dữ liệu sức khỏe.
                </span>
              </label>
              {errorText("consent")}
            </Field>
          )}
          <SubmitButton size="lg">
            {isEmail ? "Xác nhận và đăng nhập" : "Đặt mật khẩu"}
          </SubmitButton>
        </FormFieldset>
      </form>
    </main>
  );
}
