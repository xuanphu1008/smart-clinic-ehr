import { fetchCurrentUser, HOME_PATH_BY_ROLE } from "@smart-clinic/shared";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

async function confirmEmail(searchParams: URLSearchParams) {
  const tokenHash = searchParams.get("token_hash");
  if (!tokenHash || searchParams.get("type") !== "email") {
    return "/login?error=confirm";
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    type: "email",
    token_hash: tokenHash,
  });
  if (error) return "/login?error=confirm";

  let user;
  try {
    user = await fetchCurrentUser(supabase);
  } catch (error) {
    console.error(error);
    return "/login?error=unavailable";
  }
  if (!user) {
    await supabase.auth.signOut({ scope: "local" });
    return "/login?error=locked";
  }

  return HOME_PATH_BY_ROLE[user.role];
}

export async function GET(request: NextRequest) {
  return new Response(null, {
    status: 303,
    headers: {
      Location: await confirmEmail(request.nextUrl.searchParams),
      "Cache-Control": "private, no-store",
    },
  });
}
