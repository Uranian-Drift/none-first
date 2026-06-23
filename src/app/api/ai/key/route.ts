import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  canSaveBrowserApiKey,
  clearDeepSeekApiKeyCookie,
  resolveDeepSeekApiKey,
  setDeepSeekApiKeyCookie
} from "@/lib/ai/apiKeyCookie";
import { assertAIRequestAuthorized } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const requestSchema = z.object({
  apiKey: z.string().trim().min(8, "API Key过短")
});

export async function GET(request: NextRequest) {
  try {
    await assertAIRequestAuthorized(request);
    const resolved = resolveDeepSeekApiKey(request);
    return NextResponse.json({
      configured: Boolean(resolved.apiKey),
      keySource: resolved.source,
      canSaveBrowserKey: canSaveBrowserApiKey()
    });
  } catch {
    return NextResponse.json({ error: "访问密码未验证" }, { status: 403 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await assertAIRequestAuthorized(request);
    const body = requestSchema.parse(await request.json());
    const configured = resolveDeepSeekApiKey(request);
    if (configured.source === "environment") {
      return NextResponse.json({ configured: true, keySource: "environment" });
    }
    if (!canSaveBrowserApiKey()) {
      return NextResponse.json(
        { error: "线上保存浏览器Key前，请先配置SESSION_SECRET。" },
        { status: 503 }
      );
    }
    const response = NextResponse.json({ configured: true, keySource: "browser" });
    setDeepSeekApiKeyCookie(response, body.apiKey);
    return response;
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "API Key格式不正确" }, { status: 400 });
    }
    return NextResponse.json({ error: "API Key加密保存失败" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await assertAIRequestAuthorized(request);
    const response = NextResponse.json({ configured: Boolean(process.env.DEEPSEEK_API_KEY), keySource: process.env.DEEPSEEK_API_KEY ? "environment" : "none" });
    clearDeepSeekApiKeyCookie(response);
    return response;
  } catch {
    return NextResponse.json({ error: "访问密码未验证" }, { status: 403 });
  }
}
