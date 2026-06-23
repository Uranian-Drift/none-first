import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { callDeepSeek } from "@/lib/ai/client";
import { resolveDeepSeekApiKey } from "@/lib/ai/apiKeyCookie";
import { toPublicAIError } from "@/lib/ai/errors";
import { parseJSONContent } from "@/lib/ai/schemas";
import { dailySystemPrompt } from "@/lib/ai/systemPrompt";
import { assertAIRequestAuthorized } from "@/lib/auth/session";

const requestSchema = z.object({
  question: z.string().min(1).max(500),
  report: z.unknown(),
  recordSummary: z.unknown().optional()
});

const responseSchema = z.object({
  reply: z.string().min(1).max(700)
});

export async function POST(request: NextRequest) {
  try {
    await assertAIRequestAuthorized(request);
    const body = requestSchema.parse(await request.json());
    const { apiKey } = resolveDeepSeekApiKey(request);
    const response = await callDeepSeek({
      apiKey,
      model: "deepseek-v4-flash",
      systemPrompt: `${dailySystemPrompt}\n\n你正在回答用户针对当前报告的一次追问。回复长度控制在600字以内，不诊断，不制造依赖，不声称替代专业帮助，聚焦具体行为和行动。只输出 {"reply":"..."} 这个JSON对象。`,
      userContent: JSON.stringify({
        question: body.question,
        currentReport: body.report,
        recordSummary: body.recordSummary
      }),
      maxTokens: 900,
      thinking: "disabled",
      timeoutMs: 45_000
    });
    const parsed = responseSchema.parse(parseJSONContent(response.content));
    return NextResponse.json(parsed);
  } catch (error) {
    const publicError = toPublicAIError(error);
    return NextResponse.json({ error: publicError.error, code: publicError.code }, { status: publicError.status });
  }
}
