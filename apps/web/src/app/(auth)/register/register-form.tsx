"use client";

import Link from "next/link";
import { useActionState, useId } from "react";
import { FormFieldset } from "@/components/form-fieldset";
import { SubmitButton } from "@/components/submit-button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { register, type RegisterValues } from "../actions";

export function RegisterForm() {
  const formId = useId();
  const fieldId = (name: string) => `${formId}-${name}`;
  const [state, formAction] = useActionState(register, {
    sent: false,
    message: "",
    errors: {},
    values: {
      fullName: "",
      email: "",
      dateOfBirth: "",
      gender: "",
      phone: "",
      consent: false,
    },
  });
  const { errors, values } = state;

  const errorProps = (name: keyof RegisterValues) => ({
    "aria-invalid": name in errors,
    "aria-describedby": name in errors ? fieldId(`${name}-error`) : undefined,
  });
  const errorText = (name: keyof RegisterValues) =>
    errors[name] && (
      <p id={fieldId(`${name}-error`)} className="text-sm text-destructive">
        {errors[name]}
      </p>
    );

  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-6 px-6 py-16">
      <h1 className="text-2xl font-semibold">Đăng ký</h1>
      <div role="status">{state.sent && state.message}</div>
      {!state.sent && (
        <form action={formAction} noValidate className="flex flex-col gap-4">
          <FormFieldset state={state}>
            <div role="alert" className="text-destructive">
              {state.message}
            </div>
            <Field>
              <Label htmlFor={fieldId("fullName")}>Họ và tên</Label>
              <Input
                id={fieldId("fullName")}
                name="fullName"
                autoComplete="name"
                required
                defaultValue={values.fullName}
                {...errorProps("fullName")}
              />
              {errorText("fullName")}
            </Field>
            <Field>
              <Label htmlFor={fieldId("email")}>Email</Label>
              <Input
                id={fieldId("email")}
                name="email"
                type="email"
                autoComplete="username"
                required
                defaultValue={values.email}
                {...errorProps("email")}
              />
              {errorText("email")}
            </Field>
            <Field>
              <Label htmlFor={fieldId("dateOfBirth")}>Ngày sinh</Label>
              <Input
                id={fieldId("dateOfBirth")}
                name="dateOfBirth"
                type="date"
                autoComplete="bday"
                required
                defaultValue={values.dateOfBirth}
                {...errorProps("dateOfBirth")}
              />
              {errorText("dateOfBirth")}
            </Field>
            <Field>
              <Label htmlFor={fieldId("gender")}>Giới tính</Label>
              <NativeSelect
                key={values.gender}
                id={fieldId("gender")}
                name="gender"
                required
                defaultValue={values.gender}
                className="w-full"
                {...errorProps("gender")}
              >
                <NativeSelectOption value="">Chọn giới tính</NativeSelectOption>
                <NativeSelectOption value="FEMALE">Nữ</NativeSelectOption>
                <NativeSelectOption value="MALE">Nam</NativeSelectOption>
                <NativeSelectOption value="OTHER">Khác</NativeSelectOption>
              </NativeSelect>
              {errorText("gender")}
            </Field>
            <Field>
              <Label htmlFor={fieldId("phone")}>
                Số điện thoại (không bắt buộc)
              </Label>
              <Input
                id={fieldId("phone")}
                name="phone"
                type="tel"
                autoComplete="tel"
                defaultValue={values.phone}
                {...errorProps("phone")}
              />
              {errorText("phone")}
            </Field>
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
            <SubmitButton size="lg">Đăng ký</SubmitButton>
          </FormFieldset>
        </form>
      )}
      {state.sent && (
        <p>
          Đã có tài khoản?{" "}
          <Link href="/forgot-password" className="underline">
            Dùng Quên mật khẩu
          </Link>
          .
        </p>
      )}
      <p>
        Đã có tài khoản?{" "}
        <Link href="/login" className="underline">
          Đăng nhập
        </Link>
      </p>
    </main>
  );
}
