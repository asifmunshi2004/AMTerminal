import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const { passcode } = await req.json();

  if (!process.env.DASHBOARD_PASSCODE) {
    return NextResponse.json({ error: "DASHBOARD_PASSCODE is not set on the server" }, { status: 500 });
  }

  if (passcode !== process.env.DASHBOARD_PASSCODE) {
    return NextResponse.json({ error: "Incorrect passcode" }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set("am_terminal_auth", process.env.DASHBOARD_PASSCODE, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30, // 30 days
    path: "/",
  });
  return res;
}
