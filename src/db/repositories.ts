import type { AppSettings, DailyRecord, ImportConflictMode, StoredAIReport } from "@/types/domain";
import { nowISO, todayISO } from "@/lib/date/today";
import { calculateLocalMetrics } from "@/lib/scoring";
import { createSourceHash } from "@/lib/ai/sourceHash";
import { mergeRecords, type BackupEnvelope } from "@/lib/export/jsonBackup";
import { db } from "@/db/database";
import { settleDailyRecord, syncGameProgress } from "@/lib/gamification/engine";

export function createDefaultSettings(startDate = todayISO()): AppSettings {
  return {
    id: "default",
    schemaVersion: 1,
    onboardingCompleted: true,
    trainingStartDate: startDate,
    progressionMode: "completion",
    manualTrainingDay: null,
    dailyTargetTime: "",
    aiEnabled: false,
    autoAnalyzeAfterSave: false,
    aiDataWindow: 7,
    allowTodayFreeText: false,
    allowRecentFreeText: false,
    previewBeforeAI: true,
    exportIncludeAI: true,
    exportIncludeDrafts: false,
    weeklyReportModel: "deepseek-v4-flash",
    animationMode: "full",
    fontSizeMode: "standard",
    highContrast: false,
    dateFormat: "yyyy-MM-dd",
    updatedAt: nowISO()
  };
}

export function createEmptyRecord(input: {
  date: string;
  trainingDay: number;
  phase: string;
  curriculumTitle: string;
  plannedMinutes: number;
}): DailyRecord {
  const now = nowISO();
  return {
    id: crypto.randomUUID(),
    date: input.date,
    trainingDay: input.trainingDay,
    phase: input.phase,
    curriculumTitle: input.curriculumTitle,
    createdAt: now,
    updatedAt: now,
    exposure: {
      done: false,
      plannedMinutes: input.plannedMinutes,
      actualMinutes: 0,
      mode: "sitting",
      lonelinessBefore: null,
      lonelinessAfter: null,
      emotionKeywords: [],
      bodySensations: [],
      firstEscapeUrgeMinute: null,
      notes: ""
    },
    independentAction: {
      done: null,
      category: "life",
      content: "",
      durationMinutes: 0,
      avoidanceLevel: null
    },
    connection: {
      occurred: false,
      type: "",
      purpose: "",
      relationshipCategory: "",
      responseDependence: null,
      checkedRepeatedly: false,
      sentFollowUpFromAnxiety: false,
      notes: ""
    },
    expression: {
      feeling: "",
      need: "",
      oldPattern: "",
      matureExpression: ""
    },
    regulation: {
      contactUrgeBefore: null,
      contactUrgeAfter: null,
      delayedMinutes: 0,
      delaySucceeded: false,
      idealizationOccurred: false,
      reassuranceSeekingOccurred: false,
      boundaryKept: null
    },
    selfRatings: {
      emotionalStability: null,
      behavioralStability: null,
      relationshipStability: null
    },
    summary: ""
  };
}

export async function getSettings(): Promise<AppSettings | undefined> {
  return db.settings.get("default");
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await db.settings.put({ ...settings, updatedAt: nowISO() });
}

export async function saveDraft(record: DailyRecord): Promise<void> {
  await db.drafts.put({ id: record.date, date: record.date, value: { ...record, updatedAt: nowISO() }, updatedAt: nowISO() });
}

export async function clearDraft(date: string): Promise<void> {
  await db.drafts.delete(date);
}

export async function saveDailyRecord(record: DailyRecord): Promise<DailyRecord> {
  const existing = await db.dailyRecords.where("date").equals(record.date).first();
  const withMetrics = { ...record, localMetrics: calculateLocalMetrics(record), updatedAt: nowISO(), completedAt: nowISO() };
  const nextHash = createSourceHash(withMetrics);
  const shouldMarkStale = Boolean(existing?.aiAnalysis && existing.aiAnalysis.sourceHash !== nextHash);
  const saved: DailyRecord = {
    ...withMetrics,
    id: existing?.id ?? withMetrics.id,
    createdAt: existing?.createdAt ?? withMetrics.createdAt,
    aiAnalysis: existing?.aiAnalysis,
    aiAnalysisStale: shouldMarkStale
  };
  await db.dailyRecords.put(saved);
  await clearDraft(saved.date);
  await settleDailyRecord(saved);
  return saved;
}

export async function deleteDailyRecord(id: string): Promise<void> {
  await db.dailyRecords.delete(id);
  await syncGameProgress();
}

export async function attachAIAnalysis(record: DailyRecord, report: StoredAIReport): Promise<void> {
  const dailyContent = report.content;
  if ("headline" in dailyContent) {
    await db.dailyRecords.update(record.id, {
      aiAnalysis: dailyContent,
      aiAnalysisStale: false,
      updatedAt: nowISO()
    });
  }
  await db.aiReports.put(report);
}

export async function importBackup(envelope: BackupEnvelope, mode: ImportConflictMode): Promise<{
  skipped: number;
  overwritten: number;
  imported: number;
}> {
  const existing = await db.dailyRecords.toArray();
  const merged = mergeRecords(existing, envelope.dailyRecords, mode);
  await db.transaction("rw", [
    db.settings, db.dailyRecords, db.aiReports, db.drafts, db.gameProfile, db.gameProgress, db.rewardEvents,
    db.userAchievements, db.randomEventHistory, db.bossAttempts, db.toolsUsage, db.storyProgress,
    db.archetypeProgress, db.relationshipCalibrations
  ], async () => {
    if (envelope.settings) await db.settings.put(envelope.settings);
    await db.dailyRecords.clear();
    await db.dailyRecords.bulkPut(merged.merged);
    if (envelope.aiReports.length) await db.aiReports.bulkPut(envelope.aiReports);
    if (envelope.drafts.length) await db.drafts.bulkPut(envelope.drafts);
    if (envelope.gameProfile) await db.gameProfile.put(envelope.gameProfile);
    if (envelope.gameProgress?.length) await db.gameProgress.bulkPut(envelope.gameProgress);
    if (envelope.rewardEvents?.length) await db.rewardEvents.bulkPut(envelope.rewardEvents);
    if (envelope.userAchievements?.length) await db.userAchievements.bulkPut(envelope.userAchievements);
    if (envelope.randomEventHistory?.length) await db.randomEventHistory.bulkPut(envelope.randomEventHistory);
    if (envelope.bossAttempts?.length) await db.bossAttempts.bulkPut(envelope.bossAttempts);
    if (envelope.toolsUsage?.length) await db.toolsUsage.bulkPut(envelope.toolsUsage);
    if (envelope.storyProgress?.length) await db.storyProgress.bulkPut(envelope.storyProgress);
    if (envelope.archetypeProgress?.length) await db.archetypeProgress.bulkPut(envelope.archetypeProgress);
    if (envelope.relationshipCalibrations?.length) await db.relationshipCalibrations.bulkPut(envelope.relationshipCalibrations);
  });
  await syncGameProgress();
  return {
    skipped: merged.skipped,
    overwritten: merged.overwritten,
    imported: envelope.dailyRecords.length
  };
}
