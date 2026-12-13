import {
  type AppRole,
  type CurrentUser,
  fetchCurrentUser,
  HOME_PATH_BY_ROLE,
} from "@smart-clinic/shared";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function endSession(error?: "locked"): Promise<never> {
  const isPageLoad = (await headers()).get("accept")?.includes("text/html");
  const login = error ? `/login?error=${error}` : "/login";

  redirect(isPageLoad ? login : `/auth/end${error ? `?error=${error}` : ""}`);
}

export async function requireRole(role: AppRole): Promise<CurrentUser> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (isAuthRetryableFetchError(error)) throw error;
  if (!data) return endSession();

  const user = await fetchCurrentUser(supabase);
  if (!user) return endSession("locked");
  if (user.role !== role) redirect(HOME_PATH_BY_ROLE[user.role]);

  return user;
}
