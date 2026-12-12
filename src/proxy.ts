import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE = "admin_session";
/** Pages open without a session: sign-in and the password reset flow. */
const PUBLIC = new Set(["/login", "/forgot-password", "/reset-password"]);

/**
 * Optimistic auth check: every page except the public ones needs the session cookie.
 * Real verification happens server-side (requireSession) and in the API.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE)?.value);

  if (!hasSession && !PUBLIC.has(pathname)) {
    const url = new URL("/login", request.url);
    if (pathname !== "/") url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  if (hasSession && pathname === "/login") {
    return NextResponse.redirect(new URL("/", request.url));
  }
  // The dashboard layout reads the path to check the member's access to this screen.
  const headers = new Headers(request.headers);
  headers.set("x-pathname", pathname);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: "/((?!_next|_vercel|favicon.ico|robots.txt|placeholders|.*\\..*).*)",
};
