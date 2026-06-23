import { NextRequest, NextResponse } from "next/server";
import { canSaveBrowserApiKey, resolveDeepSeekApiKey } from "@/lib/ai/apiKeyCookie";
import { getAIConfig } from "@/lib/ai/client";
import { assertAIRequestAuthorized } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    await assertAIRequestAuthorized(request);
    const resolved = resolveDeepSeekApiKey(request);
    const config = getAIConfig(resolved.apiKey);
    return NextResponse.json({
      configured: Boolean(config.apiKey),
      defaultModel: config.defaultModel,
      proModelAvailable: Boolean(config.apiKey && config.proModel),
      keySource: resolved.source,
      canSaveBrowserKey: canSaveBrowserApiKey()
    });
  } catch {
    return NextResponse.json({ error: "访问密码未验证" }, { status: 403 });
  }
}
