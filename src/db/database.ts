import Dexie, { type Table } from "dexie";
import type { AppMeta, AppSettings, CoachMessage, DailyRecord, Draft, StoredAIReport } from "@/types/domain";
import type {
  AchievementDefinition,
  ArchetypeProgress,
  BossAttempt,
  GameProfile,
  GameProgress,
  RandomEventHistory,
  RelationshipCalibration,
  RewardEvent,
  StoryProgress,
  ToolUsage,
  UserAchievement
} from "@/types/gamification";

export const databaseName = "neon_anchor_db";
export const schemaVersion = 2;

export class NeonAnchorDatabase extends Dexie {
  settings!: Table<AppSettings, string>;
  dailyRecords!: Table<DailyRecord, string>;
  aiReports!: Table<StoredAIReport, string>;
  drafts!: Table<Draft, string>;
  coachMessages!: Table<CoachMessage, string>;
  appMeta!: Table<AppMeta, string>;
  gameProfile!: Table<GameProfile, string>;
  gameProgress!: Table<GameProgress, string>;
  rewardEvents!: Table<RewardEvent, string>;
  achievements!: Table<AchievementDefinition, string>;
  userAchievements!: Table<UserAchievement, string>;
  randomEventHistory!: Table<RandomEventHistory, string>;
  bossAttempts!: Table<BossAttempt, string>;
  toolsUsage!: Table<ToolUsage, string>;
  storyProgress!: Table<StoryProgress, string>;
  archetypeProgress!: Table<ArchetypeProgress, string>;
  relationshipCalibrations!: Table<RelationshipCalibration, string>;

  constructor() {
    super(databaseName);
    this.version(1).stores({
      settings: "id, updatedAt",
      dailyRecords: "id, &date, trainingDay, phase, completedAt, updatedAt",
      aiReports: "id, type, recordId, sourceHash, createdAt",
      drafts: "id, date, updatedAt",
      coachMessages: "id, reportId, createdAt",
      appMeta: "key, updatedAt"
    });
    this.version(2).stores({
      settings: "id, updatedAt",
      dailyRecords: "id, &date, trainingDay, phase, completedAt, updatedAt",
      aiReports: "id, type, recordId, sourceHash, createdAt",
      drafts: "id, date, updatedAt",
      coachMessages: "id, reportId, createdAt",
      appMeta: "key, updatedAt",
      gameProfile: "id, updatedAt",
      gameProgress: "id, level, currentChapter, updatedAt",
      rewardEvents: "id, &sourceKey, sourceType, sourceId, rewardType, createdAt",
      achievements: "id, core",
      userAchievements: "id, &achievementId, unlockedAt, popupSeenAt",
      randomEventHistory: "id, &date, eventId, completedAt",
      bossAttempts: "id, bossId, chapterNumber, status, completedAt",
      toolsUsage: "id, toolId, date, createdAt",
      storyProgress: "id, &chapterNumber, status, updatedAt",
      archetypeProgress: "id, &archetypeId, unlockLevel, selected, updatedAt",
      relationshipCalibrations: "id, relationshipStage, updatedAt"
    });
  }
}

export const db = new NeonAnchorDatabase();

let initializationPromise: Promise<void> | null = null;

function withTimeout<T>(promise: Promise<T>, milliseconds: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = globalThis.setTimeout(() => reject(new Error(message)), milliseconds);
    promise.then(
      (value) => {
        globalThis.clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        globalThis.clearTimeout(timer);
        reject(error);
      }
    );
  });
}

async function runInitialization(): Promise<void> {
  await withTimeout(db.open(), 8_000, "本地数据库连接超时，可能有旧页面占用了数据库。请关闭其他本应用页面后重试。");
  const { migrateGamification } = await import("@/lib/gamification/migration");
  await withTimeout(migrateGamification(db), 12_000, "旧数据升级用时过长。原数据仍保留，可以立即重试。");
  await db.appMeta.put({ key: "schemaVersion", value: schemaVersion, updatedAt: new Date().toISOString() });
}

export function initializeDatabase(): Promise<void> {
  if (!initializationPromise) {
    initializationPromise = runInitialization().catch((error) => {
      initializationPromise = null;
      throw error;
    });
  }
  return initializationPromise;
}

export function resetDatabaseInitialization(): void {
  initializationPromise = null;
}

export async function recoverDatabaseIfNeeded(): Promise<void> {
  try {
    await initializeDatabase();
  } catch (error) {
    console.error("IndexedDB初始化失败", error);
    const detail = error instanceof Error ? error.message : "本地数据库初始化失败";
    throw new Error(`${detail} 原数据已保留。`, { cause: error });
  }
}
