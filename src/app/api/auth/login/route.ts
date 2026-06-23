import { NextResponse } from "next/server";
import { setSessionCookie, signSession } from "@/lib/auth/session";

export async function POST(request: Request) {
  const { password } = (await request.json().catch(() => ({}))) as { password?: string };
  if (!process.env.APP_PASSWORD) {
    const response = NextResponse.json({ ok: true });
    setSessionCookie(response, signSession("local-dev"));
    return response;
  }
  if (password !== process.env.APP_PASSWORD) {
    return NextResponse.json({ error: "访问密码不正确" }, { status: 401 });
  }
  const response = NextResponse.json({ ok: true });
  setSessionCookie(response, signSession(`session-${Date.now()}`));
  return response;
}
