"use server";

import {
  fetchCurrentUser,
  HOME_PATH_BY_ROLE,
  passwordSchema,
  recordHealthConsent,
} from "@smart-clinic/shared";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import type { FormState } from "@/lib/form";
import { createClient } from "@/lib/supabase/server";

export type ConfirmValues = { password: string; consent: boolean };
export type ConfirmState = FormState<ConfirmValues>;

export async function confirmAccount(
  _previous: ConfirmState,
  formData: FormData,
): Promise<ConfirmState> {
  const type = formData.get("type");
  const tokenHash = formData.get("token_hash");
  if (
    (type !== "email" && type !== "recovery") ||
    typeof tokenHash !== "string" ||
    !tokenHash
  ) {
    redirect("/login?error=confirm");
  }

  const consent = formData.get("consent") === "on";
  const values: ConfirmValues = { password: "", consent };
  const password = passwordSchema.safeParse(formData.get("password"));
  const errors: ConfirmState["errors"] = {};
  if (!password.success) errors.password = password.error.issues[0].message;
  if (type === "email" && !consent) {
    errors.consent = "Bạn cần đồng ý với chính sách xử lý dữ liệu.";
  }
  if (!password.success || Object.keys(errors).length > 0) {
    return {
      message: "Vui lòng kiểm tra lại các ô được báo lỗi.",
      errors,
      values,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    type,
    token_hash: tokenHash,
  });
  if (error) {
    if (isAuthRetryableFetchError(error)) {
      return {
        message: "Chưa xác nhận được lúc này. Vui lòng thử lại.",
        errors: {},
        values,
      };
    }
    redirect("/login?error=confirm");
  }

  const { error: passwordError } = await supabase.auth.updateUser({
    password: password.data,
  });
  if (passwordError && passwordError.code !== "same_password") {
    console.error("confirm:", passwordError.code);
    await supabase.auth.signOut({ scope: "local" });
    redirect("/login?error=password");
  }

  let failure: string | null = null;
  let home = "";
  try {
    const user = await fetchCurrentUser(supabase);
    if (!user) {
      failure = "locked";
    } else {
      if (type === "email" && user.role === "patient") {
        await recordHealthConsent(supabase, user.id);
      }
      home = HOME_PATH_BY_ROLE[user.role];
    }
  } catch (caught) {
    console.error("confirm:", caught instanceof Error ? caught.name : "error");
    failure = "unavailable";
  }
  if (failure) {
    await supabase.auth.signOut({ scope: "local" });
    redirect(`/login?error=${failure}`);
  }

  redirect(home);
}
