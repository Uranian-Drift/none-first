import { z } from "zod";

export const modelSchema = z.enum(["deepseek-v4-flash", "deepseek-v4-pro"]);
export type SupportedModel = z.infer<typeof modelSchema>;

export const dailyOutputContract = {
  version: "string",
  analysisDate: "YYYY-MM-DD",
  model: "deepseek-v4-flash | deepseek-v4-pro",
  dataWindow: { startDate: "YYYY-MM-DD", endDate: "YYYY-MM-DD", recordCount: "integer" },
  confidence: "low | medium | high",
  headline: "string",
  briefValidation: "string",
  tendency: "reassurance_seeking | avoidance | balanced | mixed | insufficient_data",
  observations: [{ evidence: "string", interpretation: "string", confidence: "low | medium | high" }],
  behaviorLoop: {
    trigger: "string",
    thought: "string",
    urge: "string",
    action: "string",
    shortTermReward: "string",
    longTermCost: "string"
  },
  progressSignals: ["string"],
  attentionSignals: ["string"],
  actions: [{
    title: "string",
    durationMinutes: "integer 5-30",
    trigger: "string",
    instruction: "string",
    successCriterion: "string"
  }],
  reflectionQuestion: "string",
  weeklyFocus: "string",
  safety: { level: "none | support | urgent", message: "string" },
  gameFeedback: {
    chapterMessage: "string",
    coreMostImproved: "solitude | action | emotion | expression | relationship | null",
    suggestedToolId: "string | null",
    bossPreparation: "string | null"
  }
} as const;

export const periodOutputContract = {
  version: "string",
  createdAt: "ISO-8601 string",
  model: "deepseek-v4-flash | deepseek-v4-pro",
  confidence: "low | medium | high",
  sampleSize: "integer",
  dateRange: { startDate: "YYYY-MM-DD", endDate: "YYYY-MM-DD" },
  completion: "string",
  missingDays: "integer",
  strongestChange: "string",
  stableProgress: ["string"],
  recurringTriggers: ["string"],
  commonBehaviorLoop: "string",
  healthyConnectionSignals: ["string"],
  dependencyActivationSignals: ["string"],
  nextFocus: "string",
  actions: [{
    title: "string",
    durationMinutes: "integer 5-30",
    instruction: "string",
    successCriterion: "string"
  }],
  dataLimitations: ["string"],
  sourceHash: "string"
} as const;

const confidenceSchema = z.enum(["low", "medium", "high"]);

export const aiAnalysisSchema = z
  .object({
    version: z.string(),
    analysisDate: z.string(),
    model: modelSchema,
    dataWindow: z.object({
      startDate: z.string(),
      endDate: z.string(),
      recordCount: z.number().int().min(0)
    }),
    confidence: confidenceSchema,
    headline: z.string().min(1),
    briefValidation: z.string(),
    tendency: z.enum(["reassurance_seeking", "avoidance", "balanced", "mixed", "insufficient_data"]),
    observations: z
      .array(
        z.object({
          evidence: z.string().min(1),
          interpretation: z.string().min(1),
          confidence: confidenceSchema
        })
      )
      .max(3),
    behaviorLoop: z
      .object({
        trigger: z.string(),
        thought: z.string(),
        urge: z.string(),
        action: z.string(),
        shortTermReward: z.string(),
        longTermCost: z.string()
      })
      .nullable(),
    progressSignals: z.array(z.string()).max(3),
    attentionSignals: z.array(z.string()).max(3),
    actions: z
      .array(
        z.object({
          title: z.string().min(1),
          durationMinutes: z.number().int().min(5).max(30),
          trigger: z.string().min(1),
          instruction: z.string().min(1),
          successCriterion: z.string().min(1)
        })
      )
      .max(3),
    reflectionQuestion: z.string(),
    weeklyFocus: z.string(),
    safety: z.object({
      level: z.enum(["none", "support", "urgent"]),
      message: z.string()
    }),
    sourceHash: z.string(),
    createdAt: z.string(),
    usage: z
      .object({
        promptTokens: z.number().optional(),
        completionTokens: z.number().optional(),
        totalTokens: z.number().optional()
      })
      .optional(),
    gameFeedback: z
      .object({
        chapterMessage: z.string(),
        coreMostImproved: z.enum(["solitude", "action", "emotion", "expression", "relationship"]).nullable(),
        suggestedToolId: z.string().nullable(),
        bossPreparation: z.string().nullable()
      })
      .optional()
  })
  .strict();

export const periodReportSchema = z
  .object({
    version: z.string(),
    createdAt: z.string(),
    model: modelSchema,
    confidence: confidenceSchema,
    sampleSize: z.number().int().min(0),
    dateRange: z.object({ startDate: z.string(), endDate: z.string() }),
    completion: z.string(),
    missingDays: z.number().int().min(0),
    strongestChange: z.string(),
    stableProgress: z.array(z.string()).max(5),
    recurringTriggers: z.array(z.string()).max(5),
    commonBehaviorLoop: z.string(),
    healthyConnectionSignals: z.array(z.string()).max(5),
    dependencyActivationSignals: z.array(z.string()).max(5),
    nextFocus: z.string(),
    actions: z
      .array(
        z.object({
          title: z.string(),
          durationMinutes: z.number().int().min(5).max(30),
          instruction: z.string(),
          successCriterion: z.string()
        })
      )
      .max(3),
    dataLimitations: z.array(z.string()).max(8),
    sourceHash: z.string()
  })
  .strict();

export function parseJSONContent(content: string): unknown {
  if (!content.trim()) {
    throw new Error("AI_EMPTY_CONTENT");
  }
  try {
    return JSON.parse(content);
  } catch {
    throw new Error("AI_NON_JSON");
  }
}
