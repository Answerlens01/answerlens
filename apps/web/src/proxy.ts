import { NextResponse, type NextRequest } from "next/server";

import { DEFAULT_APP_PATH, SESSION_COOKIE, isPublicPath } from "@/lib/auth-cookie";

// Redirect only. A forged cookie gets past this, and the API rejects it on the first request.
export function proxy(request: NextRequest): NextResponse {
  const { pathname, search } = request.nextUrl;
  const hasSession = request.cookies.has(SESSION_COOKIE);

  if (!hasSession && !isPublicPath(pathname)) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(login);
  }
  if (hasSession && isPublicPath(pathname)) {
    return NextResponse.redirect(new URL(DEFAULT_APP_PATH, request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|design|_next/static|_next/image|favicon.ico).*)"],
};
