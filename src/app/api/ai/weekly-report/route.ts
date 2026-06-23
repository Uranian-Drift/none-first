import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { callDeepSeek } from "@/lib/ai/client";
import { resolveDeepSeekApiKey } from "@/lib/ai/apiKeyCookie";
import { toPublicAIError } from "@/lib/ai/errors";
import { buildAIPayload } from "@/lib/ai/privacy";
import { modelSchema, parseJSONContent, periodOutputContract, periodReportSchema } from "@/lib/ai/schemas";
import { createSourceHash } from "@/lib/ai/sourceHash";
import { periodSystemPrompt } from "@/lib/ai/systemPrompt";
import { assertAIRequestAuthorized } from "@/lib/auth/session";
import { dailyRecordSchema } from "@/lib/validation/recordSchema";
import type { DailyRecord } from "@/types/domain";

const requestSchema = z.object({
  records: z.array(dailyRecordSchema).min(1).max(60),
  includeFreeText: z.boolean().default(false),
  model: modelSchema.default("deepseek-v4-flash"),
  reportType: z.enum(["7", "14", "30", "phase30", "full60"]).default("7"),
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
    const sourceHash = createSourceHash({ records, reportType: body.reportType });
    const payload = buildAIPayload(records, body.includeFreeText);
    const usePro = body.model === "deepseek-v4-pro";
    const userContent = JSON.stringify(
      {
        task: "period_report",
        outputRules: {
          format: "Return exactly one JSON object matching outputContract. Do not add fields or Markdown.",
          requestedModel: body.model,
          outputContract: periodOutputContract
        },
        reportType: body.reportType,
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
      systemPrompt: periodSystemPrompt,
      userContent,
      maxTokens: 2800,
      thinking: usePro ? "enabled" : "disabled",
      reasoningEffort: usePro ? "high" : undefined,
      timeoutMs: 45_000
    });
    const parsed = parseJSONContent(response.content);
    const report = periodReportSchema.parse({
      ...(parsed as Record<string, unknown>),
      model: body.model,
      sourceHash,
      createdAt: new Date().toISOString()
    });
    return NextResponse.json({ report, includesFreeText: body.includeFreeText });
  } catch (error) {
    const publicError = toPublicAIError(error);
    return NextResponse.json({ error: publicError.error, code: publicError.code }, { status: publicError.status });
  }
}
