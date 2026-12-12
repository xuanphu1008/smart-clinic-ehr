"use client";

import type { RegisterInput } from "@smart-clinic/shared";
import Link from "next/link";
import { useActionState } from "react";
import { register } from "../actions";

const INPUT_CLASS = "rounded border px-3 py-2";
const ERROR_CLASS = "text-sm text-red-700 dark:text-red-400";

export default function Page() {
  const [state, formAction, pending] = useActionState(register, {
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

  const errorProps = (name: keyof RegisterInput) => ({
    "aria-invalid": name in errors,
    "aria-describedby": name in errors ? `${name}-error` : undefined,
  });
  const errorText = (name: keyof RegisterInput) =>
    errors[name] && (
      <p id={`${name}-error`} className={ERROR_CLASS}>
        {errors[name]}
      </p>
    );

  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-6 px-6 py-16">
      <h1 className="text-2xl font-semibold">Đăng ký</h1>
      <div role="status">{state.sent && state.message}</div>
      {!state.sent && (
        <form action={formAction} noValidate className="flex flex-col gap-4">
          <div role="alert" className="text-red-700 dark:text-red-400">
            {state.message}
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="fullName">Họ và tên</label>
            <input
              id="fullName"
              name="fullName"
              autoComplete="name"
              required
              defaultValue={values.fullName}
              className={INPUT_CLASS}
              {...errorProps("fullName")}
            />
            {errorText("fullName")}
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              required
              defaultValue={values.email}
              className={INPUT_CLASS}
              {...errorProps("email")}
            />
            {errorText("email")}
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="password">Mật khẩu (ít nhất 8 ký tự)</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              className={INPUT_CLASS}
              {...errorProps("password")}
            />
            {errorText("password")}
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="dateOfBirth">Ngày sinh</label>
            <input
              id="dateOfBirth"
              name="dateOfBirth"
              type="date"
              autoComplete="bday"
              required
              defaultValue={values.dateOfBirth}
              className={INPUT_CLASS}
              {...errorProps("dateOfBirth")}
            />
            {errorText("dateOfBirth")}
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="gender">Giới tính</label>
            <select
              key={values.gender}
              id="gender"
              name="gender"
              required
              defaultValue={values.gender}
              className={INPUT_CLASS}
              {...errorProps("gender")}
            >
              <option value="">Chọn giới tính</option>
              <option value="FEMALE">Nữ</option>
              <option value="MALE">Nam</option>
              <option value="OTHER">Khác</option>
            </select>
            {errorText("gender")}
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="phone">Số điện thoại (không bắt buộc)</label>
            <input
              id="phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              defaultValue={values.phone}
              className={INPUT_CLASS}
              {...errorProps("phone")}
            />
            {errorText("phone")}
          </div>
          <div className="flex flex-col gap-1">
            <label className="flex items-start gap-2">
              <input
                name="consent"
                type="checkbox"
                required
                defaultChecked={values.consent}
                className="mt-1"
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
          </div>
          <button
            type="submit"
            disabled={pending}
            className="rounded bg-foreground px-4 py-2 text-background disabled:opacity-50"
          >
            Đăng ký
          </button>
        </form>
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
