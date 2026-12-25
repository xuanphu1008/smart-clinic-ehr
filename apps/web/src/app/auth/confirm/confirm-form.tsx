"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormFieldset } from "@/components/form-fieldset";
import { FreshOnVisit } from "@/components/fresh-on-visit";
import { PublicShell } from "@/components/public-shell";
import { SubmitButton } from "@/components/submit-button";
import { useFieldIds } from "@/components/use-field-ids";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { confirmAccount, type ConfirmValues } from "./actions";

type Props = { type: "email" | "recovery"; tokenHash: string };

export function ConfirmForm({ type, tokenHash }: Props) {
  return (
    <FreshOnVisit>
      <ConfirmFormFields type={type} tokenHash={tokenHash} />
    </FreshOnVisit>
  );
}

function ConfirmFormFields({ type, tokenHash }: Props) {
  const [state, formAction] = useActionState(confirmAccount, {
    message: "",
    errors: {},
    values: { password: "", consent: false },
  });
  const { errors, values } = state;
  const isEmail = type === "email";

  const { fieldId, errorProps, errorText } = useFieldIds<ConfirmValues>(errors);

  return (
    <PublicShell>
      <h1 className="text-title">
        {isEmail ? "Xác nhận email" : "Đặt lại mật khẩu"}
      </h1>
      {isEmail && (
        <>
          <p>Nếu bạn không đăng ký tài khoản này, hãy đóng trang.</p>
          <p>
            Sau khi đăng nhập, hãy kiểm tra họ tên và ngày sinh trong hồ sơ. Nếu
            đã đăng ký nhiều lần, hệ thống giữ thông tin của lần đầu.
          </p>
        </>
      )}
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
                  className="mt-0.5 size-5 shrink-0 accent-primary"
                  {...errorProps("consent")}
                />
                <span>
                  Tôi đã đọc và đồng ý với{" "}
                  <Link href="/privacy" target="_blank" className="text-primary underline">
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
    </PublicShell>
  );
}
