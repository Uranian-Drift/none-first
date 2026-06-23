import { NextRequest, NextResponse } from "next/server";

export function middleware(request: NextRequest) {
  const passwordEnabled = Boolean(process.env.APP_PASSWORD);
  const path = request.nextUrl.pathname;
  if (!passwordEnabled) return NextResponse.next();
  if (
    path.startsWith("/_next") ||
    path.startsWith("/api/auth") ||
    path === "/lock" ||
    path === "/icon.svg" ||
    path === "/maskable-icon.svg" ||
    path === "/manifest.webmanifest" ||
    path === "/sw.js" ||
    path === "/offline.html"
  ) {
    return NextResponse.next();
  }
  if (!request.cookies.get("neon_anchor_session")?.value) {
    const url = request.nextUrl.clone();
    url.pathname = "/lock";
    url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!.*\\.).*)"]
};
