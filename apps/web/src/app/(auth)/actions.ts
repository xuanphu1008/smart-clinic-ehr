"use server";

import {
  fetchCurrentUser,
  HOME_PATH_BY_ROLE,
  loginSchema,
  POLICY_VERSION,
  registerSchema,
} from "@smart-clinic/shared";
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
  password: string;
  dateOfBirth: string;
  gender: string;
  phone: string;
  consent: boolean;
};

export type RegisterState = FormState<RegisterValues> & { sent: boolean };

const EMPTY_REGISTER_VALUES: RegisterValues = {
  fullName: "",
  email: "",
  password: "",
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
    password: "",
    dateOfBirth: text("dateOfBirth"),
    gender: text("gender"),
    phone: text("phone"),
    consent: formData.get("consent") === "on",
  };

  const input = registerSchema.safeParse({
    ...values,
    password: text("password"),
  });
  if (!input.success) {
    return {
      sent: false,
      message: "Vui lòng kiểm tra lại các ô được báo lỗi.",
      errors: fieldErrors<RegisterValues>(input.error.issues),
      values,
    };
  }

  const { fullName, email, password, dateOfBirth, gender, phone, consent } =
    input.data;
  const { error } = await createCookielessClient().auth.signUp({
    email,
    password,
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
