import type { NextRequest } from "next/server";

export function GET(request: NextRequest) {
  if (!request.headers.get("accept")?.includes("text/html")) {
    return new Response(null);
  }

  const locked = request.nextUrl.searchParams.get("error") === "locked";
  return new Response(null, {
    status: 307,
    headers: { Location: locked ? "/login?error=locked" : "/login" },
  });
}
