import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { callDeepSeek } from "@/lib/ai/client";
import { resolveDeepSeekApiKey } from "@/lib/ai/apiKeyCookie";
import { toPublicAIError } from "@/lib/ai/errors";
import { buildAIPayload } from "@/lib/ai/privacy";
import { aiAnalysisSchema, dailyOutputContract, modelSchema, parseJSONContent } from "@/lib/ai/schemas";
import { createSourceHash } from "@/lib/ai/sourceHash";
import { dailySystemPrompt } from "@/lib/ai/systemPrompt";
import { assertAIRequestAuthorized } from "@/lib/auth/session";
import { dailyRecordSchema } from "@/lib/validation/recordSchema";
import type { DailyRecord } from "@/types/domain";

const requestSchema = z.object({
  records: z.array(dailyRecordSchema).min(1).max(14),
  includeFreeText: z.boolean().default(false),
  model: modelSchema.default("deepseek-v4-flash"),
  gamificationContext: z.object({
    currentChapter: z.number().int().min(1).max(8),
    currentTrainingDay: z.number().int().min(1).max(60),
    cores: z.object({ solitude: z.number().nullable(), action: z.number().nullable(), emotion: z.number().nullable(), expression: z.number().nullable(), relationship: z.number().nullable() }),
    currentBoss: z.string().nullable(),
    recentAchievements: z.array(z.string()).max(5),
    calibrationActive: z.boolean()
  }).optional()
});

export async function POST(request: NextRequest) {
  try {
    await assertAIRequestAuthorized(request);
    const body = requestSchema.parse(await request.json());
    const { apiKey } = resolveDeepSeekApiKey(request);
    const records = body.records as DailyRecord[];
    const sourceHash = createSourceHash(records);
    const payload = buildAIPayload(records, body.includeFreeText);
    const userContent = JSON.stringify(
      {
        task: "daily_analysis",
        outputRules: {
          format: "Return exactly one JSON object matching outputContract. Do not add fields or Markdown.",
          requestedModel: body.model,
          outputContract: dailyOutputContract
        },
        sourceHash,
        privacy: {
          includesFreeText: payload.includesFreeText,
          redactions: payload.redactions
        },
        dataWindow: {
          ...payload.dateRange,
          recordCount: records.length
        },
        records: payload.records,
        gamificationContext: body.gamificationContext
      },
      null,
      2
    );

    const response = await callDeepSeek({
      apiKey,
      model: body.model,
      systemPrompt: dailySystemPrompt,
      userContent,
      maxTokens: 1800,
      thinking: "disabled",
      timeoutMs: 45_000
    });
    const parsed = parseJSONContent(response.content);
    const analysis = aiAnalysisSchema.parse({
      ...(parsed as Record<string, unknown>),
      model: body.model,
      sourceHash,
      createdAt: new Date().toISOString(),
      usage: response.usage
    });
    return NextResponse.json({ analysis, includesFreeText: body.includeFreeText });
  } catch (error) {
    const publicError = toPublicAIError(error);
    return NextResponse.json({ error: publicError.error, code: publicError.code }, { status: publicError.status });
  }
}
