import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";
import type { NextRequest, NextResponse } from "next/server";

const cookieName = "neon_anchor_deepseek";
const cookieMaxAge = 60 * 60 * 24 * 30;

export type DeepSeekKeySource = "environment" | "browser" | "none";

function secretValue(): string {
  const configured = process.env.SESSION_SECRET || process.env.APP_PASSWORD;
  if (configured) return configured;
  if (process.env.NODE_ENV !== "production") return "neon-anchor-local-development-key";
  return "";
}

function encryptionKey(): Buffer | null {
  const value = secretValue();
  return value ? createHash("sha256").update(value).digest() : null;
}

function encryptApiKey(apiKey: string): string {
  const key = encryptionKey();
  if (!key) throw new Error("MISSING_SESSION_SECRET");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(apiKey, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return ["v1", iv.toString("base64url"), tag.toString("base64url"), encrypted.toString("base64url")].join(".");
}

function decryptApiKey(token: string | undefined): string {
  if (!token) return "";
  const key = encryptionKey();
  if (!key) return "";
  try {
    const [version, iv, tag, encrypted] = token.split(".");
    if (version !== "v1" || !iv || !tag || !encrypted) return "";
    const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64url"));
    decipher.setAuthTag(Buffer.from(tag, "base64url"));
    return Buffer.concat([
      decipher.update(Buffer.from(encrypted, "base64url")),
      decipher.final()
    ]).toString("utf8");
  } catch {
    return "";
  }
}

export function canSaveBrowserApiKey(): boolean {
  return Boolean(encryptionKey());
}

export function resolveDeepSeekApiKey(request?: NextRequest): { apiKey: string; source: DeepSeekKeySource } {
  const environmentKey = process.env.DEEPSEEK_API_KEY?.trim();
  if (environmentKey) return { apiKey: environmentKey, source: "environment" };
  const browserKey = decryptApiKey(request?.cookies.get(cookieName)?.value).trim();
  if (browserKey) return { apiKey: browserKey, source: "browser" };
  return { apiKey: "", source: "none" };
}

export function setDeepSeekApiKeyCookie(response: NextResponse, apiKey: string): void {
  response.cookies.set(cookieName, encryptApiKey(apiKey.trim()), {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: cookieMaxAge
  });
}

export function clearDeepSeekApiKeyCookie(response: NextResponse): void {
  response.cookies.set(cookieName, "", {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0
  });
}
