import {
  type AppRole,
  type CurrentUser,
  fetchCurrentUser,
  HOME_PATH_BY_ROLE,
} from "@smart-clinic/shared";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function requireRole(role: AppRole): Promise<CurrentUser> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (isAuthRetryableFetchError(error)) throw error;
  if (!data) redirect("/login");

  const user = await fetchCurrentUser(supabase);
  if (!user) redirect("/login?error=locked");
  if (user.role !== role) redirect(HOME_PATH_BY_ROLE[user.role]);

  return user;
}
