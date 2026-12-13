"use server";

import { randomBytes } from "node:crypto";
import {
  emailSchema,
  fetchCurrentUser,
  HOME_PATH_BY_ROLE,
  loginSchema,
  POLICY_VERSION,
  registerSchema,
} from "@smart-clinic/shared";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { fieldErrors, type FormState } from "@/lib/form";
import { createClient, createCookielessClient } from "@/lib/supabase/server";

export type LoginState = { email: string; message: string };

const LOGIN_ERRORS: Partial<Record<string, string>> = {
  invalid_credentials: "Email hoặc mật khẩu không đúng.",
  email_not_confirmed:
    "Email chưa được xác nhận. Vui lòng kiểm tra hộp thư.",
};

const LOGIN_UNAVAILABLE = "Không đăng nhập được lúc này. Vui lòng thử lại sau.";

export type RegisterValues = {
  fullName: string;
  email: string;
  dateOfBirth: string;
  gender: string;
  phone: string;
  consent: boolean;
};

export type RegisterState = FormState<RegisterValues> & { sent: boolean };

const EMPTY_REGISTER_VALUES: RegisterValues = {
  fullName: "",
  email: "",
  dateOfBirth: "",
  gender: "",
  phone: "",
  consent: false,
};

export async function login(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const input = loginSchema.safeParse({
    email,
    password: formData.get("password"),
  });
  if (!input.success) {
    return { email, message: "Email hoặc mật khẩu không đúng." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(input.data);
  if (error) {
    return {
      email,
      message: LOGIN_ERRORS[error.code ?? ""] ?? LOGIN_UNAVAILABLE,
    };
  }

  let user;
  try {
    user = await fetchCurrentUser(supabase);
  } catch (error) {
    console.error(error);
    await supabase.auth.signOut({ scope: "local" });
    return { email, message: LOGIN_UNAVAILABLE };
  }
  if (!user) {
    await supabase.auth.signOut({ scope: "local" });
    return {
      email,
      message: "Tài khoản đã bị khóa. Vui lòng liên hệ phòng khám.",
    };
  }

  redirect(HOME_PATH_BY_ROLE[user.role]);
}

export async function register(
  _previous: RegisterState,
  formData: FormData,
): Promise<RegisterState> {
  const text = (name: string) => String(formData.get(name) ?? "");
  const values: RegisterValues = {
    fullName: text("fullName"),
    email: text("email"),
    dateOfBirth: text("dateOfBirth"),
    gender: text("gender"),
    phone: text("phone"),
    consent: formData.get("consent") === "on",
  };

  const input = registerSchema.safeParse(values);
  if (!input.success) {
    return {
      sent: false,
      message: "Vui lòng kiểm tra lại các ô được báo lỗi.",
      errors: fieldErrors<RegisterValues>(input.error.issues),
      values,
    };
  }

  const { fullName, email, dateOfBirth, gender, phone, consent } =
    input.data;
  const { error } = await createCookielessClient().auth.signUp({
    email,
    password: randomBytes(32).toString("base64url"),
    options: {
      data: {
        full_name: fullName,
        date_of_birth: dateOfBirth,
        gender,
        phone,
        consent_health_data: consent,
        policy_version: POLICY_VERSION,
      },
    },
  });
  if (error?.code === "over_email_send_rate_limit") {
    console.error("register:", error.code);
  } else if (
    error &&
    error.code !== "user_already_exists" &&
    error.code !== "email_exists"
  ) {
    return {
      sent: false,
      message: "Không đăng ký được lúc này. Vui lòng thử lại sau.",
      errors: {},
      values,
    };
  }

  return {
    sent: true,
    message: "Kiểm tra hộp thư để xác nhận email.",
    errors: {},
    values: EMPTY_REGISTER_VALUES,
  };
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
}

export type ResetState = { email: string; sent: boolean; message: string };

const RESET_SENT =
  "Nếu email này có tài khoản, thư đặt lại mật khẩu đang được gửi.";

export async function requestPasswordReset(
  _previous: ResetState,
  formData: FormData,
): Promise<ResetState> {
  const email = String(formData.get("email") ?? "").trim();
  const parsed = emailSchema.safeParse(email);
  if (!parsed.success) {
    return { email, sent: false, message: parsed.error.issues[0].message };
  }

  const { error } = await createCookielessClient().auth.resetPasswordForEmail(
    email,
  );
  if (isAuthRetryableFetchError(error)) {
    return {
      email,
      sent: false,
      message: "Không gửi được lúc này. Vui lòng thử lại sau.",
    };
  }
  if (error) console.error("reset:", error.code);

  return { email: "", sent: true, message: RESET_SENT };
}
