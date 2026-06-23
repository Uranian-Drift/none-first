import { z } from "zod";

const nullableRating = z.number().min(0).max(10).nullable();

export const dailyRecordSchema = z.object({
  id: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  trainingDay: z.number().int().min(1),
  phase: z.string().min(1),
  curriculumTitle: z.string().min(1),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
  completedAt: z.string().optional(),
  isSupplement: z.boolean().optional(),
  exposure: z.object({
    done: z.boolean(),
    plannedMinutes: z.number().min(0).max(1440),
    actualMinutes: z.number().min(0).max(1440),
    mode: z.enum(["sitting", "walking", "other"]),
    lonelinessBefore: nullableRating,
    lonelinessAfter: nullableRating,
    emotionKeywords: z.array(z.string().min(1)).max(24),
    bodySensations: z.array(z.string().min(1)).max(24),
    firstEscapeUrgeMinute: z.number().min(0).max(1440).nullable(),
    notes: z.string().max(4000)
  }),
  independentAction: z.object({
    done: z.boolean().nullable(),
    category: z.enum(["work", "study", "exercise", "life", "creative", "other"]),
    content: z.string().max(2000),
    durationMinutes: z.number().min(0).max(1440),
    avoidanceLevel: nullableRating
  }),
  connection: z.object({
    occurred: z.boolean(),
    type: z.enum(["greeting", "chat", "offline", "request", "sharing", "venting", "other", ""]),
    purpose: z.enum(["connection", "care", "sharing", "collaboration", "venting", "reassurance", ""]),
    relationshipCategory: z.enum(["friend", "colleague", "family", "romantic_interest", "partner", "other", ""]),
    responseDependence: nullableRating,
    checkedRepeatedly: z.boolean(),
    sentFollowUpFromAnxiety: z.boolean(),
    notes: z.string().max(4000)
  }),
  expression: z.object({
    feeling: z.string().max(1000),
    need: z.string().max(1000),
    oldPattern: z.string().max(2000),
    matureExpression: z.string().max(2000)
  }),
  regulation: z.object({
    contactUrgeBefore: nullableRating,
    contactUrgeAfter: nullableRating,
    delayedMinutes: z.number().min(0).max(1440),
    delaySucceeded: z.boolean(),
    idealizationOccurred: z.boolean(),
    reassuranceSeekingOccurred: z.boolean(),
    boundaryKept: z.boolean().nullable()
  }),
  selfRatings: z.object({
    emotionalStability: nullableRating,
    behavioralStability: nullableRating,
    relationshipStability: nullableRating
  }),
  summary: z.string().max(4000),
  localMetrics: z
    .object({
      exposureScore: z.number().min(0).max(100).nullable(),
      selfDirectionScore: z.number().min(0).max(100).nullable(),
      urgeRegulationScore: z.number().min(0).max(100).nullable(),
      relationshipBalanceScore: z.number().min(0).max(100).nullable(),
      dependencyActivationIndex: z.number().min(0).max(100).nullable()
    })
    .optional(),
  aiAnalysis: z.unknown().optional(),
  aiAnalysisStale: z.boolean().optional()
});

export const backupEnvelopeSchema = z.object({
  app: z.literal("NEON ANCHOR"),
  schemaVersion: z.number().int().min(1),
  exportedAt: z.string(),
  settings: z.unknown().nullable(),
  dailyRecords: z.array(dailyRecordSchema),
  aiReports: z.array(z.unknown()).default([]),
  drafts: z.array(z.unknown()).default([]),
  gameProfile: z.unknown().nullable().optional(),
  gameProgress: z.array(z.unknown()).optional(),
  rewardEvents: z.array(z.unknown()).optional(),
  userAchievements: z.array(z.unknown()).optional(),
  randomEventHistory: z.array(z.unknown()).optional(),
  bossAttempts: z.array(z.unknown()).optional(),
  toolsUsage: z.array(z.unknown()).optional(),
  storyProgress: z.array(z.unknown()).optional(),
  archetypeProgress: z.array(z.unknown()).optional(),
  relationshipCalibrations: z.array(z.unknown()).optional()
});
