import { NextResponse, type NextRequest } from "next/server";

export function GET(request: NextRequest) {
  const locked = request.nextUrl.searchParams.get("error") === "locked";
  if (request.headers.get("sec-fetch-dest") === "empty") {
    return new Response(null);
  }

  return NextResponse.redirect(
    new URL(locked ? "/login?error=locked" : "/login", request.url),
  );
}
