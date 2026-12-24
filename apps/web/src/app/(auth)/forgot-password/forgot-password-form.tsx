"use client";

import Link from "next/link";
import { useActionState, useId } from "react";
import { FormFieldset } from "@/components/form-fieldset";
import { FreshOnVisit } from "@/components/fresh-on-visit";
import { PublicShell } from "@/components/public-shell";
import { SubmitButton } from "@/components/submit-button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestPasswordReset } from "../actions";

export function ForgotPasswordForm() {
  return (
    <FreshOnVisit>
      <ForgotPasswordFormFields />
    </FreshOnVisit>
  );
}

function ForgotPasswordFormFields() {
  const formId = useId();
  const fieldId = (name: string) => `${formId}-${name}`;
  const [state, formAction] = useActionState(requestPasswordReset, {
    email: "",
    sent: false,
    message: "",
  });

  return (
    <PublicShell>
      <h1 className="text-title">Quên mật khẩu</h1>
      <div role="status">{state.sent && state.message}</div>
      <form action={formAction} noValidate className="flex flex-col gap-4">
        <FormFieldset state={state}>
          <div role="alert" className="text-destructive">
            {!state.sent && state.message}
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
          <SubmitButton size="lg">Gửi thư đặt lại mật khẩu</SubmitButton>
        </FormFieldset>
      </form>
      <p>
        <Link href="/login" className="text-primary underline">
          Đăng nhập
        </Link>
      </p>
    </PublicShell>
  );
}
