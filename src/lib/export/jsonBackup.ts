import type { AppSettings, DailyRecord, Draft, ImportConflictMode, StoredAIReport } from "@/types/domain";
import type { ArchetypeProgress, BossAttempt, GameProfile, GameProgress, RandomEventHistory, RelationshipCalibration, RewardEvent, StoryProgress, ToolUsage, UserAchievement } from "@/types/gamification";
import { backupEnvelopeSchema } from "@/lib/validation/recordSchema";

export const backupSchemaVersion = 2;

export type BackupEnvelope = {
  app: "NEON ANCHOR";
  schemaVersion: number;
  exportedAt: string;
  settings: AppSettings | null;
  dailyRecords: DailyRecord[];
  aiReports: StoredAIReport[];
  drafts: Draft[];
  gameProfile?: GameProfile | null;
  gameProgress?: GameProgress[];
  rewardEvents?: RewardEvent[];
  userAchievements?: UserAchievement[];
  randomEventHistory?: RandomEventHistory[];
  bossAttempts?: BossAttempt[];
  toolsUsage?: ToolUsage[];
  storyProgress?: StoryProgress[];
  archetypeProgress?: ArchetypeProgress[];
  relationshipCalibrations?: RelationshipCalibration[];
};

export function buildJSONBackup(input: {
  exportedAt: string;
  settings: AppSettings | null;
  dailyRecords: DailyRecord[];
  aiReports: StoredAIReport[];
  drafts: Draft[];
  gameProfile?: GameProfile | null;
  gameProgress?: GameProgress[];
  rewardEvents?: RewardEvent[];
  userAchievements?: UserAchievement[];
  randomEventHistory?: RandomEventHistory[];
  bossAttempts?: BossAttempt[];
  toolsUsage?: ToolUsage[];
  storyProgress?: StoryProgress[];
  archetypeProgress?: ArchetypeProgress[];
  relationshipCalibrations?: RelationshipCalibration[];
}): BackupEnvelope {
  return {
    app: "NEON ANCHOR",
    schemaVersion: backupSchemaVersion,
    exportedAt: input.exportedAt,
    settings: input.settings,
    dailyRecords: input.dailyRecords,
    aiReports: input.aiReports,
    drafts: input.drafts,
    gameProfile: input.gameProfile,
    gameProgress: input.gameProgress ?? [],
    rewardEvents: input.rewardEvents ?? [],
    userAchievements: input.userAchievements ?? [],
    randomEventHistory: input.randomEventHistory ?? [],
    bossAttempts: input.bossAttempts ?? [],
    toolsUsage: input.toolsUsage ?? [],
    storyProgress: input.storyProgress ?? [],
    archetypeProgress: input.archetypeProgress ?? [],
    relationshipCalibrations: input.relationshipCalibrations ?? []
  };
}

export function parseJSONBackup(text: string): BackupEnvelope {
  const parsed = JSON.parse(text) as unknown;
  const result = backupEnvelopeSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error("BACKUP_SCHEMA_INVALID");
  }
  if (result.data.schemaVersion > backupSchemaVersion) {
    throw new Error("BACKUP_SCHEMA_UNSUPPORTED");
  }
  return parsed as BackupEnvelope;
}

export function mergeRecords(
  existing: DailyRecord[],
  incoming: DailyRecord[],
  mode: ImportConflictMode
): { merged: DailyRecord[]; skipped: number; overwritten: number } {
  const byDate = new Map(existing.map((record) => [record.date, record]));
  let skipped = 0;
  let overwritten = 0;
  for (const record of incoming) {
    const current = byDate.get(record.date);
    if (!current) {
      byDate.set(record.date, record);
      continue;
    }
    if (mode === "skip") {
      skipped += 1;
      continue;
    }
    if (mode === "overwrite") {
      byDate.set(record.date, record);
      overwritten += 1;
      continue;
    }
    if (new Date(record.updatedAt).getTime() > new Date(current.updatedAt).getTime()) {
      byDate.set(record.date, record);
      overwritten += 1;
    } else {
      skipped += 1;
    }
  }
  return {
    merged: [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date)),
    skipped,
    overwritten
  };
}
