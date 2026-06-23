import { createHmac, timingSafeEqual } from "crypto";
import { cookies, headers } from "next/headers";
import { NextRequest } from "next/server";
import { AIRequestError } from "@/lib/ai/errors";

const cookieName = "neon_anchor_session";

function secret(): string {
  return process.env.SESSION_SECRET || process.env.APP_PASSWORD || "dev-session-secret";
}

export function isPasswordEnabled(): boolean {
  return Boolean(process.env.APP_PASSWORD);
}

export function signSession(value: string): string {
  const sig = createHmac("sha256", secret()).update(value).digest("hex");
  return `${value}.${sig}`;
}

export function verifySession(token: string | undefined): boolean {
  if (!token) return false;
  const [value, sig] = token.split(".");
  if (!value || !sig) return false;
  const expected = createHmac("sha256", secret()).update(value).digest("hex");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function getSessionCookie(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(cookieName)?.value;
}

export async function assertPageSession(): Promise<boolean> {
  if (!isPasswordEnabled()) return true;
  return verifySession(await getSessionCookie());
}

export function setSessionCookie(response: Response, token: string): void {
  const secure = process.env.NODE_ENV === "production";
  response.headers.append(
    "Set-Cookie",
    `${cookieName}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=2592000${secure ? "; Secure" : ""}`
  );
}

export function clearSessionCookie(response: Response): void {
  response.headers.append("Set-Cookie", `${cookieName}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`);
}

export async function assertAIRequestAuthorized(request: NextRequest): Promise<void> {
  if (!isPasswordEnabled()) return;
  if (!verifySession(request.cookies.get(cookieName)?.value)) {
    throw new AIRequestError("FORBIDDEN", "访问密码未验证。", 403);
  }
  if (!["GET", "HEAD", "OPTIONS"].includes(request.method)) {
    const origin = request.headers.get("origin");
    const host = request.headers.get("host");
    if (origin && host && !origin.includes(host)) {
      throw new AIRequestError("FORBIDDEN", "请求来源不被允许。", 403);
    }
  }
}

export async function currentOrigin(): Promise<string> {
  const headerStore = await headers();
  const host = headerStore.get("host") ?? "localhost:3000";
  const proto = headerStore.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}
