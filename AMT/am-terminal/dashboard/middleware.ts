import { NextRequest, NextResponse } from "next/server";

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Always allow the login page and its API route through
  if (pathname === "/login" || pathname === "/api/login" || pathname.startsWith("/_next")) {
    return NextResponse.next();
  }

  const cookie = req.cookies.get("am_terminal_auth")?.value;
  const expected = process.env.DASHBOARD_PASSCODE;

  if (!expected || cookie !== expected) {
    const loginUrl = req.nextUrl.clone();
    loginUrl.pathname = "/login";
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api/login|_next/static|_next/image|favicon.ico).*)"],
};
