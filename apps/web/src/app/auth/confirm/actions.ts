"use server";

import { randomBytes } from "node:crypto";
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
    logFailure("verify", error);
    if (isAuthRetryableFetchError(error) || error.status === 429) {
      return {
        message: "Chưa xác nhận được lúc này. Vui lòng thử lại.",
        errors: {},
        values,
      };
    }
    redirect("/login?error=confirm");
  }

  let failure: string | null = null;
  let home = "";
  try {
    let update = await supabase.auth.updateUser({ password: password.data });
    if (isAuthRetryableFetchError(update.error)) {
      update = await supabase.auth.updateUser({ password: password.data });
    }
    if (update.error?.code === "same_password") {
      const { error: othersError } = await supabase.auth.signOut({
        scope: "others",
      });
      if (othersError) {
        logFailure("others", othersError);
        failure = "password";
      }
    } else if (update.error) {
      logFailure("password", update.error);
      const { error: fallbackError } = await supabase.auth.updateUser({
        password: randomBytes(32).toString("base64url"),
      });
      if (fallbackError) logFailure("fallback", fallbackError);
      failure = "password";
    }

    if (!failure) {
      const user = await fetchCurrentUser(supabase);
      if (!user) {
        failure = "locked";
      } else {
        if (type === "email" && user.role === "patient") {
          await recordHealthConsent(supabase, user.id);
        }
        home = HOME_PATH_BY_ROLE[user.role];
      }
    }
  } catch (caught) {
    logFailure("confirm", caught);
    failure = "unavailable";
  }
  if (failure) {
    await supabase.auth.signOut({ scope: "local" });
    redirect(`/login?error=${failure}`);
  }

  redirect(home);
}

function logFailure(step: string, caught: unknown) {
  const { code, name, status } = caught as {
    code?: string;
    name?: string;
    status?: number;
  };
  console.error(`confirm.${step}:`, code || name || "unknown", status ?? "");
}
