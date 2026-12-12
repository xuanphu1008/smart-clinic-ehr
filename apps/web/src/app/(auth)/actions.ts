"use server";

import {
  fetchCurrentUser,
  HOME_PATH_BY_ROLE,
  loginSchema,
} from "@smart-clinic/shared";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { email: string; message: string };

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
      message:
        error.code === "invalid_credentials"
          ? "Email hoặc mật khẩu không đúng."
          : "Không đăng nhập được lúc này. Vui lòng thử lại sau.",
    };
  }

  const user = await fetchCurrentUser(supabase);
  if (!user) {
    await supabase.auth.signOut({ scope: "local" });
    return {
      email,
      message: "Tài khoản đã bị khóa. Vui lòng liên hệ phòng khám.",
    };
  }

  redirect(HOME_PATH_BY_ROLE[user.role]);
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
